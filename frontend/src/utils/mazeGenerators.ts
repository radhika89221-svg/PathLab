import type { GridCoordinate } from '../types/grid';
import { coordKey, coordsEqual } from './gridMath';

export interface GeneratedGridLayout {
  walls: GridCoordinate[];
  weights: Array<GridCoordinate & { weight: number }>;
}

/**
 * Deterministic-friendly recursive backtracker maze generator.
 * Carves 1-cell corridors on odd coordinates and ensures Start/End remain open.
 */
export function generateMazeLayout(
  rows: number,
  cols: number,
  start: GridCoordinate,
  end: GridCoordinate,
  rng: () => number = Math.random,
): GeneratedGridLayout {
  const wallMap = new Map<string, GridCoordinate>();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      wallMap.set(`${r},${c}`, { row: r, col: c });
    }
  }

  const carve = (coord: GridCoordinate) => {
    wallMap.delete(coordKey(coord));
  };

  const visited = new Set<string>();
  const origin: GridCoordinate = {
    row: start.row % 2 === 1 ? start.row : Math.min(rows - 1, start.row + 1),
    col: start.col % 2 === 1 ? start.col : Math.min(cols - 1, start.col + 1),
  };

  const stack: GridCoordinate[] = [origin];
  visited.add(coordKey(origin));
  carve(origin);

  const dirs: ReadonlyArray<[number, number]> = [
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
  ];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const candidates: Array<{ next: GridCoordinate; mid: GridCoordinate }> = [];

    for (const [dr, dc] of dirs) {
      const nr = current.row + dr;
      const nc = current.col + dc;
      if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1) {
        const key = `${nr},${nc}`;
        if (!visited.has(key)) {
          candidates.push({
            next: { row: nr, col: nc },
            mid: { row: current.row + dr / 2, col: current.col + dc / 2 },
          });
        }
      }
    }

    if (candidates.length === 0) {
      stack.pop();
    } else {
      const pick = candidates[Math.floor(rng() * candidates.length)];
      visited.add(coordKey(pick.next));
      carve(pick.mid);
      carve(pick.next);
      stack.push(pick.next);
    }
  }

  // Ensure Start, End, and one immediate neighbor of each are carved so the maze connects cleanly
  const openEndpoints = (pt: GridCoordinate) => {
    carve(pt);
    const ortho: Array<[number, number]> = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of ortho) {
      const nr = pt.row + dr;
      const nc = pt.col + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        carve({ row: nr, col: nc });
        break;
      }
    }
  };

  openEndpoints(start);
  openEndpoints(end);

  return {
    walls: Array.from(wallMap.values()),
    weights: [],
  };
}

/**
 * Generates random obstacles and optional weighted terrain patches.
 */
export function generateRandomObstacles(
  rows: number,
  cols: number,
  start: GridCoordinate,
  end: GridCoordinate,
  wallDensity = 0.24,
  includeWeights = true,
  rng: () => number = Math.random,
): GeneratedGridLayout {
  const walls: GridCoordinate[] = [];
  const weights: Array<GridCoordinate & { weight: number }> = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const coord = { row: r, col: c };
      if (coordsEqual(coord, start) || coordsEqual(coord, end)) continue;

      const roll = rng();
      if (roll < wallDensity) {
        walls.push(coord);
      } else if (includeWeights && roll < wallDensity + 0.16) {
        const w = rng() < 0.5 ? 2 : rng() < 0.8 ? 5 : 10;
        weights.push({ row: r, col: c, weight: w });
      }
    }
  }

  return { walls, weights };
}
