import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVisualOverlayAtStep,
  mockExecutionService,
} from './mockExecutionService';
import type { AlgorithmId } from '../types/algorithm';

const ALL_ALGORITHMS: AlgorithmId[] = [
  'bfs',
  'dfs',
  'dijkstra',
  'astar',
  'greedy',
  'bidirectional-bfs',
  'iddfs',
  'bellman-ford',
];

test('all 8 algorithms find a valid connected path on an unobstructed grid', async () => {
  for (const algorithmId of ALL_ALGORITHMS) {
    const res = await mockExecutionService.runSimulation({
      algorithmId,
      rows: 8,
      cols: 10,
      walls: [
        { row: 2, col: 4 },
        { row: 3, col: 4 },
        { row: 4, col: 4 },
      ],
      weights: [],
      start: { row: 3, col: 1 },
      end: { row: 3, col: 8 },
      movementRules: {
        allowDiagonal: false,
        preventCornerCutting: true,
        useWeights: true,
      },
    });

    assert.equal(res.source, 'mock-frontend-preview');
    assert.equal(res.pathFound, true, `${algorithmId} should find a path`);
    assert.ok(res.finalPath.length >= 8, `${algorithmId} path length should be >= 8`);
    assert.deepEqual(res.finalPath[0], { row: 3, col: 1 });
    assert.deepEqual(res.finalPath[res.finalPath.length - 1], { row: 3, col: 8 });
    assert.ok(res.events.some((e) => e.type === 'PATH_FOUND'));
  }
});

test('weighted algorithms avoid expensive 10x terrain when cheaper detour exists', async () => {
  const expensiveWallWeights = [
    { row: 2, col: 3, weight: 10 },
    { row: 1, col: 3, weight: 10 },
    { row: 3, col: 3, weight: 10 },
  ];

  for (const algorithmId of ['dijkstra', 'astar', 'bellman-ford'] as const) {
    const res = await mockExecutionService.runSimulation({
      algorithmId,
      rows: 5,
      cols: 7,
      walls: [],
      weights: expensiveWallWeights,
      start: { row: 2, col: 1 },
      end: { row: 2, col: 5 },
      movementRules: {
        allowDiagonal: false,
        preventCornerCutting: true,
        useWeights: true,
      },
    });

    assert.equal(res.pathFound, true);
    // Straight through (2,3) costs 1+10+1+1 = 13; detouring via row 0 or 4 costs 8
    assert.ok(
      res.metrics.totalCost < 12,
      `${algorithmId} should route around 10x barrier (got cost ${res.metrics.totalCost})`,
    );
  }
});

test('unreachable goal emits NO_PATH_FOUND and marks destination unreachable', async () => {
  const walls = [
    { row: 0, col: 3 },
    { row: 1, col: 3 },
    { row: 2, col: 3 },
    { row: 3, col: 3 },
    { row: 4, col: 3 },
  ];

  for (const algorithmId of ALL_ALGORITHMS) {
    const res = await mockExecutionService.runSimulation({
      algorithmId,
      rows: 5,
      cols: 6,
      walls,
      weights: [],
      start: { row: 2, col: 1 },
      end: { row: 2, col: 4 },
      movementRules: {
        allowDiagonal: false,
        preventCornerCutting: true,
        useWeights: false,
      },
    });

    assert.equal(res.pathFound, false, `${algorithmId} should report pathFound=false`);
    assert.equal(res.finalPath.length, 0);
    const overlay = buildVisualOverlayAtStep(
      res.events,
      res.events.length - 1,
      { row: 2, col: 1 },
      { row: 2, col: 4 },
    );
    assert.equal(overlay.states.get('2,4'), 'unreachable');
  }
});

test('diagonal movement respects preventCornerCutting rule', async () => {
  const walls = [
    { row: 1, col: 2 },
    { row: 2, col: 1 },
  ];

  const blockedRes = await mockExecutionService.runSimulation({
    algorithmId: 'bfs',
    rows: 4,
    cols: 4,
    walls,
    weights: [],
    start: { row: 1, col: 1 },
    end: { row: 2, col: 2 },
    movementRules: {
      allowDiagonal: true,
      preventCornerCutting: true,
      useWeights: false,
    },
  });

  // Cannot cut diagonally between (1,2) and (2,1), must go around via row 0 or col 0
  assert.equal(blockedRes.pathFound, true);
  assert.ok(blockedRes.finalPath.length > 2);
});
