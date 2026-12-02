
import { useCallback, useEffect, useRef } from 'react';
import type { ExecutionHandle } from '../execution/engineInterface';
import { getExecutionEngine } from '../execution/engineRegistry';
import { createExecutionRequest } from '../execution/requestFactory';
import { EngineProviderId } from '../execution/types';
import {
  buildIntroTutorMessage,
  buildTutorMessageFromEvent,
} from '../services/tutorScriptService';
import { useAlgorithmStore } from '../state/useAlgorithmStore';
import { useAvatarStore } from '../state/useAvatarStore';
import { useExecutionStore } from '../state/useExecutionStore';
import { useGridStore } from '../state/useGridStore';
import { usePlaybackStore } from '../state/usePlaybackStore';

export function useSimulationController() {
  const selectedAlgorithm = useAlgorithmStore((s) => s.selectedAlgorithm);
  const dimensions = useGridStore((s) => s.dimensions);
  const start = useGridStore((s) => s.start);
  const end = useGridStore((s) => s.end);
  const walls = useGridStore((s) => s.walls);
  const weights = useGridStore((s) => s.weights);
  const movementRules = useGridStore((s) => s.movementRules);

  const activeEngineId = useExecutionStore((s) => s.activeEngineId);
  const status = useExecutionStore((s) => s.status);
  const runResult = useExecutionStore((s) => s.runResult);
  const currentStepIndex = useExecutionStore((s) => s.currentStepIndex);
  const beginExecution = useExecutionStore((s) => s.beginExecution);
  const setConnectionState = useExecutionStore((s) => s.setConnectionState);
  const setRunResult = useExecutionStore((s) => s.setRunResult);
  const setStepIndex = useExecutionStore((s) => s.setStepIndex);
  const setStatus = useExecutionStore((s) => s.setStatus);
  const setError = useExecutionStore((s) => s.setError);
  const resetExecution = useExecutionStore((s) => s.resetExecution);

  // Use Java for BFS and preserve the selected engine for other algorithms.
  const engineProviderId = EngineProviderId.JAVA;

  const speedMs = usePlaybackStore((s) => s.speedMs);
  const stepsPerTick = usePlaybackStore((s) => s.stepsPerTick);

  const setTutorMessage = useAvatarStore((s) => s.setTutorMessage);
  const setExpression = useAvatarStore((s) => s.setExpression);
  const stopSpeaking = useAvatarStore((s) => s.stopSpeaking);

  const activeHandleRef = useRef<ExecutionHandle | null>(null);

  // Subscribe to the connection state of the selected execution engine.
  useEffect(() => {
    const engine = getExecutionEngine(engineProviderId);

    return engine.subscribeConnectionState((snapshot) => {
      setConnectionState(snapshot);
    });
  }, [engineProviderId, setConnectionState]);

  useEffect(() => {
    return () => {
      activeHandleRef.current?.cancel();
      activeHandleRef.current = null;
    };
  }, []);

  const syncTutorToStep = useCallback(
    (stepIdx: number, events = runResult?.events, immediateText = false) => {
      const ev = events?.[stepIdx];
      const msg = buildTutorMessageFromEvent(selectedAlgorithm, ev);
      setTutorMessage(msg, { autoSpeak: true, immediateText });
      setExpression(msg.expression);
    },
    [runResult?.events, selectedAlgorithm, setExpression, setTutorMessage],
  );

  const executeThroughActiveEngine = useCallback(async () => {
    activeHandleRef.current?.cancel();

    const engine = getExecutionEngine(engineProviderId);

    const request = createExecutionRequest({
      algorithmId: selectedAlgorithm,
      dimensions,
      start,
      end,
      walls,
      weights,
      movementRules,
    });

    const handle = engine.startExecution(request);
    activeHandleRef.current = handle;

    beginExecution(handle.runId);

    try {
      const result = await handle.result;

      if (activeHandleRef.current?.runId === handle.runId) {
        activeHandleRef.current = null;
      }

      return result;
    } catch (err) {
      if (activeHandleRef.current?.runId === handle.runId) {
        activeHandleRef.current = null;
      }

      throw err;
    }
  }, [
    engineProviderId,
    beginExecution,
    dimensions,
    end,
    movementRules,
    selectedAlgorithm,
    start,
    walls,
    weights,
  ]);

  const runAndPlay = useCallback(async () => {
    try {
      const result = await executeThroughActiveEngine();

      setRunResult(result, start, end, false);
      setStatus('playing');
      syncTutorToStep(0, result.events, speedMs < 250);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed.');
    }
  }, [
    end,
    executeThroughActiveEngine,
    setError,
    setRunResult,
    setStatus,
    speedMs,
    start,
    syncTutorToStep,
  ]);

  const prepareWithoutPlaying = useCallback(async () => {
    const result = await executeThroughActiveEngine();

    setRunResult(result, start, end, false);
    syncTutorToStep(0, result.events);

    return result;
  }, [end, executeThroughActiveEngine, setRunResult, start, syncTutorToStep]);

  const pause = useCallback(() => {
    if (status === 'playing') {
      setStatus('paused');
      stopSpeaking();
    }
  }, [setStatus, status, stopSpeaking]);

  const resume = useCallback(() => {
    if (status === 'paused' || status === 'ready') {
      setStatus('playing');
    } else if (status === 'idle' || status === 'completed' || status === 'no-path') {
      void runAndPlay();
    }
  }, [runAndPlay, setStatus, status]);

  const stepForward = useCallback(async () => {
    if (!runResult) {
      try {
        const created = await prepareWithoutPlaying();

        if (created.events.length > 1) {
          setStepIndex(1, start, end);
          syncTutorToStep(1, created.events);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Simulation failed.');
      }

      return;
    }

    const next = Math.min(runResult.events.length - 1, currentStepIndex + 1);

    setStepIndex(next, start, end);
    syncTutorToStep(next, runResult.events);
  }, [
    currentStepIndex,
    end,
    prepareWithoutPlaying,
    runResult,
    setError,
    setStepIndex,
    start,
    syncTutorToStep,
  ]);

  const stepBackward = useCallback(() => {
    if (!runResult) return;

    const prev = Math.max(0, currentStepIndex - 1);

    setStepIndex(prev, start, end);
    syncTutorToStep(prev, runResult.events);
  }, [currentStepIndex, end, runResult, setStepIndex, start, syncTutorToStep]);

  const scrubToStep = useCallback(
    (stepIdx: number) => {
      if (!runResult) return;

      setStepIndex(stepIdx, start, end);
      syncTutorToStep(stepIdx, runResult.events);
    },
    [end, runResult, setStepIndex, start, syncTutorToStep],
  );

  const resetPlayback = useCallback(() => {
    activeHandleRef.current?.cancel();
    activeHandleRef.current = null;

    resetExecution();

    const intro = buildIntroTutorMessage(selectedAlgorithm);

    setTutorMessage(intro);
    setExpression(intro.expression);
  }, [resetExecution, selectedAlgorithm, setExpression, setTutorMessage]);

  // Playback timer loop.
  useEffect(() => {
    if (status !== 'playing' || !runResult) return;

    if (currentStepIndex >= runResult.events.length - 1) {
      setStatus(runResult.pathFound ? 'completed' : 'no-path');
      syncTutorToStep(runResult.events.length - 1, runResult.events);
      return;
    }

    const timer = window.setTimeout(() => {
      const nextIdx = Math.min(
        runResult.events.length - 1,
        currentStepIndex + stepsPerTick,
      );

      setStepIndex(nextIdx, start, end);

      if (
        nextIdx === runResult.events.length - 1 ||
        nextIdx % 3 === 0 ||
        runResult.events[nextIdx]?.type === 'BACKTRACKED' ||
        runResult.events[nextIdx]?.type === 'MEETING_POINT_FOUND' ||
        runResult.events[nextIdx]?.type === 'DEPTH_ITERATION_STARTED'
      ) {
        const isFinalStep = nextIdx === runResult.events.length - 1;

        syncTutorToStep(
          nextIdx,
          runResult.events,
          !isFinalStep && speedMs < 250,
        );
      }
    }, speedMs);

    return () => window.clearTimeout(timer);
  }, [
    currentStepIndex,
    end,
    runResult,
    setStatus,
    setStepIndex,
    speedMs,
    start,
    status,
    stepsPerTick,
    syncTutorToStep,
  ]);

  return {
    runAndPlay,
    pause,
    resume,
    stepForward,
    stepBackward,
    scrubToStep,
    resetPlayback,
  };
}
