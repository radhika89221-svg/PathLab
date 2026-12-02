import { Check, PlaySquare, X } from 'lucide-react';
import { useState } from 'react';
import { ALGORITHM_CATALOG, ALGORITHM_LIST } from '../algorithms/catalog';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { buildIntroTutorMessage } from '../services/tutorScriptService';
import { useAlgorithmStore } from '../state/useAlgorithmStore';
import { useAvatarStore } from '../state/useAvatarStore';
import { useExecutionStore } from '../state/useExecutionStore';
import { useUIStore } from '../state/useUIStore';
import type { AlgorithmCategory, AlgorithmId } from '../types/algorithm';

const CATEGORY_FILTERS: Array<{ id: 'all' | AlgorithmCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'uninformed', label: 'Uninformed' },
  { id: 'weighted', label: 'Weighted' },
  { id: 'heuristic', label: 'Heuristic' },
  { id: 'bidirectional', label: 'Bidirectional' },
];

export function ExplorerPage() {
  const [filter, setFilter] = useState<'all' | AlgorithmCategory>('all');
  const [focusedId, setFocusedId] = useState<AlgorithmId>('astar');

  const selectAlgorithm = useAlgorithmStore((s) => s.selectAlgorithm);
  const resetExecution = useExecutionStore((s) => s.resetExecution);
  const setActiveModule = useUIStore((s) => s.setActiveModule);
  const setTutorMessage = useAvatarStore((s) => s.setTutorMessage);
  const setExpression = useAvatarStore((s) => s.setExpression);

  const visibleList = ALGORITHM_LIST.filter(
    (a) => filter === 'all' || a.category === filter,
  );
  const focused = ALGORITHM_CATALOG[focusedId];

  const handleOpenInPlayground = (id: AlgorithmId) => {
    selectAlgorithm(id);
    resetExecution();
    const intro = buildIntroTutorMessage(id);
    setTutorMessage(intro);
    setExpression(intro.expression);
    setActiveModule('playground');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-0.5 rounded-lg border border-[#303348] bg-[#171927] p-0.5">
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-[#9B7CFF] text-[#10111B] font-semibold'
                  : 'text-[#A3A6BC] hover:text-[#F3F2FA]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="text-xs tabular-nums text-[#A3A6BC]">
          {visibleList.length} algorithms
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Algorithm List */}
        <div className="divide-y divide-[#303348] overflow-hidden rounded-xl border border-[#303348] bg-[#171927] lg:col-span-5 self-start">
          {visibleList.map((algo) => {
            const active = algo.id === focusedId;
            return (
              <button
                key={algo.id}
                type="button"
                onClick={() => setFocusedId(algo.id)}
                className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#222538]' : 'hover:bg-[#1B1D2C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      active ? 'text-[#C4B0FF]' : 'text-[#F3F2FA]'
                    }`}
                  >
                    {algo.name}
                  </span>
                  <span className="font-mono text-xs text-[#5CE1D1]">{algo.timeComplexity}</span>
                </div>
                <p className="mt-1 text-xs text-[#A3A6BC]">{algo.tagline}</p>
              </button>
            );
          })}
        </div>

        {/* Focused Algorithm Reference */}
        <Card className="p-5 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#303348] pb-4">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium capitalize text-[#9B7CFF]">
                {focused.category} search
              </div>
              <h2 className="mt-1 text-lg font-semibold text-[#F3F2FA]">{focused.name}</h2>
              <p className="mt-1 text-sm leading-relaxed text-[#A3A6BC]">{focused.description}</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleOpenInPlayground(focused.id)}
              icon={<PlaySquare className="h-3.5 w-3.5" />}
            >
              Simulate in Playground
            </Button>
          </div>

          {/* Complexity & Properties */}
          <div className="grid gap-4 border-b border-[#303348] pb-4 sm:grid-cols-2">
            <div>
              <div className="text-[11px] text-[#A3A6BC]">Time Complexity</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-[#F3F2FA]">
                {focused.timeComplexity}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#A3A6BC]">Space Complexity</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-[#F3F2FA]">
                {focused.spaceComplexity}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            {[
              { label: 'Optimal Path', ok: focused.constraints.guaranteesShortestPath },
              { label: 'Weighted Terrain', ok: focused.constraints.supportsWeights },
              { label: 'Negative Weights', ok: focused.constraints.supportsNegativeWeights },
              { label: 'Uses Heuristic', ok: focused.constraints.requiresHeuristic },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                {item.ok ? (
                  <Check className="h-3.5 w-3.5 text-[#5CE1D1] shrink-0" />
                ) : (
                  <X className="h-3.5 w-3.5 text-[#A3A6BC]/50 shrink-0" />
                )}
                <span className={item.ok ? 'text-[#F3F2FA]' : 'text-[#A3A6BC]'}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          {/* Pseudocode */}
          <div>
            <h3 className="mb-2 text-xs font-semibold text-[#F3F2FA]">Core Pseudocode</h3>
            <pre className="overflow-x-auto rounded-lg border border-[#303348] bg-[#10111B] p-3.5 font-mono text-xs leading-6 text-[#C4B0FF]">
              {focused.pseudocode.join('\n')}
            </pre>
          </div>

          <div className="grid gap-4 border-t border-[#303348] pt-4 sm:grid-cols-2 text-xs">
            <div>
              <h4 className="font-semibold text-[#5CE1D1]">Strengths</h4>
              <ul className="mt-1.5 space-y-1 text-[#A3A6BC] list-disc list-inside">
                {focused.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-amber-300">Limitations</h4>
              <ul className="mt-1.5 space-y-1 text-[#A3A6BC] list-disc list-inside">
                {focused.limitations.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
