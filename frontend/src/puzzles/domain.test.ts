import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMazeLayout, generateRandomObstacles } from '../utils/mazeGenerators';
import {
  generateNQueensTrace,
  hasQueenConflict,
  createInitialWumpusBoard,
  stepWumpusKnowledgeAgent,
  WUMPUS_PRESETS,
} from '../puzzles/puzzleEngines';
import { PRACTICAL_SCENARIOS, solveScenarioGraph } from '../scenarios/scenarioEngine';

test('maze and random generators preserve start and end cells', () => {
  const start = { row: 1, col: 1 };
  const end = { row: 11, col: 17 };

  const maze = generateMazeLayout(15, 21, start, end);
  assert.equal(
    maze.walls.some((w) => w.row === start.row && w.col === start.col),
    false,
  );
  assert.equal(
    maze.walls.some((w) => w.row === end.row && w.col === end.col),
    false,
  );

  const rand = generateRandomObstacles(15, 21, start, end);
  assert.equal(
    rand.walls.some((w) => w.row === start.row && w.col === start.col),
    false,
  );
  assert.equal(
    rand.walls.some((w) => w.row === end.row && w.col === end.col),
    false,
  );
});

test('8-Queens solver produces a conflict-free 8-queen solution', () => {
  const trace = generateNQueensTrace(8);
  const last = trace[trace.length - 1];
  assert.equal(last.action, 'solved');
  assert.equal(last.queens.length, 8);

  for (let i = 0; i < last.queens.length; i++) {
    const others = last.queens.filter((_, idx) => idx !== i);
    assert.equal(hasQueenConflict(last.queens[i], others), null);
  }
});

test('Wumpus World knowledge agent navigates safely using percept inference', () => {
  const preset = WUMPUS_PRESETS[0];
  let board = createInitialWumpusBoard(preset);
  let agent = { row: preset.size - 1, col: 0 };

  let foundGold = false;
  for (let step = 1; step <= 12; step++) {
    const next = stepWumpusKnowledgeAgent(board, agent, step);
    board = next.board;
    agent = next.agent;
    assert.notEqual(next.record.outcome, 'hazard-hit');
    if (next.record.outcome === 'gold-found') {
      foundGold = true;
      break;
    }
  }
  assert.equal(foundGold, true);
});

test('Practical scenario graph solver reroutes when shortest edge is blocked', () => {
  const campus = PRACTICAL_SCENARIOS[0];
  const baseline = solveScenarioGraph(
    campus,
    campus.edges,
    campus.defaultStartId,
    campus.defaultEndId,
    'dijkstra',
  );
  assert.equal(baseline.reachable, true);
  assert.ok(baseline.pathEdgeIds.length > 0);

  const blockedEdgeId = baseline.pathEdgeIds[0];
  const modifiedEdges = campus.edges.map((e) =>
    e.id === blockedEdgeId ? { ...e, blocked: true } : e,
  );
  const rerouted = solveScenarioGraph(
    campus,
    modifiedEdges,
    campus.defaultStartId,
    campus.defaultEndId,
    'dijkstra',
  );
  assert.equal(rerouted.reachable, true);
  assert.equal(rerouted.pathEdgeIds.includes(blockedEdgeId), false);
});
