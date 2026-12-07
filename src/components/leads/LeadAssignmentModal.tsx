import React, { useState, useEffect } from 'react';
import {
  Modal,
  Select,
  Input,
  Button,
  Avatar,
  Tag,
  Divider,
  message,
  Timeline,
} from 'antd';
import { UserCheck, Clock } from 'lucide-react';
import { Lead, Employee, Team, AssignmentHistoryItem } from '../../types/crm';
import { MOCK_EMPLOYEES, MOCK_TEAMS } from '../../fixtures/mockData';
import { leadService } from '../../services/leadService';

interface LeadAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  leads: Lead[];
  onSuccess: () => void;
}

export const LeadAssignmentModal: React.FC<LeadAssignmentModalProps> = ({
  open,
  onClose,
  leads,
  onSuccess,
}) => {
  const [selectedTeam, setSelectedTeam] = useState<string>('all');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [assignmentNote, setAssignmentNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>(MOCK_EMPLOYEES);
  const [teams, setTeams] = useState<Team[]>(MOCK_TEAMS);
  const [assignmentHistory, setAssignmentHistory] = useState<AssignmentHistoryItem[]>([]);

  const isBulk = leads.length > 1;
  const singleLead = !isBulk ? leads[0] : null;

  useEffect(() => {
    if (!open) return;

    // Load live employees & teams
    leadService.getEmployees().then((data) => {
      if (data && data.length > 0) setEmployees(data);
    }).catch(() => {});

    leadService.getTeams().then((data) => {
      if (data && data.length > 0) setTeams(data);
    }).catch(() => {});

    // Load assignment history for single lead
    if (singleLead) {
      leadService.getAssignmentHistory(singleLead.id).then((history) => {
        setAssignmentHistory(history);
      }).catch(() => {});
    }
  }, [open, singleLead?.id]);

  const filteredEmployees = employees.filter((emp) =>
    selectedTeam === 'all' ? true : emp.team === selectedTeam
  );

  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);

  const handleAssign = async () => {
    if (!selectedEmployeeId) {
      message.error('Please select an employee to assign');
      return;
    }

    setSubmitting(true);
    try {
      if (leads.length === 1) {
        await leadService.assignLead(leads[0].id, selectedEmployeeId, assignmentNote);
        message.success(`Lead ${leads[0].leadNumber} assigned to ${selectedEmployee?.name || 'Representative'}`);
      } else {
        await leadService.bulkAssign(
          leads.map((l) => l.id),
          selectedEmployeeId
        );
        message.success(`${leads.length} leads assigned to ${selectedEmployee?.name || 'Representative'}`);
      }
      onSuccess();
      onClose();
    } catch {
      message.error('Failed to assign lead(s)');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <UserCheck size={18} color="var(--crm-brand)" />
          <span>
            {isBulk ? `Bulk Reassign ${leads.length} Leads` : `Assign Lead: ${singleLead?.leadNumber}`}
          </span>
        </div>
      }
      footer={[
        <Button key="cancel" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={submitting}
          onClick={handleAssign}
          style={{ fontWeight: 600 }}
        >
          Confirm Assignment
        </Button>,
      ]}
      width={560}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 10 }}>
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--crm-radius)',
            background: 'var(--crm-surface-subtle)',
            border: '1px solid var(--crm-border-subtle)',
          }}
        >
          {isBulk ? (
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--crm-text-primary)' }}>
                Target Batch: {leads.length} Selected Leads
              </div>
              <div style={{ fontSize: 12, color: 'var(--crm-text-muted)', marginTop: 2 }}>
                All selected leads will be transferred to the chosen representative immediately.
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--crm-brand)' }}>
                  {singleLead?.leadNumber} — {singleLead?.company}
                </span>
                <Tag color={singleLead?.assignedEmployeeId ? 'blue' : 'orange'}>
                  {singleLead?.assignedEmployeeId ? `Current: ${singleLead.assignedEmployeeName}` : 'Unassigned'}
                </Tag>
              </div>
              <div style={{ fontSize: 12, color: 'var(--crm-text-secondary)', marginTop: 4 }}>
                Contact: {singleLead?.customerName} ({singleLead?.phone}) • Requirement: {singleLead?.productService}
              </div>
            </div>
          )}
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--crm-text-secondary)', marginBottom: 6 }}>
            DEPARTMENT / SALES TEAM
          </label>
          <Select
            value={selectedTeam}
            onChange={(val) => {
              setSelectedTeam(val);
              setSelectedEmployeeId('');
            }}
            style={{ width: '100%' }}
            options={[
              { value: 'all', label: 'All Teams (Global Roster)' },
              ...teams.map((t) => ({ value: t.name, label: `${t.name} (${t.membersCount} members)` })),
            ]}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--crm-text-secondary)', marginBottom: 6 }}>
            ASSIGN TO SALES REPRESENTATIVE *
          </label>
          <Select
            placeholder="Select executive or specialist"
            value={selectedEmployeeId || undefined}
            onChange={setSelectedEmployeeId}
            style={{ width: '100%' }}
            optionLabelProp="label"
          >
            {filteredEmployees.map((emp) => (
              <Select.Option key={emp.id} value={emp.id} label={emp.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Avatar size={24} style={{ backgroundColor: 'var(--crm-brand)', fontSize: 11 }}>
                      {emp.name.split(' ').map((n) => n[0]).join('')}
                    </Avatar>
                    <span style={{ fontWeight: 600 }}>{emp.name}</span>
                    <span style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>({emp.role})</span>
                  </div>
                  <Tag color={emp.activeLeadsCount > 15 ? 'gold' : 'green'} style={{ fontSize: 10, margin: 0 }}>
                    {emp.activeLeadsCount} active leads
                  </Tag>
                </div>
              </Select.Option>
            ))}
          </Select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--crm-text-secondary)', marginBottom: 6 }}>
            HANDOVER INSTRUCTIONS & NOTES (OPTIONAL)
          </label>
          <Input.TextArea
            value={assignmentNote}
            onChange={(e) => setAssignmentNote(e.target.value)}
            placeholder="Reason for assignment, prospect preferences, VIP tags, or urgent follow-up directions..."
            rows={3}
          />
        </div>

        {!isBulk && assignmentHistory.length > 0 && (
          <div>
            <Divider style={{ margin: '8px 0 12px 0' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Clock size={14} color="var(--crm-text-muted)" />
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--crm-text-secondary)' }}>
                PREVIOUS ASSIGNMENT HISTORY
              </span>
            </div>

            <Timeline
              items={assignmentHistory.map((item) => ({
                color: 'blue',
                children: (
                  <div style={{ fontSize: 12 }}>
                    <div style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>
                      Assigned to {item.assignedTo} ({item.team})
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
                      By {item.assignedBy} on {item.timestamp}
                    </div>
                    {item.note && (
                      <div style={{ fontSize: 11, color: 'var(--crm-text-secondary)', marginTop: 2, fontStyle: 'italic' }}>
                        "{item.note}"
                      </div>
                    )}
                  </div>
                ),
              }))}
            />
          </div>
        )}
      </div>
    </Modal>
  );
};
