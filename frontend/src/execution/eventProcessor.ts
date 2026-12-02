import type { CellInspectionMetrics, CellVisualState, GridCoordinate } from '../types/grid';
import { coordKey } from '../utils/gridMath';
import {
  ExecutionEventType,
  type AnyExecutionEventType,
  type ExecutionEvent,
  type GridVisualOverlay,
} from './types';

export function createEmptyVisualOverlay(): GridVisualOverlay {
  return {
    states: new Map<string, CellVisualState>(),
    cellMetrics: new Map<string, CellInspectionMetrics>(),
    activeNode: null,
    frontierKeys: new Set<string>(),
  };
}

/**
 * Normalizes Stage 1 event names and Java DTO event names into canonical ExecutionEventType values.
 */
export function normalizeEventType(type: AnyExecutionEventType): ExecutionEventType {
  if (type === 'SIMULATION_STARTED') return ExecutionEventType.EXECUTION_STARTED;
  if (type === 'ALGORITHM_COMPLETED') return ExecutionEventType.EXECUTION_COMPLETED;
  return type as ExecutionEventType;
}

export function normalizeExecutionEvent(event: ExecutionEvent): ExecutionEvent {
  return {
    ...event,
    type: normalizeEventType(event.type),
  };
}

/**
 * Returns the event history visible up to the given timeline step index.
 */
export function getEventHistorySlice(
  events: ExecutionEvent[],
  stepIndex: number,
): ExecutionEvent[] {
  if (events.length === 0 || stepIndex < 0) return [];
  const end = Math.min(events.length, stepIndex + 1);
  return events.slice(0, end);
}

/**
 * Pure deterministic event-driven reducer computing the GridVisualOverlay at any stepIndex.
 * Drives replay, pause, resume, step-forward, step-backward, reset, and timeline scrubbing
 * identically regardless of whether events originate from MockExecutionEngine or JavaExecutionEngine.
 */
export function buildVisualOverlayAtStep(
  events: ExecutionEvent[],
  stepIndex: number,
  start: GridCoordinate,
  end: GridCoordinate,
): GridVisualOverlay {
  const states = new Map<string, CellVisualState>();
  const cellMetrics = new Map<string, CellInspectionMetrics>();
  const frontierKeys = new Set<string>();
  let activeNode: GridCoordinate | null = null;

  const startKey = coordKey(start);
  const endKey = coordKey(end);

  const clampedMax = Math.min(stepIndex, events.length - 1);

  for (let i = 0; i <= clampedMax; i++) {
    const raw = events[i];
    if (!raw) continue;
    const type = normalizeEventType(raw.type);

    if (type === ExecutionEventType.DEPTH_ITERATION_STARTED) {
      for (const [k, st] of states.entries()) {
        if (st === 'visited' || st === 'frontier' || st === 'backtracked' || st === 'current') {
          states.delete(k);
        }
      }
      frontierKeys.clear();
    }

    if (type === ExecutionEventType.FRONTIER_UPDATED && Array.isArray(raw.frontierSnapshot)) {
      frontierKeys.clear();
      for (const coord of raw.frontierSnapshot) {
        const k = coordKey(coord);
        frontierKeys.add(k);
        if (!states.has(k)) {
          states.set(k, raw.frontierSide === 'backward' ? 'frontier-reverse' : 'frontier');
        }
      }
    }

    if (raw.node) {
      const key = coordKey(raw.node);
      const predecessor = raw.predecessor ?? raw.relatedNode ?? raw.metrics?.parent;
      if (raw.metrics || raw.distance !== undefined || predecessor !== undefined) {
        const prev = cellMetrics.get(key) ?? {};
        cellMetrics.set(key, {
          ...prev,
          ...raw.metrics,
          ...(raw.distance !== undefined ? { distance: raw.distance } : {}),
          ...(predecessor !== undefined ? { parent: predecessor } : {}),
        });
      }

      switch (type) {
        case ExecutionEventType.NODE_DISCOVERED: {
          frontierKeys.add(key);
          const nextState: CellVisualState =
            raw.frontierSide === 'backward' ? 'frontier-reverse' : 'frontier';
          states.set(key, nextState);
          break;
        }
        case ExecutionEventType.NODE_SELECTED: {
          activeNode = raw.node;
          frontierKeys.delete(key);
          states.set(key, 'current');
          break;
        }
        case ExecutionEventType.NODE_VISITED: {
          frontierKeys.delete(key);
          const nextState: CellVisualState =
            raw.frontierSide === 'backward' ? 'visited-reverse' : 'visited';
          states.set(key, nextState);
          break;
        }
        case ExecutionEventType.BACKTRACKED: {
          states.set(key, 'backtracked');
          break;
        }
        case ExecutionEventType.DISTANCE_UPDATED:
        case ExecutionEventType.PREDECESSOR_UPDATED: {
          if (!states.has(key)) {
            states.set(key, 'frontier');
            frontierKeys.add(key);
          }
          break;
        }
        case ExecutionEventType.MEETING_POINT_FOUND: {
          states.set(key, 'meeting-point');
          activeNode = raw.node;
          break;
        }
        case ExecutionEventType.PATH_FOUND: {
          states.set(key, 'path');
          break;
        }
        case ExecutionEventType.NO_PATH_FOUND: {
          states.set(endKey, 'unreachable');
          break;
        }
        default:
          break;
      }
    } else if (type === ExecutionEventType.NO_PATH_FOUND) {
      states.set(endKey, 'unreachable');
    }

    if (type === ExecutionEventType.PATH_FOUND && Array.isArray(raw.frontierSnapshot)) {
      for (const pt of raw.frontierSnapshot) {
        states.set(coordKey(pt), 'path');
      }
    }
  }

  // Start and End endpoints keep distinct visual markers unless unreachable
  states.set(startKey, 'start');
  if (states.get(endKey) !== 'unreachable') {
    states.set(endKey, 'end');
  }

  return {
    states,
    cellMetrics,
    activeNode,
    frontierKeys,
  };
}
