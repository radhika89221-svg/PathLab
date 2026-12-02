import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTutorMessageFromEvent } from '../services/tutorScriptService';
import {
  createExecutionRequest,
  EngineConnectionStatus,
  EngineExecutionStatus,
  EngineProviderId,
  ExecutionErrorCode,
  ExecutionEventType,
  fromJavaResultDto,
  getEventHistorySlice,
  getExecutionEngine,
  JavaExecutionEngine,
  listExecutionEngines,
  normalizeEventType,
  normalizeExecutionRequest,
  toJavaRequestDto,
  buildVisualOverlayAtStep,
} from './index';

test('engine registry exposes both MockExecutionEngine and JavaExecutionEngine cleanly', () => {
  const engines = listExecutionEngines();
  assert.equal(engines.length, 2);

  const mock = getExecutionEngine(EngineProviderId.MOCK);
  const java = getExecutionEngine(EngineProviderId.JAVA);

  assert.equal(mock.id, EngineProviderId.MOCK);
  assert.equal(mock.isMock, true);
  assert.equal(mock.getConnectionState().status, EngineConnectionStatus.NOT_APPLICABLE);

  assert.equal(java.id, EngineProviderId.JAVA);
  assert.equal(java.isMock, false);
  assert.equal(java.getConnectionState().status, EngineConnectionStatus.DISCONNECTED);
});

test('createExecutionRequest and normalizeExecutionRequest produce valid GridConfiguration', () => {
  const req = createExecutionRequest({
    algorithmId: 'astar',
    dimensions: { rows: 10, cols: 12 },
    start: { row: 1, col: 1 },
    end: { row: 8, col: 10 },
    walls: new Set(['2,3', '4,5']),
    weights: new Map([['3,3', 5]]),
    movementRules: {
      allowDiagonal: true,
      preventCornerCutting: true,
      useWeights: true,
    },
    algorithmConfig: { heuristic: 'octile', stepGranularity: 'detailed' },
  });

  assert.equal(req.algorithmId, 'astar');
  assert.equal(req.grid.rows, 10);
  assert.equal(req.grid.cols, 12);
  assert.deepEqual(req.grid.start, { row: 1, col: 1 });
  assert.deepEqual(req.grid.goal, { row: 8, col: 10 });
  assert.deepEqual(req.grid.walls, [
    { row: 2, col: 3 },
    { row: 4, col: 5 },
  ]);
  assert.deepEqual(req.grid.weights, [{ row: 3, col: 3, weight: 5 }]);
  assert.equal(req.algorithmConfig?.heuristic, 'octile');

  const fromLegacy = normalizeExecutionRequest({
    algorithmId: 'bfs',
    rows: 5,
    cols: 6,
    walls: [],
    weights: [],
    start: { row: 0, col: 0 },
    end: { row: 4, col: 5 },
    movementRules: {
      allowDiagonal: false,
      preventCornerCutting: true,
      useWeights: false,
    },
  });
  assert.deepEqual(fromLegacy.grid.goal, { row: 4, col: 5 });
});

test('eventProcessor handles canonical Java events including FRONTIER_UPDATED and PREDECESSOR_UPDATED', () => {
  assert.equal(normalizeEventType('SIMULATION_STARTED'), ExecutionEventType.EXECUTION_STARTED);
  assert.equal(normalizeEventType('ALGORITHM_COMPLETED'), ExecutionEventType.EXECUTION_COMPLETED);

  const events = [
    {
      stepIndex: 0,
      type: ExecutionEventType.EXECUTION_STARTED,
      node: { row: 0, col: 0 },
      message: 'Started',
    },
    {
      stepIndex: 1,
      type: ExecutionEventType.FRONTIER_UPDATED,
      frontierSnapshot: [
        { row: 0, col: 1 },
        { row: 1, col: 0 },
      ],
      message: 'Frontier updated',
    },
    {
      stepIndex: 2,
      type: ExecutionEventType.PREDECESSOR_UPDATED,
      node: { row: 0, col: 1 },
      predecessor: { row: 0, col: 0 },
      distance: 2,
      message: 'Predecessor updated',
    },
    {
      stepIndex: 3,
      type: ExecutionEventType.NODE_VISITED,
      node: { row: 0, col: 1 },
      message: 'Visited',
    },
    {
      stepIndex: 4,
      type: ExecutionEventType.PATH_FOUND,
      frontierSnapshot: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 0, col: 2 },
      ],
      message: 'Path found',
    },
    {
      stepIndex: 5,
      type: ExecutionEventType.EXECUTION_COMPLETED,
      message: 'Completed',
    },
  ];

  const atFrontier = buildVisualOverlayAtStep(events, 1, { row: 0, col: 0 }, { row: 0, col: 2 });
  assert.equal(atFrontier.states.get('0,1'), 'frontier');
  assert.equal(atFrontier.frontierKeys.has('1,0'), true);

  const atPred = buildVisualOverlayAtStep(events, 2, { row: 0, col: 0 }, { row: 0, col: 2 });
  assert.deepEqual(atPred.cellMetrics.get('0,1')?.parent, { row: 0, col: 0 });
  assert.equal(atPred.cellMetrics.get('0,1')?.distance, 2);

  const atEnd = buildVisualOverlayAtStep(events, 5, { row: 0, col: 0 }, { row: 0, col: 2 });
  assert.equal(atEnd.states.get('0,1'), 'path');
  assert.equal(getEventHistorySlice(events, 2).length, 3);
});

