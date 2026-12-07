import { ThemeConfig, theme } from 'antd';
import { ThemeSettings } from './types';

export const getAntdTheme = (settings: ThemeSettings): ThemeConfig => {
  const isDark = settings.mode === 'dark';
  const isCompact = settings.density === 'compact';
  const isComfortable = settings.density === 'comfortable';

  // Base algorithm selection
  const algorithms = [];
  if (isDark) {
    algorithms.push(theme.darkAlgorithm);
  } else {
    algorithms.push(theme.defaultAlgorithm);
  }

  if (isCompact) {
    algorithms.push(theme.compactAlgorithm);
  }

  // Base font size according to density
  const baseFontSize = isCompact ? 13 : isComfortable ? 15 : 14;

  // Background colors considering glassmorphism
  const bgContainer = settings.isGlass
    ? isDark
      ? 'rgba(15, 23, 42, 0.75)'
      : 'rgba(255, 255, 255, 0.78)'
    : isDark
      ? '#0f172a'
      : '#ffffff';

  const bgElevated = settings.isGlass
    ? isDark
      ? 'rgba(30, 41, 59, 0.85)'
      : 'rgba(255, 255, 255, 0.90)'
    : isDark
      ? '#1e293b'
      : '#ffffff';

  const bgLayout = isDark ? '#020617' : '#f8fafc';

  return {
    algorithm: algorithms,
    token: {
      colorPrimary: settings.brandColor,
      borderRadius: settings.borderRadius,
      fontFamily: "'Plus Jakarta Sans', 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: baseFontSize,
      colorBgContainer: bgContainer,
      colorBgElevated: bgElevated,
      colorBgLayout: bgLayout,
      colorBorder: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)',
      colorBorderSecondary: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.05)',
      boxShadowSecondary: settings.isGlass
        ? isDark
          ? '0 10px 30px -5px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08)'
          : '0 10px 30px -5px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(15, 23, 42, 0.04)'
        : undefined,
      wireframe: false,
    },
    components: {
      Button: {
        borderRadius: settings.borderRadius,
        controlHeight: isCompact ? 32 : isComfortable ? 40 : 36,
        fontWeight: 600,
        boxShadow: 'none',
      },
      Card: {
        borderRadiusLG: settings.borderRadius + 2,
        colorBgContainer: bgContainer,
        headerHeight: isCompact ? 42 : 48,
        paddingLG: isCompact ? 16 : isComfortable ? 24 : 20,
      },
      Table: {
        borderRadius: settings.borderRadius,
        colorBgContainer: bgContainer,
        headerBg: isDark ? 'rgba(30, 41, 59, 0.65)' : 'rgba(241, 245, 249, 0.75)',
        rowHoverBg: isDark ? 'rgba(51, 65, 85, 0.5)' : 'rgba(241, 245, 249, 0.6)',
        headerColor: isDark ? '#94a3b8' : '#64748b',
        cellPaddingBlock: isCompact ? 8 : isComfortable ? 16 : 12,
      },
      Tabs: {
        horizontalItemGutter: 24,
        cardGutter: 8,
      },
      Input: {
        borderRadius: settings.borderRadius,
        controlHeight: isCompact ? 32 : isComfortable ? 40 : 36,
        colorBgContainer: isDark ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.8)',
      },
      Select: {
        borderRadius: settings.borderRadius,
        controlHeight: isCompact ? 32 : isComfortable ? 40 : 36,
      },
      Modal: {
        contentBg: bgElevated,
        headerBg: 'transparent',
      },
      Drawer: {
        colorBgElevated: bgElevated,
      },
      Segmented: {
        borderRadius: settings.borderRadius,
        controlPaddingHorizontal: 12,
        itemSelectedBg: settings.brandColor,
        itemSelectedColor: '#ffffff',
      },
    },
  };
};

/**
 * Synchronizes CSS variables on the root html element so any custom CSS,
 * utility classes, and glassmorphism elements remain perfectly synchronized
 * with Ant Design and user preferences.
 */
export const syncCssVariables = (settings: ThemeSettings) => {
  const root = document.documentElement;
  const isDark = settings.mode === 'dark';

  if (isDark) {
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.classList.add('light');
    root.classList.remove('dark');
  }

  if (settings.isGlass) {
    root.classList.add('glass-active');
  } else {
    root.classList.remove('glass-active');
  }

  // Core brand and geometry
  root.style.setProperty('--crm-brand', settings.brandColor);
  root.style.setProperty('--crm-radius', `${settings.borderRadius}px`);

  // Surfaces & Glass
  if (isDark) {
    root.style.setProperty('--crm-bg', '#020617');
    root.style.setProperty('--crm-surface', settings.isGlass ? 'rgba(15, 23, 42, 0.75)' : '#0f172a');
    root.style.setProperty('--crm-surface-elevated', settings.isGlass ? 'rgba(30, 41, 59, 0.85)' : '#1e293b');
    root.style.setProperty('--crm-surface-subtle', 'rgba(255, 255, 255, 0.04)');
    root.style.setProperty('--crm-border', settings.isGlass ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.09)');
    root.style.setProperty('--crm-border-subtle', 'rgba(255, 255, 255, 0.06)');
    root.style.setProperty('--crm-text-primary', '#f8fafc');
    root.style.setProperty('--crm-text-secondary', '#94a3b8');
    root.style.setProperty('--crm-text-muted', '#64748b');
    root.style.setProperty('--crm-rail-bg', settings.isGlass ? 'rgba(10, 15, 30, 0.82)' : '#0a0f1e');
    root.style.setProperty('--crm-drawer-bg', settings.isGlass ? 'rgba(15, 23, 42, 0.88)' : '#0f172a');
    root.style.setProperty('--crm-topbar-bg', settings.isGlass ? 'rgba(10, 15, 30, 0.80)' : '#0a0f1e');
    root.style.setProperty('--crm-shadow', '0 12px 36px rgba(0, 0, 0, 0.45)');
  } else {
    root.style.setProperty('--crm-bg', '#f1f5f9');
    root.style.setProperty('--crm-surface', settings.isGlass ? 'rgba(255, 255, 255, 0.78)' : '#ffffff');
    root.style.setProperty('--crm-surface-elevated', settings.isGlass ? 'rgba(255, 255, 255, 0.90)' : '#ffffff');
    root.style.setProperty('--crm-surface-subtle', 'rgba(15, 23, 42, 0.03)');
    root.style.setProperty('--crm-border', settings.isGlass ? 'rgba(15, 23, 42, 0.08)' : 'rgba(15, 23, 42, 0.06)');
    root.style.setProperty('--crm-border-subtle', 'rgba(15, 23, 42, 0.04)');
    root.style.setProperty('--crm-text-primary', '#0f172a');
    root.style.setProperty('--crm-text-secondary', '#475569');
    root.style.setProperty('--crm-text-muted', '#94a3b8');
    root.style.setProperty('--crm-rail-bg', settings.isGlass ? 'rgba(248, 250, 252, 0.85)' : '#f8fafc');
    root.style.setProperty('--crm-drawer-bg', settings.isGlass ? 'rgba(255, 255, 255, 0.90)' : '#ffffff');
    root.style.setProperty('--crm-topbar-bg', settings.isGlass ? 'rgba(255, 255, 255, 0.82)' : '#ffffff');
    root.style.setProperty('--crm-shadow', '0 10px 30px -5px rgba(15, 23, 42, 0.06)');
  }

  // Glass blur factor
  root.style.setProperty('--crm-glass-blur', settings.isGlass ? `${settings.bgBlur}px` : '0px');
};
