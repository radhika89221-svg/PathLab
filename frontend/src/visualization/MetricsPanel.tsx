import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { ALGORITHM_CATALOG } from '../algorithms/catalog';
import { StatusTag } from '../components/ui/StatusTag';
import { useAlgorithmStore } from '../state/useAlgorithmStore';
import { useExecutionStore } from '../state/useExecutionStore';
import { useGridStore } from '../state/useGridStore';
import { coordKey } from '../utils/gridMath';

export function MetricsPanel() {
  const [showDetails, setShowDetails] = useState(false);

  const selectedAlgorithm = useAlgorithmStore((s) => s.selectedAlgorithm);
  const algo = ALGORITHM_CATALOG[selectedAlgorithm];

  const status = useExecutionStore((s) => s.status);
  const runResult = useExecutionStore((s) => s.runResult);
  const currentStepIndex = useExecutionStore((s) => s.currentStepIndex);
  const overlay = useExecutionStore((s) => s.overlay);

  const inspectedCell = useGridStore((s) => s.inspectedCell);
  const weights = useGridStore((s) => s.weights);
  const walls = useGridStore((s) => s.walls);

  const activeEvent =
    runResult && currentStepIndex >= 0 ? runResult.events[currentStepIndex] : undefined;

  const inspectedKey = inspectedCell ? coordKey(inspectedCell) : null;
  const inspectedMetrics = inspectedKey ? overlay.cellMetrics.get(inspectedKey) : undefined;
  const inspectedState = inspectedKey ? overlay.states.get(inspectedKey) : undefined;

  const statusLabel =
    status === 'idle'
      ? 'Ready'
      : status === 'ready'
        ? 'Prepared'
        : status === 'playing'
          ? 'Running'
          : status === 'paused'
            ? 'Paused'
            : status === 'completed'
              ? 'Path Found'
              : status === 'no-path'
                ? 'Unreachable'
                : 'Error';

  const statusTone =
    status === 'completed'
      ? 'aqua'
      : status === 'playing'
        ? 'violet'
        : status === 'no-path' || status === 'error'
          ? 'rose'
          : 'neutral';

  const metrics = runResult?.metrics;

  return (
    <div className="rounded-xl border border-[#303348] bg-[#171927] px-4 py-3 space-y-3">
      {/* Primary Metrics Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-7">
          <div>
            <div className="text-[11px] text-[#A3A6BC]">Nodes Explored</div>
            <div className="font-mono text-sm font-semibold tabular-nums text-[#F3F2FA]">
              {metrics ? metrics.nodesExplored : '—'}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#A3A6BC]">Path Length</div>
            <div className="font-mono text-sm font-semibold tabular-nums text-[#5CE1D1]">
              {metrics ? (runResult?.pathFound ? metrics.pathLength : '0') : '—'}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#A3A6BC]">Total Cost</div>
            <div className="font-mono text-sm font-semibold tabular-nums text-[#F3F2FA]">
              {metrics ? (runResult?.pathFound ? metrics.totalCost : '∞') : '—'}
            </div>
          </div>

          {metrics && metrics.executionTimeMs !== null && (
            <div>
              <div className="text-[11px] text-[#A3A6BC]">Execution Time</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#F3F2FA]">
                {metrics.executionTimeMs} ms
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <StatusTag tone={statusTone}>{statusLabel}</StatusTag>
          <button
            type="button"
            aria-expanded={showDetails}
            onClick={() => setShowDetails((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md border border-[#303348] bg-[#10111B] px-2.5 py-1 text-[11px] font-medium text-[#A3A6BC] transition-colors hover:border-[#474C6B] hover:text-[#F3F2FA] cursor-pointer"
          >
            <span>Details</span>
            <ChevronDown
              className={`h-3 w-3 transition-transform duration-150 ${
                showDetails ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {runResult?.warnings && runResult.warnings.length > 0 && (
        <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {runResult.warnings[0]}
        </div>
      )}

      {/* Expandable Secondary Telemetry & Cell Inspector */}
      {showDetails && (
        <div className="space-y-3 border-t border-[#303348] pt-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[#A3A6BC]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[#F3F2FA]">{algo.name}</span>
              <span aria-hidden="true">·</span>
              <span>
                Time <strong className="font-mono text-[#F3F2FA]">{algo.timeComplexity}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Space <strong className="font-mono text-[#F3F2FA]">{algo.spaceComplexity}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>{algo.constraints.guaranteesShortestPath ? 'Optimal' : 'Non-optimal'}</span>
            </div>
            <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums">
              <span>Peak Frontier: {metrics ? metrics.frontierPeakSize : '—'}</span>
              <span>
                Step: {runResult ? `${currentStepIndex + 1}/${metrics?.totalSteps ?? 0}` : '0/0'}
              </span>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg bg-[#10111B]/75 px-3 py-2">
              <div className="text-[11px] font-medium text-[#A3A6BC]">Step Event</div>
              <p className="mt-1 text-[#F3F2FA]">
                {activeEvent ? activeEvent.message : 'Run or step through the simulation to inspect events.'}
              </p>
            </div>

            <div className="rounded-lg bg-[#10111B]/75 px-3 py-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#A3A6BC]">Cell Inspector</span>
                {inspectedCell && (
                  <span className="font-mono text-[11px] text-[#5CE1D1]">
                    ({inspectedCell.row}, {inspectedCell.col})
                  </span>
                )}
              </div>
              {inspectedCell && inspectedKey ? (
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#F3F2FA]">
                  <span>
                    state: {walls.has(inspectedKey) ? 'wall' : inspectedState ?? 'unvisited'}
                  </span>
                  <span>weight: {weights.get(inspectedKey) ?? 1}</span>
                  {inspectedMetrics?.distance !== undefined && (
                    <span>dist: {inspectedMetrics.distance}</span>
                  )}
                  {inspectedMetrics?.gScore !== undefined && (
                    <span>g: {inspectedMetrics.gScore}</span>
                  )}
                  {inspectedMetrics?.hScore !== undefined && (
                    <span>h: {inspectedMetrics.hScore}</span>
                  )}
                  {inspectedMetrics?.fScore !== undefined && (
                    <span>f: {inspectedMetrics.fScore}</span>
                  )}
                  {inspectedMetrics?.depth !== undefined && (
                    <span>depth: {inspectedMetrics.depth}</span>
                  )}
                  {inspectedMetrics?.parent && (
                    <span>
                      parent: ({inspectedMetrics.parent.row},{inspectedMetrics.parent.col})
                    </span>
                  )}
                </div>
              ) : (
                <p className="mt-1 text-[#A3A6BC]">
                  Hover any cell to inspect scores, depth, and parent.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
