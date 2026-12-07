import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  trend?: {
    value: number;
    isPositive: boolean;
    period?: string;
  };
  onClick?: () => void;
  isActive?: boolean;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor = 'var(--crm-brand)',
  iconBg = 'var(--crm-surface-subtle)',
  trend,
  onClick,
  isActive = false,
}) => {
  return (
    <div
      className={`crm-glass-card ${isActive ? 'active-stat-card' : ''}`}
      onClick={onClick}
      style={{
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: onClick ? 'pointer' : 'default',
        border: isActive ? '2px solid var(--crm-brand)' : '1px solid var(--crm-border)',
        minHeight: 112,
        transition: 'all var(--crm-transition-fast)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: 'var(--crm-text-muted)',
          }}
        >
          {title}
        </span>

        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 'var(--crm-radius)',
            background: iconBg,
            color: iconColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Icon size={18} />
        </div>
      </div>

      <div style={{ marginTop: 8 }}>
        <div
          style={{
            fontSize: 24,
            fontWeight: 800,
            color: 'var(--crm-text-primary)',
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
          }}
        >
          {value}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
          {subtitle && (
            <span style={{ fontSize: 12, color: 'var(--crm-text-secondary)' }}>
              {subtitle}
            </span>
          )}

          {trend && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 700,
                color: trend.isPositive ? '#10b981' : '#ef4444',
                marginLeft: 'auto',
              }}
            >
              {trend.isPositive ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              <span>{trend.value}%</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
