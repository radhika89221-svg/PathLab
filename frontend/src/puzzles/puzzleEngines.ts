import type {
  QueenPosition,
  QueenStepEvent,
  WumpusCellKnowledge,
  WumpusPercepts,
  WumpusStepRecord,
} from '../types/puzzle';

export function hasQueenConflict(
  candidate: QueenPosition,
  placed: QueenPosition[],
): QueenPosition | null {
  for (const q of placed) {
    if (q.row === candidate.row || q.col === candidate.col) {
      return q;
    }
    if (Math.abs(q.row - candidate.row) === Math.abs(q.col - candidate.col)) {
      return q;
    }
  }
  return null;
}

/**
 * Generates an authentic backtracking execution trace for N-Queens (default 8-Queens).
 * Stops at the first valid complete solution so the step trace stays snappy and inspectable.
 */
export function generateNQueensTrace(boardSize = 8): QueenStepEvent[] {
  const events: QueenStepEvent[] = [];
  const queens: QueenPosition[] = [];
  let step = 0;

  const solveRow = (row: number): boolean => {
    if (row === boardSize) {
      events.push({
        step: step++,
        action: 'solved',
        row: boardSize - 1,
        col: queens[queens.length - 1]?.col ?? 0,
        queens: [...queens],
        note: `Solved ${boardSize}-Queens! All ${boardSize} queens placed with zero row, column, or diagonal conflicts.`,
      });
      return true;
    }

    for (let col = 0; col < boardSize; col++) {
      const candidate = { row, col };
      const conflict = hasQueenConflict(candidate, queens);

      if (conflict) {
        events.push({
          step: step++,
          action: 'conflict',
          row,
          col,
          conflictWith: conflict,
          queens: [...queens],
          note: `Conflict at (${row}, ${col}) with queen at (${conflict.row}, ${conflict.col}).`,
        });
        continue;
      }

      queens.push(candidate);
      events.push({
        step: step++,
        action: 'place',
        row,
        col,
        queens: [...queens],
        note: `Placed queen #${row + 1} safely at (${row}, ${col}).`,
      });

      if (solveRow(row + 1)) {
        return true;
      }

      queens.pop();
      events.push({
        step: step++,
        action: 'backtrack',
        row,
        col,
        queens: [...queens],
        note: `Dead end below row ${row}; removed queen from (${row}, ${col}) and backtracked.`,
      });
    }

    return false;
  };

  solveRow(0);
  return events;
}

export interface WumpusWorldPreset {
  id: string;
  name: string;
  size: number;
  pits: Array<{ row: number; col: number }>;
  wumpus: { row: number; col: number };
  gold: { row: number; col: number };
}

export const WUMPUS_PRESETS: WumpusWorldPreset[] = [
  {
    id: 'classic',
    name: 'Classic 4×4 Cave',
    size: 4,
    pits: [
      { row: 3, col: 2 },
      { row: 1, col: 2 },
      { row: 0, col: 3 },
    ],
    wumpus: { row: 1, col: 0 },
    gold: { row: 1, col: 1 },
  },
  {
    id: 'deep-treasure',
    name: 'Deep Treasure Corridor',
    size: 4,
    pits: [
      { row: 2, col: 2 },
      { row: 0, col: 1 },
    ],
    wumpus: { row: 3, col: 2 },
    gold: { row: 0, col: 3 },
  },
];

export function computePerceptsForCell(
  row: number,
  col: number,
  preset: WumpusWorldPreset,
): WumpusPercepts {
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  let breeze = false;
  let stench = false;

  for (const [dr, dc] of dirs) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr < 0 || nr >= preset.size || nc < 0 || nc >= preset.size) continue;
    if (preset.pits.some((p) => p.row === nr && p.col === nc)) breeze = true;
    if (preset.wumpus.row === nr && preset.wumpus.col === nc) stench = true;
  }

  const glitter = preset.gold.row === row && preset.gold.col === col;
  return { breeze, stench, glitter };
}

export function createInitialWumpusBoard(preset: WumpusWorldPreset): WumpusCellKnowledge[][] {
  const board: WumpusCellKnowledge[][] = [];
  for (let r = 0; r < preset.size; r++) {
    const rowArr: WumpusCellKnowledge[] = [];
    for (let c = 0; c < preset.size; c++) {
      const hasPit = preset.pits.some((p) => p.row === r && p.col === c);
      const hasWumpus = preset.wumpus.row === r && preset.wumpus.col === c;
      const hasGold = preset.gold.row === r && preset.gold.col === c;
      const isStart = r === preset.size - 1 && c === 0;
      rowArr.push({
        row: r,
        col: c,
        visited: isStart,
        safety: isStart ? 'safe' : 'uncertain',
        percepts: computePerceptsForCell(r, c, preset),
        hasPit,
        hasWumpus,
        hasGold,
      });
    }
    board.push(rowArr);
  }
  return updateKnowledgeInference(board);
}

