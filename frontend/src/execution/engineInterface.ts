import type {
  AlgorithmExecutionRequest,
  EngineConnectionStatus,
  EngineExecutionStatus,
  EngineProviderId,
  ExecutionErrorDetails,
  ExecutionEvent,
  ExecutionRequestInput,
  SimulationRunResult,
} from './types';

export interface EngineConnectionSnapshot {
  providerId: EngineProviderId;
  status: EngineConnectionStatus;
  endpoint?: string;
  reconnectAttempt: number;
  lastError: ExecutionErrorDetails | null;
}

export interface ExecutionCallbacks {
  signal?: AbortSignal;
  onEvent?: (event: ExecutionEvent) => void;
  onProgress?: (eventCount: number) => void;
  onStatusChange?: (status: EngineExecutionStatus) => void;
}

export interface ExecutionHandle {
  runId: string;
  result: Promise<SimulationRunResult>;
  cancel: () => void;
}

/**
 * Modular execution engine contract separating UI & playback from engine implementation.
 * Allows switching cleanly between MockExecutionEngine and JavaExecutionEngine.
 */
export interface IAlgorithmExecutionEngine {
  readonly id: EngineProviderId;
  /** Alias preserved for callers inspecting result/engine source identifiers. */
  readonly source: EngineProviderId;
  readonly label: string;
  readonly isMock: boolean;

  getConnectionState(): EngineConnectionSnapshot;
  subscribeConnectionState(listener: (state: EngineConnectionSnapshot) => void): () => void;

  connect?(): Promise<EngineConnectionSnapshot>;
  disconnect?(): void;

  /**
   * Normalizes and executes a single algorithm request, resolving when complete.
   */
  runSimulation(
    request: ExecutionRequestInput,
    callbacks?: ExecutionCallbacks,
  ): Promise<SimulationRunResult>;

  /**
   * Starts an execution and returns a cancellable handle supporting streaming callbacks.
   */
  startExecution(
    request: AlgorithmExecutionRequest,
    callbacks?: ExecutionCallbacks,
  ): ExecutionHandle;

  /**
   * Runs multiple independent algorithm executions against shared or distinct grid configs
   * (used by Algorithm Arena comparison).
   */
  executeBatch(
    requests: AlgorithmExecutionRequest[],
    callbacks?: { signal?: AbortSignal },
  ): Promise<SimulationRunResult[]>;

  cancelExecution(runId?: string): Promise<void> | void;
}

/**
 * Backward-compatible alias for earlier stage interfaces.
 */
export type ISimulationEngine = IAlgorithmExecutionEngine;
