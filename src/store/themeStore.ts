import { create } from 'zustand';
import { ThemeSettings, ThemeStoreActions, ThemeMode, ThemeDensity, ThemeRadius } from '../theme/types';
import { DEFAULT_GRADIENT_ID, GRADIENT_PRESETS } from '../theme/presets';

export type ThemeStoreState = ThemeSettings & ThemeStoreActions;

const STORAGE_KEY = 'welcome_crm_theme_v1';

const DEFAULT_THEME: ThemeSettings = {
  mode: 'light',
  brandColor: '#6366f1', // Modern Indigo
  isGlass: true,          // Glassmorphism active by default
  density: 'normal',
  borderRadius: 8,
  bgImage: null,
  bgGradientEnabled: false,
  bgGradientId: DEFAULT_GRADIENT_ID,
  bgOpacity: 0.88,
  bgBlur: 12,
  sidebarCollapsed: false,
  subDrawerOpen: true,
  activeModule: 'leads',
  activeSubView: 'all_leads',
  utilityDockOpen: false,
  activeUtilityTab: null,
};

const loadInitialSettings = (): ThemeSettings => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const validGradientId = GRADIENT_PRESETS.some((g) => g.id === parsed.bgGradientId)
        ? parsed.bgGradientId
        : DEFAULT_GRADIENT_ID;
      return {
        ...DEFAULT_THEME,
        ...parsed,
        bgGradientEnabled: Boolean(parsed.bgGradientEnabled),
        bgGradientId: validGradientId,
      };
    }
  } catch (err) {
    console.error('Failed to parse theme from storage', err);
  }
  return DEFAULT_THEME;
};

const persistSettings = (state: ThemeSettings) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      mode: state.mode,
      brandColor: state.brandColor,
      isGlass: state.isGlass,
      density: state.density,
      borderRadius: state.borderRadius,
      bgImage: state.bgImage,
      bgGradientEnabled: state.bgGradientEnabled,
      bgGradientId: state.bgGradientId,
      bgOpacity: state.bgOpacity,
      bgBlur: state.bgBlur,
      sidebarCollapsed: state.sidebarCollapsed,
      subDrawerOpen: state.subDrawerOpen,
    }));
  } catch (err) {
    console.error('Failed to save theme to storage', err);
  }
};

export const useThemeStore = create<ThemeStoreState>()((set, get) => ({
  ...loadInitialSettings(),

  setMode: (mode: ThemeMode) => {
    set({ mode });
    persistSettings(get());
  },

  toggleMode: () => {
    const next = get().mode === 'light' ? 'dark' : 'light';
    set({ mode: next });
    persistSettings(get());
  },

  setBrandColor: (brandColor: string) => {
    set({ brandColor });
    persistSettings(get());
  },

  setGlass: (isGlass: boolean) => {
    set({ isGlass });
    persistSettings(get());
  },

  toggleGlass: () => {
    set((state: ThemeStoreState) => {
      const next = !state.isGlass;
      persistSettings({ ...state, isGlass: next });
      return { isGlass: next };
    });
  },

  setDensity: (density: ThemeDensity) => {
    set({ density });
    persistSettings(get());
  },

  setBorderRadius: (borderRadius: ThemeRadius) => {
    set({ borderRadius });
    persistSettings(get());
  },

  setBgImage: (bgImage: string | null) => {
    set({ bgImage });
    persistSettings(get());
  },

  setBgGradientEnabled: (bgGradientEnabled: boolean) => {
    set({ bgGradientEnabled });
    persistSettings(get());
  },

  setBgGradientId: (bgGradientId: string) => {
    const validId = GRADIENT_PRESETS.some((g) => g.id === bgGradientId)
      ? bgGradientId
      : DEFAULT_GRADIENT_ID;
    set({ bgGradientId: validId });
    persistSettings(get());
  },

  setBgOpacity: (bgOpacity: number) => {
    set({ bgOpacity });
    persistSettings(get());
  },

  setBgBlur: (bgBlur: number) => {
    set({ bgBlur });
    persistSettings(get());
  },

  setSidebarCollapsed: (sidebarCollapsed: boolean) => {
    set({ sidebarCollapsed });
    persistSettings(get());
  },

  toggleSidebar: () => {
    set((state: ThemeStoreState) => {
      const next = !state.sidebarCollapsed;
      persistSettings({ ...state, sidebarCollapsed: next });
      return { sidebarCollapsed: next };
    });
  },

  setSubDrawerOpen: (subDrawerOpen: boolean) => {
    set({ subDrawerOpen });
    persistSettings(get());
  },

  toggleSubDrawer: () => {
    set((state: ThemeStoreState) => {
      const next = !state.subDrawerOpen;
      persistSettings({ ...state, subDrawerOpen: next });
      return { subDrawerOpen: next };
    });
  },

  setActiveModule: (activeModule: string) => set({ activeModule }),

  setActiveSubView: (activeSubView: string) => set({ activeSubView }),

  setUtilityDockOpen: (utilityDockOpen: boolean) => set({ utilityDockOpen }),

  setActiveUtilityTab: (tab: 'notes' | 'call_log' | 'recent' | null) => {
    if (tab === null) {
      set({ activeUtilityTab: null, utilityDockOpen: false });
    } else {
      set({ activeUtilityTab: tab, utilityDockOpen: true });
    }
  },

  resetTheme: () => {
    set(DEFAULT_THEME);
    persistSettings(DEFAULT_THEME);
  },
}));
