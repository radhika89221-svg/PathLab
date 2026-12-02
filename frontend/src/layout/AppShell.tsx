import type { ReactNode } from 'react';
import { InstructorDock } from './InstructorDock';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-screen lg:h-screen w-full lg:overflow-hidden bg-[#10111B] text-[#F3F2FA]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
      <InstructorDock />
    </div>
  );
}
