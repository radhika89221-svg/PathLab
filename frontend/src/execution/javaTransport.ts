import type { EngineConnectionSnapshot, ExecutionCallbacks } from './engineInterface';
import {
  EngineConnectionStatus,
  EngineProviderId,
  ExecutionErrorCode,
  type ExecutionErrorDetails,
  type ExecutionEvent,
} from './types';

export interface JavaServiceConfig {
  restBaseUrl: string;
  wsUrl: string;
  requestTimeoutMs: number;
  maxReconnectAttempts: number;
  reconnectBaseDelayMs: number;
}

export const DEFAULT_JAVA_SERVICE_CONFIG: JavaServiceConfig = {
  restBaseUrl: 'http://localhost:8080/api',
  wsUrl: 'ws://localhost:8080/ws/executions',
  requestTimeoutMs: 15000,
  maxReconnectAttempts: 3,
  reconnectBaseDelayMs: 1000,
};

export interface JavaTransportExecutionRequest {
  url: string;
  payload: unknown;
  callbacks?: ExecutionCallbacks;
}

/**
 * Isolated local Java communication layer (REST + WebSocket transport).
 * Prepared for starting executions, receiving streamed events, cancellation,
 * connection state tracking, error handling, and bounded exponential reconnection.
 * Does NOT start a server or fabricate execution results when the backend is absent.
 */
export class JavaTransportClient {
  private readonly config: JavaServiceConfig;
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private manualDisconnect = false;
  private readonly listeners = new Set<(state: EngineConnectionSnapshot) => void>();
  private readonly eventListeners = new Map<string, (event: ExecutionEvent) => void>();

  private snapshot: EngineConnectionSnapshot;

  constructor(config: Partial<JavaServiceConfig> = {}) {
    this.config = { ...DEFAULT_JAVA_SERVICE_CONFIG, ...config };
    this.snapshot = {
      providerId: EngineProviderId.JAVA,
      status: EngineConnectionStatus.DISCONNECTED,
      endpoint: this.config.restBaseUrl,
      reconnectAttempt: 0,
      lastError: null,
    };
  }

  getConnectionState(): EngineConnectionSnapshot {
    return { ...this.snapshot };
  }

