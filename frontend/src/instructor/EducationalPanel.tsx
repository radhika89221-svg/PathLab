import { ChevronDown, Square, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { ALGORITHM_CATALOG } from '../algorithms/catalog';
import { useAlgorithmStore } from '../state/useAlgorithmStore';
import { useAvatarStore } from '../state/useAvatarStore';
import { useExecutionStore } from '../state/useExecutionStore';

type EduTab = 'tutor' | 'pseudocode' | 'analysis';

export function EducationalPanel() {
  const [activeTab, setActiveTab] = useState<EduTab>('tutor');
  const [showOverview, setShowOverview] = useState(false);

  const selectedAlgorithm = useAlgorithmStore((s) => s.selectedAlgorithm);
  const algo = ALGORITHM_CATALOG[selectedAlgorithm];

  const tutorMessage = useAvatarStore((s) => s.tutorMessage);
  const isSpeaking = useAvatarStore((s) => s.isSpeaking);
  const revealedCharCount = useAvatarStore((s) => s.revealedCharCount);
  const startSpeakingCurrentTutor = useAvatarStore((s) => s.startSpeakingCurrentTutor);
  const stopSpeaking = useAvatarStore((s) => s.stopSpeaking);
  const runResult = useExecutionStore((s) => s.runResult);
  const currentStepIndex = useExecutionStore((s) => s.currentStepIndex);

  const activeEvent =
    runResult && currentStepIndex >= 0 ? runResult.events[currentStepIndex] : undefined;
  const activeLine = activeEvent?.pseudocodeLine;
  const displayedBody = isSpeaking
    ? tutorMessage.body.slice(0, Math.max(1, revealedCharCount))
    : tutorMessage.body;

  return (
    <div className="flex flex-col space-y-2.5">
      {/* Segmented Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#303348] bg-[#10111B] p-1">
        {(
          [
            { id: 'tutor', label: 'Live Tutor' },
            { id: 'pseudocode', label: 'Pseudocode' },
            { id: 'analysis', label: 'Analysis' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#222538] text-[#F3F2FA]'
                : 'text-[#A3A6BC] hover:text-[#F3F2FA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'tutor' && (
        <div className="space-y-2.5">
          {/* Tutor Prompt & Explanation */}
          <div className="space-y-1.5 rounded-lg bg-[#10111B]/55 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold text-[#5CE1D1]">
                {tutorMessage.title}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                {tutorMessage.stepIndex !== undefined && (
                  <span className="font-mono text-[10px] tabular-nums text-[#A3A6BC]">
                    #{tutorMessage.stepIndex + 1}
                  </span>
                )}
                {isSpeaking ? (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    aria-label="Stop tutor speech"
                    className="inline-flex items-center gap-1 rounded border border-[#9B7CFF]/45 bg-[#9B7CFF]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#C4B0FF] hover:bg-[#9B7CFF]/25 cursor-pointer"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" />
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startSpeakingCurrentTutor}
                    aria-label="Speak tutor explanation"
                    className="inline-flex items-center gap-1 rounded border border-[#303348] bg-[#1B1D2C] px-1.5 py-0.5 text-[10px] font-medium text-[#A3A6BC] hover:border-[#9B7CFF]/50 hover:text-[#F3F2FA] cursor-pointer"
                  >
                    <Volume2 className="h-2.5 w-2.5" />
                    Speak
                  </button>
                )}
              </div>
            </div>
            <p className="min-h-[2.5rem] text-xs leading-relaxed text-[#F3F2FA]/95">
              {displayedBody}
            </p>
          </div>

          {/* Collapsible Algorithm Overview */}
          <div className="border-t border-[#303348]/80 pt-2">
            <button
              type="button"
              aria-expanded={showOverview}
              onClick={() => setShowOverview((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-[#A3A6BC] hover:text-[#F3F2FA] cursor-pointer"
            >
              <span className="truncate">
                {algo.shortName} · Overview
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                  showOverview ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showOverview && (
              <div className="mt-2.5 space-y-2.5 text-xs">
                <p className="leading-relaxed text-[#A3A6BC]">{algo.description}</p>
                <div className="border-t border-[#303348]/60 pt-2">
                  <div className="text-[11px] font-medium text-[#C4B0FF]">How it works</div>
                  <ol className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-[#A3A6BC] list-decimal list-inside">
                    {algo.howItWorks.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'pseudocode' && (
        <div className="rounded-lg border border-[#303348] bg-[#10111B] p-2.5">
          <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[#A3A6BC]">
            <span>{algo.shortName} Pseudocode</span>
            {activeLine !== undefined && (
              <span className="font-mono tabular-nums text-[#5CE1D1]">
                Line {activeLine + 1}
              </span>
            )}
          </div>
          <pre className="font-mono text-[10.5px] leading-5 whitespace-pre-wrap break-words">
            {algo.pseudocode.map((line, idx) => {
              const isHighlighted = activeLine === idx;
              return (
                <div
                  key={`${idx}-${line}`}
                  className={`flex items-start rounded px-1.5 py-0.5 transition-colors ${
                    isHighlighted
                      ? 'bg-[#9B7CFF]/25 text-[#F3F2FA] font-semibold'
                      : 'text-[#A3A6BC]'
                  }`}
                >
                  <span className="mr-2.5 inline-block w-4 shrink-0 select-none text-right text-[#A3A6BC]/45 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="min-w-0 flex-1">{line}</span>
                </div>
              );
            })}
          </pre>
        </div>
      )}

      {activeTab === 'analysis' && (
        <div className="space-y-3 text-xs">
          <div>
            <div className="font-semibold text-[#5CE1D1]">Strengths</div>
            <ul className="mt-1 space-y-1 text-[#A3A6BC] list-disc list-inside">
              {algo.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="border-t border-[#303348]/80 pt-2.5">
            <div className="font-semibold text-amber-300">Limitations</div>
            <ul className="mt-1 space-y-1 text-[#A3A6BC] list-disc list-inside">
              {algo.limitations.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
          <div className="border-t border-[#303348]/80 pt-2.5">
            <div className="font-semibold text-[#C4B0FF]">Common Use Cases</div>
            <ul className="mt-1 space-y-1 text-[#A3A6BC] list-disc list-inside">
              {algo.useCases.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
