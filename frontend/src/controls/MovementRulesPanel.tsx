import { ALGORITHM_CATALOG } from '../algorithms/catalog';
import { useAlgorithmStore } from '../state/useAlgorithmStore';
import { useExecutionStore } from '../state/useExecutionStore';
import { useGridStore } from '../state/useGridStore';

export function MovementRulesPanel() {
  const movementRules = useGridStore((s) => s.movementRules);
  const setMovementRule = useGridStore((s) => s.setMovementRule);
  const resetExecution = useExecutionStore((s) => s.resetExecution);
  const selectedAlgorithm = useAlgorithmStore((s) => s.selectedAlgorithm);
  const algoMeta = ALGORITHM_CATALOG[selectedAlgorithm];

  const handleToggle = (key: 'allowDiagonal' | 'preventCornerCutting' | 'useWeights') => {
    resetExecution();
    setMovementRule(key, !movementRules[key]);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#303348] bg-[#171927] px-3.5 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-4">
        <label className="inline-flex items-center gap-2 text-[#F3F2FA] cursor-pointer">
          <input
            type="checkbox"
            checked={movementRules.allowDiagonal}
            onChange={() => handleToggle('allowDiagonal')}
            className="h-3.5 w-3.5 rounded accent-[#9B7CFF]"
          />
          <span>8-Direction (Diagonal)</span>
        </label>

        <label
          className={`inline-flex items-center gap-2 cursor-pointer ${
            movementRules.allowDiagonal ? 'text-[#F3F2FA]' : 'text-[#A3A6BC]/50'
          }`}
        >
          <input
            type="checkbox"
            checked={movementRules.preventCornerCutting}
            disabled={!movementRules.allowDiagonal}
            onChange={() => handleToggle('preventCornerCutting')}
            className="h-3.5 w-3.5 rounded accent-[#9B7CFF]"
          />
          <span>Prevent Corner Cutting</span>
        </label>

        <label className="inline-flex items-center gap-2 text-[#F3F2FA] cursor-pointer">
          <input
            type="checkbox"
            checked={movementRules.useWeights}
            onChange={() => handleToggle('useWeights')}
            className="h-3.5 w-3.5 rounded accent-[#5CE1D1]"
          />
          <span>Weighted Terrain Costs</span>
        </label>
      </div>

      <div className="text-[11px] text-[#A3A6BC]">
        {movementRules.useWeights && !algoMeta.constraints.supportsWeights ? (
          <span className="text-amber-300">
            Note: {algoMeta.shortName} ignores terrain weights (treats edges uniformly).
          </span>
        ) : (
          <span>
            {movementRules.allowDiagonal ? 'Octile heuristic · √2 diagonal cost' : 'Manhattan · 4-neighbor movement'}
          </span>
        )}
      </div>
    </div>
  );
}
