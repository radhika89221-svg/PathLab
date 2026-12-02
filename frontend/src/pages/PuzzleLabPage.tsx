import { useState } from 'react';
import { EightQueensView } from '../puzzles/EightQueensView';
import { WumpusWorldView } from '../puzzles/WumpusWorldView';
import type { PuzzleModuleId } from '../types/puzzle';

export function PuzzleLabPage() {
  const [activePuzzle, setActivePuzzle] = useState<PuzzleModuleId>('eight-queens');

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#A3A6BC]">
          Explore constraint backtracking and propositional knowledge-based reasoning.
        </p>

        <div className="flex items-center gap-0.5 rounded-lg border border-[#303348] bg-[#171927] p-0.5">
          <button
            type="button"
            onClick={() => setActivePuzzle('eight-queens')}
            className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activePuzzle === 'eight-queens'
                ? 'bg-[#9B7CFF] text-[#10111B] font-semibold'
                : 'text-[#A3A6BC] hover:text-[#F3F2FA]'
            }`}
          >
            8-Queens Backtracking
          </button>
          <button
            type="button"
            onClick={() => setActivePuzzle('wumpus-world')}
            className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activePuzzle === 'wumpus-world'
                ? 'bg-[#5CE1D1] text-[#10111B] font-semibold'
                : 'text-[#A3A6BC] hover:text-[#F3F2FA]'
            }`}
          >
            Wumpus World
          </button>
        </div>
      </div>

      {activePuzzle === 'eight-queens' ? <EightQueensView /> : <WumpusWorldView />}
    </div>
  );
}
