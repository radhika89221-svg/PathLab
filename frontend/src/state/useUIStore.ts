import { create } from 'zustand';
import type { GridBrushTool, InstructorPanelMode, NavModuleId } from '../types/ui';

interface UIState {
  activeModule: NavModuleId;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  instructorMode: InstructorPanelMode;
  activeBrush: GridBrushTool;
  setActiveModule: (module: NavModuleId) => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setInstructorMode: (mode: InstructorPanelMode) => void;
  setActiveBrush: (brush: GridBrushTool) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeModule: 'dashboard',
  sidebarCollapsed: false,
  mobileNavOpen: false,
  instructorMode: 'expanded',
  activeBrush: 'wall',
  setActiveModule: (activeModule) => set({ activeModule, mobileNavOpen: false }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  setInstructorMode: (instructorMode) => set({ instructorMode }),
  setActiveBrush: (activeBrush) => set({ activeBrush }),
}));
