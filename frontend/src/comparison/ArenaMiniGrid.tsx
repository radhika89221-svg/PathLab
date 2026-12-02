import { useMemo } from 'react';
import { ALGORITHM_CATALOG } from '../algorithms/catalog';
import { buildVisualOverlayAtStep } from '../execution/eventProcessor';
import type { AlgorithmId } from '../types/algorithm';
import type { ComparisonEntry } from '../types/comparison';
import type { GridCoordinate, GridDimensions } from '../types/grid';
import { coordKey } from '../utils/gridMath';

interface ArenaMiniGridProps {
  algorithmId: AlgorithmId;
  entry: ComparisonEntry | undefined;
  dimensions: GridDimensions;
  start: GridCoordinate;
  end: GridCoordinate;
  walls: Set<string>;
  weights: Map<string, number>;
  scrubRatio: number;
}

export function ArenaMiniGrid({
  algorithmId,
  entry,
  dimensions,
  start,
  end,
  walls,
  weights,
  scrubRatio,
}: ArenaMiniGridProps) {
  const algo = ALGORITHM_CATALOG[algorithmId];
  const result = entry?.result ?? null;

  const targetStep = useMemo(() => {
    if (!result || result.events.length === 0) return -1;
    return Math.round(scrubRatio * (result.events.length - 1));
  }, [result, scrubRatio]);

  const overlay = useMemo(() => {
    if (!result || targetStep < 0) return null;
    return buildVisualOverlayAtStep(result.events, targetStep, start, end);
  }, [end, result, start, targetStep]);

  const isCompletedView = result !== null && scrubRatio >= 0.999;
  const statusText = !result
    ? 'Ready'
    : !isCompletedView
      ? `Step ${Math.max(1, targetStep + 1)}/${result.events.length}`
      : result.pathFound
        ? 'Path Found'
        : 'Unreachable';

  const statusToneClass = !result
    ? 'text-[#A3A6BC]'
    : !isCompletedView
      ? 'text-[#C4B0FF]'
      : result.pathFound
        ? 'text-[#5CE1D1]'
        : 'text-rose-300';

  return (
    <div
      data-testid={`arena-card-${algorithmId}`}
      className="flex min-w-0 flex-col rounded-xl border border-[#303348] bg-[#171927] p-3 space-y-2"
    >
      {/* Consistent Card Header */}
      <div className="flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-[#F3F2FA]">{algo.name}</h3>
          <div className="mt-0.5 truncate font-mono text-[11px] text-[#A3A6BC]" title={algo.timeComplexity}>
            {algo.timeComplexity}
          </div>
        </div>
        <span
          className={`shrink-0 text-xs font-medium whitespace-nowrap tabular-nums ${statusToneClass}`}
        >
          {statusText}
        </span>
      </div>

      {/* Preserved Proportional Mini Grid */}
      <div className="overflow-hidden rounded-lg border border-[#303348] bg-[#10111B] p-1.5">
        <div
          className="grid gap-[1px]"
          style={{
            gridTemplateColumns: `repeat(${dimensions.cols}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: dimensions.rows * dimensions.cols }).map((_, idx) => {
            const r = Math.floor(idx / dimensions.cols);
            const c = idx % dimensions.cols;
            const key = coordKey({ row: r, col: c });
            const isStart = start.row === r && start.col === c;
            const isEnd = end.row === r && end.col === c;
            const isWall = walls.has(key);
            const w = weights.get(key) ?? 1;
            const state = overlay?.states.get(key);

            let bg = 'bg-[#171927]';
            if (isStart) bg = 'bg-[#5CE1D1]';
            else if (state === 'unreachable') bg = 'bg-rose-500';
            else if (isEnd) bg = 'bg-[#9B7CFF]';
            else if (isWall) bg = 'bg-[#343952]';
            else if (state === 'path' || state === 'meeting-point') bg = 'bg-[#5CE1D1]';
            else if (state === 'current') bg = 'bg-amber-300';
            else if (state === 'backtracked') bg = 'bg-amber-700/60';
            else if (state === 'frontier' || state === 'frontier-reverse') bg = 'bg-sky-400/60';
            else if (state === 'visited' || state === 'visited-reverse') bg = 'bg-[#9B7CFF]/40';
            else if (w > 1) bg = 'bg-amber-900/40';

            return <div key={key} className={`aspect-square w-full ${bg}`} />;
          })}
        </div>
      </div>

      {/* Consistent 3-Metric Footer */}
      <div className="grid grid-cols-3 gap-2 border-t border-[#303348]/80 pt-2 text-xs tabular-nums">
        <div>
          <div className="text-[10px] text-[#A3A6BC]">Nodes Explored</div>
          <div className="font-mono font-semibold text-[#F3F2FA]">
            {result ? result.metrics.nodesExplored : '—'}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-[#A3A6BC]">Path Length</div>
          <div className="font-mono font-semibold text-[#5CE1D1]">
            {result ? (result.pathFound ? result.metrics.pathLength : 0) : '—'}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-[#A3A6BC]">Total Cost</div>
          <div className="font-mono font-semibold text-[#F3F2FA]">
            {result ? (result.pathFound ? result.metrics.totalCost : '∞') : '—'}
          </div>
        </div>
      </div>
    </div>
  );
}
