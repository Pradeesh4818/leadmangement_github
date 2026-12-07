import React, { useState } from 'react';
import { Button, Input, Select, message, Segmented } from 'antd';
import {
  PhoneCall,
  FileEdit,
  Mail,
  Calendar,
  Send,
  Plus,
} from 'lucide-react';
import { ActivityType } from '../../types/crm';
import { leadService } from '../../services/leadService';
import { useAuthStore } from '../../store/authStore';

interface ActivityPublisherProps {
  leadId: string;
  onActivityAdded: () => void;
}

export const ActivityPublisher: React.FC<ActivityPublisherProps> = ({
  leadId,
  onActivityAdded,
}) => {
  const [activeTab, setActiveTab] = useState<ActivityType>('note');
  const [content, setContent] = useState('');
  const [callOutcome, setCallOutcome] = useState('Connected - Interested');
  const [callDuration, setCallDuration] = useState('15 mins');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [submitting, setSubmitting] = useState(false);
  const currentUser = useAuthStore((s) => s.user);

  const handleSubmit = async () => {
    if (!content.trim()) {
      message.warning('Please enter details before saving');
      return;
    }

    setSubmitting(true);
    try {
      let title = 'General Note Added';
      let metadata: any = undefined;

      if (activeTab === 'call') {
        title = `Outbound Call Logged (${callOutcome})`;
        metadata = { outcome: callOutcome, duration: callDuration };
      } else if (activeTab === 'email') {
        title = 'Email Dispatched to Customer';
      } else if (activeTab === 'meeting') {
        title = 'Client Meeting Recorded';
      } else if (activeTab === 'follow_up') {
        title = 'Follow-up Scheduled';
        metadata = { dueDate };
      }

      await leadService.addActivity(leadId, {
        type: activeTab,
        title,
        description: content,
        author: currentUser?.name || 'Sales Representative',
        authorRole: currentUser?.role?.displayName || 'Representative',
        timestamp: new Date().toLocaleString(),
        metadata,
      });

      message.success('Activity recorded in timeline!');
      setContent('');
      onActivityAdded();
    } catch {
      message.error('Failed to save activity');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="crm-glass-card"
      style={{
        padding: '16px 18px',
        marginBottom: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <Segmented
          value={activeTab}
          onChange={(val) => setActiveTab(val as any)}
          options={[
            {
              value: 'note',
              icon: <FileEdit size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />,
              label: 'Add Note',
            },
            {
              value: 'call',
              icon: <PhoneCall size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />,
              label: 'Log Call',
            },
            {
              value: 'email',
              icon: <Mail size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />,
              label: 'Send Email',
            },
            {
              value: 'meeting',
              icon: <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />,
              label: 'Meeting',
            },
            {
              value: 'follow_up',
              icon: <Plus size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />,
              label: 'Schedule Task',
            },
          ]}
        />
        <span style={{ fontSize: 11, color: 'var(--crm-text-muted)', fontWeight: 600 }}>
          HubSpot Publisher Engine
        </span>
      </div>

      {activeTab === 'call' && (
        <div style={{ display: 'flex', gap: 10 }}>
          <Select
            value={callOutcome}
            onChange={setCallOutcome}
            style={{ width: '60%' }}
            options={[
              { value: 'Connected - Interested', label: 'Outcome: Connected - Interested' },
              { value: 'Demo Scheduled', label: 'Outcome: Demo Scheduled' },
              { value: 'Left Voicemail', label: 'Outcome: Left Voicemail' },
              { value: 'Busy / Callback Requested', label: 'Outcome: Callback Requested' },
              { value: 'Not Interested', label: 'Outcome: Not Interested' },
            ]}
          />
          <Select
            value={callDuration}
            onChange={setCallDuration}
            style={{ width: '40%' }}
            options={[
              { value: '5 mins', label: 'Duration: 5m' },
              { value: '15 mins', label: 'Duration: 15m' },
              { value: '30 mins', label: 'Duration: 30m' },
              { value: '45 mins', label: 'Duration: 45m' },
            ]}
          />
        </div>
      )}

      {activeTab === 'follow_up' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--crm-text-secondary)' }}>
            Due Date:
          </span>
          <Input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            style={{ width: 180 }}
          />
        </div>
      )}

      <Input.TextArea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={3}
        placeholder={
          activeTab === 'call'
            ? 'Summarize customer conversation, pain points, budget cues, and next steps...'
            : activeTab === 'email'
            ? 'Draft email subject and message body sent to client...'
            : activeTab === 'meeting'
            ? 'Record meeting attendee feedback and required follow-up actions...'
            : activeTab === 'follow_up'
            ? 'Describe task requirements for the upcoming follow-up...'
            : 'Jot down an internal note (only visible to sales & support team)...'
        }
      />

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <Button onClick={() => setContent('')}>Clear</Button>
        <Button
          type="primary"
          icon={<Send size={14} />}
          loading={submitting}
          onClick={handleSubmit}
          style={{ fontWeight: 600 }}
        >
          {activeTab === 'call'
            ? 'Log Call & Save'
            : activeTab === 'follow_up'
            ? 'Schedule Follow-Up'
            : 'Post to Timeline'}
        </Button>
      </div>
    </div>
  );
};
