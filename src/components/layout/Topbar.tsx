import React from 'react';
import {
  Search,
  Plus,
  Sparkles,
  SlidersHorizontal,
  ChevronDown,
  ChevronRight,
  Building2,
  Calendar,
  Layers,
  LogOut,
  User,
} from 'lucide-react';
import { Button, Dropdown, MenuProps, Tooltip, Tag, Avatar } from 'antd';
import { useThemeStore, ThemeStoreState } from '../../store/themeStore';
import { useAuthStore } from '../../store/authStore';
import { CRM_NAV_MODULES } from './navigationData';
import { NotificationBell } from '../notifications/NotificationBell';

interface TopbarProps {
  onOpenCustomizer: () => void;
  onOpenQuickSearch: () => void;
  onQuickCreate?: (type: string) => void;
  onNavigateDeepLink?: (actionUrl?: string) => void;
  onOpenNotificationCenter?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  onOpenCustomizer,
  onOpenQuickSearch,
  onQuickCreate,
  onNavigateDeepLink,
  onOpenNotificationCenter,
}) => {
  const activeModule = useThemeStore((s: ThemeStoreState) => s.activeModule);
  const activeSubView = useThemeStore((s: ThemeStoreState) => s.activeSubView);
  const isGlass = useThemeStore((s: ThemeStoreState) => s.isGlass);
  const density = useThemeStore((s: ThemeStoreState) => s.density);
  const setDensity = useThemeStore((s: ThemeStoreState) => s.setDensity);
  const subDrawerOpen = useThemeStore((s: ThemeStoreState) => s.subDrawerOpen);
  const toggleSubDrawer = useThemeStore((s: ThemeStoreState) => s.toggleSubDrawer);

  const currentUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const currentMod = CRM_NAV_MODULES.find((m) => m.id === activeModule);
  const currentSub = currentMod?.subViews.find((s) => s.id === activeSubView);

  const quickCreateItems: MenuProps['items'] = [
    {
      key: 'lead',
      label: 'New Inbound Lead',
      icon: <Plus size={14} />,
      onClick: () => onQuickCreate?.('lead'),
    },
    {
      key: 'deal',
      label: 'New Opportunity / Deal',
      icon: <Plus size={14} />,
      onClick: () => onQuickCreate?.('deal'),
    },
    {
      key: 'customer',
      label: 'New Customer Account',
      icon: <Plus size={14} />,
      onClick: () => onQuickCreate?.('customer'),
    },
    {
      key: 'task',
      label: 'Schedule Task / Call',
      icon: <Calendar size={14} />,
      onClick: () => onQuickCreate?.('task'),
    },
    { type: 'divider' },
    {
      key: 'quote',
      label: 'Generate Proposal Quote',
      icon: <Building2 size={14} />,
      onClick: () => onQuickCreate?.('quote'),
    },
  ];

  const densityItems: MenuProps['items'] = [
    { key: 'compact', label: 'Compact Density (Dense UI)' },
    { key: 'normal', label: 'Normal Balanced Density' },
    { key: 'comfortable', label: 'Comfortable (Spacious UI)' },
  ];

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'user-info',
      label: (
        <div style={{ padding: '4px 0' }}>
          <div style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>
            {currentUser?.name || 'Administrator'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
            {currentUser?.email || 'admin@welcometech.qa'}
          </div>
        </div>
      ),
    },
    {
      key: 'role-info',
      label: (
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <Tag color="indigo" style={{ margin: 0, borderRadius: 10, fontSize: 11, fontWeight: 600 }}>
            {currentUser?.role?.displayName || 'Administrator'}
          </Tag>
          {currentUser?.team?.name && (
            <Tag color="blue" style={{ margin: 0, borderRadius: 10, fontSize: 11 }}>
              {currentUser.team.name}
            </Tag>
          )}
        </div>
      ),
    },
    { type: 'divider' },
    {
      key: 'logout',
      label: 'Sign Out of CRM',
      icon: <LogOut size={14} />,
      danger: true,
      onClick: () => logout(),
    },
  ];

  return (
    <header className="crm-topbar">
      {/* Left: Module Breadcrumb & Active View */}
      <div className="crm-topbar-left" style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        {!subDrawerOpen && (
          <Tooltip title="Expand Navigation (Sub-menu)" placement="bottomLeft">
            <Button
              size="small"
              icon={<ChevronRight size={14} />}
              onClick={toggleSubDrawer}
              aria-label="Expand Navigation"
              style={{
                width: 28,
                height: 28,
                padding: 0,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            />
          </Tooltip>
        )}
        <div className="crm-topbar-breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span
            style={{
              fontWeight: 700,
              fontSize: 16,
              color: 'var(--crm-text-primary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {currentMod?.label || 'Leads'}
          </span>
          <span className="crm-topbar-subview" style={{ color: 'var(--crm-text-muted)' }}>/</span>
          <span
            className="crm-topbar-subview"
            style={{
              fontWeight: 500,
              fontSize: 14,
              color: 'var(--crm-text-secondary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {currentSub?.label || 'All Records'}
          </span>
        </div>

        {isGlass && (
          <Tag className="crm-topbar-subview" color="purple" style={{ margin: 0, borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
            <Sparkles size={11} style={{ display: 'inline', marginRight: 4 }} />
            Glass Active
          </Tag>
        )}
      </div>

      {/* Center: Omni-Search Bar (Cmd + K) */}
      <div className="crm-topbar-search">
        <div className="crm-search-pill" onClick={onOpenQuickSearch}>
          <Search size={16} />
          <span>Search records, contacts, deals, quotes...</span>
          <span className="crm-kbd-shortcut">Ctrl + K</span>
        </div>
      </div>

      {/* Right: Quick Create, Glass Toggle, Notifications, Settings & User Profile */}
      <div className="crm-topbar-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {/* Quick Create Dropdown Button */}
        <Dropdown menu={{ items: quickCreateItems }} placement="bottomRight" trigger={['click']}>
          <Button
            type="primary"
            icon={<Plus size={15} />}
            style={{
              display: 'flex',
              alignItems: 'center',
              fontWeight: 600,
              gap: 4,
            }}
          >
            <span className="crm-create-label">Create</span> <ChevronDown size={13} />
          </Button>
        </Dropdown>

        {/* UI Density Selector */}
        <Dropdown
          menu={{
            items: densityItems,
            selectable: true,
            defaultSelectedKeys: [density],
            onClick: ({ key }) => setDensity(key as any),
          }}
          placement="bottomRight"
        >
          <Tooltip title={`UI Density: ${density}`}>
            <Button
              className="crm-topbar-density-btn"
              icon={<Layers size={15} />}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderColor: 'var(--crm-border)',
              }}
            />
          </Tooltip>
        </Dropdown>

        {/* Live Notifications Bell */}
        <NotificationBell
          onNavigateDeepLink={(url) => onNavigateDeepLink?.(url)}
          onOpenNotificationCenter={() => onOpenNotificationCenter?.()}
        />

        {/* Theme Settings Drawer Trigger */}
        <Tooltip title="Open Theme Customizer">
          <Button
            className="crm-topbar-theme-btn"
            icon={<SlidersHorizontal size={16} />}
            onClick={onOpenCustomizer}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderColor: 'var(--crm-border)',
            }}
          />
        </Tooltip>

        {/* User Account & Logout Dropdown */}
        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '3px 8px',
              borderRadius: 20,
              cursor: 'pointer',
              border: '1px solid var(--crm-border)',
              background: 'var(--crm-bg-surface)',
            }}
          >
            <Avatar
              size={28}
              icon={<User size={15} />}
              style={{
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                color: '#fff',
              }}
            >
              {currentUser?.firstName?.charAt(0) || 'A'}
            </Avatar>
            <span
              className="crm-user-name"
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--crm-text-primary)',
                maxWidth: 100,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {currentUser?.firstName || 'Admin'}
            </span>
            <ChevronDown size={12} style={{ color: 'var(--crm-text-muted)' }} />
          </div>
        </Dropdown>
      </div>
    </header>
  );
};
