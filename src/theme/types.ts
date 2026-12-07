export type ThemeMode = 'light' | 'dark';
export type ThemeDensity = 'compact' | 'normal' | 'comfortable';
export type ThemeRadius = 4 | 8 | 12 | 16;

export interface BackgroundPreset {
  id: string;
  name: string;
  url: string;
  preview: string;
}

export interface GradientPreset {
  id: string;
  name: string;
  from: string;
  to: string;
  gradient: string;
}

export interface ThemeSettings {
  mode: ThemeMode;
  brandColor: string;
  isGlass: boolean;
  density: ThemeDensity;
  borderRadius: ThemeRadius;
  bgImage: string | null;
  bgGradientEnabled: boolean;
  bgGradientId: string;
  bgOpacity: number; // 0.1 to 0.95
  bgBlur: number; // 0 to 24px
  sidebarCollapsed: boolean;
  subDrawerOpen: boolean;
  activeModule: string;
  activeSubView: string;
  utilityDockOpen: boolean;
  activeUtilityTab: 'notes' | 'call_log' | 'recent' | null;
}

export interface ThemeStoreActions {
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setBrandColor: (color: string) => void;
  setGlass: (enabled: boolean) => void;
  toggleGlass: () => void;
  setDensity: (density: ThemeDensity) => void;
  setBorderRadius: (radius: ThemeRadius) => void;
  setBgImage: (url: string | null) => void;
  setBgGradientEnabled: (enabled: boolean) => void;
  setBgGradientId: (id: string) => void;
  setBgOpacity: (opacity: number) => void;
  setBgBlur: (blur: number) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setSubDrawerOpen: (open: boolean) => void;
  toggleSubDrawer: () => void;
  setActiveModule: (moduleId: string) => void;
  setActiveSubView: (viewId: string) => void;
  setUtilityDockOpen: (open: boolean) => void;
  setActiveUtilityTab: (tab: 'notes' | 'call_log' | 'recent' | null) => void;
  resetTheme: () => void;
}
