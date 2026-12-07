import React from 'react';
import { Tooltip, Avatar } from 'antd';
import { Sun, Moon, Sparkles, SlidersHorizontal } from 'lucide-react';
import { useThemeStore, ThemeStoreState } from '../../store/themeStore';
import { useAuthStore } from '../../store/authStore';
import { CRM_NAV_MODULES } from './navigationData';

interface ZohoRailProps {
  onOpenCustomizer: () => void;
}

export const ZohoRail: React.FC<ZohoRailProps> = ({ onOpenCustomizer }) => {
  const currentUser = useAuthStore((s) => s.user);
  const initials =
    `${currentUser?.firstName?.charAt(0) || ''}${currentUser?.lastName?.charAt(0) || ''}`.toUpperCase() ||
    currentUser?.name?.slice(0, 2).toUpperCase() ||
    'U';
  const activeModule = useThemeStore((s: ThemeStoreState) => s.activeModule);
  const setActiveModule = useThemeStore((s: ThemeStoreState) => s.setActiveModule);
  const setActiveSubView = useThemeStore((s: ThemeStoreState) => s.setActiveSubView);
  const subDrawerOpen = useThemeStore((s: ThemeStoreState) => s.subDrawerOpen);
  const setSubDrawerOpen = useThemeStore((s: ThemeStoreState) => s.setSubDrawerOpen);
  const mode = useThemeStore((s: ThemeStoreState) => s.mode);
  const toggleMode = useThemeStore((s: ThemeStoreState) => s.toggleMode);
  const isGlass = useThemeStore((s: ThemeStoreState) => s.isGlass);
  const toggleGlass = useThemeStore((s: ThemeStoreState) => s.toggleGlass);

  const handleModuleClick = (modId: string) => {
    setActiveModule(modId);
    // Find first subview
    const mod = CRM_NAV_MODULES.find((m) => m.id === modId);
    if (mod && mod.subViews.length > 0) {
      setActiveSubView(mod.subViews[0].id);
    }
    if (!subDrawerOpen) {
      setSubDrawerOpen(true);
    }
  };

  return (
    <aside className="crm-zoho-rail">
      {/* Brand App Launcher / Logo */}
      <Tooltip title="WELCOME CRM Workspace" placement="right">
        <div className="crm-rail-logo">
          W
        </div>
      </Tooltip>

      {/* Main Module Icons */}
      <nav className="crm-rail-nav">
        {CRM_NAV_MODULES.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;

          return (
            <Tooltip
              key={item.id}
              title={`${item.label} (${item.shortName})`}
              placement="right"
              mouseEnterDelay={0.15}
            >
              <button
                type="button"
                className={`crm-rail-item ${isActive ? 'active' : ''}`}
                onClick={() => handleModuleClick(item.id)}
                aria-label={item.label}
              >
                {isActive && <div className="crm-rail-item-indicator" />}
                <Icon size={20} />
              </button>
            </Tooltip>
          );
        })}
      </nav>

      {/* Bottom Toolset Controls */}
      <div className="crm-rail-bottom">
        {/* Quick Glassmorphism Toggle */}
        <Tooltip title={isGlass ? 'Disable Glassmorphism' : 'Enable Glassmorphism'} placement="right">
          <button
            type="button"
            className={`crm-rail-item ${isGlass ? 'active' : ''}`}
            onClick={toggleGlass}
            aria-label="Toggle Glassmorphism"
            style={{ width: 38, height: 38 }}
          >
            <Sparkles size={17} />
          </button>
        </Tooltip>

        {/* Quick Light/Dark Toggle */}
        <Tooltip title={mode === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'} placement="right">
          <button
            type="button"
            className="crm-rail-item"
            onClick={toggleMode}
            aria-label="Toggle Theme Mode"
            style={{ width: 38, height: 38 }}
          >
            {mode === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </Tooltip>

        {/* Theme Customizer Drawer Trigger */}
        <Tooltip title="Theme & Wallpaper Customization" placement="right">
          <button
            type="button"
            className="crm-rail-item"
            onClick={onOpenCustomizer}
            aria-label="Theme Customizer"
            style={{ width: 38, height: 38 }}
          >
            <SlidersHorizontal size={17} />
          </button>
        </Tooltip>

        {/* User Profile Avatar */}
        <Tooltip
          title={`${currentUser?.name || 'CRM User'} (${currentUser?.role?.displayName || 'Authenticated'})`}
          placement="right"
        >
          <div style={{ marginTop: 6, cursor: 'pointer' }}>
            <Avatar
              size={34}
              style={{
                backgroundColor: 'var(--crm-brand)',
                fontWeight: 700,
                fontSize: 13,
                border: '2px solid var(--crm-border)',
              }}
            >
              {initials}
            </Avatar>
          </div>
        </Tooltip>
      </div>
    </aside>
  );
};
