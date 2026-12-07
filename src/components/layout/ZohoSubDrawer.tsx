import React from 'react';
import { ChevronLeft, Plus } from 'lucide-react';
import { Button, Tooltip } from 'antd';
import { useThemeStore, ThemeStoreState } from '../../store/themeStore';
import { CRM_NAV_MODULES } from './navigationData';
import { SubDrawerBadge } from './SubDrawerBadge';
import { useLeadCountsStore } from '../../store/leadCountsStore';

interface ZohoSubDrawerProps {
  onNewRecord?: () => void;
}

export const ZohoSubDrawer: React.FC<ZohoSubDrawerProps> = ({ onNewRecord }) => {
  const activeModule = useThemeStore((s: ThemeStoreState) => s.activeModule);
  const activeSubView = useThemeStore((s: ThemeStoreState) => s.activeSubView);
  const setActiveSubView = useThemeStore((s: ThemeStoreState) => s.setActiveSubView);
  const subDrawerOpen = useThemeStore((s: ThemeStoreState) => s.subDrawerOpen);
  const toggleSubDrawer = useThemeStore((s: ThemeStoreState) => s.toggleSubDrawer);

  const currentModule = CRM_NAV_MODULES.find((m) => m.id === activeModule) || CRM_NAV_MODULES[1];

  if (!subDrawerOpen) {
    return null;
  }

  return (
    <aside className="crm-zoho-subdrawer">
      {/* Header with Title & Collapse button */}
      <div className="crm-subdrawer-header">
        <span className="crm-subdrawer-title">
          {currentModule.label}
        </span>
        <Tooltip title="Collapse Menu">
          <button
            type="button"
            onClick={toggleSubDrawer}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--crm-text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: 4,
              borderRadius: 4,
            }}
          >
            <ChevronLeft size={16} />
          </button>
        </Tooltip>
      </div>

      {/* Quick Action Button for current module */}
      <div style={{ padding: '12px 14px 6px 14px' }}>
        <Button
          type="primary"
          icon={<Plus size={15} />}
          block
          onClick={onNewRecord}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            fontWeight: 600,
          }}
        >
          {currentModule.id === 'tickets'
            ? 'New Ticket'
            : `New ${currentModule.shortName.replace(/s$/, '')}`}
        </Button>
      </div>

      {/* Subviews & Saved Filters */}
      <div className="crm-subdrawer-content">
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--crm-text-muted)',
            padding: '8px 10px 4px 10px',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}
        >
          Views & Filters
        </div>

        {currentModule.subViews.map((sub) => {
          const isSelected = activeSubView === sub.id;

          return (
            <div
              key={sub.id}
              className={`crm-subdrawer-link ${isSelected ? 'active' : ''}`}
              onClick={() => {
                setActiveSubView(sub.id);
                useLeadCountsStore.getState().triggerResetSelection();
              }}
            >
              <span>{sub.label}</span>
              <SubDrawerBadge
                activeModule={activeModule}
                subViewId={sub.id}
                fallbackCount={sub.count}
              />
            </div>
          );
        })}
      </div>
    </aside>
  );
};
