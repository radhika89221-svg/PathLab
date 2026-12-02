import { Bot, Maximize2, X } from 'lucide-react';
import { AvatarViewport } from '../avatar/AvatarViewport';
import { EducationalPanel } from '../instructor/EducationalPanel';
import { useUIStore } from '../state/useUIStore';

export function InstructorDock() {
  const instructorMode = useUIStore((s) => s.instructorMode);
  const setInstructorMode = useUIStore((s) => s.setInstructorMode);

  if (instructorMode === 'hidden') return null;

  if (instructorMode === 'minimized') {
    return (
      <aside
        aria-label="Virtual Instructor Minimized"
        className="hidden md:flex h-full w-12 shrink-0 flex-col items-center justify-between border-l border-[#303348] bg-[#171927] py-3"
      >
        <button
          type="button"
          onClick={() => setInstructorMode('expanded')}
          title="Expand Virtual Instructor"
          aria-label="Expand Virtual Instructor"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#303348] bg-[#1B1D2C] text-[#5CE1D1] hover:border-[#5CE1D1]/50 cursor-pointer"
        >
          <Bot className="h-4 w-4" />
        </button>
        <span className="[writing-mode:vertical-rl] rotate-180 text-[11px] tracking-wider text-[#A3A6BC]">
          Virtual Instructor
        </span>
        <button
          type="button"
          onClick={() => setInstructorMode('expanded')}
          title="Expand"
          aria-label="Expand instructor dock"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#A3A6BC] hover:bg-[#222538] hover:text-[#F3F2FA] cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Virtual Instructor Panel"
      className="hidden xl:flex h-full w-[328px] shrink-0 flex-col border-l border-[#303348] bg-[#171927]"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#303348] px-3.5">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-[#5CE1D1]" />
          <span className="text-xs font-semibold text-[#F3F2FA]">Virtual Instructor</span>
        </div>
        <button
          type="button"
          onClick={() => setInstructorMode('hidden')}
          title="Hide panel"
          aria-label="Hide instructor panel"
          className="rounded p-1 text-[#A3A6BC] hover:bg-[#222538] hover:text-[#F3F2FA] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        <AvatarViewport />
        <div className="border-t border-[#303348] pt-2.5">
          <EducationalPanel />
        </div>
      </div>
    </aside>
  );
}
