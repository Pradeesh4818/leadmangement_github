import React from 'react';
import { Spin } from 'antd';

interface LoadingStateProps {
  tip?: string;
  minHeight?: number;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  tip = 'Loading CRM records...',
  minHeight = 240,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight,
        width: '100%',
        gap: 12,
      }}
    >
      <Spin size="large" />
      <span style={{ fontSize: 13, color: 'var(--crm-text-muted)', fontWeight: 500 }}>
        {tip}
      </span>
    </div>
  );
};
