import {
  AlertTriangle,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { ALGORITHM_CATALOG, ALGORITHM_LIST } from '../algorithms/catalog';
import { Button } from '../components/ui/Button';
import { useSimulationController } from '../hooks/useSimulationController';
import { buildIntroTutorMessage } from '../services/tutorScriptService';
import { useAlgorithmStore } from '../state/useAlgorithmStore';
import { useAvatarStore } from '../state/useAvatarStore';
import { useExecutionStore } from '../state/useExecutionStore';
import { useGridStore } from '../state/useGridStore';
import { usePlaybackStore } from '../state/usePlaybackStore';
import type { AlgorithmId } from '../types/algorithm';

const SPEED_PRESETS = [
  { label: 'Slow', ms: 140, batch: 1 },
  { label: 'Medium', ms: 45, batch: 1 },
  { label: 'Fast', ms: 16, batch: 2 },
  { label: 'Turbo', ms: 10, batch: 6 },
];

export function PlaybackControls() {
  const selectedAlgorithm = useAlgorithmStore((s) => s.selectedAlgorithm);
  const selectAlgorithm = useAlgorithmStore((s) => s.selectAlgorithm);

  const status = useExecutionStore((s) => s.status);
  const runResult = useExecutionStore((s) => s.runResult);
  const currentStepIndex = useExecutionStore((s) => s.currentStepIndex);
  const resetExecution = useExecutionStore((s) => s.resetExecution);

  const movementRules = useGridStore((s) => s.movementRules);

  const speedMs = usePlaybackStore((s) => s.speedMs);
  const stepsPerTick = usePlaybackStore((s) => s.stepsPerTick);
  const setSpeedMs = usePlaybackStore((s) => s.setSpeedMs);
  const setStepsPerTick = usePlaybackStore((s) => s.setStepsPerTick);

  const setTutorMessage = useAvatarStore((s) => s.setTutorMessage);
  const setExpression = useAvatarStore((s) => s.setExpression);

  const {
    runAndPlay,
    pause,
    resume,
    stepForward,
    stepBackward,
    scrubToStep,
    resetPlayback,
  } = useSimulationController();

  const algoMeta = ALGORITHM_CATALOG[selectedAlgorithm];
  const ignoresWeightsWarning =
    movementRules.useWeights && !algoMeta.constraints.supportsWeights;

  const totalSteps = runResult?.events.length ?? 0;
  const isPlaying = status === 'playing';
  const isPaused = status === 'paused';
  const isFinished = status === 'completed' || status === 'no-path';
  const hasRun = runResult !== null;

  const handleAlgorithmChange = (id: AlgorithmId) => {
    selectAlgorithm(id);
    resetExecution();
    const intro = buildIntroTutorMessage(id);
    setTutorMessage(intro);
    setExpression(intro.expression);
  };

  return (
    <div className="rounded-xl border border-[#303348] bg-[#171927] px-3.5 py-2.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Algorithm & Primary Transport */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="playground-algorithm-select" className="sr-only">
              Algorithm
            </label>
            <select
              id="playground-algorithm-select"
              value={selectedAlgorithm}
              onChange={(e) => handleAlgorithmChange(e.target.value as AlgorithmId)}
              className="h-8 rounded-lg border border-[#303348] bg-[#10111B] px-2.5 text-xs font-medium text-[#F3F2FA] focus:outline-none focus:ring-2 focus:ring-[#9B7CFF]/60"
            >
              {ALGORITHM_LIST.map((algo) => (
                <option key={algo.id} value={algo.id}>
                  {algo.name}
                </option>
              ))}
            </select>

            {ignoresWeightsWarning && (
              <span
                title={`${algoMeta.shortName} ignores terrain weights and treats all passable edges uniformly.`}
                aria-label={`${algoMeta.shortName} ignores terrain weights`}
                className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-200 whitespace-nowrap"
              >
                <AlertTriangle className="h-3 w-3 shrink-0 text-amber-300" />
                <span className="hidden sm:inline">Ignores weights</span>
              </span>
            )}
          </div>

          <div className="h-5 w-px bg-[#303348] hidden sm:block" aria-hidden="true" />

          {/* State-aware Transport Buttons */}
          <div className="flex items-center gap-1.5">
            {isPlaying ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={pause}
                icon={<Pause className="h-3.5 w-3.5 text-amber-300" />}
              >
                Pause
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={isPaused || status === 'ready' ? resume : runAndPlay}
                icon={<Play className="h-3.5 w-3.5" />}
              >
                {isPaused ? 'Resume' : isFinished ? 'Replay' : 'Run Simulation'}
              </Button>
            )}

            <button
              type="button"
              onClick={stepBackward}
              disabled={!hasRun || currentStepIndex <= 0 || isPlaying}
              title="Step backward (←)"
              aria-label="Step backward"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#303348] bg-[#10111B] text-[#A3A6BC] transition-colors hover:border-[#474C6B] hover:text-[#F3F2FA] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={stepForward}
              disabled={isPlaying || (hasRun && currentStepIndex >= totalSteps - 1)}
              title="Step forward (→)"
              aria-label="Step forward"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#303348] bg-[#10111B] text-[#A3A6BC] transition-colors hover:border-[#474C6B] hover:text-[#F3F2FA] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>

            {status !== 'idle' && (
              <button
                type="button"
                onClick={resetPlayback}
                title="Reset simulation run"
                aria-label="Reset Run"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#303348] bg-[#10111B] text-[#A3A6BC] transition-colors hover:border-[#474C6B] hover:text-[#F3F2FA] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-0.5 rounded-lg border border-[#303348] bg-[#10111B] p-0.5">
          {SPEED_PRESETS.map((preset) => {
            const active = speedMs === preset.ms && stepsPerTick === preset.batch;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setSpeedMs(preset.ms);
                  setStepsPerTick(preset.batch);
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#222538] text-[#5CE1D1]'
                    : 'text-[#A3A6BC] hover:text-[#F3F2FA]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Timeline Scrubber */}
      <div className="flex items-center gap-3 border-t border-[#303348]/70 pt-2">
        <label htmlFor="step-scrubber" className="text-[11px] text-[#A3A6BC] whitespace-nowrap">
          Timeline
        </label>
        <input
          id="step-scrubber"
          type="range"
          min={0}
          max={Math.max(0, totalSteps - 1)}
          value={Math.max(0, currentStepIndex)}
          disabled={!runResult || totalSteps === 0 || isPlaying}
          onChange={(e) => scrubToStep(Number(e.target.value))}
          className="h-1.5 flex-1 accent-[#9B7CFF] cursor-pointer disabled:opacity-40"
        />
        <span className="min-w-[4.5rem] text-right font-mono text-[11px] tabular-nums text-[#F3F2FA] whitespace-nowrap">
          {runResult ? `${currentStepIndex + 1} / ${totalSteps}` : '0 / 0'}
        </span>
      </div>
    </div>
  );
}
