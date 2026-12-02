import { ALGORITHM_CATALOG } from '../algorithms/catalog';
import { normalizeEventType } from '../execution/eventProcessor';
import { ExecutionEventType, type ExecutionEvent } from '../execution/types';
import type { AlgorithmId } from '../types/algorithm';
import type { TutorMessage } from '../types/avatar';

/**
 * Structured, deterministic tutor script mapper.
 * Converts ExecutionEvent payloads (from MockExecutionEngine or JavaExecutionEngine)
 * into beginner-friendly explanations and VRM avatar cues without coupling to VRM internals.
 */
export function buildIntroTutorMessage(algorithmId: AlgorithmId): TutorMessage {
  const algo = ALGORITHM_CATALOG[algorithmId];
  return {
    id: `intro-${algorithmId}`,
    title: `Studying ${algo.shortName}`,
    body: `${algo.name} ${algo.tagline.toLowerCase()} ${algo.objective}`,
    expression: 'happy',
    animation: 'idle',
    timestamp: Date.now(),
  };
}

export function buildTutorMessageFromEvent(
  algorithmId: AlgorithmId,
  event: ExecutionEvent | undefined,
): TutorMessage {
  if (!event) {
    return buildIntroTutorMessage(algorithmId);
  }

  const algo = ALGORITHM_CATALOG[algorithmId];
  const eventType = normalizeEventType(event.type);

  switch (eventType) {
    case ExecutionEventType.EXECUTION_STARTED:
      return {
        id: `step-${event.stepIndex}`,
        title: `Starting ${algo.shortName}`,
        body: event.message,
        expression: 'happy',
        animation: 'gesturing',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };

    case ExecutionEventType.NODE_SELECTED: {
      const m = event.metrics;
      let detail = event.message;
      if (algorithmId === 'astar' && m?.fScore !== undefined) {
        detail = `Choosing (${event.node?.row}, ${event.node?.col}) because f(n) = g(${m.gScore}) + h(${m.hScore}) = ${m.fScore} is currently the lowest candidate in our open set.`;
      } else if (algorithmId === 'dijkstra' && m?.distance !== undefined) {
        detail = `Selecting (${event.node?.row}, ${event.node?.col}) with accumulated cost ${m.distance}—Dijkstra always locks in the cheapest frontier node next.`;
      }
      return {
        id: `step-${event.stepIndex}`,
        title: 'Selecting Next Node',
        body: detail,
        expression: 'thinking',
        animation: 'speaking',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };
    }

    case ExecutionEventType.NODE_DISCOVERED:
    case ExecutionEventType.FRONTIER_UPDATED:
      return {
        id: `step-${event.stepIndex}`,
        title: 'Frontier Expanded',
        body: event.message,
        expression: 'neutral',
        animation: 'speaking',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };

    case ExecutionEventType.DISTANCE_UPDATED:
    case ExecutionEventType.PREDECESSOR_UPDATED:
      return {
        id: `step-${event.stepIndex}`,
        title: 'Edge Relaxation',
        body: `${event.message} Finding a cheaper route updates the node's parent pointer and priority.`,
        expression: 'surprised',
        animation: 'gesturing',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };

    case ExecutionEventType.BACKTRACKED:
      return {
        id: `step-${event.stepIndex}`,
        title: 'Backtracking from Dead End',
        body: `${event.message} Since no unvisited neighbors remain here, we unwind back to an earlier decision point.`,
        expression: 'confused',
        animation: 'thinking',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };

    case ExecutionEventType.DEPTH_ITERATION_STARTED:
      return {
        id: `step-${event.stepIndex}`,
        title: `Depth Limit ${event.metadata?.depthLimit ?? ''}`,
        body: `${event.message} IDDFS resets the search boundary one level deeper while keeping stack memory small.`,
        expression: 'thinking',
        animation: 'gesturing',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };

    case ExecutionEventType.RELAXATION_PASS_STARTED:
      return {
        id: `step-${event.stepIndex}`,
        title: `Relaxation Pass ${event.metadata?.pass ?? ''}`,
        body: `${event.message} Bellman-Ford sweeps every reachable edge to propagate shorter distances.`,
        expression: 'thinking',
        animation: 'speaking',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };

    case ExecutionEventType.MEETING_POINT_FOUND:
      return {
        id: `step-${event.stepIndex}`,
        title: 'Frontiers Met!',
        body: `${event.message} Meeting in the middle cuts the explored area dramatically compared to one-way BFS.`,
        expression: 'excited',
        animation: 'celebrating',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };

    case ExecutionEventType.PATH_FOUND:
      return {
        id: `step-${event.stepIndex}`,
        title: 'Route Reconstructed',
        body: `${event.message} Follow the predecessor pointers backward from destination to start to trace the final route.`,
        expression: 'excited',
        animation: 'celebrating',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };

    case ExecutionEventType.NO_PATH_FOUND:
    case ExecutionEventType.EXECUTION_ERROR:
      return {
        id: `step-${event.stepIndex}`,
        title:
          eventType === ExecutionEventType.EXECUTION_ERROR
            ? 'Execution Interrupted'
            : 'Destination Unreachable',
        body:
          eventType === ExecutionEventType.EXECUTION_ERROR
            ? event.error?.message ?? event.message
            : 'All reachable cells were explored, but walls completely isolate the destination from the start node.',
        expression: 'confused',
        animation: 'thinking',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };

    default:
      return {
        id: `step-${event.stepIndex}`,
        title: `${algo.shortName} Update`,
        body: event.message,
        expression: 'happy',
        animation: 'idle',
        stepIndex: event.stepIndex,
        timestamp: Date.now(),
      };
  }
}
