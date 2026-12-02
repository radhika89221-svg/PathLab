import { ALGORITHM_CATALOG } from '../algorithms/catalog';
import type { GridCoordinate } from '../types/grid';
import {
  coordKey,
  coordsEqual,
  getValidNeighbors,
  heuristicDistance,
  parseCoordKey,
} from '../utils/gridMath';
import type {
  EngineConnectionSnapshot,
  ExecutionCallbacks,
  ExecutionHandle,
  IAlgorithmExecutionEngine,
} from './engineInterface';
import { normalizeExecutionRequest } from './requestFactory';
import {
  EngineConnectionStatus,
  EngineExecutionStatus,
  EngineProviderId,
  ExecutionErrorCode,
  ExecutionEventType,
  type AlgorithmExecutionRequest,
  type ExecutionEvent,
  type ExecutionRequestInput,
  type SimulationMetrics,
  type SimulationRunResult,
} from './types';

function buildPath(
  parents: Map<string, string>,
  startKey: string,
  endKey: string,
): GridCoordinate[] {
  const path: GridCoordinate[] = [];
  let cursor: string | undefined = endKey;
  const guard = new Set<string>();

  while (cursor) {
    if (guard.has(cursor)) break;
    guard.add(cursor);
    path.push(parseCoordKey(cursor));
    if (cursor === startKey) break;
    cursor = parents.get(cursor);
  }

  return path.reverse();
}

function stepCost(
  toCoord: GridCoordinate,
  isDiagonal: boolean,
  weightMap: Map<string, number>,
  useWeights: boolean,
): number {
  const baseWeight = useWeights ? (weightMap.get(coordKey(toCoord)) ?? 1) : 1;
  return Number((baseWeight * (isDiagonal ? Math.SQRT2 : 1)).toFixed(3));
}

function computePathCost(
  path: GridCoordinate[],
  weightMap: Map<string, number>,
  useWeights: boolean,
): number {
  if (path.length <= 1) return 0;
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const curr = path[i];
    const isDiagonal = prev.row !== curr.row && prev.col !== curr.col;
    total += stepCost(curr, isDiagonal, weightMap, useWeights);
  }
  return Number(total.toFixed(2));
}

/**
 * Isolated Stage 1 Frontend Preview Execution Engine (Mock).
 * Implements IAlgorithmExecutionEngine so it can be cleanly swapped for JavaExecutionEngine
 * without coupling UI components, timeline playback, or tutor scripts to mock internals.
 */
export class MockExecutionEngine implements IAlgorithmExecutionEngine {
  readonly id = EngineProviderId.MOCK;
  readonly source = EngineProviderId.MOCK;
  readonly label = 'Frontend Preview Engine (Mock)';
  readonly isMock = true;

  private readonly activeControllers = new Map<string, AbortController>();

  getConnectionState(): EngineConnectionSnapshot {
    return {
      providerId: this.id,
      status: EngineConnectionStatus.NOT_APPLICABLE,
      reconnectAttempt: 0,
      lastError: null,
    };
  }

  subscribeConnectionState(listener: (state: EngineConnectionSnapshot) => void): () => void {
    listener(this.getConnectionState());
    return () => {};
  }

