import type { AlgorithmId } from './algorithm';
import type { SimulationMetrics, SimulationRunResult } from './execution';

export interface ComparisonEntry {
  algorithmId: AlgorithmId;
  result: SimulationRunResult | null;
  isRunning: boolean;
  error?: string;
}

export interface ComparisonSummaryRow {
  algorithmId: AlgorithmId;
  algorithmName: string;
  pathFound: boolean;
  metrics: SimulationMetrics;
}
