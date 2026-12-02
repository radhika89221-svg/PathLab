import type { GridCoordinate, MovementRules } from '../types/grid';

export function coordKey(c: GridCoordinate): string {
  return `${c.row},${c.col}`;
}

export function parseCoordKey(key: string): GridCoordinate {
  const [r, c] = key.split(',').map(Number);
  return { row: r, col: c };
}

export function coordsEqual(a: GridCoordinate, b: GridCoordinate): boolean {
  return a.row === b.row && a.col === b.col;
}

export function heuristicDistance(
  a: GridCoordinate,
  b: GridCoordinate,
  allowDiagonal: boolean,
): number {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  if (!allowDiagonal) {
    return dr + dc; // Manhattan distance
  }
  // Octile distance (admissible for 8-direction grids with diagonal cost sqrt(2))
  const minD = Math.min(dr, dc);
  const maxD = Math.max(dr, dc);
  return Number((minD * Math.SQRT2 + (maxD - minD)).toFixed(2));
}

export interface NeighborStep {
  coord: GridCoordinate;
  isDiagonal: boolean;
}

const ORTHO_DELTAS: ReadonlyArray<[number, number]> = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

const DIAG_DELTAS: ReadonlyArray<[number, number]> = [
  [-1, 1],
  [1, 1],
  [1, -1],
  [-1, -1],
];

export function getValidNeighbors(
  node: GridCoordinate,
  rows: number,
  cols: number,
  wallSet: Set<string>,
  rules: MovementRules,
): NeighborStep[] {
  const results: NeighborStep[] = [];

  for (const [dr, dc] of ORTHO_DELTAS) {
    const nr = node.row + dr;
    const nc = node.col + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
      if (!wallSet.has(`${nr},${nc}`)) {
        results.push({ coord: { row: nr, col: nc }, isDiagonal: false });
      }
    }
  }

  if (rules.allowDiagonal) {
    for (const [dr, dc] of DIAG_DELTAS) {
      const nr = node.row + dr;
      const nc = node.col + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        if (wallSet.has(`${nr},${nc}`)) continue;

        if (rules.preventCornerCutting) {
          const adj1Wall = wallSet.has(`${node.row + dr},${node.col}`);
          const adj2Wall = wallSet.has(`${node.row},${node.col + dc}`);
          if (adj1Wall || adj2Wall) continue;
        }

        results.push({ coord: { row: nr, col: nc }, isDiagonal: true });
      }
    }
  }

  return results;
}
