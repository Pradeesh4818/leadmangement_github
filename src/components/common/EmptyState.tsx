import React from 'react';
import { Button } from 'antd';
import { LucideIcon, Inbox } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No Records Found',
  description = 'There are no items matching your criteria. Try adjusting your search or filters.',
  icon: Icon = Inbox,
  actionText,
  onAction,
}) => {
  return (
    <div
      style={{
        padding: '40px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          background: 'var(--crm-surface-subtle)',
          color: 'var(--crm-text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
          border: '1px solid var(--crm-border)',
        }}
      >
        <Icon size={26} />
      </div>

      <h3 style={{ margin: '0 0 6px 0', fontSize: 16, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
        {title}
      </h3>

      <p style={{ margin: '0 0 16px 0', fontSize: 13, color: 'var(--crm-text-secondary)', maxWidth: 380 }}>
        {description}
      </p>

      {actionText && onAction && (
        <Button type="primary" onClick={onAction} style={{ fontWeight: 600 }}>
          {actionText}
        </Button>
      )}
    </div>
  );
};
