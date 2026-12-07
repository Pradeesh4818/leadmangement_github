import React, { useState } from 'react';
import { Tag, Segmented } from 'antd';
import {
  PhoneCall,
  Mail,
  Calendar,
  FileEdit,
  ArrowRightCircle,
  Clock,
} from 'lucide-react';
import { ActivityItem, ActivityType } from '../../types/crm';
import { EmptyState } from '../common/EmptyState';

interface ActivityTimelineListProps {
  activities: ActivityItem[];
}

export const ActivityTimelineList: React.FC<ActivityTimelineListProps> = ({ activities }) => {
  const [filterType, setFilterType] = useState<string>('all');

  const filtered = activities.filter((act) => {
    if (filterType === 'all') return true;
    return act.type === filterType;
  });

  const getIconForType = (type: ActivityType) => {
    switch (type) {
      case 'call':
        return <PhoneCall size={14} color="#10b981" />;
      case 'email':
        return <Mail size={14} color="#3b82f6" />;
      case 'meeting':
        return <Calendar size={14} color="#f59e0b" />;
      case 'note':
        return <FileEdit size={14} color="var(--crm-brand)" />;
      case 'status_change':
        return <ArrowRightCircle size={14} color="#8b5cf6" />;
      case 'follow_up':
        return <Clock size={14} color="#ec4899" />;
      default:
        return <FileEdit size={14} />;
    }
  };

  const getBadgeForType = (type: ActivityType) => {
    switch (type) {
      case 'call':
        return <Tag color="green" style={{ borderRadius: 8, fontSize: 10 }}>Call Log</Tag>;
      case 'email':
        return <Tag color="blue" style={{ borderRadius: 8, fontSize: 10 }}>Email</Tag>;
      case 'meeting':
        return <Tag color="gold" style={{ borderRadius: 8, fontSize: 10 }}>Meeting</Tag>;
      case 'note':
        return <Tag color="purple" style={{ borderRadius: 8, fontSize: 10 }}>Note</Tag>;
      case 'status_change':
        return <Tag color="geekblue" style={{ borderRadius: 8, fontSize: 10 }}>Stage Audit</Tag>;
      case 'follow_up':
        return <Tag color="magenta" style={{ borderRadius: 8, fontSize: 10 }}>Task</Tag>;
      default:
        return null;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Filter Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Segmented
          value={filterType}
          onChange={(val) => setFilterType(val as any)}
          options={[
            { value: 'all', label: `All (${activities.length})` },
            { value: 'call', label: 'Calls' },
            { value: 'email', label: 'Emails' },
            { value: 'meeting', label: 'Meetings' },
            { value: 'note', label: 'Notes' },
            { value: 'status_change', label: 'Stage History' },
          ]}
        />
        <span style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
          Showing {filtered.length} timeline events
        </span>
      </div>

      {/* Timeline Stream */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No Activities Recorded"
          description="There are no timeline events matching this filter category yet. Use the publisher above to add one."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((act) => (
            <div
              key={act.id}
              className="crm-glass-card"
              style={{
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                borderLeft: '3px solid var(--crm-brand)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      background: 'var(--crm-surface-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {getIconForType(act.type)}
                  </div>
                  <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--crm-text-primary)' }}>
                    {act.title}
                  </span>
                  {getBadgeForType(act.type)}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--crm-text-muted)' }}>
                  <Clock size={12} />
                  <span>{act.timestamp}</span>
                </div>
              </div>

              <div
                style={{
                  fontSize: 13,
                  color: 'var(--crm-text-secondary)',
                  lineHeight: 1.5,
                  paddingLeft: 34,
                }}
              >
                {act.description}
              </div>

              {/* Metadata Pills */}
              {act.metadata && (
                <div style={{ paddingLeft: 34, display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                  {act.metadata.duration && (
                    <Tag style={{ fontSize: 10, margin: 0 }}>Duration: {act.metadata.duration}</Tag>
                  )}
                  {act.metadata.outcome && (
                    <Tag color="cyan" style={{ fontSize: 10, margin: 0 }}>Outcome: {act.metadata.outcome}</Tag>
                  )}
                  {act.metadata.stageFrom && act.metadata.stageTo && (
                    <Tag color="purple" style={{ fontSize: 10, margin: 0 }}>
                      {act.metadata.stageFrom} → {act.metadata.stageTo}
                    </Tag>
                  )}
                  {act.metadata.dueDate && (
                    <Tag color="orange" style={{ fontSize: 10, margin: 0 }}>Due: {act.metadata.dueDate}</Tag>
                  )}
                </div>
              )}

              <div style={{ paddingLeft: 34, fontSize: 11, color: 'var(--crm-text-muted)', marginTop: 2 }}>
                Logged by <span style={{ fontWeight: 600 }}>{act.author}</span>
                {act.authorRole && ` • ${act.authorRole}`}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
