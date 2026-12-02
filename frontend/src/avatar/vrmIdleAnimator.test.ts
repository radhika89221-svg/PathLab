import assert from 'node:assert/strict';
import test from 'node:test';
import type { VRM } from '@pixiv/three-vrm';
import { cacheVrmRig, VrmIdleAnimator } from './vrmIdleAnimator';
import { findBlinkExpressionName, findBlinkExpressionNames } from './vrmUtils';

function createDummyBone() {
  return { rotation: { x: 0, y: 0, z: 0 } };
}

test('findBlinkExpressionName and findBlinkExpressionNames resolve unified or split blink presets gracefully', () => {
  assert.equal(findBlinkExpressionName(['neutral', 'Blink', 'aa']), 'Blink');
  assert.equal(findBlinkExpressionName(['neutral', 'happy']), null);
  assert.deepEqual(findBlinkExpressionNames(['neutral', 'blink', 'blinkLeft', 'blinkRight']), ['blink']);
  assert.deepEqual(findBlinkExpressionNames(['neutral', 'blinkLeft', 'blinkRight']), ['blinkLeft', 'blinkRight']);
  assert.deepEqual(findBlinkExpressionNames(['neutral', 'Blink_L', 'Blink_R']), ['Blink_L', 'Blink_R']);
  assert.deepEqual(findBlinkExpressionNames(['neutral', 'happy']), []);
});

test('VrmIdleAnimator triggers irregular blinks and resets to 0 between blinks', () => {
  const randomSeq = [0.1, 0.9, 0.8, 0.4, 0.9];
  let idx = 0;
  const animator = new VrmIdleAnimator(() => {
    const val = randomSeq[idx % randomSeq.length];
    idx += 1;
    return val;
  });

  // First blink countdown = 2.3 + 0.1 * 3.3 = 2.63s
  let sawBlinkPeak = false;
  let closedAt2s = false;
  for (let i = 0; i < 120; i += 1) {
    const sample = animator.step(0.05, 'neutral', 'idle');
    const t = (i + 1) * 0.05;
    if (t < 2.5 && sample.blinkWeight === 0) closedAt2s = true;
    if (sample.blinkWeight > 0.5) sawBlinkPeak = true;
  }
  assert.equal(closedAt2s, true);
  assert.equal(sawBlinkPeak, true);

  // Subsequent interval differs because random value changed (0.8 -> ~4.94s)
  const secondAnimator = new VrmIdleAnimator(() => 0.9);
  // First blink countdown = 2.3 + 0.9 * 3.3 = 5.27s -> still 0 at t=3.0s
  let anyBlinkBefore3s = false;
  for (let i = 0; i < 60; i += 1) {
    if (secondAnimator.step(0.05, 'neutral', 'idle').blinkWeight > 0) {
      anyBlinkBefore3s = true;
    }
  }
  assert.equal(anyBlinkBefore3s, false);
});

test('VrmIdleAnimator produces subtle bounded breathing, head drift, and body sway in idle', () => {
  const animator = new VrmIdleAnimator(() => 0.5);
  let maxHeadY = 0;
  let maxSpineX = 0;
  let maxHipsZ = 0;

  for (let i = 0; i < 200; i += 1) {
    const pose = animator.step(0.05, 'neutral', 'idle');
    maxHeadY = Math.max(maxHeadY, Math.abs(pose.head.y));
    maxSpineX = Math.max(maxSpineX, Math.abs(pose.spine.x));
    maxHipsZ = Math.max(maxHipsZ, Math.abs(pose.hips.z));
  }

  // Subtle and organic (non-zero, non-exaggerated)
  assert.ok(maxHeadY > 0.01 && maxHeadY < 0.08);
  assert.ok(maxSpineX > 0.005 && maxSpineX < 0.03);
  assert.ok(maxHipsZ > 0.005 && maxHipsZ < 0.03);
});

test('VrmIdleAnimator blends smoothly into thinking/speaking/celebrating and handles partial rigs gracefully', () => {
  const bones = {
    head: createDummyBone(),
    spine: createDummyBone(),
    leftUpperArm: createDummyBone(),
    rightUpperArm: createDummyBone(),
  };
  const exprValues = new Map<string, number>();

  const partialVrm = {
    humanoid: {
      getNormalizedBoneNode(name: string) {
        return (bones as Record<string, ReturnType<typeof createDummyBone> | undefined>)[name] ?? null;
      },
    },
    expressionManager: {
      expressions: [{ expressionName: 'neutral' }], // no blink, no aa
      setValue(name: string, val: number) {
        exprValues.set(name, val);
      },
    },
  } as unknown as VRM;

  const rig = cacheVrmRig(partialVrm, ['neutral']);
  assert.equal(rig.blinkExpressionName, null);
  assert.equal(rig.lipSyncExpressionName, null);

  const animator = new VrmIdleAnimator(() => 0.5);
  // Transition into thinking smoothly without throwing on missing chest/hips/blink
  const firstFrame = animator.applyToVrm(partialVrm, rig, 0.016, 'thinking', 'idle');
  for (let i = 0; i < 30; i += 1) {
    animator.applyToVrm(partialVrm, rig, 0.016, 'thinking', 'idle');
  }
  assert.ok(bones.head.rotation.z > firstFrame.head.z);
  assert.equal(exprValues.size, 0);

  // Celebrating raises arms smoothly, then returning to idle damps back toward relaxed posture
  for (let i = 0; i < 45; i += 1) {
    animator.applyToVrm(partialVrm, rig, 0.02, 'excited', 'celebrating');
  }
  const raisedLeftZ = bones.leftUpperArm.rotation.z;
  assert.ok(raisedLeftZ > -0.95);

  for (let i = 0; i < 60; i += 1) {
    animator.applyToVrm(partialVrm, rig, 0.02, 'neutral', 'idle');
  }
  assert.ok(bones.leftUpperArm.rotation.z < -1.08);
});
