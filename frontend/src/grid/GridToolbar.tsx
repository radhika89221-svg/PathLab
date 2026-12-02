import {
  BrickWall,
  Eraser,
  Flag,
  Grid2X2,
  MapPin,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Weight,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ALGORITHM_CATALOG } from '../algorithms/catalog';
import { Button } from '../components/ui/Button';
import { useAlgorithmStore } from '../state/useAlgorithmStore';
import { useExecutionStore } from '../state/useExecutionStore';
import { useGridStore } from '../state/useGridStore';
import { useUIStore } from '../state/useUIStore';
import type { GridBrushTool } from '../types/ui';

const BRUSH_OPTIONS: Array<{
  id: GridBrushTool;
  label: string;
  short: string;
}> = [
  { id: 'wall', label: 'Draw Walls', short: 'Wall' },
  { id: 'erase', label: 'Erase Cells', short: 'Erase' },
  { id: 'start', label: 'Place Start Node', short: 'Start' },
  { id: 'end', label: 'Place Destination', short: 'Goal' },
  { id: 'weight-2', label: 'Paint Weight 2', short: 'W:2' },
  { id: 'weight-5', label: 'Paint Weight 5', short: 'W:5' },
  { id: 'weight-10', label: 'Paint Weight 10', short: 'W:10' },
];

const GRID_SIZES = [
  { label: 'Small (11×17)', rows: 11, cols: 17 },
  { label: 'Standard (15×25)', rows: 15, cols: 25 },
  { label: 'Large (20×33)', rows: 20, cols: 33 },
];

