import type { VRM } from '@pixiv/three-vrm';
import type * as THREE from 'three';
import type { AvatarAnimationState, AvatarExpression } from '../types/avatar';
import { sampleTextVisemeAtTime, type VisemeWeights } from './vrmSpeechPlanner';
import {
  findBlinkExpressionName,
  findBlinkExpressionNames,
  resolveMouthVisemes,
  type MouthVisemeMap,
} from './vrmUtils';

export interface VrmBoneRig {
  hips: THREE.Object3D | null;
  spine: THREE.Object3D | null;
  chest: THREE.Object3D | null;
  upperChest: THREE.Object3D | null;
  neck: THREE.Object3D | null;
  head: THREE.Object3D | null;
  leftShoulder: THREE.Object3D | null;
  rightShoulder: THREE.Object3D | null;
  leftUpperArm: THREE.Object3D | null;
  rightUpperArm: THREE.Object3D | null;
  leftLowerArm: THREE.Object3D | null;
  rightLowerArm: THREE.Object3D | null;
}

export interface VrmRigCache {
  bones: VrmBoneRig;
  blinkExpressionName: string | null;
  blinkExpressionNames: string[];
  mouthVisemes: MouthVisemeMap;
  /** Backwards-compatible alias for primary 'aa'/'a' viseme */
  lipSyncExpressionName: string | null;
}

export interface SpeechPlaybackContext {
  isSpeaking: boolean;
  text: string;
  elapsedMs: number;
  durationMs: number;
}

export interface IdlePoseSample {
  blinkWeight: number;
  breathCycle: number;
  head: { x: number; y: number; z: number };
  neck: { x: number; y: number; z: number };
  spine: { x: number; y: number; z: number };
  chest: { x: number; y: number; z: number };
  hips: { y: number; z: number };
  shouldersZ: number;
  leftUpperArm: { x: number; z: number };
  rightUpperArm: { x: number; z: number };
  leftLowerArm: { y: number; z: number };
  rightLowerArm: { y: number; z: number };
  mouthWeight: number;
  visemes: VisemeWeights;
}

function dampValue(current: number, target: number, lambda: number, dt: number): number {
  const factor = 1 - Math.exp(-lambda * dt);
  return current + (target - current) * factor;
}

export function cacheVrmRig(vrm: VRM, rawExpressionNames: string[]): VrmRigCache {
  const h = vrm.humanoid;
  const mouthVisemes = resolveMouthVisemes(rawExpressionNames);
  return {
    bones: {
      hips: h?.getNormalizedBoneNode('hips') ?? null,
      spine: h?.getNormalizedBoneNode('spine') ?? null,
      chest: h?.getNormalizedBoneNode('chest') ?? null,
      upperChest: h?.getNormalizedBoneNode('upperChest') ?? null,
      neck: h?.getNormalizedBoneNode('neck') ?? null,
      head: h?.getNormalizedBoneNode('head') ?? null,
      leftShoulder: h?.getNormalizedBoneNode('leftShoulder') ?? null,
      rightShoulder: h?.getNormalizedBoneNode('rightShoulder') ?? null,
      leftUpperArm: h?.getNormalizedBoneNode('leftUpperArm') ?? null,
      rightUpperArm: h?.getNormalizedBoneNode('rightUpperArm') ?? null,
      leftLowerArm: h?.getNormalizedBoneNode('leftLowerArm') ?? null,
      rightLowerArm: h?.getNormalizedBoneNode('rightLowerArm') ?? null,
    },
    blinkExpressionName: findBlinkExpressionName(rawExpressionNames),
    blinkExpressionNames: findBlinkExpressionNames(rawExpressionNames),
    mouthVisemes,
    lipSyncExpressionName: mouthVisemes.aa,
  };
}

/**
 * Pure, zero-allocation idle & speech-layered animator for VRM humanoids.
 * Drives irregular natural blinking, breathing, subtle head/neck drift,
 * slight body weight sway, and multi-viseme mouth animation during Live Tutor
 * delivery without touching model root rotation or camera controls.
 */
export class VrmIdleAnimator {
  private elapsed = 0;
  private blinkCountdown: number;
  private blinkTimer = -1;
  private readonly blinkDuration = 0.16;
  private pendingDoubleBlink = false;
  private readonly randomFn: () => number;

  // Smoothed state channels so transitions between idle/thinking/speaking/gesturing never snap
  private headX = 0;
  private headY = 0;
  private headZ = 0;
  private neckX = 0;
  private neckY = 0;
  private neckZ = 0;
  private leftArmZ = -1.16;
  private rightArmZ = 1.16;
  private leftArmX = 0.08;
  private rightArmX = 0.08;
  private visemeAa = 0;
  private visemeIh = 0;
  private visemeOu = 0;
  private visemeEe = 0;
  private visemeOh = 0;

