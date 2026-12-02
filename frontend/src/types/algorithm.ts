export type AlgorithmId =
  | 'bfs'
  | 'dfs'
  | 'dijkstra'
  | 'astar'
  | 'greedy'
  | 'bidirectional-bfs'
  | 'iddfs'
  | 'bellman-ford';

export type AlgorithmCategory =
  | 'uninformed'
  | 'weighted'
  | 'heuristic'
  | 'bidirectional';

export interface AlgorithmConstraints {
  supportsWeights: boolean;
  supportsNegativeWeights: boolean;
  requiresHeuristic: boolean;
  guaranteesShortestPath: boolean;
  supportsDiagonal: boolean;
}

export interface AlgorithmMetadata {
  id: AlgorithmId;
  name: string;
  shortName: string;
  category: AlgorithmCategory;
  tagline: string;
  description: string;
  objective: string;
  howItWorks: string[];
  timeComplexity: string;
  spaceComplexity: string;
  strengths: string[];
  limitations: string[];
  useCases: string[];
  pseudocode: string[];
  constraints: AlgorithmConstraints;
}
