import assert from 'node:assert/strict';
import test from 'node:test';
import type { VRM } from '@pixiv/three-vrm';
import { cacheVrmRig, VrmIdleAnimator } from './vrmIdleAnimator';
import { estimateSpeechDurationMs, sampleTextVisemeAtTime } from './vrmSpeechPlanner';
import { resolveMouthVisemes } from './vrmUtils';

test('resolveMouthVisemes finds VRM 1.0 and VRM 0.x mouth blendshapes', () => {
  const v1 = resolveMouthVisemes(['neutral', 'aa', 'ih', 'ou', 'ee', 'oh']);
  assert.deepEqual(v1, { aa: 'aa', ih: 'ih', ou: 'ou', ee: 'ee', oh: 'oh' });

  const v0 = resolveMouthVisemes(['Neutral', 'A', 'I', 'U', 'E', 'O']);
  assert.deepEqual(v0, { aa: 'A', ih: 'I', ou: 'U', ee: 'E', oh: 'O' });

  const single = resolveMouthVisemes(['neutral', 'a']);
  assert.deepEqual(single, { aa: 'a', ih: null, ou: null, ee: null, oh: null });
});

test('estimateSpeechDurationMs scales proportionally and handles empty strings', () => {
  assert.equal(estimateSpeechDurationMs('   '), 0);
  const shortMs = estimateSpeechDurationMs('Hello');
  const longMs = estimateSpeechDurationMs(
    'A* Search combines exact path cost g(n) with heuristic estimate h(n) to reach the goal.',
  );
  assert.ok(shortMs >= 1600);
  assert.ok(longMs > shortMs);
  assert.ok(longMs <= 6400);
});

test('sampleTextVisemeAtTime produces varied multi-viseme output and settles to 0 at boundaries', () => {
  const text = 'A* selects the lowest cost route.';
  const duration = estimateSpeechDurationMs(text);

  const startSample = sampleTextVisemeAtTime(text, 0, duration);
  assert.equal(startSample.visemes.aa, 0);

  const seenDominant = new Set<string>();
  for (let ms = 200; ms < duration - 200; ms += 140) {
    const { visemes } = sampleTextVisemeAtTime(text, ms, duration);
    const entries = Object.entries(visemes) as Array<[string, number]>;
    const top = entries.reduce((best, cur) => (cur[1] > best[1] ? cur : best), ['none', 0]);
    if (top[1] > 0.08) seenDominant.add(top[0]);
  }
  assert.ok(seenDominant.size >= 2);

  const endSample = sampleTextVisemeAtTime(text, duration, duration);
  assert.equal(endSample.visemes.aa, 0);
  assert.equal(endSample.visemes.oh, 0);
});

test('VrmIdleAnimator drives multi-viseme speaking and returns smoothly to 0 when stopped', () => {
  const exprValues = new Map<string, number>();
  const mockVrm = {
    humanoid: {
      getNormalizedBoneNode: () => null,
    },
    expressionManager: {
      expressions: [
        { expressionName: 'aa' },
        { expressionName: 'ih' },
        { expressionName: 'ou' },
        { expressionName: 'ee' },
        { expressionName: 'oh' },
        { expressionName: 'blink' },
      ],
      setValue(name: string, val: number) {
        exprValues.set(name, val);
      },
    },
  } as unknown as VRM;

  const rig = cacheVrmRig(mockVrm, ['aa', 'ih', 'ou', 'ee', 'oh', 'blink']);
  const animator = new VrmIdleAnimator(() => 0.5);
  const text = 'Exploring neighbor nodes across the grid.';
  const durationMs = 2400;

  let maxCombinedMouth = 0;
  for (let ms = 0; ms <= 1200; ms += 40) {
    const pose = animator.applyToVrm(mockVrm, rig, 0.04, 'happy', 'speaking', {
      isSpeaking: true,
      text,
      elapsedMs: ms,
      durationMs,
    });
    maxCombinedMouth = Math.max(maxCombinedMouth, pose.mouthWeight);
  }
  assert.ok(maxCombinedMouth > 0.12);

  // Stop speaking -> all mouth visemes damp back toward 0 cleanly
  for (let i = 0; i < 40; i += 1) {
    animator.applyToVrm(mockVrm, rig, 0.04, 'happy', 'idle', {
      isSpeaking: false,
      text,
      elapsedMs: 0,
      durationMs,
    });
  }
  assert.ok((exprValues.get('aa') ?? 1) < 0.01);
  assert.ok((exprValues.get('oh') ?? 1) < 0.01);
  assert.ok((exprValues.get('ee') ?? 1) < 0.01);
});
