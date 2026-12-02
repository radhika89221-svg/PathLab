import { create } from 'zustand';

interface PlaybackState {
  speedMs: number; // Delay per step in milliseconds (lower = faster)
  stepsPerTick: number;
  setSpeedMs: (ms: number) => void;
  setStepsPerTick: (count: number) => void;
}

export const usePlaybackStore = create<PlaybackState>((set) => ({
  speedMs: 45,
  stepsPerTick: 1,
  setSpeedMs: (speedMs) => set({ speedMs }),
  setStepsPerTick: (stepsPerTick) => set({ stepsPerTick }),
}));
