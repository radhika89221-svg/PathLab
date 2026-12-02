import { RotateCcw, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ALGORITHM_CATALOG } from '../algorithms/catalog';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ScenarioGraphCanvas } from '../scenarios/ScenarioGraphCanvas';
import { PRACTICAL_SCENARIOS, solveScenarioGraph } from '../scenarios/scenarioEngine';
import type { AlgorithmId } from '../types/algorithm';
import type { ScenarioEdge } from '../types/scenario';

const SCENARIO_ALGORITHMS: AlgorithmId[] = ['dijkstra', 'astar', 'bfs', 'greedy', 'dfs'];

export function ScenariosPage() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scenario = PRACTICAL_SCENARIOS[scenarioIdx];

  const [edges, setEdges] = useState<ScenarioEdge[]>(() =>
    scenario.edges.map((e) => ({ ...e })),
  );
  const [startId, setStartId] = useState(scenario.defaultStartId);
  const [endId, setEndId] = useState(scenario.defaultEndId);
  const [algorithmId, setAlgorithmId] = useState<AlgorithmId>('dijkstra');
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(scenario.edges[0]?.id ?? null);
  const [nodeClickTarget, setNodeClickTarget] = useState<'start' | 'end'>('end');

  const switchScenario = (idx: number) => {
    const next = PRACTICAL_SCENARIOS[idx];
    setScenarioIdx(idx);
    setEdges(next.edges.map((e) => ({ ...e })));
    setStartId(next.defaultStartId);
    setEndId(next.defaultEndId);
    setSelectedEdgeId(next.edges[0]?.id ?? null);
  };

  const resetScenarioEdges = () => {
    setEdges(scenario.edges.map((e) => ({ ...e })));
    setStartId(scenario.defaultStartId);
    setEndId(scenario.defaultEndId);
  };

  const route = useMemo(
    () => solveScenarioGraph(scenario, edges, startId, endId, algorithmId),
    [algorithmId, edges, endId, scenario, startId],
  );

  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) ?? null;

  const updateSelectedEdgeWeight = (nextWeight: number) => {
    if (!selectedEdge) return;
    const clamped = Math.max(1, Math.min(30, nextWeight));
    setEdges((prev) =>
      prev.map((e) => (e.id === selectedEdge.id ? { ...e, weight: clamped } : e)),
    );
  };

  const toggleSelectedEdgeBlock = () => {
    if (!selectedEdge) return;
    setEdges((prev) =>
      prev.map((e) => (e.id === selectedEdge.id ? { ...e, blocked: !e.blocked } : e)),
    );
  };

  const handleSelectNode = (nodeId: string) => {
    if (nodeClickTarget === 'start') {
      if (nodeId !== endId) setStartId(nodeId);
    } else {
      if (nodeId !== startId) setEndId(nodeId);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Scenario Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-0.5 rounded-lg border border-[#303348] bg-[#171927] p-0.5">
          {PRACTICAL_SCENARIOS.map((sc, idx) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => switchScenario(idx)}
              className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                scenarioIdx === idx
                  ? 'bg-[#9B7CFF] text-[#10111B] font-semibold'
                  : 'text-[#A3A6BC] hover:text-[#F3F2FA]'
              }`}
            >
              {sc.title}
            </button>
          ))}
        </div>

        <Button
          size="sm"
          variant="secondary"
          onClick={resetScenarioEdges}
          icon={<RotateCcw className="h-3.5 w-3.5" />}
        >
          Reset Routes
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-2.5">
          <ScenarioGraphCanvas
            scenario={scenario}
            edges={edges}
            startId={startId}
            endId={endId}
            selectedEdgeId={selectedEdgeId}
            route={route}
            onSelectEdge={setSelectedEdgeId}
            onSelectNode={handleSelectNode}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A3A6BC]">
            <span>{scenario.description}</span>
            <div className="flex items-center gap-1.5">
              <span>Node click sets:</span>
              <button
                type="button"
                onClick={() => setNodeClickTarget('start')}
                className={`rounded px-2 py-0.5 cursor-pointer ${
                  nodeClickTarget === 'start'
                    ? 'bg-[#5CE1D1]/20 text-[#5CE1D1] font-medium'
                    : 'bg-[#171927] text-[#A3A6BC]'
                }`}
              >
                Start (S)
              </button>
              <button
                type="button"
                onClick={() => setNodeClickTarget('end')}
                className={`rounded px-2 py-0.5 cursor-pointer ${
                  nodeClickTarget === 'end'
                    ? 'bg-[#9B7CFF]/25 text-[#C4B0FF] font-medium'
                    : 'bg-[#171927] text-[#A3A6BC]'
                }`}
              >
                Goal (G)
              </button>
            </div>
          </div>
        </div>

        <Card className="p-4 lg:col-span-4 space-y-4 self-start">
          {/* Route Configuration */}
          <div className="space-y-2.5 text-xs">
            <h3 className="text-sm font-semibold text-[#F3F2FA]">Route Settings</h3>
            <div>
              <label htmlFor="scenario-algo" className="mb-1 block text-[#A3A6BC]">
                Algorithm
              </label>
              <select
                id="scenario-algo"
                value={algorithmId}
                onChange={(e) => setAlgorithmId(e.target.value as AlgorithmId)}
                className="h-8 w-full rounded-md border border-[#303348] bg-[#10111B] px-2.5 text-xs text-[#F3F2FA]"
              >
                {SCENARIO_ALGORITHMS.map((id) => (
                  <option key={id} value={id}>
                    {ALGORITHM_CATALOG[id].name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div>
                <label htmlFor="scenario-start" className="mb-1 block text-[#A3A6BC]">
                  Origin (S)
                </label>
                <select
                  id="scenario-start"
                  value={startId}
                  onChange={(e) => {
                    if (e.target.value !== endId) setStartId(e.target.value);
                  }}
                  className="h-8 w-full rounded-md border border-[#303348] bg-[#10111B] px-2.5 text-xs text-[#F3F2FA]"
                >
                  {scenario.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="scenario-end" className="mb-1 block text-[#A3A6BC]">
                  Destination (G)
                </label>
                <select
                  id="scenario-end"
                  value={endId}
                  onChange={(e) => {
                    if (e.target.value !== startId) setEndId(e.target.value);
                  }}
                  className="h-8 w-full rounded-md border border-[#303348] bg-[#10111B] px-2.5 text-xs text-[#F3F2FA]"
                >
                  {scenario.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-[#303348] pt-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#A3A6BC]">Total Cost</span>
                <span className="font-mono font-semibold text-[#5CE1D1] tabular-nums">
                  {route.reachable ? `${route.totalCost} ${scenario.unitLabel}` : 'Unreachable'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A3A6BC]">Hops</span>
                <span className="font-mono text-[#F3F2FA] tabular-nums">{route.hops}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A3A6BC]">Nodes Settled</span>
                <span className="font-mono text-[#F3F2FA] tabular-nums">
                  {route.exploredNodeIds.length}
                </span>
              </div>
              <p className="pt-1 text-[11px] leading-relaxed text-[#A3A6BC]">{route.note}</p>
            </div>
          </div>

          {/* Selected Edge Editor */}
          <div className="border-t border-[#303348] pt-3.5 space-y-2.5 text-xs">
            <h3 className="text-sm font-semibold text-[#F3F2FA]">Selected Edge</h3>
            {selectedEdge ? (
              <div className="space-y-3">
                <div className="text-[#A3A6BC]">
                  <strong className="text-[#F3F2FA]">
                    {scenario.nodes.find((n) => n.id === selectedEdge.from)?.label} ↔{' '}
                    {scenario.nodes.find((n) => n.id === selectedEdge.to)?.label}
                  </strong>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="edge-weight-slider" className="text-[#A3A6BC]">
                      Cost ({scenario.unitLabel})
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-[#F3F2FA]">
                      {selectedEdge.weight}
                    </span>
                  </div>
                  <input
                    id="edge-weight-slider"
                    type="range"
                    min={1}
                    max={20}
                    step={0.5}
                    value={selectedEdge.weight}
                    onChange={(e) => updateSelectedEdgeWeight(Number(e.target.value))}
                    className="h-1.5 w-full accent-[#9B7CFF] cursor-pointer"
                  />
                </div>

                <Button
                  size="sm"
                  variant={selectedEdge.blocked ? 'secondary' : 'danger'}
                  onClick={toggleSelectedEdgeBlock}
                  className="w-full"
                  icon={<ShieldAlert className="h-3.5 w-3.5" />}
                >
                  {selectedEdge.blocked ? 'Remove Roadblock' : 'Block Edge'}
                </Button>
              </div>
            ) : (
              <p className="text-[#A3A6BC]">
                Click any edge on the graph to adjust its cost or toggle a block.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
