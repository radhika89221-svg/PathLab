import { VRM, VRMExpressionPresetName, VRMUtils } from '@pixiv/three-vrm';
import type { AvatarExpression, VrmCapabilityMap } from '../types/avatar';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}

export function resolveVrmAssetUrl(assetPath: string, baseUrl = '/'): string {
  const trimmed = assetPath.trim();
  if (
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:') ||
    /^https?:\/\//i.test(trimmed)
  ) {
    return trimmed;
  }
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const cleanRel = trimmed.replace(/^\/+/, '');
  return `${normalizedBase}${cleanRel}`;
}

export function isGlbBinaryBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const header = new Uint8Array(buffer, 0, 4);
  // Magic ASCII "glTF"
  return (
    header[0] === 0x67 &&
    header[1] === 0x6c &&
    header[2] === 0x54 &&
    header[3] === 0x46
  );
}

const EXPRESSION_ALIAS_CANDIDATES: Record<AvatarExpression, string[]> = {
  neutral: [VRMExpressionPresetName.Neutral, 'neutral'],
  happy: [VRMExpressionPresetName.Happy, 'happy', 'joy'],
  thinking: ['thinking', VRMExpressionPresetName.Relaxed, 'relaxed', VRMExpressionPresetName.Neutral],
  surprised: [VRMExpressionPresetName.Surprised, 'surprised'],
  excited: [VRMExpressionPresetName.Happy, 'excited', 'joy'],
  confused: ['confused', VRMExpressionPresetName.Sad, 'sad', VRMExpressionPresetName.Neutral],
};

export function probeVrmCapabilities(vrm: VRM): VrmCapabilityMap {
  const rawNames = vrm.expressionManager?.expressions.map((e) => e.expressionName) ?? [];
  const rawSet = new Set(rawNames.map((n) => n.toLowerCase()));

  const supported: AvatarExpression[] = [];
  (Object.keys(EXPRESSION_ALIAS_CANDIDATES) as AvatarExpression[]).forEach((expr) => {
    const hasMatch = EXPRESSION_ALIAS_CANDIDATES[expr].some((candidate) =>
      rawSet.has(String(candidate).toLowerCase()),
    );
    if (hasMatch) supported.push(expr);
  });

  if (!supported.includes('neutral')) {
    supported.unshift('neutral');
  }

  return {
    supportedExpressions: supported,
    rawExpressionNames: rawNames,
  };
}

const BLINK_AND_VISEME_KEYS = new Set([
  'blink',
  'blinkleft',
  'blinkright',
  'aa',
  'ih',
  'ou',
  'ee',
  'oh',
  'a',
  'i',
  'u',
  'e',
  'o',
]);

export function applyVrmExpression(vrm: VRM, expression: AvatarExpression): void {
  const manager = vrm.expressionManager;
  if (!manager) return;

  for (const expr of manager.expressions) {
    if (!BLINK_AND_VISEME_KEYS.has(expr.expressionName.toLowerCase())) {
      manager.setValue(expr.expressionName, 0);
    }
  }

  const availableMap = new Map(
    manager.expressions.map((e) => [e.expressionName.toLowerCase(), e.expressionName]),
  );

  for (const candidate of EXPRESSION_ALIAS_CANDIDATES[expression]) {
    const exactName = availableMap.get(String(candidate).toLowerCase());
    if (exactName) {
      manager.setValue(exactName, expression === 'excited' ? 1.0 : 0.8);
      break;
    }
  }
}

export function extractVrmDisplayName(vrm: VRM | null): string | null {
  if (!vrm?.meta) return null;
  const meta = vrm.meta as { metaVersion?: string; name?: string; title?: string };
  const raw = meta.metaVersion === '0' ? meta.title : (meta.name ?? meta.title);
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  return trimmed.length > 0 ? trimmed : null;
}

export interface MouthVisemeMap {
  aa: string | null;
  ih: string | null;
  ou: string | null;
  ee: string | null;
  oh: string | null;
}

export function resolveMouthVisemes(rawExpressionNames: string[]): MouthVisemeMap {
  const byLower = new Map(rawExpressionNames.map((name) => [name.toLowerCase(), name]));
  return {
    aa: byLower.get('aa') ?? byLower.get('a') ?? null,
    ih: byLower.get('ih') ?? byLower.get('i') ?? null,
    ou: byLower.get('ou') ?? byLower.get('u') ?? null,
    ee: byLower.get('ee') ?? byLower.get('e') ?? null,
    oh: byLower.get('oh') ?? byLower.get('o') ?? null,
  };
}

export function findLipSyncExpressionName(rawExpressionNames: string[]): string | null {
  const visemes = resolveMouthVisemes(rawExpressionNames);
  return visemes.aa;
}

export function findBlinkExpressionName(rawExpressionNames: string[]): string | null {
  const byLower = new Map(rawExpressionNames.map((name) => [name.toLowerCase(), name]));
  return byLower.get('blink') ?? null;
}

export function findBlinkExpressionNames(rawExpressionNames: string[]): string[] {
  const unified = findBlinkExpressionName(rawExpressionNames);
  if (unified) return [unified];

  const byLower = new Map(rawExpressionNames.map((name) => [name.toLowerCase(), name]));
  const left = byLower.get('blinkleft') ?? byLower.get('blink_l');
  const right = byLower.get('blinkright') ?? byLower.get('blink_r');
  return [left, right].filter((name): name is string => Boolean(name));
}

export function computeVrmBustFramingOffset(bounds: {
  minY: number;
  maxY: number;
  headWorldY?: number | null;
}): number {
  const TARGET_HEAD_Y = 0.24;
  if (
    typeof bounds.headWorldY === 'number' &&
    Number.isFinite(bounds.headWorldY) &&
    bounds.headWorldY > bounds.minY
  ) {
    return TARGET_HEAD_Y - bounds.headWorldY;
  }
  const height = Math.max(0.2, bounds.maxY - bounds.minY);
  const estimatedHeadY = bounds.minY + height * 0.84;
  return TARGET_HEAD_Y - estimatedHeadY;
}

export function disposeVrmInstance(vrm: VRM | null): void {
  if (!vrm) return;
  try {
    vrm.scene.removeFromParent();
  } catch {
    // Ignore scene graph detachment edge cases
  }
  try {
    VRMUtils.deepDispose(vrm.scene);
  } catch {
    vrm.scene.traverse((obj) => {
      if ('geometry' in obj && obj.geometry && typeof (obj.geometry as { dispose?: () => void }).dispose === 'function') {
        (obj.geometry as { dispose: () => void }).dispose();
      }
    });
  }
}
