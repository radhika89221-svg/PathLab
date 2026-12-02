import {
  AlertTriangle,
  Check,
  ChevronDown,
  GitCompare,
  Grid2X2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ALGORITHM_CATALOG, ALGORITHM_LIST } from '../algorithms/catalog';
import { ArenaMiniGrid } from '../comparison/ArenaMiniGrid';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { getExecutionEngine } from '../execution/engineRegistry';
import { createExecutionRequest } from '../execution/requestFactory';
import { useComparisonStore } from '../state/useComparisonStore';
import { useExecutionStore } from '../state/useExecutionStore';
import { useGridStore } from '../state/useGridStore';
import type { ComparisonEntry } from '../types/comparison';

export function ArenaPage() {
  const [algoMenuOpen, setAlgoMenuOpen] = useState(false);
  const [rulesMenuOpen, setRulesMenuOpen] = useState(false);
  const algoPopoverRef = useRef<HTMLDivElement>(null);
  const rulesPopoverRef = useRef<HTMLDivElement>(null);

  const activeEngineId = useExecutionStore((s) => s.activeEngineId);

  const selectedAlgorithms = useComparisonStore((s) => s.selectedAlgorithms);
  const entries = useComparisonStore((s) => s.entries);
  const playbackStepRatio = useComparisonStore((s) => s.playbackStepRatio);
  const isPlaying = useComparisonStore((s) => s.isPlaying);

  const toggleAlgorithm = useComparisonStore((s) => s.toggleAlgorithm);
  const setEntries = useComparisonStore((s) => s.setEntries);
  const setPlaybackStepRatio = useComparisonStore((s) => s.setPlaybackStepRatio);
  const setIsPlaying = useComparisonStore((s) => s.setIsPlaying);
  const clearComparison = useComparisonStore((s) => s.clearComparison);

  const dimensions = useGridStore((s) => s.dimensions);
  const start = useGridStore((s) => s.start);
  const end = useGridStore((s) => s.end);
  const walls = useGridStore((s) => s.walls);
  const weights = useGridStore((s) => s.weights);
  const movementRules = useGridStore((s) => s.movementRules);
  const setMovementRule = useGridStore((s) => s.setMovementRule);
  const applyMaze = useGridStore((s) => s.applyMaze);

  useEffect(() => {
    if (!algoMenuOpen && !rulesMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAlgoMenuOpen(false);
        setRulesMenuOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (algoMenuOpen && algoPopoverRef.current && !algoPopoverRef.current.contains(target)) {
        setAlgoMenuOpen(false);
      }
      if (rulesMenuOpen && rulesPopoverRef.current && !rulesPopoverRef.current.contains(target)) {
        setRulesMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [algoMenuOpen, rulesMenuOpen]);

  const runComparison = async () => {
    const engine = getExecutionEngine(activeEngineId);
    const requests = selectedAlgorithms.map((algoId) =>
      createExecutionRequest({
        algorithmId: algoId,
        dimensions,
        start,
        end,
        walls,
        weights,
        movementRules,
      }),
    );

    const nextEntries: Record<string, ComparisonEntry> = {};
    try {
      const results = await engine.executeBatch(requests);
      for (const result of results) {
        nextEntries[result.algorithmId] = {
          algorithmId: result.algorithmId,
          result,
          isRunning: false,
        };
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Comparison execution failed.';
      for (const algoId of selectedAlgorithms) {
        nextEntries[algoId] = {
          algorithmId: algoId,
          result: null,
          isRunning: false,
          error: message,
        };
      }
    }

    setEntries(nextEntries);
    setPlaybackStepRatio(0);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (!isPlaying) return;
    if (playbackStepRatio >= 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setPlaybackStepRatio(Math.min(1, playbackStepRatio + 0.04));
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isPlaying, playbackStepRatio, setIsPlaying, setPlaybackStepRatio]);

  const handleRuleToggle = (key: 'allowDiagonal' | 'preventCornerCutting' | 'useWeights') => {
    clearComparison();
    setMovementRule(key, !movementRules[key]);
  };

  const hasResults = selectedAlgorithms.some((id) => Boolean(entries[id]?.result));

  const algorithmsIgnoringWeights = useMemo(
    () =>
      movementRules.useWeights
        ? selectedAlgorithms
            .filter((id) => !ALGORITHM_CATALOG[id].constraints.supportsWeights)
            .map((id) => ALGORITHM_CATALOG[id].shortName)
        : [],
    [movementRules.useWeights, selectedAlgorithms],
  );

  // Best metrics across completed runs for objective summary comparison
  const bestMetrics = useMemo(() => {
    let minExplored = Infinity;
    let minCost = Infinity;
    for (const id of selectedAlgorithms) {
      const res = entries[id]?.result;
      if (!res || !res.pathFound) continue;
      if (res.metrics.nodesExplored < minExplored) minExplored = res.metrics.nodesExplored;
      if (res.metrics.totalCost < minCost) minCost = res.metrics.totalCost;
    }
    return {
      minExplored: Number.isFinite(minExplored) ? minExplored : null,
      minCost: Number.isFinite(minCost) ? minCost : null,
    };
  }, [entries, selectedAlgorithms]);

  const showWeightWarningInBar =
    movementRules.useWeights && weights.size > 0 && algorithmsIgnoringWeights.length > 0;
  const weightWarningVerb = algorithmsIgnoringWeights.length === 1 ? 'ignores' : 'ignore';

  const selectedNamesSummary = selectedAlgorithms
    .map((id) => ALGORITHM_CATALOG[id].shortName)
    .join(', ');

  return (
    <div className="mx-auto max-w-6xl space-y-3">
      {/* Unified Compact Arena Toolbar */}
      <div className="rounded-xl border border-[#303348] bg-[#171927] px-3.5 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Algorithm Multi-Select + Movement Rules Popovers */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {/* Algorithm Multi-Select Popover */}
            <div className="relative" ref={algoPopoverRef}>
              <button
                type="button"
                aria-expanded={algoMenuOpen}
                aria-haspopup="dialog"
                title={`Selected: ${selectedNamesSummary}`}
                onClick={() => {
                  setRulesMenuOpen(false);
                  setAlgoMenuOpen((prev) => !prev);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#303348] bg-[#10111B] px-2.5 text-xs text-[#F3F2FA] transition-colors hover:border-[#474C6B] cursor-pointer whitespace-nowrap"
              >
                <span className="font-medium text-[#5CE1D1] tabular-nums shrink-0">
                  Algorithms ({selectedAlgorithms.length}/4)
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[#A3A6BC] transition-transform ${
                    algoMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {algoMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Select algorithms to compare"
                  className="absolute left-0 top-9.5 z-30 w-76 rounded-xl border border-[#303348] bg-[#1B1D2C] p-3 shadow-2xl space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-[#303348] pb-2">
                    <span className="text-xs font-semibold text-[#F3F2FA]">
                      Compare 2–4 Algorithms
                    </span>
                    <button
                      type="button"
                      onClick={() => setAlgoMenuOpen(false)}
                      aria-label="Close algorithm selector"
                      className="rounded p-0.5 text-[#A3A6BC] hover:bg-[#222538] hover:text-[#F3F2FA] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    {ALGORITHM_LIST.map((algo) => {
                      const checked = selectedAlgorithms.includes(algo.id);
                      const atMin = checked && selectedAlgorithms.length <= 2;
                      const atMax = !checked && selectedAlgorithms.length >= 4;
                      const disabled = atMin || atMax;

                      return (
                        <button
                          key={algo.id}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          disabled={disabled}
                          onClick={() => toggleAlgorithm(algo.id)}
                          title={
                            atMin
                              ? 'Minimum 2 algorithms required'
                              : atMax
                                ? 'Maximum 4 algorithms allowed'
                                : undefined
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                            disabled
                              ? 'opacity-45 cursor-not-allowed'
                              : 'hover:bg-[#222538] cursor-pointer'
                          } ${checked ? 'bg-[#222538]/75 text-[#F3F2FA]' : 'text-[#A3A6BC]'}`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                checked
                                  ? 'border-[#9B7CFF] bg-[#9B7CFF] text-[#10111B]'
                                  : 'border-[#474C6B] bg-[#10111B]'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3 stroke-[2.5]" />}
                            </span>
                            <span className="truncate font-medium">{algo.shortName}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[#A3A6BC]">
                            {algo.constraints.guaranteesShortestPath ? 'Optimal' : 'Heuristic'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Movement Rules Popover */}
            <div className="relative" ref={rulesPopoverRef}>
              <Button
                size="sm"
                variant={rulesMenuOpen ? 'secondary' : 'ghost'}
                aria-expanded={rulesMenuOpen}
                aria-haspopup="dialog"
                onClick={() => {
                  setAlgoMenuOpen(false);
                  setRulesMenuOpen((prev) => !prev);
                }}
                className="border border-[#303348]"
                icon={<SlidersHorizontal className="h-3.5 w-3.5 text-[#5CE1D1]" />}
              >
                Movement
              </Button>

              {rulesMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Movement settings"
                  className="absolute left-0 top-9.5 z-30 w-72 rounded-xl border border-[#303348] bg-[#1B1D2C] p-3.5 shadow-2xl space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between border-b border-[#303348] pb-2">
                    <span className="font-semibold text-[#F3F2FA]">Movement Rules</span>
                    <button
                      type="button"
                      onClick={() => setRulesMenuOpen(false)}
                      aria-label="Close movement settings"
                      className="rounded p-0.5 text-[#A3A6BC] hover:bg-[#222538] hover:text-[#F3F2FA] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <label className="flex items-center gap-2 text-[#F3F2FA] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={movementRules.allowDiagonal}
                      onChange={() => handleRuleToggle('allowDiagonal')}
                      className="h-3.5 w-3.5 rounded accent-[#9B7CFF]"
                    />
                    <span>8-Direction (Diagonal)</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 cursor-pointer ${
                      movementRules.allowDiagonal ? 'text-[#F3F2FA]' : 'text-[#A3A6BC]/45'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={movementRules.preventCornerCutting}
                      disabled={!movementRules.allowDiagonal}
                      onChange={() => handleRuleToggle('preventCornerCutting')}
                      className="h-3.5 w-3.5 rounded accent-[#9B7CFF]"
                    />
                    <span>Prevent Corner Cutting</span>
                  </label>

                  <label className="flex items-center gap-2 text-[#F3F2FA] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={movementRules.useWeights}
                      onChange={() => handleRuleToggle('useWeights')}
                      className="h-3.5 w-3.5 rounded accent-[#5CE1D1]"
                    />
                    <span>Weighted Terrain Costs</span>
                  </label>

                  {algorithmsIgnoringWeights.length > 0 && (
                    <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2 text-[11px] text-amber-200">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <span>
                        {algorithmsIgnoringWeights.join(', ')} {weightWarningVerb} terrain weights.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Secondary Actions + Dominant Primary Run Comparison */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                clearComparison();
                applyMaze();
              }}
              icon={<Grid2X2 className="h-3.5 w-3.5 text-[#5CE1D1]" />}
            >
              Generate Maze
            </Button>

            {hasResults && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsPlaying(!isPlaying)}
                  icon={
                    isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />
                  }
                >
                  {isPlaying ? 'Pause' : 'Play Sync'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearComparison}
                  aria-label="Reset comparison"
                  title="Reset comparison"
                  icon={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  Reset
                </Button>
              </>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={runComparison}
              icon={<GitCompare className="h-3.5 w-3.5" />}
            >
              Run Comparison
            </Button>
          </div>
        </div>

        {/* Shared Environment Summary + Contextual Notice + Sync Scrubber */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#303348]/70 pt-2 text-[11px] text-[#A3A6BC]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[#F3F2FA]/90 font-medium">{selectedNamesSummary}</span>
            <span className="tabular-nums">
              · {dimensions.rows}×{dimensions.cols} grid · Start ({start.row},{start.col}) · Goal (
              {end.row},{end.col}) · {walls.size} walls · {weights.size} weighted
            </span>
            {showWeightWarningInBar && (
              <span
                title={`${algorithmsIgnoringWeights.join(', ')} ${weightWarningVerb} terrain weights`}
                className="inline-flex items-center gap-1 text-amber-300"
              >
                <AlertTriangle className="h-3 w-3 shrink-0" />
                <span>
                  {algorithmsIgnoringWeights.join(', ')} {weightWarningVerb} weights
                </span>
              </span>
            )}
          </div>

          {hasResults && (
            <div className="flex min-w-[200px] flex-1 max-w-xs items-center gap-2">
              <label htmlFor="arena-scrub" className="whitespace-nowrap">
                Sync
              </label>
              <input
                id="arena-scrub"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={playbackStepRatio}
                onChange={(e) => {
                  setIsPlaying(false);
                  setPlaybackStepRatio(Number(e.target.value));
                }}
                className="h-1.5 flex-1 accent-[#5CE1D1] cursor-pointer"
              />
              <span className="w-8 text-right font-mono tabular-nums text-[#F3F2FA]">
                {Math.round(playbackStepRatio * 100)}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Synchronized Comparison Grids */}
      <div
        className={`grid gap-3 ${
          selectedAlgorithms.length === 3 ? 'md:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-2'
        }`}
      >
        {selectedAlgorithms.map((algoId) => (
          <ArenaMiniGrid
            key={algoId}
            algorithmId={algoId}
            entry={entries[algoId]}
            dimensions={dimensions}
            start={start}
            end={end}
            walls={walls}
            weights={weights}
            scrubRatio={playbackStepRatio}
          />
        ))}
      </div>

      {/* Objective Comparison Results Summary */}
      {hasResults && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#303348] px-4 py-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A3A6BC]">
              Comparison Results
            </h3>
            <span className="text-[11px] text-[#A3A6BC] tabular-nums">
              {selectedAlgorithms.length} algorithms · Same grid & rules
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#303348] bg-[#171927] text-[#A3A6BC]">
                <tr>
                  <th className="px-4 py-2 font-medium">Algorithm</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Nodes Explored</th>
                  <th className="px-4 py-2 font-medium">Path Length</th>
                  <th className="px-4 py-2 font-medium">Total Cost</th>
                  <th className="px-4 py-2 font-medium">Execution Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303348]/70 font-mono tabular-nums">
                {selectedAlgorithms.map((algoId) => {
                  const res = entries[algoId]?.result;
                  const meta = ALGORITHM_CATALOG[algoId];
                  if (!res) return null;

                  const isLeastExplored =
                    res.pathFound &&
                    bestMetrics.minExplored !== null &&
                    res.metrics.nodesExplored === bestMetrics.minExplored;
                  const isLowestCost =
                    res.pathFound &&
                    bestMetrics.minCost !== null &&
                    res.metrics.totalCost === bestMetrics.minCost;

                  return (
                    <tr key={algoId} className="hover:bg-[#222538]/40">
                      <td className="px-4 py-2.5 font-sans font-medium text-[#F3F2FA]">
                        {meta.name}
                      </td>
                      <td className="px-4 py-2.5 font-sans">
                        <span className={res.pathFound ? 'text-[#5CE1D1]' : 'text-rose-300'}>
                          {res.pathFound ? 'Path Found' : 'Unreachable'}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-2.5 ${
                          isLeastExplored ? 'font-semibold text-[#5CE1D1]' : 'text-[#F3F2FA]'
                        }`}
                      >
                        {res.metrics.nodesExplored}
                      </td>
                      <td className="px-4 py-2.5 text-[#F3F2FA]">
                        {res.pathFound ? res.metrics.pathLength : 0}
                      </td>
                      <td
                        className={`px-4 py-2.5 ${
                          isLowestCost ? 'font-semibold text-[#5CE1D1]' : 'text-[#F3F2FA]'
                        }`}
                      >
                        {res.pathFound ? res.metrics.totalCost : '∞'}
                      </td>
                      <td className="px-4 py-2.5 text-[#A3A6BC]">
                        {res.metrics.executionTimeMs !== null
                          ? `${res.metrics.executionTimeMs} ms`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
