import { create } from 'zustand';
import {
  BUNDLED_VRM_MODELS,
  DEFAULT_VRM_ASSET_PATH,
  resolveSupportedExpression,
} from '../avatar/vrmCatalog';
import { estimateSpeechDurationMs } from '../avatar/vrmSpeechPlanner';
import {
  clearSavedVrmFromBrowser,
  loadSavedVrmFromBrowser,
  saveCustomVrmToBrowser,
} from '../avatar/vrmStorage';
import { buildIntroTutorMessage } from '../services/tutorScriptService';
import type {
  AvatarAnimationState,
  AvatarExpression,
  TutorMessage,
  VrmCapabilityMap,
  VrmLoadStatus,
} from '../types/avatar';

export { BUNDLED_VRM_MODELS, DEFAULT_VRM_ASSET_PATH };

const BUNDLED_STORAGE_KEY = 'pathlab-selected-bundled-vrm';

function revokeIfBlobUrl(url: string): void {
  if (url.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore invalid blob URL revocation
    }
  }
}

export interface SetTutorMessageOptions {
  autoSpeak?: boolean;
  immediateText?: boolean;
}

interface AvatarState {
  vrmAssetUrl: string;
  vrmFileName: string | null;
  vrmMetaName: string | null;
  vrmLoadNonce: number;
  isHydrated: boolean;
  hasUserSelectedModel: boolean;
  hasCompletedInitialLoad: boolean;
  vrmLoadStatus: VrmLoadStatus;
  vrmLoadError: string | null;
  capabilities: VrmCapabilityMap;
  expression: AvatarExpression;
  hasManualExpression: boolean;
  animation: AvatarAnimationState;
  tutorMessage: TutorMessage;
  isSpeaking: boolean;
  speechStartedAt: number;
  speechDurationMs: number;
  revealedCharCount: number;
  cameraZoom: number;
  modelRotationY: number;

  setVrmAssetUrl: (url: string, fileName?: string | null) => void;
  selectBundledVrm: (path: string) => Promise<void>;
  uploadCustomVrm: (file: File) => Promise<void>;
  hydrateSavedVrm: () => Promise<void>;
  retryVrmLoad: () => void;
  resetToDefaultVrm: () => Promise<void>;
  setVrmLoadStatus: (status: VrmLoadStatus, error?: string | null) => void;
  setVrmMetaName: (name: string | null) => void;
  setCapabilities: (cap: VrmCapabilityMap) => void;
  setExpression: (expression: AvatarExpression, isManual?: boolean) => void;
  clearManualExpression: () => void;
  setAnimation: (animation: AvatarAnimationState) => void;
  setTutorMessage: (message: TutorMessage, options?: SetTutorMessageOptions) => void;
  startSpeakingCurrentTutor: () => void;
  stopSpeaking: () => void;
  setRevealedCharCount: (count: number) => void;
  setCameraZoom: (zoom: number) => void;
  setModelRotationY: (rad: number) => void;
}

const initialIntroMessage = buildIntroTutorMessage('astar');
const initialSpeechDuration = estimateSpeechDurationMs(initialIntroMessage.body);

