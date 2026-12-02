import type { AlgorithmId } from './algorithm';

export type ScenarioId =
  | 'campus-navigation'
  | 'cab-routing'
  | 'airport-network'
  | 'emergency-dispatch';

export interface ScenarioNode {
  id: string;
  label: string;
  x: number;
  y: number;
  kind: 'hub' | 'landmark' | 'terminal' | 'intersection';
}

export interface ScenarioEdge {
  id: string;
  from: string;
  to: string;
  weight: number;
  blocked: boolean;
  label?: string;
}

export interface PracticalScenario {
  id: ScenarioId;
  title: string;
  subtitle: string;
  description: string;
  unitLabel: string;
  recommendedAlgorithms: AlgorithmId[];
  defaultStartId: string;
  defaultEndId: string;
  nodes: ScenarioNode[];
  edges: ScenarioEdge[];
}
