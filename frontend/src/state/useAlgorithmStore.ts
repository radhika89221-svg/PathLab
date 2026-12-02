import { create } from 'zustand';
import type { AlgorithmId } from '../types/algorithm';

interface AlgorithmState {
  selectedAlgorithm: AlgorithmId;
  recentAlgorithms: AlgorithmId[];
  selectAlgorithm: (id: AlgorithmId) => void;
}

export const useAlgorithmStore = create<AlgorithmState>((set) => ({
  selectedAlgorithm: 'astar',
  recentAlgorithms: ['astar', 'dijkstra', 'bfs', 'bidirectional-bfs'],
  selectAlgorithm: (id) =>
    set((state) => ({
      selectedAlgorithm: id,
      recentAlgorithms: [id, ...state.recentAlgorithms.filter((item) => item !== id)].slice(0, 4),
    })),
}));
