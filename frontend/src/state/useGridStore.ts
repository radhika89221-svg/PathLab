import { create } from 'zustand';
import type { GridCoordinate, GridDimensions, MovementRules } from '../types/grid';
import { coordKey, coordsEqual } from '../utils/gridMath';
import { generateMazeLayout, generateRandomObstacles } from '../utils/mazeGenerators';

interface GridState {
  dimensions: GridDimensions;
  start: GridCoordinate;
  end: GridCoordinate;
  walls: Set<string>;
  weights: Map<string, number>;
  movementRules: MovementRules;
  inspectedCell: GridCoordinate | null;

  setDimensions: (rows: number, cols: number) => void;
  setStart: (coord: GridCoordinate) => void;
  setEnd: (coord: GridCoordinate) => void;
  toggleWall: (coord: GridCoordinate, forceState?: boolean) => void;
  setCellWeight: (coord: GridCoordinate, weight: number) => void;
  eraseCell: (coord: GridCoordinate) => void;
  clearObstaclesAndWeights: () => void;
  applyMaze: () => void;
  applyRandomObstacles: () => void;
  loadPresetLayout: (preset: 'weighted-detour' | 'u-trap' | 'open-field') => void;
  setMovementRule: <K extends keyof MovementRules>(key: K, value: MovementRules[K]) => void;
  setInspectedCell: (coord: GridCoordinate | null) => void;
}

const DEFAULT_ROWS = 15;
const DEFAULT_COLS = 25;

function createInitialWalls(): Set<string> {
  const initial = new Set<string>();
  for (let r = 3; r <= 11; r++) {
    initial.add(`${r},12`);
  }
  initial.delete('7,12');
  return initial;
}

function createInitialWeights(): Map<string, number> {
  const m = new Map<string, number>();
  for (let r = 5; r <= 9; r++) {
    m.set(`${r},12`, 5);
  }
  return m;
}

export const useGridStore = create<GridState>((set, get) => ({
  dimensions: { rows: DEFAULT_ROWS, cols: DEFAULT_COLS },
  start: { row: 7, col: 4 },
  end: { row: 7, col: 20 },
  walls: createInitialWalls(),
  weights: createInitialWeights(),
  movementRules: {
    allowDiagonal: false,
    preventCornerCutting: true,
    useWeights: true,
  },
  inspectedCell: null,

  setDimensions: (rows, cols) =>
    set((state) => {
      const safeRows = Math.max(7, Math.min(30, rows));
      const safeCols = Math.max(9, Math.min(40, cols));
      const start = {
        row: Math.min(state.start.row, safeRows - 1),
        col: Math.min(state.start.col, safeCols - 1),
      };
      let end = {
        row: Math.min(state.end.row, safeRows - 1),
        col: Math.min(state.end.col, safeCols - 1),
      };
      if (coordsEqual(start, end)) {
        end = { row: safeRows - 1, col: safeCols - 1 };
      }

      const walls = new Set<string>();
      for (const k of state.walls) {
        const [r, c] = k.split(',').map(Number);
        if (r < safeRows && c < safeCols && !coordsEqual({ row: r, col: c }, start) && !coordsEqual({ row: r, col: c }, end)) {
          walls.add(k);
        }
      }

      const weights = new Map<string, number>();
      for (const [k, w] of state.weights.entries()) {
        const [r, c] = k.split(',').map(Number);
        if (r < safeRows && c < safeCols && !walls.has(k)) {
          weights.set(k, w);
        }
      }

      return {
        dimensions: { rows: safeRows, cols: safeCols },
        start,
        end,
        walls,
        weights,
        inspectedCell: null,
      };
    }),

  setStart: (coord) =>
    set((state) => {
      if (coordsEqual(coord, state.end)) return state;
      const key = coordKey(coord);
      const walls = new Set(state.walls);
      walls.delete(key);
      const weights = new Map(state.weights);
      weights.delete(key);
      return { start: coord, walls, weights };
    }),

  setEnd: (coord) =>
    set((state) => {
      if (coordsEqual(coord, state.start)) return state;
      const key = coordKey(coord);
      const walls = new Set(state.walls);
      walls.delete(key);
      const weights = new Map(state.weights);
      weights.delete(key);
      return { end: coord, walls, weights };
    }),

  toggleWall: (coord, forceState) =>
    set((state) => {
      if (coordsEqual(coord, state.start) || coordsEqual(coord, state.end)) return state;
      const key = coordKey(coord);
      const walls = new Set(state.walls);
      const weights = new Map(state.weights);
      const shouldBeWall = forceState !== undefined ? forceState : !walls.has(key);
      if (shouldBeWall) {
        walls.add(key);
        weights.delete(key);
      } else {
        walls.delete(key);
      }
      return { walls, weights };
    }),

  setCellWeight: (coord, weight) =>
    set((state) => {
      if (coordsEqual(coord, state.start) || coordsEqual(coord, state.end)) return state;
      const key = coordKey(coord);
      const walls = new Set(state.walls);
      walls.delete(key);
      const weights = new Map(state.weights);
      if (weight <= 1) weights.delete(key);
      else weights.set(key, weight);
      return { walls, weights };
    }),

  eraseCell: (coord) =>
    set((state) => {
      const key = coordKey(coord);
      const walls = new Set(state.walls);
      const weights = new Map(state.weights);
      walls.delete(key);
      weights.delete(key);
      return { walls, weights };
    }),

  clearObstaclesAndWeights: () => set({ walls: new Set(), weights: new Map(), inspectedCell: null }),

  applyMaze: () => {
    const { dimensions, start, end } = get();
    const layout = generateMazeLayout(dimensions.rows, dimensions.cols, start, end);
    set({
      walls: new Set(layout.walls.map(coordKey)),
      weights: new Map(),
      inspectedCell: null,
    });
  },

  applyRandomObstacles: () => {
    const { dimensions, start, end, movementRules } = get();
    const layout = generateRandomObstacles(
      dimensions.rows,
      dimensions.cols,
      start,
      end,
      0.24,
      movementRules.useWeights,
    );
    const weightMap = new Map<string, number>();
    for (const w of layout.weights) weightMap.set(coordKey(w), w.weight);
    set({
      walls: new Set(layout.walls.map(coordKey)),
      weights: weightMap,
      inspectedCell: null,
    });
  },

  loadPresetLayout: (preset) => {
    const rows = 15;
    const cols = 25;
    const start = { row: 7, col: 4 };
    const end = { row: 7, col: 20 };
    const walls = new Set<string>();
    const weights = new Map<string, number>();

    if (preset === 'weighted-detour') {
      for (let r = 4; r <= 10; r++) {
        for (let c = 10; c <= 14; c++) {
          weights.set(`${r},${c}`, 10);
        }
      }
      walls.add('2,12');
      walls.add('3,12');
      walls.add('11,12');
      walls.add('12,12');
    } else if (preset === 'u-trap') {
      for (let r = 3; r <= 11; r++) {
        walls.add(`${r},14`);
      }
      for (let c = 9; c <= 14; c++) {
        walls.add(`3,${c}`);
        walls.add(`11,${c}`);
      }
    }

    set({
      dimensions: { rows, cols },
      start,
      end,
      walls,
      weights,
      inspectedCell: null,
    });
  },

  setMovementRule: (key, value) =>
    set((state) => ({
      movementRules: {
        ...state.movementRules,
        [key]: value,
      },
    })),

  setInspectedCell: (inspectedCell) => set({ inspectedCell }),
}));