/**
 * Applies sound propositional inference over visited cells:
 * - A cell is provably pit-free if at least one visited orthogonal neighbor has no breeze.
 * - A cell is provably wumpus-free if at least one visited orthogonal neighbor has no stench.
 * - Any cell that is both pit-free and wumpus-free is provably SAFE.
 */
export function updateKnowledgeInference(board: WumpusCellKnowledge[][]): WumpusCellKnowledge[][] {
  const size = board.length;
  const next = board.map((r) => r.map((cell) => ({ ...cell })));
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = next[r][c];
      if (cell.visited) {
        cell.safety = cell.hasPit || cell.hasWumpus ? 'unsafe' : 'safe';
        continue;
      }

      let noPitProven = false;
      let noWumpusProven = false;

      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const nb = next[nr][nc];
        if (!nb.visited) continue;
        if (!nb.percepts.breeze) noPitProven = true;
        if (!nb.percepts.stench) noWumpusProven = true;
      }

      if (noPitProven && noWumpusProven) {
        cell.safety = 'safe';
      }
    }
  }

  return next;
}

export function stepWumpusKnowledgeAgent(
  board: WumpusCellKnowledge[][],
  currentAgent: { row: number; col: number },
  stepNum: number,
): {
  board: WumpusCellKnowledge[][];
  agent: { row: number; col: number };
  record: WumpusStepRecord;
} {
  const size = board.length;
  const currCell = board[currentAgent.row][currentAgent.col];

  if (currCell.hasGold) {
    return {
      board,
      agent: currentAgent,
      record: {
        step: stepNum,
        agent: currentAgent,
        percepts: currCell.percepts,
        outcome: 'gold-found',
        note: `Glitter detected at (${currentAgent.row}, ${currentAgent.col}) — agent grabbed the gold!`,
      },
    };
  }

  // BFS across known safe cells to find the nearest unvisited safe cell
  const visitedBfs = new Set<string>([`${currentAgent.row},${currentAgent.col}`]);
  const parent = new Map<string, { row: number; col: number }>();
  const queue: Array<{ row: number; col: number }> = [currentAgent];
  let targetSafe: { row: number; col: number } | null = null;
  const dirs = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ];

  while (queue.length > 0) {
    const pos = queue.shift()!;
    const cell = board[pos.row][pos.col];
    if (!cell.visited && cell.safety === 'safe') {
      targetSafe = pos;
      break;
    }

    for (const [dr, dc] of dirs) {
      const nr = pos.row + dr;
      const nc = pos.col + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const key = `${nr},${nc}`;
      if (visitedBfs.has(key)) continue;
      const nb = board[nr][nc];
      if (nb.safety === 'safe') {
        visitedBfs.add(key);
        parent.set(key, pos);
        queue.push({ row: nr, col: nc });
      }
    }
  }

  if (!targetSafe) {
    return {
      board,
      agent: currentAgent,
      record: {
        step: stepNum,
        agent: currentAgent,
        percepts: currCell.percepts,
        outcome: 'stuck',
        note: 'No provably safe unvisited cells remain. Agent halts rather than guessing blindly.',
      },
    };
  }

  // Move one step toward targetSafe
  let stepTarget = targetSafe;
  while (true) {
    const p = parent.get(`${stepTarget.row},${stepTarget.col}`);
    if (!p || (p.row === currentAgent.row && p.col === currentAgent.col)) break;
    stepTarget = p;
  }

  const nextBoard = board.map((r) => r.map((c) => ({ ...c })));
  nextBoard[stepTarget.row][stepTarget.col].visited = true;
  const inferred = updateKnowledgeInference(nextBoard);
  const landed = inferred[stepTarget.row][stepTarget.col];

  const outcome = landed.hasGold
    ? 'gold-found'
    : landed.hasPit || landed.hasWumpus
      ? 'hazard-hit'
      : 'exploring';

  const perceptLabels = [
    landed.percepts.breeze ? 'Breeze' : null,
    landed.percepts.stench ? 'Stench' : null,
    landed.percepts.glitter ? 'Glitter' : null,
  ].filter(Boolean);

  return {
    board: inferred,
    agent: stepTarget,
    record: {
      step: stepNum,
      agent: stepTarget,
      percepts: landed.percepts,
      outcome,
      note:
        outcome === 'gold-found'
          ? `Moved to (${stepTarget.row}, ${stepTarget.col}): Glitter perceived — Gold discovered!`
          : `Moved to provably safe (${stepTarget.row}, ${stepTarget.col}). Percepts: ${
              perceptLabels.length > 0 ? perceptLabels.join(', ') : 'Clear (all neighbors safe)'
            }.`,
    },
  };
}
