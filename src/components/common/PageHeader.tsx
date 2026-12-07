import React from 'react';
import { Breadcrumb } from 'antd';
import { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: React.ReactNode;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  icon: Icon,
  badge,
  breadcrumbs,
  actions,
}) => {
  return (
    <div
      className="crm-glass-card"
      style={{
        padding: '16px 20px',
        marginBottom: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumb
          items={breadcrumbs.map((b) => ({
            title: b.label,
          }))}
          style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}
        />
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {Icon && (
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 'var(--crm-radius)',
                background: 'var(--crm-surface-subtle)',
                color: 'var(--crm-brand)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid var(--crm-border)',
              }}
            >
              <Icon size={20} />
            </div>
          )}

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1
                style={{
                  margin: 0,
                  fontSize: 20,
                  fontWeight: 800,
                  color: 'var(--crm-text-primary)',
                  letterSpacing: '-0.02em',
                }}
              >
                {title}
              </h1>
              {badge}
            </div>
            {subtitle && (
              <p
                style={{
                  margin: '2px 0 0 0',
                  fontSize: 13,
                  color: 'var(--crm-text-secondary)',
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {actions && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};
