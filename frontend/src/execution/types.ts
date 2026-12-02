import type { AlgorithmId } from '../types/algorithm';
import type {
  CellInspectionMetrics,
  CellVisualState,
  GridCoordinate,
  MovementRules,
} from '../types/grid';

export enum EngineProviderId {
  MOCK = 'mock-frontend-preview',
  JAVA = 'java-engine',
}

export type EngineSource = `${EngineProviderId}`;

export enum ExecutionEventType {
  EXECUTION_STARTED = 'EXECUTION_STARTED',
  NODE_DISCOVERED = 'NODE_DISCOVERED',
  NODE_VISITED = 'NODE_VISITED',
  NODE_SELECTED = 'NODE_SELECTED',
  DISTANCE_UPDATED = 'DISTANCE_UPDATED',
  PREDECESSOR_UPDATED = 'PREDECESSOR_UPDATED',
  FRONTIER_UPDATED = 'FRONTIER_UPDATED',
  BACKTRACKED = 'BACKTRACKED',
  DEPTH_ITERATION_STARTED = 'DEPTH_ITERATION_STARTED',
  RELAXATION_PASS_STARTED = 'RELAXATION_PASS_STARTED',
  NEGATIVE_CYCLE_DETECTED = 'NEGATIVE_CYCLE_DETECTED',
  MEETING_POINT_FOUND = 'MEETING_POINT_FOUND',
  PATH_FOUND = 'PATH_FOUND',
  NO_PATH_FOUND = 'NO_PATH_FOUND',
  EXECUTION_COMPLETED = 'EXECUTION_COMPLETED',
  EXECUTION_ERROR = 'EXECUTION_ERROR',
}

/**
 * Legacy Stage 1 event identifiers retained as normalization aliases so
 * older fixtures or payloads remain compatible during migration.
 */
export type LegacyExecutionEventType = 'SIMULATION_STARTED' | 'ALGORITHM_COMPLETED';

export type AnyExecutionEventType =
  | ExecutionEventType
  | `${ExecutionEventType}`
  | LegacyExecutionEventType;

export enum EngineExecutionStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  NO_PATH = 'no-path',
  CANCELLED = 'cancelled',
  ERROR = 'error',
}

export enum EngineConnectionStatus {
  NOT_APPLICABLE = 'not-applicable',
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  ERROR = 'error',
}

export enum ExecutionErrorCode {
  ENGINE_UNAVAILABLE = 'ENGINE_UNAVAILABLE',
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  EXECUTION_CANCELLED = 'EXECUTION_CANCELLED',
  INVALID_CONFIGURATION = 'INVALID_CONFIGURATION',
  TIMEOUT = 'TIMEOUT',
  PROTOCOL_ERROR = 'PROTOCOL_ERROR',
  ENGINE_RUNTIME_ERROR = 'ENGINE_RUNTIME_ERROR',
}

export interface ExecutionErrorDetails {
  code: ExecutionErrorCode;
  message: string;
  recoverable: boolean;
  details?: string;
}

export interface WeightedCell extends GridCoordinate {
  weight: number;
}

export interface GridMovementConfig extends MovementRules {
  allowDiagonal: boolean;
  preventCornerCutting: boolean;
  useWeights: boolean;
}

export interface GridConfiguration {
  rows: number;
  cols: number;
  start: GridCoordinate;
  goal: GridCoordinate;
  walls: GridCoordinate[];
  weights: WeightedCell[];
  movementRules: GridMovementConfig;
}

export interface AlgorithmExecutionConfig {
  heuristic?: 'manhattan' | 'octile' | 'euclidean';
  maxDepth?: number;
  allowNegativeWeights?: boolean;
  stepGranularity?: 'node' | 'detailed';
}

export interface AlgorithmExecutionRequest {
  requestId?: string;
  algorithmId: AlgorithmId;
  grid: GridConfiguration;
  algorithmConfig?: AlgorithmExecutionConfig;
}

/**
 * Flat request shape kept for backward compatibility with existing tests/callers.
 */
export interface SimulationRequest {
  algorithmId: AlgorithmId;
  rows: number;
  cols: number;
  walls: GridCoordinate[];
  weights: WeightedCell[];
  start: GridCoordinate;
  end: GridCoordinate;
  movementRules: MovementRules;
  algorithmConfig?: AlgorithmExecutionConfig;
}

export type ExecutionRequestInput = AlgorithmExecutionRequest | SimulationRequest;

export interface ExecutionEvent {
  stepIndex: number;
  type: AnyExecutionEventType;
  timestampMs?: number;
  node?: GridCoordinate;
  relatedNode?: GridCoordinate;
  predecessor?: GridCoordinate;
  distance?: number;
  frontierSide?: 'forward' | 'backward';
  metrics?: CellInspectionMetrics;
  frontierSnapshot?: GridCoordinate[];
  pseudocodeLine?: number;
  message: string;
  metadata?: Record<string, string | number | boolean>;
  error?: ExecutionErrorDetails;
}

/**
 * UI playback lifecycle status for interactive visualization controls.
 */
export type SimulationStatus =
  | 'idle'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'completed'
  | 'no-path'
  | 'error';

export interface SimulationMetrics {
  nodesExplored: number;
  frontierPeakSize: number;
  pathLength: number;
  totalCost: number;
  /** Null when the active engine does not report a reliable execution timing. */
  executionTimeMs: number | null;
  totalSteps: number;
  memoryEstimateLabel: string;
}

export interface SimulationRunResult {
  runId: string;
  source: EngineSource;
  algorithmId: AlgorithmId;
  status: EngineExecutionStatus;
  events: ExecutionEvent[];
  finalPath: GridCoordinate[];
  metrics: SimulationMetrics;
  pathFound: boolean;
  warnings?: string[];
  error?: ExecutionErrorDetails;
}

export interface GridVisualOverlay {
  states: Map<string, CellVisualState>;
  cellMetrics: Map<string, CellInspectionMetrics>;
  activeNode: GridCoordinate | null;
  frontierKeys: Set<string>;
}
