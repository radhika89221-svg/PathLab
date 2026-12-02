/**
 * Backward-compatible re-export shim.
 * The isolated mock engine lives in src/execution/mockExecutionEngine.ts and the
 * event-driven visualization reducer lives in src/execution/eventProcessor.ts.
 */
export { buildVisualOverlayAtStep } from '../execution/eventProcessor';
export {
  MockExecutionEngine,
  MockExecutionEngine as MockExecutionService,
  mockExecutionEngine,
  mockExecutionEngine as mockExecutionService,
} from '../execution/mockExecutionEngine';
