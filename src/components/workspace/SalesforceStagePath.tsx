import React from 'react';
import { Check } from 'lucide-react';
import { Button } from 'antd';

export interface StageItem {
  id: string;
  name: string;
  description?: string;
}

interface SalesforceStagePathProps {
  stages?: StageItem[];
  currentStageId: string;
  onSelectStage: (stageId: string) => void;
  onMarkCurrentComplete?: () => void;
}

const DEFAULT_STAGES: StageItem[] = [
  { id: 'new', name: 'New Lead' },
  { id: 'contacted', name: 'Contacted' },
  { id: 'qualified', name: 'Qualified' },
  { id: 'proposal', name: 'Proposal Sent' },
  { id: 'negotiation', name: 'Negotiation' },
  { id: 'won', name: 'Closed Won' },
];

export const SalesforceStagePath: React.FC<SalesforceStagePathProps> = ({
  stages = DEFAULT_STAGES,
  currentStageId,
  onSelectStage,
  onMarkCurrentComplete,
}) => {
  const currentIndex = stages.findIndex((s) => s.id === currentStageId);

  return (
    <div
      className="crm-glass-card"
      style={{
        padding: '12px 18px',
        marginBottom: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        flexWrap: 'wrap',
      }}
    >
      {/* Chevrons Path */}
      <div className="crm-stage-path-container" style={{ flex: 1 }}>
        {stages.map((stage, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;

          let statusClass = '';
          if (isCompleted) statusClass = 'completed';
          else if (isCurrent) statusClass = 'current';

          return (
            <div
              key={stage.id}
              className={`crm-stage-chevron ${statusClass}`}
              onClick={() => onSelectStage(stage.id)}
            >
              {isCompleted ? (
                <Check size={14} style={{ flexShrink: 0 }} />
              ) : (
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: isCurrent ? 'rgba(255,255,255,0.25)' : 'var(--crm-surface-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                  }}
                >
                  {idx + 1}
                </span>
              )}
              <span style={{ whiteSpace: 'nowrap' }}>{stage.name}</span>
            </div>
          );
        })}
      </div>

      {/* Action Button: Mark Stage Complete */}
      <div style={{ flexShrink: 0 }}>
        <Button
          type="primary"
          icon={<Check size={14} />}
          onClick={onMarkCurrentComplete}
          style={{
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          Mark Status Complete
        </Button>
      </div>
    </div>
  );
};