  constructor(randomFn: () => number = Math.random) {
    this.randomFn = randomFn;
    this.blinkCountdown = this.pickNextBlinkDelay(false);
  }

  reset(): void {
    this.elapsed = 0;
    this.blinkTimer = -1;
    this.pendingDoubleBlink = false;
    this.blinkCountdown = this.pickNextBlinkDelay(false);
    this.headX = 0;
    this.headY = 0;
    this.headZ = 0;
    this.neckX = 0;
    this.neckY = 0;
    this.neckZ = 0;
    this.leftArmZ = -1.16;
    this.rightArmZ = 1.16;
    this.leftArmX = 0.08;
    this.rightArmX = 0.08;
    this.visemeAa = 0;
    this.visemeIh = 0;
    this.visemeOu = 0;
    this.visemeEe = 0;
    this.visemeOh = 0;
  }

  private pickNextBlinkDelay(isDoubleFollowUp: boolean): number {
    if (isDoubleFollowUp) {
      return 0.14 + this.randomFn() * 0.08;
    }
    return 2.3 + this.randomFn() * 3.3;
  }

  private advanceBlink(dt: number): number {
    if (this.blinkTimer >= 0) {
      this.blinkTimer += dt;
      if (this.blinkTimer >= this.blinkDuration) {
        this.blinkTimer = -1;
        if (!this.pendingDoubleBlink && this.randomFn() < 0.18) {
          this.pendingDoubleBlink = true;
          this.blinkCountdown = this.pickNextBlinkDelay(true);
        } else {
          this.pendingDoubleBlink = false;
          this.blinkCountdown = this.pickNextBlinkDelay(false);
        }
        return 0;
      }
      const u = this.blinkTimer / this.blinkDuration;
      const shaped = u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6;
      return Math.max(0, Math.min(1, Math.sin(shaped * (Math.PI / 2))));
    }

    this.blinkCountdown -= dt;
    if (this.blinkCountdown <= 0) {
      this.blinkTimer = 0;
    }
    return 0;
  }