test('MockExecutionEngine supports startExecution streaming callbacks, cancellation, and executeBatch', async () => {
  const mock = getExecutionEngine(EngineProviderId.MOCK);
  const req = createExecutionRequest({
    algorithmId: 'dijkstra',
    dimensions: { rows: 6, cols: 6 },
    start: { row: 1, col: 1 },
    end: { row: 4, col: 4 },
    walls: [],
    weights: [],
    movementRules: { allowDiagonal: false, preventCornerCutting: true, useWeights: true },
  });

  const streamedTypes: string[] = [];
  const statuses: EngineExecutionStatus[] = [];
  const handle = mock.startExecution(req, {
    onEvent: (ev) => streamedTypes.push(ev.type),
    onStatusChange: (s) => statuses.push(s),
  });

  const res = await handle.result;
  assert.equal(res.status, EngineExecutionStatus.COMPLETED);
  assert.equal(res.source, EngineProviderId.MOCK);
  assert.ok(streamedTypes.includes(ExecutionEventType.EXECUTION_STARTED));
  assert.ok(streamedTypes.includes(ExecutionEventType.EXECUTION_COMPLETED));
  assert.deepEqual(statuses, [EngineExecutionStatus.RUNNING, EngineExecutionStatus.COMPLETED]);

  const aborted = new AbortController();
  aborted.abort();
  const cancelledRes = await mock.startExecution(req, { signal: aborted.signal }).result;
  assert.equal(cancelledRes.status, EngineExecutionStatus.CANCELLED);
  assert.equal(cancelledRes.error?.code, ExecutionErrorCode.EXECUTION_CANCELLED);

  const batch = await mock.executeBatch([
    req,
    { ...req, algorithmId: 'bfs' },
  ]);
  assert.equal(batch.length, 2);
  assert.equal(batch[0].algorithmId, 'dijkstra');
  assert.equal(batch[1].algorithmId, 'bfs');
});

test('JavaExecutionEngine placeholder maps DTOs cleanly and rejects without fabricating mock data when offline', async () => {
  const javaEngine = new JavaExecutionEngine({ restBaseUrl: 'http://127.0.0.1:59999/api' });
  const req = createExecutionRequest({
    algorithmId: 'astar',
    dimensions: { rows: 5, cols: 5 },
    start: { row: 0, col: 0 },
    end: { row: 4, col: 4 },
    walls: [],
    weights: [],
    movementRules: { allowDiagonal: true, preventCornerCutting: true, useWeights: true },
  });

  const wireDto = toJavaRequestDto(req);
  assert.equal(wireDto.algorithmId, 'astar');
  assert.deepEqual(wireDto.grid.goal, { row: 4, col: 4 });

  const parsedResult = fromJavaResultDto({
    runId: 'java-run-42',
    algorithmId: 'astar',
    events: [
      {
        stepIndex: 0,
        type: ExecutionEventType.EXECUTION_STARTED,
        node: { row: 0, col: 0 },
        message: 'Java A* started',
      },
      {
        stepIndex: 1,
        type: ExecutionEventType.EXECUTION_COMPLETED,
        message: 'Java A* finished',
      },
    ],
    finalPath: [{ row: 0, col: 0 }, { row: 4, col: 4 }],
    metrics: {
      nodesExplored: 9,
      frontierPeakSize: 4,
      pathLength: 2,
      totalCost: 5.66,
      executionTimeMs: null,
    },
    pathFound: true,
  });

  assert.equal(parsedResult.source, EngineProviderId.JAVA);
  assert.equal(parsedResult.metrics.executionTimeMs, null);
  assert.equal(parsedResult.status, EngineExecutionStatus.COMPLETED);

  await assert.rejects(() => javaEngine.runSimulation(req));
});

test('tutorScriptService consumes canonical Java execution events cleanly', () => {
  const msg = buildTutorMessageFromEvent('astar', {
    stepIndex: 4,
    type: ExecutionEventType.PREDECESSOR_UPDATED,
    node: { row: 2, col: 3 },
    predecessor: { row: 2, col: 2 },
    message: 'Updated predecessor of (2, 3).',
  });
  assert.equal(msg.title, 'Edge Relaxation');
  assert.equal(msg.stepIndex, 4);

  const errMsg = buildTutorMessageFromEvent('bfs', {
    stepIndex: 5,
    type: ExecutionEventType.EXECUTION_ERROR,
    message: 'Java stream interrupted',
    error: {
      code: ExecutionErrorCode.CONNECTION_FAILED,
      message: 'Local Java backend disconnected.',
      recoverable: true,
    },
  });
  assert.equal(errMsg.title, 'Execution Interrupted');
  assert.equal(errMsg.body, 'Local Java backend disconnected.');
});
