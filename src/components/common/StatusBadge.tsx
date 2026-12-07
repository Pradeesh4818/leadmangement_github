import React from 'react';
import { Tag } from 'antd';
import { LeadStatus } from '../../types/crm';

interface StatusBadgeProps {
  status: LeadStatus | string;
  size?: 'small' | 'middle';
}

const STATUS_CONFIG: Record<string, { color: string; bg?: string; text: string }> = {
  New: { color: 'blue', text: 'New Lead' },
  Contacted: { color: 'cyan', text: 'Contacted' },
  'In Discussion': { color: 'purple', text: 'In Discussion' },
  'Proposal Sent': { color: 'geekblue', text: 'Proposal Sent' },
  Negotiation: { color: 'gold', text: 'Negotiation' },
  Won: { color: 'success', text: 'Won' },
  Lost: { color: 'error', text: 'Lost' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'middle' }) => {
  const conf = STATUS_CONFIG[status] || { color: 'default', text: status };

  return (
    <Tag
      color={conf.color}
      style={{
        borderRadius: 12,
        fontWeight: 600,
        fontSize: size === 'small' ? 11 : 12,
        padding: size === 'small' ? '0 8px' : '2px 10px',
        margin: 0,
        letterSpacing: '0.02em',
      }}
    >
      {conf.text}
    </Tag>
  );
};