export function GridToolbar() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const activeBrush = useUIStore((s) => s.activeBrush);
  const setActiveBrush = useUIStore((s) => s.setActiveBrush);

  const dimensions = useGridStore((s) => s.dimensions);
  const movementRules = useGridStore((s) => s.movementRules);
  const setDimensions = useGridStore((s) => s.setDimensions);
  const setMovementRule = useGridStore((s) => s.setMovementRule);
  const applyMaze = useGridStore((s) => s.applyMaze);
  const applyRandomObstacles = useGridStore((s) => s.applyRandomObstacles);
  const clearObstaclesAndWeights = useGridStore((s) => s.clearObstaclesAndWeights);
  const loadPresetLayout = useGridStore((s) => s.loadPresetLayout);

  const selectedAlgorithm = useAlgorithmStore((s) => s.selectedAlgorithm);
  const algoMeta = ALGORITHM_CATALOG[selectedAlgorithm];

  const resetExecution = useExecutionStore((s) => s.resetExecution);

  useEffect(() => {
    if (!settingsOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    const handlePointerDown = (e: PointerEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [settingsOpen]);

  const handleEnvironmentMutation = (fn: () => void) => {
    resetExecution();
    fn();
  };

  const handleRuleToggle = (key: 'allowDiagonal' | 'preventCornerCutting' | 'useWeights') => {
    resetExecution();
    setMovementRule(key, !movementRules[key]);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#303348] bg-[#171927] px-3 py-2">
      {/* Drawing Brushes */}
      <div
        role="toolbar"
        aria-label="Grid editing tools"
        className="flex flex-wrap items-center gap-0.5 rounded-lg border border-[#303348] bg-[#10111B] p-0.5"
      >
        {BRUSH_OPTIONS.map((tool) => {
          const active = activeBrush === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setActiveBrush(tool.id)}
              title={tool.label}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#9B7CFF] text-[#10111B] font-semibold'
                  : 'text-[#A3A6BC] hover:bg-[#222538] hover:text-[#F3F2FA]'
              }`}
            >
              {tool.id === 'wall' && <BrickWall className="h-3 w-3" />}
              {tool.id === 'erase' && <Eraser className="h-3 w-3" />}
              {tool.id === 'start' && <MapPin className="h-3 w-3" />}
              {tool.id === 'end' && <Flag className="h-3 w-3" />}
              {tool.id.startsWith('weight') && <Weight className="h-3 w-3" />}
              <span>{tool.short}</span>
            </button>
          );
        })}
      </div>

      {/* Quick Actions & Advanced Grid Settings Popover */}
      <div className="relative flex items-center gap-1.5" ref={popoverRef}>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => handleEnvironmentMutation(clearObstaclesAndWeights)}
          title="Clear walls and weights"
          icon={<Trash2 className="h-3.5 w-3.5" />}
        >
          Clear Grid
        </Button>

        <Button
          size="sm"
          variant={settingsOpen ? 'secondary' : 'ghost'}
          aria-expanded={settingsOpen}
          aria-haspopup="dialog"
          onClick={() => setSettingsOpen((prev) => !prev)}
          className="border border-[#303348]"
          icon={<SlidersHorizontal className="h-3.5 w-3.5 text-[#5CE1D1]" />}
        >
          Grid Settings
        </Button>

        {settingsOpen && (
          <div
            role="dialog"
            aria-label="Grid Settings"
            className="absolute right-0 top-10 z-30 w-80 rounded-xl border border-[#303348] bg-[#1B1D2C] p-4 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#303348] pb-2.5">
              <span className="text-xs font-semibold text-[#F3F2FA]">
                Grid & Movement Settings
              </span>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close grid settings"
                className="rounded p-1 text-[#A3A6BC] hover:bg-[#222538] hover:text-[#F3F2FA] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Grid Size & Presets */}
            <div className="space-y-2.5 text-xs">
              <div>
                <label htmlFor="grid-size-select" className="mb-1 block text-[11px] text-[#A3A6BC]">
                  Grid Size
                </label>
                <select
                  id="grid-size-select"
                  value={`${dimensions.rows}x${dimensions.cols}`}
                  onChange={(e) => {
                    const [r, c] = e.target.value.split('x').map(Number);
                    handleEnvironmentMutation(() => setDimensions(r, c));
                  }}
                  className="h-8 w-full rounded-md border border-[#303348] bg-[#10111B] px-2.5 text-xs text-[#F3F2FA] focus:outline-none focus:ring-1 focus:ring-[#9B7CFF]"
                >
                  {GRID_SIZES.map((sz) => (
                    <option key={sz.label} value={`${sz.rows}x${sz.cols}`}>
                      {sz.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="grid-preset-select"
                  className="mb-1 block text-[11px] text-[#A3A6BC]"
                >
                  Scenario Preset
                </label>
                <select
                  id="grid-preset-select"
                  aria-label="Load educational grid preset"
                  defaultValue=""
                  onChange={(e) => {
                    const val = e.target.value as 'weighted-detour' | 'u-trap' | 'open-field' | '';
                    if (!val) return;
                    handleEnvironmentMutation(() => loadPresetLayout(val));
                    e.target.value = '';
                  }}
                  className="h-8 w-full rounded-md border border-[#303348] bg-[#10111B] px-2.5 text-xs text-[#F3F2FA] focus:outline-none focus:ring-1 focus:ring-[#9B7CFF]"
                >
                  <option value="" disabled>
                    Choose preset layout...
                  </option>
                  <option value="weighted-detour">Weighted Detour (10x)</option>
                  <option value="u-trap">U-Shaped Trap (Greedy vs A*)</option>
                  <option value="open-field">Open Field</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleEnvironmentMutation(applyMaze)}
                  icon={<Grid2X2 className="h-3.5 w-3.5 text-[#5CE1D1]" />}
                >
                  Generate Maze
                </Button>

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleEnvironmentMutation(applyRandomObstacles)}
                  icon={<Shuffle className="h-3.5 w-3.5" />}
                >
                  Randomize
                </Button>
              </div>
            </div>

            {/* Movement Rules */}
            <div className="space-y-2 border-t border-[#303348] pt-3 text-xs">
              <div className="text-[11px] font-medium text-[#A3A6BC]">Movement Rules</div>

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

              <p className="pt-1 text-[11px] leading-relaxed text-[#A3A6BC]">
                {movementRules.useWeights && !algoMeta.constraints.supportsWeights ? (
                  <span className="text-amber-300">
                    {algoMeta.shortName} ignores terrain weights and treats edges uniformly.
                  </span>
                ) : movementRules.allowDiagonal ? (
                  'Octile heuristic with √2 diagonal movement cost.'
                ) : (
                  'Manhattan 4-neighbor orthogonal movement.'
                )}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
