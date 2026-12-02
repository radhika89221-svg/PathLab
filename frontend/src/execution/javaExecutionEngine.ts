import type { AlgorithmId } from '../types/algorithm';
import type { GridCoordinate } from '../types/grid';
import type {
  EngineConnectionSnapshot,
  ExecutionCallbacks,
  ExecutionHandle,
  IAlgorithmExecutionEngine,
} from './engineInterface';
import { normalizeExecutionEvent } from './eventProcessor';
import { isExecutionError, JavaTransportClient, type JavaServiceConfig } from './javaTransport';
import { normalizeExecutionRequest } from './requestFactory';
import {
  EngineExecutionStatus,
  EngineProviderId,
  ExecutionErrorCode,
  type AlgorithmExecutionRequest,
  type ExecutionErrorDetails,
  type ExecutionEvent,
  type ExecutionRequestInput,
  type SimulationRunResult,
} from './types';

export interface JavaExecutionRequestDto {
  requestId?: string;
  algorithmId: AlgorithmId;
  grid: AlgorithmExecutionRequest['grid'];
  algorithmConfig?: AlgorithmExecutionRequest['algorithmConfig'];
}

export interface JavaExecutionResultDto {
  runId: string;
  algorithmId: AlgorithmId;
  status?: EngineExecutionStatus;
  events: ExecutionEvent[];
  finalPath: GridCoordinate[];
  metrics: {
    nodesExplored: number;
    frontierPeakSize: number;
    pathLength: number;
    totalCost: number;
    executionTimeMs?: number | null;
    totalSteps?: number;
    memoryEstimateLabel?: string;
  };
  pathFound: boolean;
  warnings?: string[];
  error?: ExecutionErrorDetails;
}

export function toJavaRequestDto(request: AlgorithmExecutionRequest): JavaExecutionRequestDto {
  return {
    requestId: request.requestId,
    algorithmId: request.algorithmId,
    grid: request.grid,
    algorithmConfig: request.algorithmConfig,
  };
}

export function fromJavaResultDto(dto: JavaExecutionResultDto): SimulationRunResult {
  const normalizedEvents = Array.isArray(dto.events)
    ? dto.events.map(normalizeExecutionEvent)
    : [];

  return {
    runId: dto.runId,
    source: EngineProviderId.JAVA,
    algorithmId: dto.algorithmId,
    status:
      dto.status ??
      (dto.pathFound ? EngineExecutionStatus.COMPLETED : EngineExecutionStatus.NO_PATH),
    events: normalizedEvents,
    finalPath: Array.isArray(dto.finalPath) ? dto.finalPath : [],
    metrics: {
      nodesExplored: dto.metrics.nodesExplored,
      frontierPeakSize: dto.metrics.frontierPeakSize,
      pathLength: dto.metrics.pathLength,
      totalCost: dto.metrics.totalCost,
      executionTimeMs:
        typeof dto.metrics.executionTimeMs === 'number' ? dto.metrics.executionTimeMs : null,
      totalSteps: dto.metrics.totalSteps ?? normalizedEvents.length,
      memoryEstimateLabel: dto.metrics.memoryEstimateLabel ?? 'Reported by Java JVM',
    },
    pathFound: Boolean(dto.pathFound),
    warnings: dto.warnings,
    error: dto.error,
  };
}

/**
 * Integration placeholder for the future Java OOP Algorithm Engine.
 * Does NOT fabricate mock results or pretend Java algorithms are connected;
 * communicates through JavaTransportClient when a local Java service is running.
 */
export class JavaExecutionEngine implements IAlgorithmExecutionEngine {
  readonly id = EngineProviderId.JAVA;
  readonly source = EngineProviderId.JAVA;
  readonly label = 'Java OOP Algorithm Engine (Integration Placeholder)';
  readonly isMock = false;

  private readonly transport: JavaTransportClient;
  private readonly activeRuns = new Map<string, AbortController>();

