import {
  BookOpen,
  Compass,
  GitCompare,
  GraduationCap,
  LayoutDashboard,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  PlaySquare,
  Puzzle,
  Settings,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { useUIStore } from '../state/useUIStore';
import type { NavModuleId } from '../types/ui';

interface NavItem {
  id: NavModuleId;
  label: string;
  icon: ComponentType<{ className?: string }>;
  group: 'workspace' | 'learning' | 'system';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'workspace' },
  { id: 'playground', label: 'Algorithm Playground', icon: PlaySquare, group: 'workspace' },
  { id: 'arena', label: 'Algorithm Arena', icon: GitCompare, group: 'workspace' },
  { id: 'explorer', label: 'Algorithm Explorer', icon: Compass, group: 'learning' },
  { id: 'puzzles', label: 'Puzzle Lab', icon: Puzzle, group: 'learning' },
  { id: 'scenarios', label: 'Practical Scenarios', icon: MapPin, group: 'learning' },
  { id: 'tutorials', label: 'Learning & Tutorials', icon: BookOpen, group: 'learning' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'system' },
];

export function Sidebar() {
  const activeModule = useUIStore((s) => s.activeModule);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const mobileNavOpen = useUIStore((s) => s.mobileNavOpen);
  const setActiveModule = useUIStore((s) => s.setActiveModule);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen);

  const workspaceItems = NAV_ITEMS.filter((i) => i.group === 'workspace');
  const learningItems = NAV_ITEMS.filter((i) => i.group === 'learning');
  const systemItems = NAV_ITEMS.filter((i) => i.group === 'system');

  const renderNavSection = (title: string, items: NavItem[], accent: 'violet' | 'aqua' | 'neutral') => (
    <div>
      {!sidebarCollapsed && (
        <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#A3A6BC]/60">
          {title}
        </div>
      )}
      <div className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const activeClass =
            accent === 'violet'
              ? 'bg-[#9B7CFF]/14 text-[#F3F2FA] border-[#9B7CFF]/35 font-medium'
              : accent === 'aqua'
                ? 'bg-[#5CE1D1]/12 text-[#F3F2FA] border-[#5CE1D1]/35 font-medium'
                : 'bg-[#222538] text-[#F3F2FA] border-[#454966] font-medium';
          const iconActiveColor =
            accent === 'violet'
              ? 'text-[#9B7CFF]'
              : accent === 'aqua'
                ? 'text-[#5CE1D1]'
                : 'text-[#F3F2FA]';

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveModule(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-[13px] transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? activeClass
                  : 'border-transparent text-[#A3A6BC] hover:bg-[#222538]/75 hover:text-[#F3F2FA]'
              } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${isActive ? iconActiveColor : 'text-[#A3A6BC]/80'}`}
              />
              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-40 flex h-full shrink-0 flex-col border-r border-[#303348] bg-[#171927] transition-all duration-200 lg:static ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${sidebarCollapsed ? 'lg:w-[64px]' : 'w-[236px]'}`}
      >
        <div className="flex h-13 items-center justify-between border-b border-[#303348] px-3">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#9B7CFF]/40 bg-[#9B7CFF]/15 text-[#9B7CFF]">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="truncate text-sm font-semibold tracking-tight text-[#F3F2FA]">
                PathLab
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={toggleSidebar}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-[#A3A6BC] hover:bg-[#222538] hover:text-[#F3F2FA] transition-colors cursor-pointer ${
              sidebarCollapsed ? 'mx-auto' : ''
            }`}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="flex lg:hidden h-8 w-8 items-center justify-center rounded-md text-[#A3A6BC] hover:bg-[#222538] hover:text-[#F3F2FA] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col justify-between overflow-y-auto px-2.5 py-3.5">
          <div className="space-y-5">
            {renderNavSection('Workspace', workspaceItems, 'violet')}
            {renderNavSection('Learning', learningItems, 'aqua')}
          </div>

          <div className="border-t border-[#303348]/70 pt-3">
            {renderNavSection('System', systemItems, 'neutral')}
          </div>
        </nav>
      </aside>
    </>
  );
}
