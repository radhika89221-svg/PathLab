/**
 * Backward-compatible re-export shim.
 * The Java execution adapter placeholder and transport layer live in
 * src/execution/javaExecutionEngine.ts and src/execution/javaTransport.ts.
 */
export {
  JavaExecutionEngine,
  JavaExecutionEngine as JavaBridgeService,
  javaExecutionEngine,
  javaExecutionEngine as javaBridgeService,
} from '../execution/javaExecutionEngine';
