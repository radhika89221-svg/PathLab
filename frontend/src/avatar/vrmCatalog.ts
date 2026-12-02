import type { AvatarExpression, VrmCapabilityMap } from '../types/avatar';

export interface BundledVrmModel {
  readonly id: 'avatar1' | 'avatar2' | 'avatar3' | 'avatar4';
  readonly label: string;
  readonly displayName: string;
  readonly path: string;
}

export const BUNDLED_VRM_MODELS: readonly BundledVrmModel[] = [
  {
    id: 'avatar1',
    label: 'Avatar 1',
    displayName: 'Avatar 1 (Crimson Gown)',
    path: '/assets/models/avatar1.vrm',
  },
  {
    id: 'avatar2',
    label: 'Avatar 2',
    displayName: 'Avatar 2 (Studio Look)',
    path: '/assets/models/avatar2.vrm',
  },
  {
    id: 'avatar3',
    label: 'Avatar 3',
    displayName: 'Avatar 3 (Classic Style)',
    path: '/assets/models/avatar3.vrm',
  },
  {
    id: 'avatar4',
    label: 'Avatar 4',
    displayName: 'Avatar 4 (Modern Look)',
    path: '/assets/models/avatar4.vrm',
  },
] as const;

export const DEFAULT_VRM_ASSET_PATH = BUNDLED_VRM_MODELS[0].path;

export function findBundledVrmByPath(assetUrl: string): BundledVrmModel | undefined {
  return BUNDLED_VRM_MODELS.find((model) => model.path === assetUrl);
}

/**
 * Resolves a fallback AvatarExpression when switching to a VRM whose expression
 * set may differ from the previously active model.
 */
export function resolveSupportedExpression(
  desired: AvatarExpression,
  capabilities: VrmCapabilityMap,
): AvatarExpression {
  if (capabilities.supportedExpressions.includes(desired)) {
    return desired;
  }
  if (capabilities.supportedExpressions.includes('neutral')) {
    return 'neutral';
  }
  return capabilities.supportedExpressions[0] ?? 'neutral';
}
