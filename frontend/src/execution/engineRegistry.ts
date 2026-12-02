import type { IAlgorithmExecutionEngine } from './engineInterface';
import { javaExecutionEngine } from './javaExecutionEngine';
import { mockExecutionEngine } from './mockExecutionEngine';
import { EngineProviderId } from './types';

const ENGINE_MAP: Record<EngineProviderId, IAlgorithmExecutionEngine> = {
  [EngineProviderId.MOCK]: mockExecutionEngine,
  [EngineProviderId.JAVA]: javaExecutionEngine,
};

export function getExecutionEngine(
  providerId: EngineProviderId = EngineProviderId.MOCK,
): IAlgorithmExecutionEngine {
  return ENGINE_MAP[providerId] ?? mockExecutionEngine;
}

export function listExecutionEngines(): IAlgorithmExecutionEngine[] {
  return [mockExecutionEngine, javaExecutionEngine];
}
