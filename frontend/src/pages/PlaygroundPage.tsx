import { useEffect } from 'react';
import { PlaybackControls } from '../controls/PlaybackControls';
import { GridLegend } from '../grid/GridLegend';
import { GridToolbar } from '../grid/GridToolbar';
import { InteractiveGrid } from '../grid/InteractiveGrid';
import { useSimulationController } from '../hooks/useSimulationController';
import { EducationalPanel } from '../instructor/EducationalPanel';
import { useExecutionStore } from '../state/useExecutionStore';
import { MetricsPanel } from '../visualization/MetricsPanel';

export function PlaygroundPage() {
  const status = useExecutionStore((s) => s.status);
  const { pause, resume, stepForward, stepBackward } = useSimulationController();

  // Keyboard shortcuts for desktop ergonomics: Space = Play/Pause, ArrowLeft/Right = Step
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (status === 'playing') pause();
        else resume();
      } else if (e.code === 'ArrowRight' && status !== 'playing') {
        e.preventDefault();
        void stepForward();
      } else if (e.code === 'ArrowLeft' && status !== 'playing') {
        e.preventDefault();
        stepBackward();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pause, resume, status, stepBackward, stepForward]);

  return (
    <div className="mx-auto max-w-[1200px] space-y-3">
      <PlaybackControls />
      <GridToolbar />
      <InteractiveGrid />
      <GridLegend />
      <MetricsPanel />

      {/* Compact inline EducationalPanel for narrow viewports where right InstructorDock hides */}
      <div className="xl:hidden rounded-xl border border-[#303348] bg-[#171927] p-4">
        <EducationalPanel />
      </div>
    </div>
  );
}
