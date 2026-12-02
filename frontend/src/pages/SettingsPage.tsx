import { Keyboard, RotateCcw, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import {
  BUNDLED_VRM_MODELS,
  DEFAULT_VRM_ASSET_PATH,
  useAvatarStore,
} from '../state/useAvatarStore';

export function SettingsPage() {
  const vrmAssetUrl = useAvatarStore((s) => s.vrmAssetUrl);
  const vrmFileName = useAvatarStore((s) => s.vrmFileName);
  const vrmLoadStatus = useAvatarStore((s) => s.vrmLoadStatus);
  const vrmLoadError = useAvatarStore((s) => s.vrmLoadError);
  const capabilities = useAvatarStore((s) => s.capabilities);
  const setVrmAssetUrl = useAvatarStore((s) => s.setVrmAssetUrl);
  const selectBundledVrm = useAvatarStore((s) => s.selectBundledVrm);
  const uploadCustomVrm = useAvatarStore((s) => s.uploadCustomVrm);
  const retryVrmLoad = useAvatarStore((s) => s.retryVrmLoad);
  const resetToDefaultVrm = useAvatarStore((s) => s.resetToDefaultVrm);

  const [customPathInput, setCustomPathInput] = useState(
    vrmFileName ?? (vrmAssetUrl.startsWith('blob:') ? DEFAULT_VRM_ASSET_PATH : vrmAssetUrl),
  );
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCustomPathInput(file.name);
    void uploadCustomVrm(file);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* VRM Model Configuration */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F3F2FA]">Virtual Instructor Model</h2>
            <p className="text-xs text-[#A3A6BC]">
              Switch between bundled VRM avatars or upload a local{' '}
              <code className="font-mono text-[#F3F2FA]">.vrm</code> model.
            </p>
          </div>
          <span className="font-mono text-xs text-[#A3A6BC]">
            {vrmLoadStatus}
            {vrmFileName ? ` · ${vrmFileName}` : ''}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {BUNDLED_VRM_MODELS.map((model) => {
            const active = !vrmFileName && vrmAssetUrl === model.path;
            return (
              <button
                key={model.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCustomPathInput(model.path);
                  void selectBundledVrm(model.path);
                }}
                className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#5CE1D1] bg-[#5CE1D1]/16 text-[#F3F2FA] shadow-[inset_0_0_0_1px_rgba(92,225,209,0.28)]'
                    : 'border-[#303348] bg-[#10111B] text-[#A3A6BC] hover:border-[#454966] hover:text-[#F3F2FA]'
                }`}
              >
                <div className="text-xs font-semibold">{model.label}</div>
                <div className="mt-0.5 truncate text-[10px] opacity-80">
                  {model.displayName.replace(`${model.label} `, '')}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            aria-label="VRM Asset Path or URL"
            value={customPathInput}
            onChange={(e) => setCustomPathInput(e.target.value)}
            className="h-9 flex-1 rounded-lg border border-[#303348] bg-[#10111B] px-3 font-mono text-xs text-[#F3F2FA] focus:outline-none focus:ring-2 focus:ring-[#9B7CFF]/60"
          />
          <Button
            variant="primary"
            size="md"
            onClick={() => setVrmAssetUrl(customPathInput.trim() || DEFAULT_VRM_ASSET_PATH)}
          >
            Load Path
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={() => {
              setCustomPathInput(DEFAULT_VRM_ASSET_PATH);
              void resetToDefaultVrm();
            }}
            icon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Default
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#303348] pt-3.5 text-xs">
          <span className="text-[#A3A6BC]">
            Upload a custom <code className="text-[#F3F2FA]">.vrm</code> file (saved in browser
            storage)
          </span>
          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".vrm"
              onChange={handleFilePick}
              className="hidden"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => fileRef.current?.click()}
              icon={<Upload className="h-3.5 w-3.5 text-[#9B7CFF]" />}
            >
              Choose .vrm File
            </Button>
          </div>
        </div>

        {vrmLoadError && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            <span>{vrmLoadError}</span>
            <button
              type="button"
              onClick={retryVrmLoad}
              className="shrink-0 font-medium text-[#5CE1D1] underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <div className="text-xs text-[#A3A6BC]">
          Supported expressions:{' '}
          <span className="font-mono text-[#F3F2FA]">
            {capabilities.supportedExpressions.join(', ')}
          </span>
        </div>
      </Card>

      {/* Keyboard Shortcuts */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-[#5CE1D1]" />
          <h2 className="text-base font-semibold text-[#F3F2FA]">Playground Shortcuts</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div className="flex items-center justify-between rounded-lg bg-[#10111B]/75 px-3 py-2">
            <span className="text-[#A3A6BC]">Play / Pause</span>
            <kbd className="rounded border border-[#303348] bg-[#1B1D2C] px-2 py-0.5 font-mono text-[#F3F2FA]">
              Space
            </kbd>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-[#10111B]/75 px-3 py-2">
            <span className="text-[#A3A6BC]">Step Forward</span>
            <kbd className="rounded border border-[#303348] bg-[#1B1D2C] px-2 py-0.5 font-mono text-[#F3F2FA]">
              →
            </kbd>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-[#10111B]/75 px-3 py-2">
            <span className="text-[#A3A6BC]">Step Backward</span>
            <kbd className="rounded border border-[#303348] bg-[#1B1D2C] px-2 py-0.5 font-mono text-[#F3F2FA]">
              ←
            </kbd>
          </div>
        </div>
      </Card>
    </div>
  );
}
