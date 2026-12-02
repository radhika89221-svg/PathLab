import { create } from 'zustand';
import type { AlgorithmId } from '../types/algorithm';
import type { ComparisonEntry } from '../types/comparison';

interface ComparisonState {
  selectedAlgorithms: AlgorithmId[];
  entries: Record<string, ComparisonEntry>;
  playbackStepRatio: number; // 0..1 synchronized scrub progress across compared runs
  isPlaying: boolean;

  toggleAlgorithm: (id: AlgorithmId) => void;
  setEntries: (entries: Record<string, ComparisonEntry>) => void;
  setPlaybackStepRatio: (ratio: number) => void;
  setIsPlaying: (playing: boolean) => void;
  clearComparison: () => void;
}

export const useComparisonStore = create<ComparisonState>((set) => ({
  selectedAlgorithms: ['bfs', 'dijkstra', 'astar'],
  entries: {},
  playbackStepRatio: 1,
  isPlaying: false,

  toggleAlgorithm: (id) =>
    set((state) => {
      const exists = state.selectedAlgorithms.includes(id);
      if (exists && state.selectedAlgorithms.length <= 2) {
        return state; // Keep at least 2 algorithms in Arena
      }
      const next = exists
        ? state.selectedAlgorithms.filter((a) => a !== id)
        : [...state.selectedAlgorithms, id].slice(0, 4);
      return { selectedAlgorithms: next };
    }),

  setEntries: (entries) => set({ entries }),
  setPlaybackStepRatio: (playbackStepRatio) =>
    set({ playbackStepRatio: Math.max(0, Math.min(1, playbackStepRatio)) }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  clearComparison: () => set({ entries: {}, isPlaying: false, playbackStepRatio: 0 }),
}));
