import type { AlgorithmId } from '../types/algorithm';
import type { GridCoordinate, GridDimensions, MovementRules } from '../types/grid';
import { parseCoordKey } from '../utils/gridMath';
import type {
  AlgorithmExecutionConfig,
  AlgorithmExecutionRequest,
  ExecutionRequestInput,
  WeightedCell,
} from './types';

export function isAlgorithmExecutionRequest(
  input: ExecutionRequestInput,
): input is AlgorithmExecutionRequest {
  return 'grid' in input;
}

export function normalizeExecutionRequest(
  input: ExecutionRequestInput,
): AlgorithmExecutionRequest {
  if (isAlgorithmExecutionRequest(input)) {
    return input;
  }

  return {
    algorithmId: input.algorithmId,
    grid: {
      rows: input.rows,
      cols: input.cols,
      start: input.start,
      goal: input.end,
      walls: input.walls,
      weights: input.weights,
      movementRules: {
        allowDiagonal: input.movementRules.allowDiagonal,
        preventCornerCutting: input.movementRules.preventCornerCutting,
        useWeights: input.movementRules.useWeights,
      },
    },
    algorithmConfig: input.algorithmConfig,
  };
}

export interface CreateExecutionRequestParams {
  algorithmId: AlgorithmId;
  dimensions: GridDimensions;
  start: GridCoordinate;
  end: GridCoordinate;
  walls: Set<string> | GridCoordinate[];
  weights: Map<string, number> | WeightedCell[];
  movementRules: MovementRules;
  algorithmConfig?: AlgorithmExecutionConfig;
  requestId?: string;
}

export function createExecutionRequest(
  params: CreateExecutionRequestParams,
): AlgorithmExecutionRequest {
  const wallCoords = Array.isArray(params.walls)
    ? params.walls
    : Array.from(params.walls).map(parseCoordKey);

  const weightEntries: WeightedCell[] = Array.isArray(params.weights)
    ? params.weights
    : Array.from(params.weights.entries()).map(([key, weight]) => ({
        ...parseCoordKey(key),
        weight,
      }));

  return {
    requestId: params.requestId,
    algorithmId: params.algorithmId,
    grid: {
      rows: params.dimensions.rows,
      cols: params.dimensions.cols,
      start: params.start,
      goal: params.end,
      walls: wallCoords,
      weights: weightEntries,
      movementRules: {
        allowDiagonal: params.movementRules.allowDiagonal,
        preventCornerCutting: params.movementRules.preventCornerCutting,
        useWeights: params.movementRules.useWeights,
      },
    },
    algorithmConfig: params.algorithmConfig,
  };
}