  async runSimulation(
    input: ExecutionRequestInput,
    callbacks?: ExecutionCallbacks,
  ): Promise<SimulationRunResult> {
    const request = normalizeExecutionRequest(input);
    return this.executeInternal(
      request,
      `mock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      callbacks,
    );
  }

  startExecution(
    request: AlgorithmExecutionRequest,
    callbacks?: ExecutionCallbacks,
  ): ExecutionHandle {
    const runId =
      request.requestId ?? `mock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const controller = new AbortController();
    this.activeControllers.set(runId, controller);

    const externalSignal = callbacks?.signal;
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const result = this.executeInternal(request, runId, {
      ...callbacks,
      signal: controller.signal,
    }).finally(() => {
      this.activeControllers.delete(runId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    });

    return {
      runId,
      result,
      cancel: () => {
        controller.abort();
      },
    };
  }

  async executeBatch(
    requests: AlgorithmExecutionRequest[],
    callbacks?: { signal?: AbortSignal },
  ): Promise<SimulationRunResult[]> {
    const results: SimulationRunResult[] = [];
    for (const request of requests) {
      if (callbacks?.signal?.aborted) {
        throw new Error('Comparison execution was cancelled.');
      }
      const res = await this.runSimulation(request, { signal: callbacks?.signal });
      results.push(res);
    }
    return results;
  }

  cancelExecution(runId?: string): void {
    if (runId) {
      this.activeControllers.get(runId)?.abort();
      this.activeControllers.delete(runId);
      return;
    }
    for (const controller of this.activeControllers.values()) {
      controller.abort();
    }
    this.activeControllers.clear();
  }

  private async executeInternal(
    request: AlgorithmExecutionRequest,
    runId: string,
    callbacks?: ExecutionCallbacks,
  ): Promise<SimulationRunResult> {
    const t0 = performance.now();
    const { algorithmId, grid } = request;
    const { rows, cols, walls, weights, start, goal: end, movementRules } = grid;

    if (callbacks?.signal?.aborted) {
      const cancelledError = {
        code: ExecutionErrorCode.EXECUTION_CANCELLED,
        message: 'Execution was cancelled before starting.',
        recoverable: true,
      };
      callbacks.onStatusChange?.(EngineExecutionStatus.CANCELLED);
      return {
        runId,
        source: this.source,
        algorithmId,
        status: EngineExecutionStatus.CANCELLED,
        events: [
          {
            stepIndex: 0,
            type: ExecutionEventType.EXECUTION_ERROR,
            message: cancelledError.message,
            error: cancelledError,
          },
        ],
        finalPath: [],
        metrics: {
          nodesExplored: 0,
          frontierPeakSize: 0,
          pathLength: 0,
          totalCost: 0,
          executionTimeMs: 0,
          totalSteps: 1,
          memoryEstimateLabel: '0 KB (est.)',
        },
        pathFound: false,
        error: cancelledError,
      };
    }

    callbacks?.onStatusChange?.(EngineExecutionStatus.RUNNING);

    const wallSet = new Set<string>(walls.map(coordKey));
    const weightMap = new Map<string, number>();
    for (const w of weights) {
      weightMap.set(coordKey(w), w.weight);
    }

    const meta = ALGORITHM_CATALOG[algorithmId];
    const warnings: string[] = [];
    const effectiveUseWeights = movementRules.useWeights && meta.constraints.supportsWeights;
    if (movementRules.useWeights && !meta.constraints.supportsWeights && weights.length > 0) {
      warnings.push(
        `${meta.shortName} ignores terrain weights and treats every traversable step uniformly.`,
      );
    }

    const events: ExecutionEvent[] = [];
    let stepCounter = 0;
    const pushEvent = (ev: Omit<ExecutionEvent, 'stepIndex'>) => {
      const fullEvent: ExecutionEvent = {
        ...ev,
        stepIndex: stepCounter++,
        timestampMs: Number((performance.now() - t0).toFixed(2)),
      };
      events.push(fullEvent);
      callbacks?.onEvent?.(fullEvent);
      callbacks?.onProgress?.(events.length);
    };

    const startKey = coordKey(start);
    const endKey = coordKey(end);
    const visitedNodes = new Set<string>();
    let frontierPeak = 1;
    let finalPath: GridCoordinate[] = [];
    let pathFound = false;

    pushEvent({
      type: ExecutionEventType.EXECUTION_STARTED,
      node: start,
      pseudocodeLine: 0,
      message: `Initialized ${meta.name} from (${start.row}, ${start.col}) to (${end.row}, ${end.col}).`,
    });

    if (algorithmId === 'bfs') {
      const queue: GridCoordinate[] = [start];
      const discovered = new Set<string>([startKey]);
      const parents = new Map<string, string>();

      while (queue.length > 0) {
        frontierPeak = Math.max(frontierPeak, queue.length);
        const current = queue.shift()!;
        const cKey = coordKey(current);

        pushEvent({
          type: ExecutionEventType.NODE_SELECTED,
          node: current,
          pseudocodeLine: 3,
          message: `Dequeued (${current.row}, ${current.col}) from FIFO queue.`,
        });

        if (coordsEqual(current, end)) {
          finalPath = buildPath(parents, startKey, endKey);
          pathFound = true;
          break;
        }

        visitedNodes.add(cKey);
        const neighbors = getValidNeighbors(current, rows, cols, wallSet, movementRules);
        for (const { coord: nb } of neighbors) {
          const nbKey = coordKey(nb);
          if (!discovered.has(nbKey)) {
            discovered.add(nbKey);
            parents.set(nbKey, cKey);
            queue.push(nb);
            pushEvent({
              type: ExecutionEventType.NODE_DISCOVERED,
              node: nb,
              relatedNode: current,
              predecessor: current,
              metrics: { parent: current },
              pseudocodeLine: 9,
              message: `Discovered (${nb.row}, ${nb.col}) from (${current.row}, ${current.col}) and enqueued.`,
            });
          }
        }

        pushEvent({
          type: ExecutionEventType.NODE_VISITED,
          node: current,
          pseudocodeLine: 2,
          message: `Finished expanding neighbors of (${current.row}, ${current.col}).`,
        });
      }
    } else if (algorithmId === 'dfs') {
      const stack: GridCoordinate[] = [start];
      const parents = new Map<string, string>();
      const seenOnStack = new Set<string>([startKey]);

      while (stack.length > 0) {
        frontierPeak = Math.max(frontierPeak, stack.length);
        const current = stack.pop()!;
        const cKey = coordKey(current);

        if (visitedNodes.has(cKey)) continue;

        pushEvent({
          type: ExecutionEventType.NODE_SELECTED,
          node: current,
          pseudocodeLine: 2,
          message: `Popped (${current.row}, ${current.col}) from LIFO stack.`,
        });

        if (coordsEqual(current, end)) {
          finalPath = buildPath(parents, startKey, endKey);
          pathFound = true;
          break;
        }

        visitedNodes.add(cKey);
        const neighbors = getValidNeighbors(current, rows, cols, wallSet, movementRules);
        let pushedCount = 0;

        for (let i = neighbors.length - 1; i >= 0; i--) {
          const nb = neighbors[i].coord;
          const nbKey = coordKey(nb);
          if (!visitedNodes.has(nbKey)) {
            if (!seenOnStack.has(nbKey)) {
              parents.set(nbKey, cKey);
              seenOnStack.add(nbKey);
            }
            stack.push(nb);
            pushedCount++;
            pushEvent({
              type: ExecutionEventType.NODE_DISCOVERED,
              node: nb,
              relatedNode: current,
              predecessor: current,
              metrics: { parent: current },
              pseudocodeLine: 9,
              message: `Pushed (${nb.row}, ${nb.col}) onto stack for deep exploration.`,
            });
          }
        }

        if (pushedCount === 0) {
          pushEvent({
            type: ExecutionEventType.BACKTRACKED,
            node: current,
            pseudocodeLine: 1,
            message: `Dead end at (${current.row}, ${current.col}); backtracking to prior branch.`,
          });
        } else {
          pushEvent({
            type: ExecutionEventType.NODE_VISITED,
            node: current,
            pseudocodeLine: 5,
            message: `Marked (${current.row}, ${current.col}) visited and continuing deeper.`,
          });
        }
      }
    } else if (algorithmId === 'dijkstra' || algorithmId === 'astar' || algorithmId === 'greedy') {
      const gScores = new Map<string, number>([[startKey, 0]]);
      const parents = new Map<string, string>();
      const open: Array<{ coord: GridCoordinate; priority: number; g: number; h: number }> = [];

      const startH =
        algorithmId === 'dijkstra'
          ? 0
          : heuristicDistance(start, end, movementRules.allowDiagonal);

      open.push({
        coord: start,
        priority: startH,
        g: 0,
        h: startH,
      });

      while (open.length > 0) {
        frontierPeak = Math.max(frontierPeak, open.length);
        open.sort((a, b) => a.priority - b.priority || a.h - b.h);
        const currentEntry = open.shift()!;
        const current = currentEntry.coord;
        const cKey = coordKey(current);

        if (visitedNodes.has(cKey)) continue;

        pushEvent({
          type: ExecutionEventType.NODE_SELECTED,
          node: current,
          distance: currentEntry.g,
          metrics: {
            distance: currentEntry.g,
            gScore: currentEntry.g,
            hScore: currentEntry.h,
            fScore: Number((currentEntry.g + currentEntry.h).toFixed(2)),
          },
          pseudocodeLine: 2,
          message:
            algorithmId === 'dijkstra'
              ? `Extracted (${current.row}, ${current.col}) with min distance ${currentEntry.g}.`
              : algorithmId === 'astar'
                ? `Selected (${current.row}, ${current.col}) with lowest f = ${Number((currentEntry.g + currentEntry.h).toFixed(2))} (g=${currentEntry.g}, h=${currentEntry.h}).`
                : `Selected (${current.row}, ${current.col}) with lowest heuristic h = ${currentEntry.h}.`,
        });

        if (coordsEqual(current, end)) {
          finalPath = buildPath(parents, startKey, endKey);
          pathFound = true;
          break;
        }

        visitedNodes.add(cKey);
        const neighbors = getValidNeighbors(current, rows, cols, wallSet, movementRules);

        for (const { coord: nb, isDiagonal } of neighbors) {
          const nbKey = coordKey(nb);
          if (visitedNodes.has(nbKey)) continue;

          const edgeCost = stepCost(nb, isDiagonal, weightMap, effectiveUseWeights);
          const tentativeG = Number(((gScores.get(cKey) ?? Infinity) + edgeCost).toFixed(2));
          const hVal =
            algorithmId === 'dijkstra'
              ? 0
              : heuristicDistance(nb, end, movementRules.allowDiagonal);

          if (algorithmId === 'greedy') {
            if (!gScores.has(nbKey)) {
              gScores.set(nbKey, tentativeG);
              parents.set(nbKey, cKey);
              open.push({ coord: nb, priority: hVal, g: tentativeG, h: hVal });
              pushEvent({
                type: ExecutionEventType.NODE_DISCOVERED,
                node: nb,
                relatedNode: current,
                predecessor: current,
                metrics: { hScore: hVal, gScore: tentativeG, parent: current },
                pseudocodeLine: 9,
                message: `Queued (${nb.row}, ${nb.col}) with heuristic h = ${hVal}.`,
              });
            }
          } else {
            const existingG = gScores.get(nbKey) ?? Infinity;
            if (tentativeG < existingG) {
              gScores.set(nbKey, tentativeG);
              parents.set(nbKey, cKey);
              const fVal = Number((tentativeG + hVal).toFixed(2));
              open.push({
                coord: nb,
                priority: algorithmId === 'astar' ? fVal : tentativeG,
                g: tentativeG,
                h: hVal,
              });

              pushEvent({
                type:
                  existingG === Infinity
                    ? ExecutionEventType.NODE_DISCOVERED
                    : ExecutionEventType.DISTANCE_UPDATED,
                node: nb,
                relatedNode: current,
                predecessor: current,
                distance: tentativeG,
                metrics: {
                  distance: tentativeG,
                  gScore: tentativeG,
                  hScore: algorithmId === 'astar' ? hVal : undefined,
                  fScore: algorithmId === 'astar' ? fVal : undefined,
                  parent: current,
                },
                pseudocodeLine: algorithmId === 'astar' ? 8 : 6,
                message:
                  algorithmId === 'astar'
                    ? `Relaxed (${nb.row}, ${nb.col}): g=${tentativeG}, h=${hVal}, f=${fVal}.`
                    : `Relaxed (${nb.row}, ${nb.col}) to distance ${tentativeG}.`,
              });
            }
          }
        }

        pushEvent({
          type: ExecutionEventType.NODE_VISITED,
          node: current,
          pseudocodeLine: 1,
          message: `Settled (${current.row}, ${current.col}).`,
        });
      }
    } else if (algorithmId === 'bidirectional-bfs') {
      const fQueue: GridCoordinate[] = [start];
      const bQueue: GridCoordinate[] = [end];
      const fParents = new Map<string, string>();
      const bParents = new Map<string, string>();
      const fVisited = new Set<string>([startKey]);
      const bVisited = new Set<string>([endKey]);
      let meetKey: string | null = null;

      if (startKey === endKey) {
        finalPath = [start];
        pathFound = true;
      }

      while (fQueue.length > 0 && bQueue.length > 0 && !meetKey) {
        frontierPeak = Math.max(frontierPeak, fQueue.length + bQueue.length);

        const expandForward = fQueue.length <= bQueue.length;
        const activeQueue = expandForward ? fQueue : bQueue;
        const ownVisited = expandForward ? fVisited : bVisited;
        const otherVisited = expandForward ? bVisited : fVisited;
        const ownParents = expandForward ? fParents : bParents;
        const side = expandForward ? 'forward' : 'backward';

        const levelSize = activeQueue.length;
        for (let i = 0; i < levelSize; i++) {
          const current = activeQueue.shift()!;
          const cKey = coordKey(current);
          visitedNodes.add(cKey);

          pushEvent({
            type: ExecutionEventType.NODE_SELECTED,
            node: current,
            frontierSide: side,
            pseudocodeLine: expandForward ? 2 : 4,
            message: `Expanding ${side} frontier at (${current.row}, ${current.col}).`,
          });

          const neighbors = getValidNeighbors(current, rows, cols, wallSet, movementRules);
          for (const { coord: nb } of neighbors) {
            const nbKey = coordKey(nb);
            if (!ownVisited.has(nbKey)) {
              ownVisited.add(nbKey);
              ownParents.set(nbKey, cKey);
              activeQueue.push(nb);

              pushEvent({
                type: ExecutionEventType.NODE_DISCOVERED,
                node: nb,
                relatedNode: current,
                predecessor: current,
                frontierSide: side,
                metrics: { parent: current },
                pseudocodeLine: expandForward ? 2 : 4,
                message: `${side === 'forward' ? 'Forward' : 'Backward'} wave discovered (${nb.row}, ${nb.col}).`,
              });
            }

            if (otherVisited.has(nbKey)) {
              meetKey = nbKey;
              pushEvent({
                type: ExecutionEventType.MEETING_POINT_FOUND,
                node: nb,
                pseudocodeLine: 3,
                message: `Frontiers met at (${nb.row}, ${nb.col})! Stitching forward and backward paths.`,
              });
              break;
            }
          }

          pushEvent({
            type: ExecutionEventType.NODE_VISITED,
            node: current,
            frontierSide: side,
            message: `Settled ${side} node (${current.row}, ${current.col}).`,
          });

          if (meetKey) break;
        }
      }

      if (meetKey) {
        const forwardPart = buildPath(fParents, startKey, meetKey);
        const backwardPart: GridCoordinate[] = [];
        let cursor = bParents.get(meetKey);
        const guard = new Set<string>();
        while (cursor && !guard.has(cursor)) {
          guard.add(cursor);
          backwardPart.push(parseCoordKey(cursor));
          if (cursor === endKey) break;
          cursor = bParents.get(cursor);
        }
        finalPath = [...forwardPart, ...backwardPart];
        pathFound = true;
      }
    } else if (algorithmId === 'iddfs') {
      const maxReachableDepth = request.algorithmConfig?.maxDepth ?? Math.min(rows * cols, 80);

      for (let limit = 0; limit <= maxReachableDepth; limit++) {
        pushEvent({
          type: ExecutionEventType.DEPTH_ITERATION_STARTED,
          pseudocodeLine: 0,
          metadata: { depthLimit: limit },
          message: `Starting IDDFS iteration with depth limit = ${limit}.`,
        });

        const bestDepthInIter = new Map<string, number>([[startKey, 0]]);
        const parents = new Map<string, string>();
        let hitDepthCap = false;

        const stack: Array<{ coord: GridCoordinate; depth: number }> = [
          { coord: start, depth: 0 },
        ];

        while (stack.length > 0) {
          frontierPeak = Math.max(frontierPeak, stack.length);
          const { coord: current, depth } = stack.pop()!;
          const cKey = coordKey(current);
          visitedNodes.add(cKey);

          pushEvent({
            type: ExecutionEventType.NODE_SELECTED,
            node: current,
            metrics: { depth },
            pseudocodeLine: 1,
            message: `Visiting (${current.row}, ${current.col}) at depth ${depth} (limit ${limit}).`,
          });

          if (coordsEqual(current, end)) {
            finalPath = buildPath(parents, startKey, endKey);
            pathFound = true;
            break;
          }

          if (depth < limit) {
            const neighbors = getValidNeighbors(current, rows, cols, wallSet, movementRules);
            for (let i = neighbors.length - 1; i >= 0; i--) {
              const nb = neighbors[i].coord;
              const nbKey = coordKey(nb);
              const nextDepth = depth + 1;
              const prevBest = bestDepthInIter.get(nbKey);
              if (prevBest === undefined || nextDepth < prevBest) {
                bestDepthInIter.set(nbKey, nextDepth);
                parents.set(nbKey, cKey);
                stack.push({ coord: nb, depth: nextDepth });
                pushEvent({
                  type: ExecutionEventType.NODE_DISCOVERED,
                  node: nb,
                  relatedNode: current,
                  predecessor: current,
                  metrics: { depth: nextDepth, parent: current },
                  pseudocodeLine: 1,
                  message: `Discovered (${nb.row}, ${nb.col}) at depth ${nextDepth}.`,
                });
              }
            }
          } else {
            hitDepthCap = true;
            pushEvent({
              type: ExecutionEventType.BACKTRACKED,
              node: current,
              metrics: { depth },
              message: `Reached depth cap ${limit} at (${current.row}, ${current.col}); backtracking.`,
            });
          }

          pushEvent({
            type: ExecutionEventType.NODE_VISITED,
            node: current,
            metrics: { depth },
            message: `Processed (${current.row}, ${current.col}) at depth ${depth}.`,
          });
        }

        if (pathFound || !hitDepthCap) break;
      }
    } else if (algorithmId === 'bellman-ford') {
      const reachable: GridCoordinate[] = [];
      const seen = new Set<string>([startKey]);
      const bfsQ: GridCoordinate[] = [start];

      while (bfsQ.length > 0) {
        const u = bfsQ.shift()!;
        reachable.push(u);
        for (const { coord: v } of getValidNeighbors(u, rows, cols, wallSet, movementRules)) {
          const vk = coordKey(v);
          if (!seen.has(vk)) {
            seen.add(vk);
            bfsQ.push(v);
          }
        }
      }

      const dist = new Map<string, number>([[startKey, 0]]);
      const parents = new Map<string, string>();
      const maxPasses = Math.max(1, reachable.length - 1);

      for (let pass = 1; pass <= maxPasses; pass++) {
        let updated = false;
        pushEvent({
          type: ExecutionEventType.RELAXATION_PASS_STARTED,
          pseudocodeLine: 1,
          metadata: { pass },
          message: `Starting Bellman-Ford edge-relaxation pass ${pass}.`,
        });

        for (const u of reachable) {
          const uKey = coordKey(u);
          const du = dist.get(uKey) ?? Infinity;
          if (du === Infinity) continue;

          visitedNodes.add(uKey);
          const neighbors = getValidNeighbors(u, rows, cols, wallSet, movementRules);
          for (const { coord: v, isDiagonal } of neighbors) {
            const vKey = coordKey(v);
            const w = stepCost(v, isDiagonal, weightMap, effectiveUseWeights);
            const candidate = Number((du + w).toFixed(2));
            const dv = dist.get(vKey) ?? Infinity;

            if (candidate < dv) {
              dist.set(vKey, candidate);
              parents.set(vKey, uKey);
              updated = true;

              pushEvent({
                type: ExecutionEventType.DISTANCE_UPDATED,
                node: v,
                relatedNode: u,
                predecessor: u,
                distance: candidate,
                metrics: { distance: candidate, pass, parent: u },
                pseudocodeLine: 5,
                message: `Pass ${pass}: relaxed (${v.row}, ${v.col}) from ${dv === Infinity ? '∞' : dv} to ${candidate}.`,
              });
            }
          }
        }

        if (!updated) {
          break;
        }
      }

      if (parents.has(endKey) || startKey === endKey) {
        finalPath = buildPath(parents, startKey, endKey);
        pathFound = finalPath.length > 0;
      }
    }

    if (pathFound && finalPath.length > 0) {
      pushEvent({
        type: ExecutionEventType.PATH_FOUND,
        node: end,
        frontierSnapshot: finalPath,
        pseudocodeLine: 4,
        message: `Path found with ${finalPath.length} nodes!`,
      });
    } else {
      pushEvent({
        type: ExecutionEventType.NO_PATH_FOUND,
        node: end,
        message: 'Destination is unreachable from the start node under current obstacles.',
      });
    }

    const totalCost = pathFound ? computePathCost(finalPath, weightMap, effectiveUseWeights) : 0;
    const elapsedMs = Number((performance.now() - t0).toFixed(2));

    pushEvent({
      type: ExecutionEventType.EXECUTION_COMPLETED,
      message: pathFound
        ? `${meta.shortName} completed: ${visitedNodes.size} nodes explored, total cost ${totalCost}.`
        : `${meta.shortName} completed with no reachable path.`,
    });

    const finalStatus = pathFound
      ? EngineExecutionStatus.COMPLETED
      : EngineExecutionStatus.NO_PATH;

    callbacks?.onStatusChange?.(finalStatus);

    const metrics: SimulationMetrics = {
      nodesExplored: visitedNodes.size,
      frontierPeakSize: frontierPeak,
      pathLength: pathFound ? finalPath.length : 0,
      totalCost,
      executionTimeMs: elapsedMs,
      totalSteps: events.length,
      memoryEstimateLabel: `~${Math.max(1, Math.round((visitedNodes.size + frontierPeak) * 0.12))} KB (est.)`,
    };

    return {
      runId,
      source: this.source,
      algorithmId,
      status: finalStatus,
      events,
      finalPath,
      metrics,
      pathFound,
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  }
}

export const mockExecutionEngine = new MockExecutionEngine();