  step(
    delta: number,
    expression: AvatarExpression,
    animation: AvatarAnimationState,
    speech?: SpeechPlaybackContext,
  ): IdlePoseSample {
    const dt = Math.max(0, Math.min(delta, 0.1));
    this.elapsed += dt;
    const t = this.elapsed;
    const isSpeakingNow = Boolean(speech?.isSpeaking) || animation === 'speaking';

    // 1. Irregular blinking
    const blinkWeight = this.advanceBlink(dt);

    // 2. Calm natural breathing (~14 breaths/min) + gentle sub-harmonic
    const breathCycle = Math.sin(t * 1.48) * 0.85 + Math.sin(t * 0.74 + 0.6) * 0.15;

    // 3. Organic multi-frequency head & neck micro-motion
    const idleHeadY = Math.sin(t * 0.43) * 0.032 + Math.sin(t * 0.19 + 1.1) * 0.018;
    const idleHeadX = Math.sin(t * 0.61) * 0.016 + breathCycle * 0.008;
    const idleHeadZ = Math.sin(t * 0.31 + 0.4) * 0.015;

    let exprHeadZ = 0;
    let exprHeadX = 0;
    let exprHeadY = 0;
    if (expression === 'thinking') {
      exprHeadZ = 0.075;
      exprHeadX = -0.035;
      exprHeadY = 0.045;
    } else if (expression === 'confused') {
      exprHeadZ = -0.09;
      exprHeadY = -0.03;
    } else if (expression === 'excited') {
      exprHeadX = -0.025;
    }

    const animHeadPitch = isSpeakingNow
      ? Math.sin(t * 4.8) * 0.028 + Math.sin(t * 2.1) * 0.012
      : animation === 'celebrating'
        ? Math.sin(t * 4.2) * 0.04
        : 0;

    const targetHeadX = idleHeadX + exprHeadX + animHeadPitch;
    const targetHeadY = idleHeadY + exprHeadY;
    const targetHeadZ = idleHeadZ + exprHeadZ;

    this.headX = dampValue(this.headX, targetHeadX, 7, dt);
    this.headY = dampValue(this.headY, targetHeadY, 6, dt);
    this.headZ = dampValue(this.headZ, targetHeadZ, 6, dt);

    this.neckX = dampValue(this.neckX, targetHeadX * 0.35 + breathCycle * 0.005, 6, dt);
    this.neckY = dampValue(this.neckY, targetHeadY * 0.35, 6, dt);
    this.neckZ = dampValue(this.neckZ, targetHeadZ * 0.28, 6, dt);

    // 4. Subtle torso breathing & weight-shift body sway
    const spineX = breathCycle * 0.013 + Math.sin(t * 0.41) * 0.005;
    const spineY = Math.sin(t * 0.27) * 0.014;
    const spineZ = Math.sin(t * 0.35 + 0.5) * 0.011;

    const chestX = breathCycle * 0.016;
    const chestY = Math.sin(t * 0.29 + 0.8) * 0.009;
    const chestZ = Math.sin(t * 0.37) * 0.008;

    const hipsY = Math.sin(t * 0.23) * 0.014;
    const hipsZ = Math.sin(t * 0.37 + 1.2) * 0.011;
    const shouldersZ = breathCycle * 0.012;

    // 5. Relaxed arm posture + subtle speaking/gesture/celebrating layering
    const idleArmWave = Math.sin(t * 0.53) * 0.014 + breathCycle * 0.012;
    const idleArmForward = Math.sin(t * 0.41 + 0.7) * 0.016;

    let targetLeftArmZ = -1.16 + idleArmWave;
    let targetRightArmZ = 1.16 - idleArmWave;
    let targetLeftArmX = 0.08 + idleArmForward;
    let targetRightArmX = 0.08 - idleArmForward * 0.6;

    if (animation === 'celebrating') {
      targetLeftArmZ = -0.78 + Math.sin(t * 5.2) * 0.1;
      targetRightArmZ = 0.78 - Math.sin(t * 5.2) * 0.1;
      targetLeftArmX = 0.14;
      targetRightArmX = 0.14;
    } else if (animation === 'gesturing' || isSpeakingNow) {
      const gesture = Math.sin(t * 2.9) * 0.055;
      targetLeftArmZ += gesture;
      targetRightArmZ -= gesture * 0.85;
      targetLeftArmX += Math.max(0, Math.sin(t * 2.2)) * 0.05;
    }

    this.leftArmZ = dampValue(this.leftArmZ, targetLeftArmZ, 6.5, dt);
    this.rightArmZ = dampValue(this.rightArmZ, targetRightArmZ, 6.5, dt);
    this.leftArmX = dampValue(this.leftArmX, targetLeftArmX, 6.5, dt);
    this.rightArmX = dampValue(this.rightArmX, targetRightArmX, 6.5, dt);

    // 6. Varied speech visemes synchronized to Live Tutor text (smoothly damped to 0 when idle)
    let targetAa = 0;
    let targetIh = 0;
    let targetOu = 0;
    let targetEe = 0;
    let targetOh = 0;

    if (isSpeakingNow) {
      if (speech && speech.text && speech.durationMs > 0) {
        const sampled = sampleTextVisemeAtTime(speech.text, speech.elapsedMs, speech.durationMs);
        targetAa = sampled.visemes.aa;
        targetIh = sampled.visemes.ih;
        targetOu = sampled.visemes.ou;
        targetEe = sampled.visemes.ee;
        targetOh = sampled.visemes.oh;
      } else {
        // Fallback varied cadence when speaking state is triggered without explicit text buffer
        const fallback = sampleTextVisemeAtTime(
          'explaining algorithm step',
          (t * 1000) % 2200,
          2200,
        );
        targetAa = fallback.visemes.aa;
        targetIh = fallback.visemes.ih;
        targetOu = fallback.visemes.ou;
        targetEe = fallback.visemes.ee;
        targetOh = fallback.visemes.oh;
      }
    }

    const visemeLambda = isSpeakingNow ? 20 : 16;
    this.visemeAa = dampValue(this.visemeAa, targetAa, visemeLambda, dt);
    this.visemeIh = dampValue(this.visemeIh, targetIh, visemeLambda, dt);
    this.visemeOu = dampValue(this.visemeOu, targetOu, visemeLambda, dt);
    this.visemeEe = dampValue(this.visemeEe, targetEe, visemeLambda, dt);
    this.visemeOh = dampValue(this.visemeOh, targetOh, visemeLambda, dt);

    const mouthWeight = Math.min(
      0.55,
      this.visemeAa +
        this.visemeIh * 0.6 +
        this.visemeEe * 0.6 +
        this.visemeOh * 0.75 +
        this.visemeOu * 0.5,
    );

    return {
      blinkWeight,
      breathCycle,
      head: { x: this.headX, y: this.headY, z: this.headZ },
      neck: { x: this.neckX, y: this.neckY, z: this.neckZ },
      spine: { x: spineX, y: spineY, z: spineZ },
      chest: { x: chestX, y: chestY, z: chestZ },
      hips: { y: hipsY, z: hipsZ },
      shouldersZ,
      leftUpperArm: { x: this.leftArmX, z: this.leftArmZ },
      rightUpperArm: { x: this.rightArmX, z: this.rightArmZ },
      leftLowerArm: {
        y: 0.24,
        z: -0.14 - breathCycle * 0.01,
      },
      rightLowerArm: {
        y: -0.24,
        z: 0.14 + breathCycle * 0.01,
      },
      mouthWeight,
      visemes: {
        aa: this.visemeAa,
        ih: this.visemeIh,
        ou: this.visemeOu,
        ee: this.visemeEe,
        oh: this.visemeOh,
      },
    };
  }

