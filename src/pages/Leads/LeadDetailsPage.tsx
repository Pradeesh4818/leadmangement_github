import React, { useState, useEffect } from 'react';
import {
  Row,
  Col,
  Button,
  Avatar,
  Modal,
  Select,
  message,
} from 'antd';
import {
  ArrowLeft,
  Edit,
  UserCheck,
  Phone,
  Mail,
  FileText,
  CheckCircle,
  XCircle,
  Layers,
  MapPin,
} from 'lucide-react';
import { SalesforceStagePath } from '../../components/workspace/SalesforceStagePath';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { ActivityPublisher } from '../../components/leads/ActivityPublisher';
import { ActivityTimelineList } from '../../components/leads/ActivityTimelineList';
import { LeadAssignmentModal } from '../../components/leads/LeadAssignmentModal';
import { leadService } from '../../services/leadService';
import { Lead, ActivityItem, PipelineStage, LeadStatus } from '../../types/crm';

interface LeadDetailsPageProps {
  leadId: string;
  onBack: () => void;
  onEditLead: (lead: Lead) => void;
}

export const LeadDetailsPage: React.FC<LeadDetailsPageProps> = ({
  leadId,
  onBack,
  onEditLead,
}) => {
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<LeadStatus>('New');

  const fetchLeadData = async () => {
    setLoading(true);
    try {
      const leadData = await leadService.getLeadById(leadId);
      const acts = await leadService.getActivities(leadData.id);
      setLead(leadData);
      setActivities(acts);
      setSelectedStatus(leadData.leadStatus);
    } catch {
      message.error('Failed to load lead details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeadData();
  }, [leadId]);

  if (loading || !lead) {
    return <LoadingState tip="Loading HubSpot-Style 3-Column Record Workspace..." minHeight={400} />;
  }

  const handleStageSelect = async (stageId: string) => {
    const stageMap: Record<string, { stage: PipelineStage; status: LeadStatus }> = {
      new: { stage: 'Prospecting', status: 'New' },
      contacted: { stage: 'Qualification', status: 'Contacted' },
      qualified: { stage: 'Needs Analysis', status: 'In Discussion' },
      proposal: { stage: 'Proposal/Quote', status: 'Proposal Sent' },
      negotiation: { stage: 'Negotiation/Review', status: 'Negotiation' },
      won: { stage: 'Closed Won', status: 'Won' },
    };

    const target = stageMap[stageId];
    if (!target) return;

    try {
      const updated = await leadService.updateLead(lead.id, {
        pipelineStage: target.stage,
        leadStatus: target.status,
      });
      setLead(updated);
      message.success(`Pipeline advanced to ${target.stage}`);
      fetchLeadData();
    } catch {
      message.error('Could not update stage');
    }
  };

  const handleUpdateStatus = async () => {
    try {
      const updated = await leadService.updateLead(lead.id, {
        leadStatus: selectedStatus,
        pipelineStage: selectedStatus === 'Won' ? 'Closed Won' : selectedStatus === 'Lost' ? 'Closed Lost' : lead.pipelineStage,
      });
      setLead(updated);
      setStatusModalOpen(false);
      message.success(`Status updated to ${selectedStatus}`);
      fetchLeadData();
    } catch {
      message.error('Could not update status');
    }
  };

  const handleConvertToCustomer = () => {
    Modal.confirm({
      title: `Convert ${lead.company} to Active Customer?`,
      content: 'This will convert the lead to an official Company Account and primary Contact, marking the lead as Won.',
      okText: 'Confirm Conversion',
      onOk: async () => {
        try {
          const res = await leadService.convertLead(lead.id);
          message.success(
            `Lead converted to Company Account '${res.company.name}' and Contact '${res.contact.fullName}'!`
          );
          fetchLeadData();
        } catch (err: any) {
          message.error(err.response?.data?.message || 'Failed to convert lead');
        }
      },
    });
  };

  const handleMarkAsLost = () => {
    Modal.confirm({
      title: `Mark ${lead.leadNumber} as Closed Lost?`,
      content: 'Please confirm that this lead is disqualified or lost to competitor.',
      okText: 'Mark Lost',
      okType: 'danger',
      onOk: async () => {
        await leadService.updateLead(lead.id, {
          leadStatus: 'Lost',
          pipelineStage: 'Closed Lost',
        });
        message.warning(`Lead ${lead.leadNumber} marked as Closed Lost.`);
        fetchLeadData();
      },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* 1. Page Header with Back Action */}
      <PageHeader
        title={`${lead.leadNumber}: ${lead.company}`}
        subtitle={`Registered on ${lead.createdDate} • Assigned to ${lead.assignedEmployeeName}`}
        badge={<StatusBadge status={lead.leadStatus} />}
        breadcrumbs={[
          { label: 'WELCOME CRM' },
          { label: 'Leads' },
          { label: lead.leadNumber },
        ]}
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button icon={<ArrowLeft size={14} />} onClick={onBack}>
              Back to Leads
            </Button>
            <Button icon={<Edit size={14} />} onClick={() => onEditLead(lead)}>
              Edit Record
            </Button>
            <Button
              type="primary"
              icon={<CheckCircle size={14} />}
              onClick={handleConvertToCustomer}
              style={{ background: '#10b981', borderColor: '#10b981', fontWeight: 600 }}
            >
              Convert to Customer
            </Button>
          </div>
        }
      />

      {/* 2. Salesforce Lifecycle Chevrons Stepper */}
      <SalesforceStagePath
        currentStageId={
          lead.pipelineStage === 'Closed Won'
            ? 'won'
            : lead.pipelineStage === 'Negotiation/Review'
            ? 'negotiation'
            : lead.pipelineStage === 'Proposal/Quote'
            ? 'proposal'
            : lead.pipelineStage === 'Needs Analysis'
            ? 'qualified'
            : lead.pipelineStage === 'Qualification'
            ? 'contacted'
            : 'new'
        }
        onSelectStage={handleStageSelect}
        onMarkCurrentComplete={() => {
          message.success('Stage marked complete!');
        }}
      />

      {/* 3. HubSpot 3-Column Responsive Grid */}
      <Row gutter={[16, 16]}>
        {/* COLUMN 1: LEFT PANEL */}
        <Col xs={24} md={8} lg={7} xl={7}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="crm-glass-card" style={{ padding: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <Avatar
                  size={52}
                  style={{
                    backgroundColor: 'var(--crm-brand)',
                    fontWeight: 700,
                    fontSize: 18,
                  }}
                >
                  {lead.firstName[0]}
                  {lead.lastName?.[0] || ''}
                </Avatar>

                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                    {lead.customerName}
                  </h3>
                  <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                    {lead.company}
                  </div>
                  <div style={{ marginTop: 4 }}>
                    <PriorityBadge priority={lead.priority} />
                  </div>
                </div>
              </div>

              {/* Quick Communication Contact Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 8,
                  padding: '10px 0',
                  borderTop: '1px solid var(--crm-border-subtle)',
                  borderBottom: '1px solid var(--crm-border-subtle)',
                  marginBottom: 16,
                }}
              >
                <Button
                  block
                  icon={<Phone size={13} color="#10b981" />}
                  onClick={() => message.info(`Calling ${lead.phone}...`)}
                  style={{ fontSize: 11 }}
                >
                  Call
                </Button>
                <Button
                  block
                  icon={<Mail size={13} color="var(--crm-brand)" />}
                  onClick={() => window.open(`mailto:${lead.email}`, '_blank')}
                  style={{ fontSize: 11 }}
                >
                  Email
                </Button>
                <Button
                  block
                  style={{ fontSize: 11, color: '#22c55e', borderColor: '#22c55e' }}
                  onClick={() => window.open(`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`, '_blank')}
                >
                  WhatsApp
                </Button>
              </div>

              {/* Core Properties */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                    Email Address
                  </span>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--crm-text-primary)' }}>
                    {lead.email || 'Not specified'}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                    Mobile Number
                  </span>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--crm-text-primary)', fontFamily: 'monospace' }}>
                    {lead.phone}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                    Target Product / Service
                  </span>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--crm-brand)' }}>
                    {lead.productService}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                    Expected Contract Value
                  </span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#10b981' }}>
                    QAR {lead.expectedValue?.toLocaleString()}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                    Acquisition Channel (Lead Source)
                  </span>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--crm-text-primary)' }}>
                    {lead.leadSource}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                    City & Region
                  </span>
                  <div style={{ fontSize: 13, color: 'var(--crm-text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={13} color="var(--crm-text-muted)" />
                    <span>{lead.city || 'Doha'}, Qatar</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Requirement Scope Card */}
            <div className="crm-glass-card" style={{ padding: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <FileText size={15} color="var(--crm-brand)" />
                <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>Requirement Scope</h4>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--crm-text-secondary)', lineHeight: 1.6 }}>
                {lead.requirement}
              </p>
              {lead.description && (
                <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--crm-border-subtle)', fontSize: 12, color: 'var(--crm-text-muted)' }}>
                  Internal Notes: {lead.description}
                </div>
              )}
            </div>
          </div>
        </Col>

        {/* COLUMN 2: CENTER PANEL */}
        <Col xs={24} md={16} lg={11} xl={11}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <ActivityPublisher
              leadId={lead.id}
              onActivityAdded={fetchLeadData}
            />
            <ActivityTimelineList activities={activities} />
          </div>
        </Col>

        {/* COLUMN 3: RIGHT PANEL */}
        <Col xs={24} md={24} lg={6} xl={6}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Lead Ownership Card */}
            <div className="crm-glass-card" style={{ padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                  Lead Ownership
                </span>
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0 }}
                  onClick={() => setAssignModalOpen(true)}
                >
                  Reassign
                </Button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Avatar size={38} style={{ backgroundColor: '#0ea5e9', fontWeight: 600 }}>
                  {lead.assignedEmployeeName.split(' ').map((n) => n[0]).join('')}
                </Avatar>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{lead.assignedEmployeeName}</div>
                  <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>{lead.team}</div>
                </div>
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div className="crm-glass-card" style={{ padding: '18px' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 12 }}>
                Record Actions
              </span>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Button block icon={<Edit size={14} />} onClick={() => onEditLead(lead)}>
                  Edit Lead Details
                </Button>
                <Button block icon={<UserCheck size={14} />} onClick={() => setAssignModalOpen(true)}>
                  Assign Lead
                </Button>
                <Button block icon={<Layers size={14} />} onClick={() => setStatusModalOpen(true)}>
                  Change Status ({lead.leadStatus})
                </Button>
                <Button block icon={<CheckCircle size={14} color="#10b981" />} onClick={handleConvertToCustomer}>
                  Convert to Customer
                </Button>
                <Button block danger icon={<XCircle size={14} />} onClick={handleMarkAsLost}>
                  Mark as Lost
                </Button>
              </div>
            </div>

            {/* Key Milestones */}
            <div className="crm-glass-card" style={{ padding: '18px' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 12 }}>
                Key Milestones
              </span>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
                <div>
                  <span style={{ color: 'var(--crm-text-muted)', display: 'block' }}>Next Follow-up Due:</span>
                  <span style={{ fontWeight: 700, color: '#f59e0b' }}>
                    {lead.nextFollowUpDate}
                  </span>
                </div>
                <div>
                  <span style={{ color: 'var(--crm-text-muted)', display: 'block' }}>Created Date:</span>
                  <span style={{ fontWeight: 600 }}>{lead.createdDate}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--crm-text-muted)', display: 'block' }}>Last Activity:</span>
                  <span style={{ fontWeight: 600 }}>
                    {activities[0]?.timestamp || 'No activities yet'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Col>
      </Row>

      {/* Assignment Modal */}
      <LeadAssignmentModal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        leads={[lead]}
        onSuccess={fetchLeadData}
      />

      {/* Status Change Modal */}
      <Modal
        open={statusModalOpen}
        onCancel={() => setStatusModalOpen(false)}
        title="Update Lead Lifecycle Status"
        onOk={handleUpdateStatus}
        okText="Update Status"
      >
        <div style={{ padding: '16px 0' }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
            Select New Status:
          </label>
          <Select
            value={selectedStatus}
            onChange={setSelectedStatus}
            style={{ width: '100%' }}
            options={[
              { value: 'New', label: 'New Lead' },
              { value: 'Contacted', label: 'Contacted' },
              { value: 'In Discussion', label: 'In Discussion' },
              { value: 'Proposal Sent', label: 'Proposal Sent' },
              { value: 'Negotiation', label: 'Negotiation' },
              { value: 'Won', label: 'Won (Deal Closed)' },
              { value: 'Lost', label: 'Lost' },
            ]}
          />
        </div>
      </Modal>
    </div>
  );
};
