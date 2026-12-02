import { Canvas } from '@react-three/fiber';
import { AlertTriangle, AudioLines, Loader2, RotateCcw, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import * as THREE from 'three';
import { BUNDLED_VRM_MODELS, findBundledVrmByPath } from './vrmCatalog';
import { useAvatarStore } from '../state/useAvatarStore';
import type { AvatarExpression } from '../types/avatar';
import { VrmModelScene } from './VrmModelScene';
import { detectSoftwareWebGL } from './vrmUtils';

const ALL_EXPRESSIONS: Array<{ id: AvatarExpression; label: string }> = [
  { id: 'neutral', label: 'Neutral' },
  { id: 'happy', label: 'Happy' },
  { id: 'thinking', label: 'Thinking' },
  { id: 'surprised', label: 'Surprised' },
  { id: 'excited', label: 'Excited' },
  { id: 'confused', label: 'Confused' },
];

export function AvatarViewport() {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const vrmAssetUrl = useAvatarStore((s) => s.vrmAssetUrl);
  const vrmFileName = useAvatarStore((s) => s.vrmFileName);
  const vrmMetaName = useAvatarStore((s) => s.vrmMetaName);
  const vrmLoadStatus = useAvatarStore((s) => s.vrmLoadStatus);
  const vrmLoadError = useAvatarStore((s) => s.vrmLoadError);
  const capabilities = useAvatarStore((s) => s.capabilities);
  const expression = useAvatarStore((s) => s.expression);
  const isSpeaking = useAvatarStore((s) => s.isSpeaking);
  const cameraZoom = useAvatarStore((s) => s.cameraZoom);
  const modelRotationY = useAvatarStore((s) => s.modelRotationY);

  const setExpression = useAvatarStore((s) => s.setExpression);
  const setCameraZoom = useAvatarStore((s) => s.setCameraZoom);
  const setModelRotationY = useAvatarStore((s) => s.setModelRotationY);
  const selectBundledVrm = useAvatarStore((s) => s.selectBundledVrm);
  const uploadCustomVrm = useAvatarStore((s) => s.uploadCustomVrm);
  const retryVrmLoad = useAvatarStore((s) => s.retryVrmLoad);
  const resetToDefaultVrm = useAvatarStore((s) => s.resetToDefaultVrm);

  const handleUploadVrm = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void uploadCustomVrm(file);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragActive) setIsDragActive(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragActive(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void uploadCustomVrm(file);
    }
  };

  const activeBundled = findBundledVrmByPath(vrmAssetUrl);
  const activeModelLabel = vrmFileName
    ? vrmFileName
    : activeBundled?.label ?? vrmMetaName ?? 'Custom VRM';

  const statusText =
    vrmLoadStatus === 'loaded'
      ? vrmFileName
        ? `VRM · ${vrmFileName}`
        : activeBundled
          ? `VRoid · ${activeBundled.label}`
          : 'VRoid VRM Active'
      : vrmLoadStatus === 'loading'
        ? `Loading ${activeBundled?.label ?? 'VRM'}...`
        : vrmLoadStatus === 'error'
          ? 'VRM Load Error (Placeholder)'
          : 'Placeholder 3D Avatar';

  return (
    <div className="space-y-2">
      {/* 3D Canvas Container (supports drag-and-drop .vrm upload) */}
      <div
        data-testid="avatar-viewport"
        data-active-model={activeBundled?.id ?? (vrmFileName ? 'custom' : 'url')}
        data-load-status={vrmLoadStatus}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative h-48 w-full overflow-hidden rounded-xl border bg-[#10111B] transition-colors ${
          isDragActive ? 'border-[#5CE1D1] ring-2 ring-[#5CE1D1]/35' : 'border-[#303348]'
        }`}
      >
        <Canvas
          dpr={isSoftwareGl ? 1 : [1, 2]}
          frameloop={isSoftwareGl ? 'demand' : 'always'}
          shadows={!isSoftwareGl}
          camera={{ fov: 36, position: [0, 0.24, 2.15], near: 0.1, far: 30 }}
          gl={{
            antialias: !isSoftwareGl,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
            powerPreference: 'high-performance',
          }}
        >
          <VrmModelScene isSoftwareGl={isSoftwareGl} />
        </Canvas>

        {vrmLoadStatus === 'loading' && !isDragActive && (
          <div
            data-testid="avatar-loading-overlay"
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#10111B]/55"
          >
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#303348] bg-[#171927] px-3 py-1.5 text-xs font-medium text-[#F3F2FA]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5CE1D1]" />
              <span>Loading {activeModelLabel}...</span>
            </div>
          </div>
        )}

        {vrmLoadStatus === 'error' && !isDragActive && (
          <div
            data-testid="avatar-error-overlay"
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#10111B]/90 px-4 text-center"
          >
            <AlertTriangle className="h-5 w-5 text-rose-400" />
            <div className="text-xs font-medium text-rose-200">
              Unable to render {activeModelLabel}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={retryVrmLoad}
                className="rounded-md border border-[#5CE1D1]/50 bg-[#1B1D2C] px-2.5 py-1 text-[11px] font-medium text-[#5CE1D1] hover:bg-[#222538] cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => void resetToDefaultVrm()}
                className="rounded-md border border-[#303348] bg-[#171927] px-2.5 py-1 text-[11px] font-medium text-[#A3A6BC] hover:text-[#F3F2FA] cursor-pointer"
              >
                Use Avatar 1
              </button>
            </div>
          </div>
        )}

        {isDragActive && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#10111B]/80">
            <div className="rounded-lg border border-dashed border-[#5CE1D1] bg-[#171927] px-3 py-2 text-xs font-medium text-[#5CE1D1]">
              Drop .vrm model to load
            </div>
          </div>
        )}

        {/* Top Status Indicator (Honest Placeholder vs Loaded VRM + Speaking State) */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <span
              title={statusText}
              className={`max-w-[132px] truncate rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                vrmLoadStatus === 'loaded'
                  ? 'border-[#5CE1D1]/40 bg-[#10111B]/90 text-[#5CE1D1]'
                  : 'border-amber-400/35 bg-[#10111B]/90 text-amber-200'
              }`}
            >
              {statusText}
            </span>
            {isSpeaking && (
              <span
                data-testid="avatar-speaking-badge"
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#9B7CFF]/45 bg-[#10111B]/90 px-1.5 py-0.5 text-[10px] font-medium text-[#C4B0FF]"
              >
                <AudioLines className="h-2.5 w-2.5 text-[#9B7CFF]" />
                Speaking
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCameraZoom(cameraZoom + 0.15)}
              title="Zoom in"
              aria-label="Zoom in avatar camera"
              className="flex h-6 w-6 items-center justify-center rounded border border-[#303348] bg-[#171927]/90 text-[#A3A6BC] hover:text-[#F3F2FA] cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCameraZoom(cameraZoom - 0.15)}
              title="Zoom out"
              aria-label="Zoom out avatar camera"
              className="flex h-6 w-6 items-center justify-center rounded border border-[#303348] bg-[#171927]/90 text-[#A3A6BC] hover:text-[#F3F2FA] cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCameraZoom(1);
                setModelRotationY(0);
              }}
              title="Reset view"
              aria-label="Reset avatar view"
              className="flex h-6 w-6 items-center justify-center rounded border border-[#303348] bg-[#171927]/90 text-[#A3A6BC] hover:text-[#F3F2FA] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Bottom Rotation & VRM Upload Controls */}
        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 rounded-md border border-[#303348] bg-[#171927]/90 px-2 py-1">
            <label htmlFor="avatar-rotate-slider" className="text-[10px] text-[#A3A6BC]">
              Turn
            </label>
            <input
              id="avatar-rotate-slider"
              type="range"
              min={-1.2}
              max={1.2}
              step={0.05}
              value={modelRotationY}
              onChange={(e) => setModelRotationY(Number(e.target.value))}
              className="h-1 w-16 accent-[#9B7CFF] cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1">
            <input
              ref={fileInputRef}
              type="file"
              accept=".vrm"
              onChange={handleUploadVrm}
              className="hidden"
              aria-label="Load local VRM file"
            />
            {vrmFileName && (
              <button
                type="button"
                onClick={() => void resetToDefaultVrm()}
                title="Clear custom VRM and restore default"
                aria-label="Clear custom VRM"
                className="flex h-6 w-6 items-center justify-center rounded-md border border-[#303348] bg-[#171927]/95 text-[#A3A6BC] hover:border-rose-400/50 hover:text-rose-200 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#303348] bg-[#171927]/95 px-2 py-1 text-[10px] font-medium text-[#F3F2FA] hover:border-[#9B7CFF]/60 cursor-pointer"
            >
              <Upload className="h-3 w-3 text-[#9B7CFF]" />
              Load .vrm
            </button>
          </div>
        </div>
      </div>

      {vrmLoadError && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
          <span className="truncate" title={vrmLoadError}>
            {vrmLoadError}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={retryVrmLoad}
              className="text-[#5CE1D1] underline cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => void resetToDefaultVrm()}
              className="underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      {/* Bundled VRoid Avatar Switcher */}
      <div>
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-[#A3A6BC]">
          <span>Model</span>
          <span
            data-testid="active-avatar-display-name"
            className="truncate font-mono text-[10px] text-[#5CE1D1]"
          >
            {vrmFileName
              ? `Custom · ${vrmFileName}`
              : activeBundled?.displayName ?? vrmMetaName ?? 'Custom Path'}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {BUNDLED_VRM_MODELS.map((model) => {
            const active = !vrmFileName && vrmAssetUrl === model.path;
            return (
              <button
                key={model.id}
                type="button"
                aria-pressed={active}
                title={model.displayName}
                onClick={() => void selectBundledVrm(model.path)}
                className={`whitespace-nowrap rounded-md border px-1.5 py-1 text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#5CE1D1] bg-[#5CE1D1]/18 font-semibold text-[#F3F2FA] shadow-[inset_0_0_0_1px_rgba(92,225,209,0.28)]'
                    : 'border-[#303348] bg-[#1B1D2C] font-medium text-[#A3A6BC] hover:border-[#454966] hover:text-[#F3F2FA]'
                }`}
              >
                {model.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expression Switcher (respects VRM capability map when a .vrm is loaded) */}
      <div>
        <div className="mb-1 flex items-center justify-between text-[11px] text-[#A3A6BC]">
          <span>Expression</span>
          {vrmLoadStatus !== 'loaded' && <span className="text-[10px]">Placeholder rig</span>}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {ALL_EXPRESSIONS.map((item) => {
            const supported = capabilities.supportedExpressions.includes(item.id);
            const active = expression === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!supported}
                onClick={() => setExpression(item.id, true)}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                  active
                    ? 'border-[#9B7CFF]/60 bg-[#9B7CFF]/15 text-[#F3F2FA]'
                    : 'border-[#303348] bg-[#1B1D2C] text-[#A3A6BC] hover:text-[#F3F2FA]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
