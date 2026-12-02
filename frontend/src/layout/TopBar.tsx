import { Bot, Eye, EyeOff, Menu, Minimize2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useUIStore } from '../state/useUIStore';
import type { NavModuleId } from '../types/ui';

const MODULE_TITLES: Record<NavModuleId, string> = {
  dashboard: 'Dashboard',
  playground: 'Algorithm Playground',
  explorer: 'Algorithm Explorer',
  arena: 'Algorithm Arena',
  puzzles: 'Puzzle Lab',
  scenarios: 'Practical Scenarios',
  tutorials: 'Learning & Tutorials',
  settings: 'Settings',
};

export function TopBar() {
  const activeModule = useUIStore((s) => s.activeModule);
  const instructorMode = useUIStore((s) => s.instructorMode);
  const setInstructorMode = useUIStore((s) => s.setInstructorMode);
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen);

  return (
    <header className="flex h-13 shrink-0 items-center justify-between gap-4 border-b border-[#303348] bg-[#171927] px-4 lg:px-5">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          className="flex lg:hidden h-8 w-8 items-center justify-center rounded-md border border-[#303348] bg-[#10111B] text-[#A3A6BC] hover:text-[#F3F2FA] cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <h1 className="truncate text-sm font-semibold tracking-tight text-[#F3F2FA]">
          {MODULE_TITLES[activeModule]}
        </h1>
      </div>

      <div className="hidden xl:flex items-center gap-0.5 rounded-lg border border-[#303348] bg-[#10111B] p-0.5 shrink-0">
        <Button
          size="sm"
          variant={instructorMode === 'expanded' ? 'secondary' : 'ghost'}
          onClick={() => setInstructorMode('expanded')}
          className="h-7 px-2.5"
          icon={<Bot className="h-3.5 w-3.5 text-[#5CE1D1]" />}
        >
          Instructor
        </Button>
        <Button
          size="sm"
          variant={instructorMode === 'minimized' ? 'secondary' : 'ghost'}
          onClick={() => setInstructorMode('minimized')}
          title="Minimize Instructor Panel"
          aria-label="Minimize Instructor Panel"
          className="h-7 px-2"
          icon={<Minimize2 className="h-3.5 w-3.5" />}
        />
        <Button
          size="sm"
          variant={instructorMode === 'hidden' ? 'secondary' : 'ghost'}
          onClick={() => setInstructorMode('hidden')}
          title="Hide Instructor Panel"
          aria-label="Hide Instructor Panel"
          className="h-7 px-2"
          icon={
            instructorMode === 'hidden' ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )
          }
        />
      </div>
    </header>
  );
}