  applyToVrm(
    vrm: VRM,
    rig: VrmRigCache,
    delta: number,
    expression: AvatarExpression,
    animation: AvatarAnimationState,
    speech?: SpeechPlaybackContext,
  ): IdlePoseSample {
    const pose = this.step(delta, expression, animation, speech);
    const { bones, blinkExpressionNames, mouthVisemes } = rig;

    if (bones.hips) {
      bones.hips.rotation.y = pose.hips.y;
      bones.hips.rotation.z = pose.hips.z;
    }
    if (bones.spine) {
      bones.spine.rotation.x = pose.spine.x;
      bones.spine.rotation.y = pose.spine.y;
      bones.spine.rotation.z = pose.spine.z;
    }
    const chestNode = bones.upperChest ?? bones.chest;
    if (chestNode) {
      chestNode.rotation.x = pose.chest.x;
      chestNode.rotation.y = pose.chest.y;
      chestNode.rotation.z = pose.chest.z;
    }
    if (bones.leftShoulder) {
      bones.leftShoulder.rotation.z = pose.shouldersZ;
    }
    if (bones.rightShoulder) {
      bones.rightShoulder.rotation.z = -pose.shouldersZ;
    }
    if (bones.neck) {
      bones.neck.rotation.x = pose.neck.x;
      bones.neck.rotation.y = pose.neck.y;
      bones.neck.rotation.z = pose.neck.z;
    }
    if (bones.head) {
      bones.head.rotation.x = pose.head.x;
      bones.head.rotation.y = pose.head.y;
      bones.head.rotation.z = pose.head.z;
    }
    if (bones.leftUpperArm) {
      bones.leftUpperArm.rotation.x = pose.leftUpperArm.x;
      bones.leftUpperArm.rotation.z = pose.leftUpperArm.z;
    }
    if (bones.rightUpperArm) {
      bones.rightUpperArm.rotation.x = pose.rightUpperArm.x;
      bones.rightUpperArm.rotation.z = pose.rightUpperArm.z;
    }
    if (bones.leftLowerArm) {
      bones.leftLowerArm.rotation.y = pose.leftLowerArm.y;
      bones.leftLowerArm.rotation.z = pose.leftLowerArm.z;
    }
    if (bones.rightLowerArm) {
      bones.rightLowerArm.rotation.y = pose.rightLowerArm.y;
      bones.rightLowerArm.rotation.z = pose.rightLowerArm.z;
    }

    if (vrm.expressionManager) {
      for (const blinkName of blinkExpressionNames) {
        vrm.expressionManager.setValue(blinkName, pose.blinkWeight);
      }
      const hasSecondaryVisemes = Boolean(
        mouthVisemes.ih || mouthVisemes.ou || mouthVisemes.ee || mouthVisemes.oh,
      );
      if (hasSecondaryVisemes) {
        if (mouthVisemes.aa) vrm.expressionManager.setValue(mouthVisemes.aa, pose.visemes.aa);
        if (mouthVisemes.ih) vrm.expressionManager.setValue(mouthVisemes.ih, pose.visemes.ih);
        if (mouthVisemes.ou) vrm.expressionManager.setValue(mouthVisemes.ou, pose.visemes.ou);
        if (mouthVisemes.ee) vrm.expressionManager.setValue(mouthVisemes.ee, pose.visemes.ee);
        if (mouthVisemes.oh) vrm.expressionManager.setValue(mouthVisemes.oh, pose.visemes.oh);
      } else if (mouthVisemes.aa) {
        // Fallback for custom VRMs that only expose a single 'aa'/'a' mouth blendshape
        vrm.expressionManager.setValue(mouthVisemes.aa, pose.mouthWeight);
      }
    }

    return pose;
  }
}
