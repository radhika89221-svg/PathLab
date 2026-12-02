import assert from 'node:assert/strict';
import test from 'node:test';
import type { VRM } from '@pixiv/three-vrm';
import {
  applyVrmExpression,
  computeVrmBustFramingOffset,
  extractVrmDisplayName,
  findLipSyncExpressionName,
  isGlbBinaryBuffer,
  probeVrmCapabilities,
  resolveVrmAssetUrl,
} from './vrmUtils';

function createMockVrm(names: string[]) {
  const values = new Map<string, number>();
  const mockVrm = {
    expressionManager: {
      expressions: names.map((expressionName) => ({ expressionName })),
      setValue(name: string, val: number) {
        values.set(name, val);
      },
    },
  } as unknown as VRM;

  return { mockVrm, values };
}

test('probeVrmCapabilities detects VRM 1.0 and VRM 0.x expression aliases', () => {
  const { mockVrm: vrm1 } = createMockVrm(['neutral', 'happy', 'surprised', 'relaxed', 'aa']);
  const cap1 = probeVrmCapabilities(vrm1);
  assert.deepEqual(cap1.supportedExpressions, [
    'neutral',
    'happy',
    'thinking',
    'surprised',
    'excited',
    'confused',
  ]);

  const { mockVrm: vrm0 } = createMockVrm(['joy', 'sad', 'a']);
  const cap0 = probeVrmCapabilities(vrm0);
  assert.equal(cap0.supportedExpressions.includes('neutral'), true);
  assert.equal(cap0.supportedExpressions.includes('happy'), true);
  assert.equal(cap0.supportedExpressions.includes('confused'), true);
  assert.equal(cap0.supportedExpressions.includes('surprised'), false);
});

test('applyVrmExpression resets previous mood weights while preserving blink and mouth visemes', () => {
  const { mockVrm, values } = createMockVrm(['neutral', 'joy', 'sad', 'blink', 'aa', 'oh']);
  values.set('blink', 0.45);
  values.set('aa', 0.38);
  values.set('oh', 0.12);

  applyVrmExpression(mockVrm, 'excited');
  assert.equal(values.get('joy'), 1.0);
  assert.equal(values.get('sad'), 0);
  assert.equal(values.get('blink'), 0.45);
  assert.equal(values.get('aa'), 0.38);
  assert.equal(values.get('oh'), 0.12);

  applyVrmExpression(mockVrm, 'confused');
  assert.equal(values.get('joy'), 0);
  assert.equal(values.get('sad'), 0.8);
  assert.equal(values.get('aa'), 0.38);
});

test('extractVrmDisplayName reads VRM 1.0 name and VRM 0.x title safely', () => {
  assert.equal(extractVrmDisplayName({ meta: { metaVersion: '1', name: 'avatar2' } } as unknown as VRM), 'avatar2');
  assert.equal(extractVrmDisplayName({ meta: { metaVersion: '0', title: 'Legacy Avatar' } } as unknown as VRM), 'Legacy Avatar');
  assert.equal(extractVrmDisplayName({ meta: { metaVersion: '1', name: '   ' } } as unknown as VRM), null);
  assert.equal(extractVrmDisplayName(null), null);
});

test('resolveVrmAssetUrl and isGlbBinaryBuffer validate paths and GLB headers', () => {
  assert.equal(resolveVrmAssetUrl('/assets/models/avatar1.vrm', '/'), '/assets/models/avatar1.vrm');
  assert.equal(resolveVrmAssetUrl('/assets/models/avatar2.vrm', '/subpath/'), '/subpath/assets/models/avatar2.vrm');
  assert.equal(resolveVrmAssetUrl('blob:https://example.com/123', '/subpath/'), 'blob:https://example.com/123');

  const validGlb = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0, 12, 0, 0, 0]).buffer;
  const htmlBytes = new TextEncoder().encode('<!doctype html><html></html>').buffer;
  assert.equal(isGlbBinaryBuffer(validGlb), true);
  assert.equal(isGlbBinaryBuffer(htmlBytes), false);
});

test('findLipSyncExpressionName supports VRM 1.0 aa and VRM 0.x a', () => {
  assert.equal(findLipSyncExpressionName(['neutral', 'aa', 'ih']), 'aa');
  assert.equal(findLipSyncExpressionName(['Neutral', 'A', 'I']), 'A');
  assert.equal(findLipSyncExpressionName(['neutral', 'happy']), null);
});

test('computeVrmBustFramingOffset centers head bone or estimated bust height cleanly', () => {
  const stdOffset = computeVrmBustFramingOffset({
    minY: 0,
    maxY: 1.58,
    headWorldY: 1.44,
  });
  assert.ok(Math.abs(stdOffset - -1.2) < 1e-6);

  const fallbackOffset = computeVrmBustFramingOffset({
    minY: 0,
    maxY: 1.5,
    headWorldY: null,
  });
  assert.ok(Math.abs(fallbackOffset - (0.24 - 1.5 * 0.84)) < 1e-6);
});
