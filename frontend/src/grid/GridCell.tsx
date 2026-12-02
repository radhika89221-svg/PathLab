import { Flag, MapPin, X } from 'lucide-react';
import { memo } from 'react';
import type { CellInspectionMetrics, CellVisualState, GridCoordinate } from '../types/grid';

interface GridCellProps {
  row: number;
  col: number;
  isWall: boolean;
  weight: number;
  visualState: CellVisualState;
  metrics?: CellInspectionMetrics;
  isInspected: boolean;
  showMetricValues: boolean;
  onPointerDown: (coord: GridCoordinate) => void;
  onPointerEnter: (coord: GridCoordinate) => void;
}

function getCellAppearance(
  visualState: CellVisualState,
  isWall: boolean,
  weight: number,
): string {
  if (visualState === 'start') {
    return 'bg-[#5CE1D1] text-[#10111B] border-[#5CE1D1] font-semibold';
  }
  if (visualState === 'end') {
    return 'bg-[#9B7CFF] text-[#10111B] border-[#9B7CFF] font-semibold';
  }
  if (visualState === 'unreachable') {
    return 'bg-rose-500/25 text-rose-200 border-rose-400';
  }
  if (isWall || visualState === 'wall') {
    return 'bg-[#343952] border-[#424866]';
  }
  if (visualState === 'meeting-point') {
    return 'bg-[#5CE1D1] text-[#10111B] border-white ring-1 ring-white';
  }
  if (visualState === 'path') {
    return 'bg-[#5CE1D1]/85 text-[#10111B] border-[#8BF2E5]';
  }
  if (visualState === 'current') {
    return 'bg-amber-300 text-[#10111B] border-white ring-1 ring-white';
  }
  if (visualState === 'backtracked') {
    return 'bg-amber-700/45 text-amber-200 border-amber-500/45';
  }
  if (visualState === 'frontier') {
    return 'bg-sky-500/35 text-sky-100 border-sky-400/70';
  }
  if (visualState === 'frontier-reverse') {
    return 'bg-fuchsia-500/35 text-fuchsia-100 border-fuchsia-400/70';
  }
  if (visualState === 'visited') {
    return 'bg-[#9B7CFF]/32 text-[#E5DFFF] border-[#9B7CFF]/40';
  }
  if (visualState === 'visited-reverse') {
    return 'bg-rose-500/28 text-rose-100 border-rose-400/40';
  }

  // Unvisited cell: show weighted terrain tints clearly
  if (weight >= 10) {
    return 'bg-amber-900/35 text-amber-200 border-amber-600/35';
  }
  if (weight >= 5) {
    return 'bg-indigo-900/40 text-indigo-200 border-indigo-500/35';
  }
  if (weight >= 2) {
    return 'bg-slate-800/75 text-slate-300 border-[#303348]';
  }

  return 'bg-[#131522] text-[#A3A6BC] border-[#26293B] hover:border-[#4B5174]';
}

export const GridCellView = memo(function GridCellView({
  row,
  col,
  isWall,
  weight,
  visualState,
  metrics,
  isInspected,
  showMetricValues,
  onPointerDown,
  onPointerEnter,
}: GridCellProps) {
  const appearance = getCellAppearance(visualState, isWall, weight);
  const compactMetric =
    metrics?.fScore !== undefined
      ? Math.round(metrics.fScore)
      : metrics?.distance !== undefined
        ? Math.round(metrics.distance)
        : metrics?.depth !== undefined
          ? metrics.depth
          : null;

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        onPointerDown({ row, col });
      }}
      onPointerEnter={() => onPointerEnter({ row, col })}
      aria-label={`Cell row ${row} col ${col}${isWall ? ' wall' : ''}${
        weight > 1 ? ` weight ${weight}` : ''
      } state ${visualState}`}
      className={`relative flex aspect-square w-full items-center justify-center border text-[9px] leading-none select-none transition-colors duration-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#5CE1D1] cursor-crosshair ${appearance} ${
        isInspected ? 'ring-2 ring-white z-10' : ''
      }`}
    >
      {visualState === 'start' ? (
        <MapPin className="h-3.5 w-3.5 stroke-[2.25]" />
      ) : visualState === 'end' ? (
        <Flag className="h-3.5 w-3.5 stroke-[2.25]" />
      ) : visualState === 'unreachable' ? (
        <X className="h-3.5 w-3.5 stroke-[2.5]" />
      ) : visualState === 'path' ? (
        <span className="h-1.5 w-1.5 rounded-full bg-[#10111B]" />
      ) : !isWall && weight > 1 && visualState === 'unvisited' ? (
        <span className="font-mono font-medium">{weight}</span>
      ) : showMetricValues && compactMetric !== null && !isWall ? (
        <span className="font-mono text-[8px] opacity-90">{compactMetric}</span>
      ) : null}
    </button>
  );
});