export const useAvatarStore = create<AvatarState>((set, get) => ({
  vrmAssetUrl: DEFAULT_VRM_ASSET_PATH,
  vrmFileName: null,
  vrmMetaName: null,
  vrmLoadNonce: 0,
  isHydrated: false,
  hasUserSelectedModel: false,
  hasCompletedInitialLoad: false,
  vrmLoadStatus: 'uninitialized',
  vrmLoadError: null,
  capabilities: {
    supportedExpressions: ['neutral', 'happy', 'thinking', 'surprised', 'excited', 'confused'],
    rawExpressionNames: [],
  },
  expression: 'happy',
  hasManualExpression: false,
  animation: 'speaking',
  tutorMessage: initialIntroMessage,
  isSpeaking: initialSpeechDuration > 0,
  speechStartedAt: Date.now(),
  speechDurationMs: initialSpeechDuration,
  revealedCharCount: 0,
  cameraZoom: 1,
  modelRotationY: 0,

  setVrmAssetUrl: (vrmAssetUrl, fileName = null) => {
    const state = get();
    if (
      state.vrmAssetUrl === vrmAssetUrl &&
      state.vrmFileName === fileName &&
      state.vrmLoadStatus === 'loaded'
    ) {
      return;
    }
    if (state.vrmAssetUrl !== vrmAssetUrl) revokeIfBlobUrl(state.vrmAssetUrl);
    set({
      vrmAssetUrl,
      vrmFileName: fileName,
      vrmMetaName: null,
      hasUserSelectedModel: true,
      vrmLoadNonce: state.vrmLoadNonce + 1,
      vrmLoadStatus: 'loading',
      vrmLoadError: null,
    });
  },

  selectBundledVrm: async (path) => {
    const state = get();
    if (
      state.vrmAssetUrl === path &&
      state.vrmFileName === null &&
      state.vrmLoadStatus === 'loaded'
    ) {
      return;
    }

    set({ hasUserSelectedModel: true });

    if (state.vrmFileName !== null || state.vrmAssetUrl.startsWith('blob:')) {
      await clearSavedVrmFromBrowser();
    }

    try {
      window.localStorage.setItem(BUNDLED_STORAGE_KEY, path);
    } catch {
      // Ignore storage access errors
    }

    const prev = get().vrmAssetUrl;
    if (prev !== path) revokeIfBlobUrl(prev);
    set((curr) => ({
      vrmAssetUrl: path,
      vrmFileName: null,
      vrmMetaName: null,
      hasUserSelectedModel: true,
      vrmLoadNonce: curr.vrmLoadNonce + 1,
      vrmLoadStatus: 'loading',
      vrmLoadError: null,
    }));
  },

  uploadCustomVrm: async (file) => {
    if (!file.name.toLowerCase().endsWith('.vrm')) {
      set({
        vrmLoadStatus: 'error',
        vrmLoadError: 'Please select a valid .vrm model file.',
      });
      return;
    }
    set({ hasUserSelectedModel: true, vrmLoadStatus: 'loading', vrmLoadError: null });
    try {
      const objectUrl = await saveCustomVrmToBrowser(file);
      const prev = get().vrmAssetUrl;
      if (prev !== objectUrl) revokeIfBlobUrl(prev);
      set((curr) => ({
        vrmAssetUrl: objectUrl,
        vrmFileName: file.name,
        vrmMetaName: null,
        hasUserSelectedModel: true,
        vrmLoadNonce: curr.vrmLoadNonce + 1,
        vrmLoadStatus: 'loading',
        vrmLoadError: null,
      }));
    } catch (err) {
      set({
        vrmLoadStatus: 'error',
        vrmLoadError: err instanceof Error ? err.message : 'Unable to read selected VRM file.',
      });
    }
  },

  hydrateSavedVrm: async () => {
    if (get().isHydrated) return;
    set({ isHydrated: true });
    const saved = await loadSavedVrmFromBrowser();
    if (get().hasUserSelectedModel) {
      if (saved) revokeIfBlobUrl(saved.objectUrl);
      return;
    }
    if (saved) {
      const prev = get().vrmAssetUrl;
      if (prev !== saved.objectUrl) revokeIfBlobUrl(prev);
      set((curr) => ({
        vrmAssetUrl: saved.objectUrl,
        vrmFileName: saved.fileName,
        vrmMetaName: null,
        vrmLoadNonce: curr.vrmLoadNonce + 1,
        vrmLoadStatus: 'loading',
        vrmLoadError: null,
      }));
      return;
    }
    try {
      const savedBundled = window.localStorage.getItem(BUNDLED_STORAGE_KEY);
      if (
        !get().hasUserSelectedModel &&
        savedBundled &&
        BUNDLED_VRM_MODELS.some((m) => m.path === savedBundled) &&
        savedBundled !== get().vrmAssetUrl
      ) {
        set((curr) => ({
          vrmAssetUrl: savedBundled,
          vrmFileName: null,
          vrmMetaName: null,
          vrmLoadNonce: curr.vrmLoadNonce + 1,
          vrmLoadStatus: 'loading',
          vrmLoadError: null,
        }));
      }
    } catch {
      // Ignore storage access errors
    }
  },

  retryVrmLoad: () =>
    set((curr) => ({
      vrmLoadNonce: curr.vrmLoadNonce + 1,
      vrmLoadStatus: 'loading',
      vrmLoadError: null,
    })),

  resetToDefaultVrm: async () => {
    const state = get();
    await clearSavedVrmFromBrowser();
    try {
      window.localStorage.removeItem(BUNDLED_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    if (
      state.vrmAssetUrl === DEFAULT_VRM_ASSET_PATH &&
      state.vrmFileName === null &&
      state.vrmLoadStatus === 'loaded'
    ) {
      return;
    }
    const prev = get().vrmAssetUrl;
    if (prev !== DEFAULT_VRM_ASSET_PATH) revokeIfBlobUrl(prev);
    set((curr) => ({
      vrmAssetUrl: DEFAULT_VRM_ASSET_PATH,
      vrmFileName: null,
      vrmMetaName: null,
      hasUserSelectedModel: true,
      vrmLoadNonce: curr.vrmLoadNonce + 1,
      vrmLoadStatus: 'loading',
      vrmLoadError: null,
    }));
  },

  setVrmLoadStatus: (vrmLoadStatus, vrmLoadError = null) =>
    set((state) => {
      if (vrmLoadStatus === 'loaded') {
        if (!state.hasCompletedInitialLoad && state.isSpeaking) {
          return {
            vrmLoadStatus,
            vrmLoadError,
            hasCompletedInitialLoad: true,
            speechStartedAt: Date.now(),
            revealedCharCount: 0,
          };
        }
        return {
          vrmLoadStatus,
          vrmLoadError,
          hasCompletedInitialLoad: true,
        };
      }
      return { vrmLoadStatus, vrmLoadError };
    }),

  setVrmMetaName: (vrmMetaName) => set({ vrmMetaName }),

  setCapabilities: (capabilities) =>
    set((state) => ({
      capabilities,
      expression: resolveSupportedExpression(state.expression, capabilities),
    })),

  setExpression: (expression, isManual = false) => {
    if (!isManual && get().hasManualExpression) {
      return;
    }
    const { capabilities } = get();
    const resolved = resolveSupportedExpression(expression, capabilities);
    set({
      expression: resolved,
      hasManualExpression: isManual ? true : get().hasManualExpression,
    });
  },
  clearManualExpression: () => set({ hasManualExpression: false }),
  setAnimation: (animation) => set({ animation }),
  setTutorMessage: (tutorMessage, options) => {
    const autoSpeak = options?.autoSpeak ?? true;
    const durationMs = estimateSpeechDurationMs(tutorMessage.body);
    const shouldSpeak = autoSpeak && durationMs > 0;
    const immediateText = options?.immediateText ?? !shouldSpeak;
    set({
      tutorMessage,
      isSpeaking: shouldSpeak,
      speechStartedAt: Date.now(),
      speechDurationMs: durationMs,
      revealedCharCount: immediateText ? tutorMessage.body.length : 0,
      animation: shouldSpeak
        ? tutorMessage.animation === 'celebrating'
          ? 'celebrating'
          : 'speaking'
        : tutorMessage.animation,
    });
  },
  startSpeakingCurrentTutor: () => {
    const msg = get().tutorMessage;
    const durationMs = estimateSpeechDurationMs(msg.body);
    if (durationMs <= 0) return;
    set({
      isSpeaking: true,
      speechStartedAt: Date.now(),
      speechDurationMs: durationMs,
      revealedCharCount: 0,
      animation: 'speaking',
    });
  },
  stopSpeaking: () => {
    const { tutorMessage, animation } = get();
    set({
      isSpeaking: false,
      revealedCharCount: tutorMessage.body.length,
      animation:
        animation === 'speaking' || animation === 'celebrating' || animation === 'gesturing'
          ? 'idle'
          : animation,
    });
  },
  setRevealedCharCount: (revealedCharCount) => set({ revealedCharCount }),
  setCameraZoom: (cameraZoom) => set({ cameraZoom: Math.max(0.65, Math.min(1.6, cameraZoom)) }),
  setModelRotationY: (modelRotationY) => set({ modelRotationY }),
}));
