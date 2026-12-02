export type PuzzleModuleId = 'eight-queens' | 'wumpus-world';

export interface QueenPosition {
  row: number;
  col: number;
}

export interface QueenStepEvent {
  step: number;
  action: 'try' | 'place' | 'conflict' | 'backtrack' | 'solved';
  row: number;
  col: number;
  conflictWith?: QueenPosition | null;
  queens: QueenPosition[];
  note: string;
}

export interface WumpusPercepts {
  breeze: boolean;
  stench: boolean;
  glitter: boolean;
}

export type WumpusSafetyStatus = 'safe' | 'unsafe' | 'uncertain';

export interface WumpusCellKnowledge {
  row: number;
  col: number;
  visited: boolean;
  safety: WumpusSafetyStatus;
  percepts: WumpusPercepts;
  hasPit: boolean;
  hasWumpus: boolean;
  hasGold: boolean;
}

export interface WumpusStepRecord {
  step: number;
  agent: { row: number; col: number };
  percepts: WumpusPercepts;
  outcome: 'exploring' | 'gold-found' | 'hazard-hit' | 'stuck';
  note: string;
}
