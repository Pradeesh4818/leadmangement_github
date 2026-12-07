import React from 'react';
import { Tag } from 'antd';
import { AlertCircle, AlertTriangle, ArrowDown } from 'lucide-react';
import { Priority } from '../../types/crm';

interface PriorityBadgeProps {
  priority: Priority;
  showIcon?: boolean;
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority, showIcon = true }) => {
  let color = 'default';
  let icon = null;

  switch (priority) {
    case 'High':
      color = 'red';
      icon = <AlertCircle size={12} style={{ display: 'inline', marginRight: 4 }} />;
      break;
    case 'Medium':
      color = 'orange';
      icon = <AlertTriangle size={12} style={{ display: 'inline', marginRight: 4 }} />;
      break;
    case 'Low':
      color = 'green';
      icon = <ArrowDown size={12} style={{ display: 'inline', marginRight: 4 }} />;
      break;
  }

  return (
    <Tag
      color={color}
      style={{
        borderRadius: 10,
        fontWeight: 600,
        fontSize: 11,
        padding: '1px 8px',
        margin: 0,
        display: 'inline-flex',
        alignItems: 'center',
      }}
    >
      {showIcon && icon}
      {priority} Priority
    </Tag>
  );
};