  subscribe(listener: (state: EngineConnectionSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getConnectionState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitSnapshot(patch: Partial<EngineConnectionSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    const copy = this.getConnectionState();
    for (const listener of this.listeners) {
      listener(copy);
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  /**
   * Opens a WebSocket stream to the local Java service when explicitly requested.
   */
  async connect(): Promise<EngineConnectionSnapshot> {
    this.manualDisconnect = false;
    this.clearReconnectTimer();

    if (typeof WebSocket === 'undefined') {
      const error: ExecutionErrorDetails = {
        code: ExecutionErrorCode.ENGINE_UNAVAILABLE,
        message: 'WebSocket API is unavailable in the current environment.',
        recoverable: false,
      };
      this.emitSnapshot({
        status: EngineConnectionStatus.ERROR,
        lastError: error,
      });
      return this.getConnectionState();
    }

    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      return this.getConnectionState();
    }

    this.emitSnapshot({
      status: EngineConnectionStatus.CONNECTING,
      endpoint: this.config.wsUrl,
      lastError: null,
    });

    return new Promise((resolve) => {
      try {
        const ws = new WebSocket(this.config.wsUrl);
        this.socket = ws;

        ws.onopen = () => {
          this.emitSnapshot({
            status: EngineConnectionStatus.CONNECTED,
            reconnectAttempt: 0,
            lastError: null,
          });
          resolve(this.getConnectionState());
        };

        ws.onmessage = (msg) => {
          this.handleSocketMessage(msg.data);
        };

        ws.onerror = () => {
          const error: ExecutionErrorDetails = {
            code: ExecutionErrorCode.CONNECTION_FAILED,
            message: `Unable to reach local Java execution stream at ${this.config.wsUrl}.`,
            recoverable: true,
          };
          this.emitSnapshot({
            status: EngineConnectionStatus.ERROR,
            lastError: error,
          });
          resolve(this.getConnectionState());
        };

        ws.onclose = () => {
          this.socket = null;
          if (!this.manualDisconnect) {
            this.scheduleReconnect();
          } else {
            this.emitSnapshot({ status: EngineConnectionStatus.DISCONNECTED });
          }
        };
      } catch (err) {
        const error: ExecutionErrorDetails = {
          code: ExecutionErrorCode.CONNECTION_FAILED,
          message:
            err instanceof Error
              ? err.message
              : 'Failed to open WebSocket to local Java engine.',
          recoverable: true,
        };
        this.emitSnapshot({
          status: EngineConnectionStatus.ERROR,
          lastError: error,
        });
        resolve(this.getConnectionState());
      }
    });
  }

  disconnect(): void {
    this.manualDisconnect = true;
    this.clearReconnectTimer();
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.eventListeners.clear();
    this.emitSnapshot({
      status: EngineConnectionStatus.DISCONNECTED,
      reconnectAttempt: 0,
    });
  }

  private scheduleReconnect(): void {
    if (this.snapshot.reconnectAttempt >= this.config.maxReconnectAttempts) {
      this.emitSnapshot({
        status: EngineConnectionStatus.DISCONNECTED,
        lastError: {
          code: ExecutionErrorCode.ENGINE_UNAVAILABLE,
          message: 'Local Java service connection lost after maximum reconnect attempts.',
          recoverable: true,
        },
      });
      return;
    }

    const nextAttempt = this.snapshot.reconnectAttempt + 1;
    const delayMs = this.config.reconnectBaseDelayMs * Math.pow(2, nextAttempt - 1);
    this.emitSnapshot({
      status: EngineConnectionStatus.RECONNECTING,
      reconnectAttempt: nextAttempt,
    });

    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      if (!this.manualDisconnect) {
        void this.connect();
      }
    }, delayMs);
  }

  registerRunEventHandler(runId: string, handler: (event: ExecutionEvent) => void): () => void {
    this.eventListeners.set(runId, handler);
    return () => {
      this.eventListeners.delete(runId);
    };
  }

  private handleSocketMessage(rawData: unknown): void {
    if (typeof rawData !== 'string') return;
    try {
      const parsed = JSON.parse(rawData) as {
        runId?: string;
        event?: ExecutionEvent;
      };
      if (parsed.runId && parsed.event) {
        this.eventListeners.get(parsed.runId)?.(parsed.event);
      }
    } catch {
      this.emitSnapshot({
        lastError: {
          code: ExecutionErrorCode.PROTOCOL_ERROR,
          message: 'Received malformed JSON frame from Java execution stream.',
          recoverable: true,
        },
      });
    }
  }

  async postJson<TResponse>(
    path: string,
    payload: unknown,
    signal?: AbortSignal,
  ): Promise<TResponse> {
    const controller = new AbortController();
    const onAbort = () => controller.abort();

    if (signal) {
      if (signal.aborted) {
        controller.abort();
      } else {
        signal.addEventListener('abort', onAbort, { once: true });
      }
    }

    const timeoutId = setTimeout(() => controller.abort(), this.config.requestTimeoutMs);

    try {
      const response = await fetch(`${this.config.restBaseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw this.createError(
          ExecutionErrorCode.ENGINE_UNAVAILABLE,
          `Java engine endpoint responded with HTTP ${response.status}. Ensure the local Java backend is running.`,
          true,
        );
      }

      return (await response.json()) as TResponse;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw this.createError(
          signal?.aborted
            ? ExecutionErrorCode.EXECUTION_CANCELLED
            : ExecutionErrorCode.TIMEOUT,
          signal?.aborted
            ? 'Java algorithm execution cancelled.'
            : `Java engine request timed out after ${this.config.requestTimeoutMs}ms.`,
          true,
        );
      }
      if (isExecutionError(err)) {
        throw err;
      }
      throw this.createError(
        ExecutionErrorCode.ENGINE_UNAVAILABLE,
        err instanceof Error
          ? `Local Java engine unreachable at ${this.config.restBaseUrl}: ${err.message}`
          : `Local Java engine unreachable at ${this.config.restBaseUrl}.`,
        true,
      );
    } finally {
      clearTimeout(timeoutId);
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
    }
  }

  async cancelRemoteExecution(runId: string): Promise<void> {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ action: 'CANCEL_EXECUTION', runId }));
    }

    try {
      await fetch(`${this.config.restBaseUrl}/simulations/${encodeURIComponent(runId)}/cancel`, {
        method: 'POST',
      });
    } catch {
      // Cancellation is best-effort when backend is offline
    }
  }

  private createError(
    code: ExecutionErrorCode,
    message: string,
    recoverable: boolean,
  ): ExecutionErrorDetails {
    const details: ExecutionErrorDetails = { code, message, recoverable };
    this.emitSnapshot({ lastError: details });
    return details;
  }
}

export function isExecutionError(value: unknown): value is ExecutionErrorDetails {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'message' in value &&
    'recoverable' in value
  );
}
