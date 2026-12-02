import { ArrowRight, Compass, GitCompare, MapPin, PlaySquare, Puzzle } from 'lucide-react';
import { ALGORITHM_CATALOG, ALGORITHM_LIST } from '../algorithms/catalog';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { buildIntroTutorMessage } from '../services/tutorScriptService';
import { useAlgorithmStore } from '../state/useAlgorithmStore';
import { useAvatarStore } from '../state/useAvatarStore';
import { useExecutionStore } from '../state/useExecutionStore';
import { useUIStore } from '../state/useUIStore';
import type { AlgorithmId } from '../types/algorithm';

export function DashboardPage() {
  const setActiveModule = useUIStore((s) => s.setActiveModule);
  const recentAlgorithms = useAlgorithmStore((s) => s.recentAlgorithms);
  const selectAlgorithm = useAlgorithmStore((s) => s.selectAlgorithm);
  const resetExecution = useExecutionStore((s) => s.resetExecution);
  const setTutorMessage = useAvatarStore((s) => s.setTutorMessage);
  const setExpression = useAvatarStore((s) => s.setExpression);

  const launchAlgorithm = (id: AlgorithmId) => {
    selectAlgorithm(id);
    resetExecution();
    const intro = buildIntroTutorMessage(id);
    setTutorMessage(intro);
    setExpression(intro.expression);
    setActiveModule('playground');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Studio Overview */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <h2 className="text-xl font-semibold tracking-tight text-[#F3F2FA] text-balance">
              Interactive Algorithm Studio
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[#A3A6BC]">
              Step through graph search and pathfinding on custom obstacle grids, compare strategies
              side by side, and inspect execution telemetry.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="primary"
              onClick={() => setActiveModule('playground')}
              icon={<PlaySquare className="h-4 w-4" />}
            >
              Open Playground
            </Button>
            <Button
              variant="secondary"
              onClick={() => setActiveModule('arena')}
              icon={<GitCompare className="h-4 w-4" />}
            >
              Compare in Arena
            </Button>
          </div>
        </div>
      </Card>

      {/* Quick Launch & Modules */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F3F2FA]">Quick Launch</h3>
            <button
              type="button"
              onClick={() => setActiveModule('explorer')}
              className="text-xs font-medium text-[#9B7CFF] hover:underline cursor-pointer"
            >
              Explorer ({ALGORITHM_LIST.length}) →
            </button>
          </div>

          <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
            {recentAlgorithms.map((id) => {
              const algo = ALGORITHM_CATALOG[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => launchAlgorithm(id)}
                  className="group flex flex-col justify-between rounded-lg border border-[#303348] bg-[#10111B]/65 p-3.5 text-left transition-colors hover:border-[#9B7CFF]/55 hover:bg-[#222538]/55 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#F3F2FA] group-hover:text-[#C4B0FF]">
                      {algo.name}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#5CE1D1]">
                      {algo.timeComplexity}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#A3A6BC]">{algo.tagline}</p>
                  </div>
                  <div className="mt-2.5 flex items-center gap-1 text-xs font-medium text-[#5CE1D1]">
                    Simulate <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-[#F3F2FA]">Modules</h3>
          <div className="mt-3 divide-y divide-[#303348]">
            {[
              {
                id: 'explorer' as const,
                title: 'Algorithm Explorer',
                desc: 'Complexity, pseudocode, and trade-offs',
                icon: Compass,
              },
              {
                id: 'arena' as const,
                title: 'Algorithm Arena',
                desc: 'Synchronized multi-algorithm comparison',
                icon: GitCompare,
              },
              {
                id: 'puzzles' as const,
                title: 'Puzzle Lab',
                desc: '8-Queens and Wumpus World reasoning',
                icon: Puzzle,
              },
              {
                id: 'scenarios' as const,
                title: 'Practical Scenarios',
                desc: 'Weighted road and network routing',
                icon: MapPin,
              },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveModule(mod.id)}
                  className="flex w-full items-center gap-3 py-3 first:pt-1 last:pb-1 text-left transition-colors hover:text-[#5CE1D1] cursor-pointer"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#222538] text-[#5CE1D1]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#F3F2FA]">{mod.title}</div>
                    <div className="truncate text-[11px] text-[#A3A6BC]">{mod.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Compact Algorithm Directory */}
      <Card className="overflow-hidden">
        <div className="border-b border-[#303348] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#F3F2FA]">All Algorithms</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#303348] bg-[#171927] text-[#A3A6BC]">
              <tr>
                <th className="px-5 py-2.5 font-medium">Algorithm</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium">Time</th>
                <th className="px-4 py-2.5 font-medium">Guarantee</th>
                <th className="px-5 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#303348]/70">
              {ALGORITHM_LIST.map((algo) => (
                <tr key={algo.id} className="hover:bg-[#222538]/40">
                  <td className="px-5 py-2.5">
                    <div className="font-medium text-[#F3F2FA]">{algo.name}</div>
                    <div className="text-[11px] text-[#A3A6BC]">{algo.tagline}</div>
                  </td>
                  <td className="px-4 py-2.5 capitalize text-[#A3A6BC]">{algo.category}</td>
                  <td className="px-4 py-2.5 font-mono text-[#F3F2FA]">{algo.timeComplexity}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={
                        algo.constraints.guaranteesShortestPath
                          ? 'text-[#5CE1D1]'
                          : 'text-[#A3A6BC]'
                      }
                    >
                      {algo.constraints.guaranteesShortestPath ? 'Optimal' : 'Non-optimal'}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => launchAlgorithm(algo.id)}
                      className="font-medium text-[#9B7CFF] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Simulate →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