  constructor(config?: Partial<JavaServiceConfig>, transport?: JavaTransportClient) {
    this.transport = transport ?? new JavaTransportClient(config);
  }

  getConnectionState(): EngineConnectionSnapshot {
    return this.transport.getConnectionState();
  }

  subscribeConnectionState(listener: (state: EngineConnectionSnapshot) => void): () => void {
    return this.transport.subscribe(listener);
  }

  connect(): Promise<EngineConnectionSnapshot> {
    return this.transport.connect();
  }

  disconnect(): void {
    this.transport.disconnect();
  }

  async runSimulation(
    input: ExecutionRequestInput,
    callbacks?: ExecutionCallbacks,
  ): Promise<SimulationRunResult> {
    const request = normalizeExecutionRequest(input);
    return this.executeWithTransport(request, callbacks);
  }

  startExecution(
    request: AlgorithmExecutionRequest,
    callbacks?: ExecutionCallbacks,
  ): ExecutionHandle {
    const runId =
      request.requestId ?? `java-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const controller = new AbortController();
    this.activeRuns.set(runId, controller);

    const externalSignal = callbacks?.signal;
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort();
      else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const result = this.executeWithTransport(
      { ...request, requestId: runId },
      { ...callbacks, signal: controller.signal },
    ).finally(() => {
      this.activeRuns.delete(runId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    });

    return {
      runId,
      result,
      cancel: () => {
        void this.cancelExecution(runId);
      },
    };
  }

  async executeBatch(
    requests: AlgorithmExecutionRequest[],
    callbacks?: { signal?: AbortSignal },
  ): Promise<SimulationRunResult[]> {
    return Promise.all(
      requests.map((request) => this.runSimulation(request, { signal: callbacks?.signal })),
    );
  }

  async cancelExecution(runId?: string): Promise<void> {
    if (runId) {
      this.activeRuns.get(runId)?.abort();
      this.activeRuns.delete(runId);
      await this.transport.cancelRemoteExecution(runId);
      return;
    }

    const ids = Array.from(this.activeRuns.keys());
    for (const controller of this.activeRuns.values()) {
      controller.abort();
    }
    this.activeRuns.clear();
    await Promise.all(ids.map((id) => this.transport.cancelRemoteExecution(id)));
  }

  private async executeWithTransport(
    request: AlgorithmExecutionRequest,
    callbacks?: ExecutionCallbacks,
  ): Promise<SimulationRunResult> {
    const runId = request.requestId ?? `java-${Date.now()}`;
    const unsubscribeStream = this.transport.registerRunEventHandler(runId, (ev) => {
      callbacks?.onEvent?.(normalizeExecutionEvent(ev));
    });

    callbacks?.onStatusChange?.(EngineExecutionStatus.RUNNING);

    try {
      const dto = await this.transport.postJson<JavaExecutionResultDto>(
        '/simulations/run',
        toJavaRequestDto({ ...request, requestId: runId }),
        callbacks?.signal,
      );
      const result = fromJavaResultDto(dto);
      for (const ev of result.events) {
        callbacks?.onEvent?.(ev);
      }
      callbacks?.onProgress?.(result.events.length);
      callbacks?.onStatusChange?.(result.status);
      return result;
    } catch (err) {
      const details: ExecutionErrorDetails = isExecutionError(err)
        ? err
        : {
            code: ExecutionErrorCode.ENGINE_UNAVAILABLE,
            message:
              err instanceof Error
                ? err.message
                : 'Java execution engine is not connected.',
            recoverable: true,
          };
      callbacks?.onStatusChange?.(
        details.code === ExecutionErrorCode.EXECUTION_CANCELLED
          ? EngineExecutionStatus.CANCELLED
          : EngineExecutionStatus.ERROR,
      );
      throw new Error(details.message);
    } finally {
      unsubscribeStream();
    }
  }
}

export const javaExecutionEngine = new JavaExecutionEngine();
