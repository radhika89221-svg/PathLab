export interface GridCoordinate {
  row: number;
  col: number;
}

/**
 * Distinct visual & algorithmic states for a grid cell.
 * Exploration states and final path are strictly separated.
 */
export type CellVisualState =
  | 'unvisited'
  | 'start'
  | 'end'
  | 'wall'
  | 'frontier'
  | 'current'
  | 'visited'
  | 'backtracked'
  | 'frontier-reverse'
  | 'visited-reverse'
  | 'meeting-point'
  | 'path'
  | 'unreachable';

export interface GridCell {
  row: number;
  col: number;
  isWall: boolean;
  weight: number;
}

export interface MovementRules {
  allowDiagonal: boolean;
  preventCornerCutting: boolean;
  useWeights: boolean;
}

export interface GridDimensions {
  rows: number;
  cols: number;
}

export interface CellInspectionMetrics {
  gScore?: number;
  hScore?: number;
  fScore?: number;
  distance?: number;
  depth?: number;
  pass?: number;
  parent?: GridCoordinate | null;
}
