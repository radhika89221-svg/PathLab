import { AlertTriangle, Bot, Eye, EyeOff, RotateCcw, ShieldCheck, Sparkles, StepForward, Wind } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import {
  createInitialWumpusBoard,
  stepWumpusKnowledgeAgent,
  WUMPUS_PRESETS,
} from '../puzzles/puzzleEngines';
import type { WumpusStepRecord } from '../types/puzzle';

export function WumpusWorldView() {
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = WUMPUS_PRESETS[presetIdx];

  const [board, setBoard] = useState(() => createInitialWumpusBoard(preset));
  const [agent, setAgent] = useState({ row: preset.size - 1, col: 0 });
  const [revealAll, setRevealAll] = useState(false);
  const [history, setHistory] = useState<WumpusStepRecord[]>([
    {
      step: 0,
      agent: { row: preset.size - 1, col: 0 },
      percepts: board[preset.size - 1][0].percepts,
      outcome: 'exploring',
      note: 'Agent starts at bottom-left (3, 0). Checking initial percepts.',
    },
  ]);

  const resetCave = (nextPresetIdx = presetIdx) => {
    const p = WUMPUS_PRESETS[nextPresetIdx];
    const init = createInitialWumpusBoard(p);
    setPresetIdx(nextPresetIdx);
    setBoard(init);
    setAgent({ row: p.size - 1, col: 0 });
    setHistory([
      {
        step: 0,
        agent: { row: p.size - 1, col: 0 },
        percepts: init[p.size - 1][0].percepts,
        outcome: 'exploring',
        note: `Initialized ${p.name} at (3, 0).`,
      },
    ]);
  };

  const handleStepAgent = () => {
    const lastOutcome = history[history.length - 1]?.outcome;
    if (lastOutcome === 'gold-found' || lastOutcome === 'hazard-hit' || lastOutcome === 'stuck') {
      return;
    }
    const result = stepWumpusKnowledgeAgent(board, agent, history.length);
    setBoard(result.board);
    setAgent(result.agent);
    setHistory((prev) => [...prev, result.record]);
  };

  const latest = history[history.length - 1];
  const isFinished =
    latest.outcome === 'gold-found' ||
    latest.outcome === 'hazard-hit' ||
    latest.outcome === 'stuck';

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Card className="p-5 lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#F3F2FA]">
              Wumpus World Knowledge Agent
            </h3>
            <p className="text-xs text-[#A3A6BC]">
              Propositional percept reasoning using Breeze (adjacent pit), Stench (adjacent Wumpus), and Glitter.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Select Wumpus cave preset"
              value={presetIdx}
              onChange={(e) => resetCave(Number(e.target.value))}
              className="h-8 rounded-md border border-[#303348] bg-[#10111B] px-2 text-xs text-[#F3F2FA]"
            >
              {WUMPUS_PRESETS.map((p, idx) => (
                <option key={p.id} value={idx}>
                  {p.name}
                </option>
              ))}
            </select>

            <Button
              size="sm"
              variant="secondary"
              onClick={() => setRevealAll((r) => !r)}
              icon={revealAll ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            >
              {revealAll ? 'Hide Cave' : 'Peek Hazards'}
            </Button>
          </div>
        </div>

        {/* 4x4 Cave Grid */}
        <div className="mx-auto max-w-[440px] rounded-xl border border-[#303348] bg-[#10111B] p-3">
          <div className="grid grid-cols-4 gap-2">
            {board.flat().map((cell) => {
              const hasAgent = agent.row === cell.row && agent.col === cell.col;
              const visible = cell.visited || revealAll;

              let style = 'border-[#303348] bg-[#171927]';
              if (hasAgent) style = 'border-[#5CE1D1] bg-[#5CE1D1]/15';
              else if (cell.visited) style = 'border-[#9B7CFF]/45 bg-[#1B1D2C]';
              else if (cell.safety === 'safe') style = 'border-emerald-500/40 bg-emerald-500/10';

              return (
                <div
                  key={`${cell.row}-${cell.col}`}
                  className={`relative flex aspect-square flex-col justify-between rounded-lg border p-2 text-[10px] ${style}`}
                >
                  <div className="flex items-center justify-between font-mono text-[#A3A6BC]">
                    <span>
                      {cell.row},{cell.col}
                    </span>
                    {cell.safety === 'safe' && !cell.visited && (
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                  </div>

                  <div className="flex items-center justify-center">
                    {hasAgent ? (
                      <Bot className="h-6 w-6 text-[#5CE1D1]" />
                    ) : visible && cell.hasGold ? (
                      <Sparkles className="h-5 w-5 text-amber-300" />
                    ) : visible && (cell.hasPit || cell.hasWumpus) ? (
                      <AlertTriangle className="h-5 w-5 text-rose-400" />
                    ) : (
                      <span className="text-[10px] text-[#A3A6BC]/60">
                        {cell.visited ? 'Visited' : cell.safety === 'safe' ? 'Safe' : '?'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-[9px]">
                    {visible && cell.percepts.breeze && (
                      <span className="inline-flex items-center gap-0.5 text-sky-300" title="Breeze">
                        <Wind className="h-2.5 w-2.5" />B
                      </span>
                    )}
                    {visible && cell.percepts.stench && (
                      <span className="text-amber-300 font-medium" title="Stench">
                        S
                      </span>
                    )}
                    {visible && cell.hasPit && <span className="text-rose-300 font-medium">PIT</span>}
                    {visible && cell.hasWumpus && <span className="text-rose-300 font-medium">WMP</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#303348] pt-3">
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={isFinished}
              onClick={handleStepAgent}
              icon={<StepForward className="h-3.5 w-3.5" />}
            >
              Step Knowledge Agent
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => resetCave(presetIdx)}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset Cave
            </Button>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#A3A6BC]">
            Moves: {history.length - 1}
          </span>
        </div>
      </Card>

      <Card className="p-5 lg:col-span-5 space-y-4">
        <h4 className="text-sm font-semibold text-[#F3F2FA]">Percepts & Knowledge Base</h4>
        <div className="rounded-lg border border-[#303348] bg-[#10111B]/80 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className={latest.percepts.breeze ? 'text-sky-300 font-medium' : 'text-[#A3A6BC]'}>
              Breeze: {latest.percepts.breeze ? 'Yes' : 'No'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={latest.percepts.stench ? 'text-amber-300 font-medium' : 'text-[#A3A6BC]'}>
              Stench: {latest.percepts.stench ? 'Yes' : 'No'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={latest.percepts.glitter ? 'text-[#5CE1D1] font-medium' : 'text-[#A3A6BC]'}>
              Glitter: {latest.percepts.glitter ? 'Yes' : 'No'}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#F3F2FA]">{latest.note}</p>
        </div>

        <div>
          <div className="mb-2 text-xs font-medium text-[#A3A6BC]">Reasoning Log</div>
          <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
            {history.map((item) => (
              <div
                key={item.step}
                className="rounded-md border border-[#303348]/70 bg-[#10111B]/60 px-3 py-2 text-[11px] text-[#A3A6BC]"
              >
                <span className="mr-2 font-mono text-[#9B7CFF]">#{item.step}</span>
                <span className="text-[#F3F2FA]">{item.note}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
