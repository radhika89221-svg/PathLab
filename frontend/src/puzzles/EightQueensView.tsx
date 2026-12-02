import { Crown, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { generateNQueensTrace } from '../puzzles/puzzleEngines';

export function EightQueensView() {
  const [boardSize, setBoardSize] = useState(8);
  const trace = useMemo(() => generateNQueensTrace(boardSize), [boardSize]);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const current = trace[stepIdx] ?? trace[0];

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [boardSize]);

  useEffect(() => {
    if (!playing) return;
    if (stepIdx >= trace.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(trace.length - 1, prev + 1));
    }, 110);
    return () => window.clearTimeout(timer);
  }, [playing, stepIdx, trace.length]);

  const queenSet = useMemo(
    () => new Set(current.queens.map((q) => `${q.row},${q.col}`)),
    [current.queens],
  );

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Card className="p-5 lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#F3F2FA]">
              {boardSize}-Queens Backtracking Solver
            </h3>
            <p className="text-xs text-[#A3A6BC]">
              Constraint-based row-by-row placement with conflict detection and backtracking.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="queens-size" className="text-xs text-[#A3A6BC]">
              Board
            </label>
            <select
              id="queens-size"
              value={boardSize}
              onChange={(e) => setBoardSize(Number(e.target.value))}
              className="h-8 rounded-md border border-[#303348] bg-[#10111B] px-2 text-xs text-[#F3F2FA]"
            >
              <option value={4}>4 × 4</option>
              <option value={6}>6 × 6</option>
              <option value={8}>8 × 8</option>
            </select>
          </div>
        </div>

        {/* Chessboard */}
        <div className="mx-auto max-w-[440px] rounded-xl border border-[#303348] bg-[#10111B] p-2.5">
          <div
            className="grid gap-0.5"
            style={{ gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: boardSize * boardSize }).map((_, idx) => {
              const r = Math.floor(idx / boardSize);
              const c = idx % boardSize;
              const isDark = (r + c) % 2 === 1;
              const hasQueen = queenSet.has(`${r},${c}`);
              const isProbe = current.row === r && current.col === c;
              const isConflict = isProbe && current.action === 'conflict';
              const isBacktrack = isProbe && current.action === 'backtrack';
              const isConflictSource =
                current.conflictWith?.row === r && current.conflictWith?.col === c;

              let cellStyle = isDark ? 'bg-[#1D2032]' : 'bg-[#282C42]';
              if (isConflict) cellStyle = 'bg-rose-500/45 ring-1 ring-rose-400';
              else if (isBacktrack) cellStyle = 'bg-amber-600/40 ring-1 ring-amber-400';
              else if (isConflictSource) cellStyle = 'bg-rose-900/50 ring-1 ring-rose-400';
              else if (hasQueen && current.action === 'solved') cellStyle = 'bg-[#5CE1D1]/25 ring-1 ring-[#5CE1D1]';
              else if (hasQueen) cellStyle = 'bg-[#9B7CFF]/25';

              return (
                <div
                  key={`${r}-${c}`}
                  className={`flex aspect-square items-center justify-center rounded-[3px] transition-colors ${cellStyle}`}
                >
                  {hasQueen && (
                    <Crown
                      className={`h-5 w-5 ${
                        current.action === 'solved' ? 'text-[#5CE1D1]' : 'text-[#C4B0FF]'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#303348] pt-3">
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (stepIdx >= trace.length - 1) setStepIdx(0);
                setPlaying((p) => !p);
              }}
              icon={playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            >
              {playing ? 'Pause' : stepIdx >= trace.length - 1 ? 'Replay' : 'Play Trace'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={stepIdx <= 0 || playing}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              icon={<SkipBack className="h-3.5 w-3.5" />}
            >
              Back
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={stepIdx >= trace.length - 1 || playing}
              onClick={() => setStepIdx((i) => Math.min(trace.length - 1, i + 1))}
              icon={<SkipForward className="h-3.5 w-3.5" />}
            >
              Step
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPlaying(false);
                setStepIdx(0);
              }}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset
            </Button>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#A3A6BC]">
            Step {stepIdx + 1} / {trace.length}
          </span>
        </div>
      </Card>

      <Card className="p-5 lg:col-span-5 space-y-4">
        <h4 className="text-sm font-semibold text-[#F3F2FA]">Constraint Reasoning</h4>
        <div className="rounded-lg border border-[#303348] bg-[#10111B]/80 p-3.5 space-y-1.5">
          <div className="text-xs font-medium text-[#5CE1D1] capitalize">
            Action: {current.action}
          </div>
          <p className="text-xs leading-relaxed text-[#F3F2FA]">{current.note}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg bg-[#10111B]/70 p-3">
            <div className="text-[#A3A6BC]">Queens Placed</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#F3F2FA]">
              {current.queens.length} / {boardSize}
            </div>
          </div>
          <div className="rounded-lg bg-[#10111B]/70 p-3">
            <div className="text-[#A3A6BC]">Total Trace Steps</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#9B7CFF]">
              {trace.length}
            </div>
          </div>
        </div>

        <div className="space-y-2 border-t border-[#303348] pt-3 text-xs text-[#A3A6BC] leading-relaxed">
          <p>
            Unlike grid pathfinding (which searches for shortest routes), N-Queens builds a partial
            assignment row by row and prunes entire subtrees immediately whenever two queens share
            a column or diagonal.
          </p>
        </div>
      </Card>
    </div>
  );
}
