import React, { useState } from 'react';
import {
  FileEdit,
  PhoneCall,
  Clock,
  ChevronDown,
  X,
  Send,
} from 'lucide-react';
import { Button, Input, Select, Tag } from 'antd';
import { useThemeStore } from '../../store/themeStore';

export const UtilityDock: React.FC = () => {
  const utilityDockOpen = useThemeStore((s) => s.utilityDockOpen);
  const setUtilityDockOpen = useThemeStore((s) => s.setUtilityDockOpen);
  const activeUtilityTab = useThemeStore((s) => s.activeUtilityTab);
  const setActiveUtilityTab = useThemeStore((s) => s.setActiveUtilityTab);

  // Local state for scratchpad notes
  const [scratchpadNote, setScratchpadNote] = useState(
    'Meeting with Ahmed (Al Jazeera Telecom) scheduled for 3:30 PM.\nCheck TSS renewal for Barwa Real Estate.'
  );

  // Call logger state
  const [callLead, setCallLead] = useState('LEAD-00142: Qatar National Hotels');
  const [callOutcome, setCallOutcome] = useState('Connected - Interested');
  const [callNotes, setCallNotes] = useState('');

  const handleTabClick = (tab: 'notes' | 'call_log' | 'recent') => {
    if (activeUtilityTab === tab && utilityDockOpen) {
      setUtilityDockOpen(false);
      setActiveUtilityTab(null);
    } else {
      setActiveUtilityTab(tab);
      setUtilityDockOpen(true);
    }
  };

  return (
    <div className="crm-utility-dock">
      {/* Bottom Console Toolbar */}
      <div className="crm-utility-bar">
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            color: 'var(--crm-text-muted)',
            marginRight: 6,
            letterSpacing: '0.04em',
          }}
        >
          Quick Utilities
        </span>

        {/* Scratchpad Tab */}
        <button
          type="button"
          className={`crm-utility-btn ${activeUtilityTab === 'notes' && utilityDockOpen ? 'active' : ''}`}
          onClick={() => handleTabClick('notes')}
        >
          <FileEdit size={13} />
          <span>Scratchpad</span>
        </button>

        {/* Quick Call Logger */}
        <button
          type="button"
          className={`crm-utility-btn ${activeUtilityTab === 'call_log' && utilityDockOpen ? 'active' : ''}`}
          onClick={() => handleTabClick('call_log')}
        >
          <PhoneCall size={13} />
          <span>Call Logger</span>
        </button>

        {/* Recent Records History */}
        <button
          type="button"
          className={`crm-utility-btn ${activeUtilityTab === 'recent' && utilityDockOpen ? 'active' : ''}`}
          onClick={() => handleTabClick('recent')}
        >
          <Clock size={13} />
          <span>Recent (4)</span>
        </button>

        {/* Spacer */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
          {utilityDockOpen ? (
            <button
              type="button"
              className="crm-utility-btn"
              onClick={() => setUtilityDockOpen(false)}
              aria-label="Minimize Dock"
            >
              <ChevronDown size={14} />
              <span>Minimize</span>
            </button>
          ) : (
            <span style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
              Dock Ready (Salesforce Console Mode)
            </span>
          )}
        </div>
      </div>

      {/* Expanded Console Panel */}
      {utilityDockOpen && (
        <div className="crm-utility-panel">
          {/* Header of panel */}
          <div
            style={{
              padding: '10px 18px',
              borderBottom: '1px solid var(--crm-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {activeUtilityTab === 'notes' && (
                <>
                  <FileEdit size={16} color="var(--crm-brand)" />
                  <span style={{ fontWeight: 700, fontSize: 13 }}>Personal Rep Scratchpad</span>
                  <Tag color="blue" style={{ fontSize: 11 }}>Auto-saved</Tag>
                </>
              )}
              {activeUtilityTab === 'call_log' && (
                <>
                  <PhoneCall size={16} color="#10b981" />
                  <span style={{ fontWeight: 700, fontSize: 13 }}>Quick Call Logger</span>
                </>
              )}
              {activeUtilityTab === 'recent' && (
                <>
                  <Clock size={16} color="#f59e0b" />
                  <span style={{ fontWeight: 700, fontSize: 13 }}>Recently Visited Records</span>
                </>
              )}
            </div>

            <Button
              type="text"
              size="small"
              icon={<X size={15} />}
              onClick={() => setUtilityDockOpen(false)}
            />
          </div>

          {/* Panel Content based on selected tab */}
          <div style={{ flex: 1, padding: 14, overflowY: 'auto' }}>
            {activeUtilityTab === 'notes' && (
              <Input.TextArea
                value={scratchpadNote}
                onChange={(e) => setScratchpadNote(e.target.value)}
                placeholder="Type temporary notes, client feedback, numbers or quick thoughts..."
                rows={7}
                style={{
                  resize: 'none',
                  fontSize: 13,
                  fontFamily: 'monospace',
                  background: 'var(--crm-surface)',
                }}
              />
            )}

            {activeUtilityTab === 'call_log' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-secondary)', display: 'block', marginBottom: 4 }}>
                      Lead / Customer Record
                    </label>
                    <Select
                      value={callLead}
                      onChange={setCallLead}
                      style={{ width: '100%' }}
                      options={[
                        { value: 'LEAD-00142: Qatar National Hotels', label: 'LEAD-00142: Qatar National Hotels' },
                        { value: 'LEAD-00141: Al Mana Trading', label: 'LEAD-00141: Al Mana Trading' },
                        { value: 'CUST-00088: Barwa Real Estate', label: 'CUST-00088: Barwa Real Estate' },
                      ]}
                    />
                  </div>
                  <div style={{ width: 220 }}>
                    <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-secondary)', display: 'block', marginBottom: 4 }}>
                      Call Outcome
                    </label>
                    <Select
                      value={callOutcome}
                      onChange={setCallOutcome}
                      style={{ width: '100%' }}
                      options={[
                        { value: 'Connected - Interested', label: 'Connected - Interested' },
                        { value: 'Left Voicemail', label: 'Left Voicemail' },
                        { value: 'Busy / Callback Requested', label: 'Callback Requested' },
                        { value: 'Not Interested', label: 'Not Interested' },
                      ]}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-secondary)', display: 'block', marginBottom: 4 }}>
                    Call Summary & Action Items
                  </label>
                  <Input.TextArea
                    value={callNotes}
                    onChange={(e) => setCallNotes(e.target.value)}
                    placeholder="Discussed ERP cloud licensing, requested quotation for 5 user packs..."
                    rows={3}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                  <Button type="primary" icon={<Send size={14} />}>
                    Log Call & Create Follow-up Task
                  </Button>
                </div>
              </div>
            )}

            {activeUtilityTab === 'recent' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                {[
                  { id: 'LEAD-00142', title: 'Qatar National Hotels', type: 'Lead', stage: 'Proposal Sent', time: '5m ago' },
                  { id: 'DEAL-00039', title: 'Tally Prime Gold License (10 users)', type: 'Deal', stage: 'Negotiation', time: '22m ago' },
                  { id: 'CUST-00088', title: 'Barwa Real Estate Co.', type: 'Account', stage: 'Active AMC', time: '1h ago' },
                  { id: 'QUOTE-00104', title: 'Welcome Cloud Annual Server Hosting', type: 'Proposal', stage: 'Sent', time: '3h ago' },
                ].map((rec) => (
                  <div
                    key={rec.id}
                    className="crm-glass-card"
                    style={{
                      padding: '10px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-brand)' }}>{rec.id}</span>
                      <span style={{ fontSize: 10, color: 'var(--crm-text-muted)' }}>{rec.time}</span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{rec.title}</div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                      <Tag color="cyan" style={{ fontSize: 10, margin: 0 }}>{rec.type}</Tag>
                      <Tag color="geekblue" style={{ fontSize: 10, margin: 0 }}>{rec.stage}</Tag>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
