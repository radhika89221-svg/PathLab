import { create } from 'zustand';
import type { EngineConnectionSnapshot } from '../execution/engineInterface';
import { getExecutionEngine } from '../execution/engineRegistry';
import {
  buildVisualOverlayAtStep,
  createEmptyVisualOverlay,
  getEventHistorySlice,
  normalizeExecutionEvent,
} from '../execution/eventProcessor';
import {
  EngineProviderId,
  type ExecutionErrorDetails,
  type ExecutionEvent,
  type GridVisualOverlay,
  type SimulationRunResult,
  type SimulationStatus,
} from '../execution/types';
import type { GridCoordinate } from '../types/grid';

interface ExecutionState {
  activeEngineId: EngineProviderId;
  connectionState: EngineConnectionSnapshot;
  status: SimulationStatus;
  activeRunId: string | null;
  runResult: SimulationRunResult | null;
  eventHistory: ExecutionEvent[];
  currentStepIndex: number;
  overlay: GridVisualOverlay;
  errorMessage: string | null;
  errorDetails: ExecutionErrorDetails | null;

  setEngineProvider: (providerId: EngineProviderId) => void;
  setConnectionState: (connectionState: EngineConnectionSnapshot) => void;
  beginExecution: (runId: string) => void;
  appendStreamedEvent: (
    event: ExecutionEvent,
    start: GridCoordinate,
    end: GridCoordinate,
  ) => void;
  setRunResult: (
    result: SimulationRunResult,
    start: GridCoordinate,
    end: GridCoordinate,
    startAtEnd?: boolean,
  ) => void;
  setStepIndex: (stepIndex: number, start: GridCoordinate, end: GridCoordinate) => void;
  setStatus: (status: SimulationStatus) => void;
  setError: (message: string | null, details?: ExecutionErrorDetails | null) => void;
  resetExecution: () => void;
}

const EMPTY_OVERLAY: GridVisualOverlay = createEmptyVisualOverlay();

export const useExecutionStore = create<ExecutionState>((set, get) => ({
  activeEngineId: EngineProviderId.MOCK,
  connectionState: getExecutionEngine(EngineProviderId.MOCK).getConnectionState(),
  status: 'idle',
  activeRunId: null,
  runResult: null,
  eventHistory: [],
  currentStepIndex: -1,
  overlay: EMPTY_OVERLAY,
  errorMessage: null,
  errorDetails: null,

  setEngineProvider: (providerId) => {
    const currentEngine = getExecutionEngine(get().activeEngineId);
    void currentEngine.cancelExecution();
    const nextEngine = getExecutionEngine(providerId);
    set({
      activeEngineId: providerId,
      connectionState: nextEngine.getConnectionState(),
      status: 'idle',
      activeRunId: null,
      runResult: null,
      eventHistory: [],
      currentStepIndex: -1,
      overlay: EMPTY_OVERLAY,
      errorMessage: null,
      errorDetails: null,
    });
  },

  setConnectionState: (connectionState) => set({ connectionState }),

  beginExecution: (runId) =>
    set({
      activeRunId: runId,
      status: 'ready',
      eventHistory: [],
      currentStepIndex: -1,
      overlay: EMPTY_OVERLAY,
      errorMessage: null,
      errorDetails: null,
    }),

  appendStreamedEvent: (rawEvent, start, end) => {
    const event = normalizeExecutionEvent(rawEvent);
    const prevHistory = get().eventHistory;
    const nextHistory = [...prevHistory, event];
    const nextIdx = nextHistory.length - 1;
    const overlay = buildVisualOverlayAtStep(nextHistory, nextIdx, start, end);
    set({
      eventHistory: nextHistory,
      currentStepIndex: nextIdx,
      overlay,
    });
  },

  setRunResult: (result, start, end, startAtEnd = false) => {
    const normalizedEvents = result.events.map(normalizeExecutionEvent);
    const normalizedResult: SimulationRunResult = {
      ...result,
      events: normalizedEvents,
    };
    const initialStep = startAtEnd
      ? Math.max(0, normalizedEvents.length - 1)
      : normalizedEvents.length > 0
        ? 0
        : -1;
    const overlay =
      initialStep >= 0
        ? buildVisualOverlayAtStep(normalizedEvents, initialStep, start, end)
        : EMPTY_OVERLAY;

    const status: SimulationStatus = startAtEnd
      ? normalizedResult.pathFound
        ? 'completed'
        : 'no-path'
      : 'ready';

    set({
      activeRunId: normalizedResult.runId,
      runResult: normalizedResult,
      eventHistory: getEventHistorySlice(normalizedEvents, initialStep),
      currentStepIndex: initialStep,
      overlay,
      status,
      errorMessage: normalizedResult.error?.message ?? null,
      errorDetails: normalizedResult.error ?? null,
    });
  },

  setStepIndex: (stepIndex, start, end) => {
    const { runResult } = get();
    if (!runResult || runResult.events.length === 0) return;

    const clamped = Math.max(0, Math.min(runResult.events.length - 1, stepIndex));
    const overlay = buildVisualOverlayAtStep(runResult.events, clamped, start, end);
    const isAtEnd = clamped >= runResult.events.length - 1;

    set((state) => ({
      currentStepIndex: clamped,
      eventHistory: getEventHistorySlice(runResult.events, clamped),
      overlay,
      status: isAtEnd
        ? runResult.pathFound
          ? 'completed'
          : 'no-path'
        : state.status === 'playing'
          ? 'playing'
          : 'paused',
    }));
  },

  setStatus: (status) => set({ status }),
  setError: (errorMessage, details = null) =>
    set({
      errorMessage,
      errorDetails: details,
      status: errorMessage ? 'error' : 'idle',
    }),

  resetExecution: () =>
    set({
      status: 'idle',
      activeRunId: null,
      runResult: null,
      eventHistory: [],
      currentStepIndex: -1,
      overlay: EMPTY_OVERLAY,
      errorMessage: null,
      errorDetails: null,
    }),
}));
