import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  BUNDLED_VRM_MODELS,
  DEFAULT_VRM_ASSET_PATH,
  findBundledVrmByPath,
  resolveSupportedExpression,
} from './vrmCatalog';

test('bundled catalog exposes four distinct existing VRM assets', () => {
  assert.equal(BUNDLED_VRM_MODELS.length, 4);
  const paths = new Set(BUNDLED_VRM_MODELS.map((m) => m.path));
  assert.equal(paths.size, 4);
  assert.equal(DEFAULT_VRM_ASSET_PATH, '/assets/models/avatar1.vrm');

  for (const model of BUNDLED_VRM_MODELS) {
    const filePath = path.join(process.cwd(), 'public', model.path.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing asset file: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 1024 * 1024, `Asset appears too small: ${filePath}`);
    assert.equal(findBundledVrmByPath(model.path)?.id, model.id);
  }
});

test('resolveSupportedExpression preserves supported expression and falls back cleanly', () => {
  assert.equal(
    resolveSupportedExpression('surprised', {
      supportedExpressions: ['neutral', 'happy', 'surprised'],
      rawExpressionNames: ['neutral', 'happy', 'surprised'],
    }),
    'surprised',
  );

  assert.equal(
    resolveSupportedExpression('surprised', {
      supportedExpressions: ['neutral', 'happy'],
      rawExpressionNames: ['neutral', 'happy'],
    }),
    'neutral',
  );

  assert.equal(
    resolveSupportedExpression('confused', {
      supportedExpressions: ['happy'],
      rawExpressionNames: ['joy'],
    }),
    'happy',
  );
});
