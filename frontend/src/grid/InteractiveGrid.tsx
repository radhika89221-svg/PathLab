import { useCallback, useEffect, useRef, useState } from 'react';
import { useExecutionStore } from '../state/useExecutionStore';
import { useGridStore } from '../state/useGridStore';
import { useUIStore } from '../state/useUIStore';
import type { GridCoordinate } from '../types/grid';
import { coordKey, coordsEqual } from '../utils/gridMath';
import { GridCellView } from './GridCell';

interface InteractiveGridProps {
  showMetricValues?: boolean;
}

export function InteractiveGrid({ showMetricValues = true }: InteractiveGridProps) {
  const dimensions = useGridStore((s) => s.dimensions);
  const start = useGridStore((s) => s.start);
  const end = useGridStore((s) => s.end);
  const walls = useGridStore((s) => s.walls);
  const weights = useGridStore((s) => s.weights);
  const inspectedCell = useGridStore((s) => s.inspectedCell);

  const setStart = useGridStore((s) => s.setStart);
  const setEnd = useGridStore((s) => s.setEnd);
  const toggleWall = useGridStore((s) => s.toggleWall);
  const setCellWeight = useGridStore((s) => s.setCellWeight);
  const eraseCell = useGridStore((s) => s.eraseCell);
  const setInspectedCell = useGridStore((s) => s.setInspectedCell);

  const activeBrush = useUIStore((s) => s.activeBrush);

  const overlay = useExecutionStore((s) => s.overlay);
  const executionStatus = useExecutionStore((s) => s.status);
  const resetExecution = useExecutionStore((s) => s.resetExecution);

  const [dragMode, setDragMode] = useState<'none' | 'start' | 'end' | 'paint' | 'erase'>('none');
  const isPointerDown = useRef(false);

  useEffect(() => {
    const onPointerUp = () => {
      isPointerDown.current = false;
      setDragMode('none');
    };
    window.addEventListener('pointerup', onPointerUp);
    return () => window.removeEventListener('pointerup', onPointerUp);
  }, []);

  const applyBrushAt = useCallback(
    (coord: GridCoordinate, modeOverride?: 'paint' | 'erase') => {
      if (executionStatus !== 'idle') {
        resetExecution();
      }

      if (modeOverride === 'erase' || activeBrush === 'erase') {
        eraseCell(coord);
        return;
      }

      switch (activeBrush) {
        case 'start':
          setStart(coord);
          break;
        case 'end':
          setEnd(coord);
          break;
        case 'wall':
          toggleWall(coord, true);
          break;
        case 'weight-2':
          setCellWeight(coord, 2);
          break;
        case 'weight-5':
          setCellWeight(coord, 5);
          break;
        case 'weight-10':
          setCellWeight(coord, 10);
          break;
      }
    },
    [
      activeBrush,
      eraseCell,
      executionStatus,
      resetExecution,
      setCellWeight,
      setEnd,
      setStart,
      toggleWall,
    ],
  );

  const handlePointerDown = useCallback(
    (coord: GridCoordinate) => {
      setInspectedCell(coord);

      if (coordsEqual(coord, start)) {
        isPointerDown.current = true;
        setDragMode('start');
        return;
      }
      if (coordsEqual(coord, end)) {
        isPointerDown.current = true;
        setDragMode('end');
        return;
      }

      isPointerDown.current = true;
      const key = coordKey(coord);
      if (activeBrush === 'wall' && walls.has(key)) {
        setDragMode('erase');
        applyBrushAt(coord, 'erase');
      } else {
        setDragMode('paint');
        applyBrushAt(coord);
      }
    },
    [activeBrush, applyBrushAt, end, setInspectedCell, start, walls],
  );

  const handlePointerEnter = useCallback(
    (coord: GridCoordinate) => {
      setInspectedCell(coord);
      if (!isPointerDown.current) return;

      if (dragMode === 'start') {
        if (executionStatus !== 'idle') resetExecution();
        setStart(coord);
      } else if (dragMode === 'end') {
        if (executionStatus !== 'idle') resetExecution();
        setEnd(coord);
      } else if (dragMode === 'erase') {
        applyBrushAt(coord, 'erase');
      } else if (dragMode === 'paint') {
        applyBrushAt(coord);
      }
    },
    [applyBrushAt, dragMode, executionStatus, resetExecution, setEnd, setInspectedCell, setStart],
  );

  const cells: React.ReactNode[] = [];
  for (let r = 0; r < dimensions.rows; r++) {
    for (let c = 0; c < dimensions.cols; c++) {
      const key = `${r},${c}`;
      const isWall = walls.has(key);
      const weight = weights.get(key) ?? 1;
      const isStart = start.row === r && start.col === c;
      const isEnd = end.row === r && end.col === c;

      const overlayState = overlay.states.get(key);
      const visualState =
        overlayState ?? (isStart ? 'start' : isEnd ? 'end' : isWall ? 'wall' : 'unvisited');

      const metrics = overlay.cellMetrics.get(key);
      const isInspected =
        inspectedCell !== null && inspectedCell.row === r && inspectedCell.col === c;

      cells.push(
        <GridCellView
          key={key}
          row={r}
          col={c}
          isWall={isWall}
          weight={weight}
          visualState={visualState}
          metrics={metrics}
          isInspected={isInspected}
          showMetricValues={showMetricValues}
          onPointerDown={handlePointerDown}
          onPointerEnter={handlePointerEnter}
        />,
      );
    }
  }

  return (
    <div
      data-testid="interactive-grid"
      className="w-full overflow-auto rounded-xl border border-[#303348] bg-[#10111B] p-3.5"
    >
      <div
        className="mx-auto grid gap-[1px] bg-[#222538]/40"
        style={{
          gridTemplateColumns: `repeat(${dimensions.cols}, minmax(12px, 1fr))`,
          maxWidth: `${dimensions.cols * 32}px`,
        }}
      >
        {cells}
      </div>
    </div>
  );
}
