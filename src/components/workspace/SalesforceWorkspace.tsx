import React, { useState } from 'react';
import {
  Table,
  Button,
  Tag,
  Segmented,
  Tooltip,
  Space,
  Input,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Filter,
  Download,
  LayoutGrid,
  List,
  Search,
  Phone,
  Mail,
  MoreHorizontal,
  Plus,
  Calendar,
} from 'lucide-react';
import { SalesforceStagePath } from './SalesforceStagePath';
import { useThemeStore } from '../../store/themeStore';

interface LeadRecord {
  key: string;
  leadId: string;
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  interestedProduct: string;
  dealValue: string;
  stage: string;
  source: string;
  assignedTo: string;
  nextFollowUp: string;
}

const SAMPLE_LEADS: LeadRecord[] = [
  {
    key: '1',
    leadId: 'LEAD-00142',
    companyName: 'Qatar National Hotels Co.',
    contactName: 'Nasser Al-Kuwari',
    phone: '+974 5512 8890',
    email: 'nasser@qatarhotels.qa',
    interestedProduct: 'TallyPrime Gold Server (10 Users)',
    dealValue: 'QAR 28,500',
    stage: 'proposal',
    source: 'Referral',
    assignedTo: 'John Doe',
    nextFollowUp: 'Today, 3:30 PM',
  },
  {
    key: '2',
    leadId: 'LEAD-00141',
    companyName: 'Al Mana Trading Group',
    contactName: 'Fahad Al-Mana',
    phone: '+974 6603 2346',
    email: 'f.mana@almana.com',
    interestedProduct: 'Welcome Cloud Sync + AMC Support',
    dealValue: 'QAR 16,800',
    stage: 'qualified',
    source: 'Website Inbound',
    assignedTo: 'Sarah Jenkins',
    nextFollowUp: 'Tomorrow, 11:00 AM',
  },
  {
    key: '3',
    leadId: 'LEAD-00140',
    companyName: 'Barwa Real Estate Corp.',
    contactName: 'Tariq Mahmoud',
    phone: '+974 4429 1100',
    email: 't.mahmoud@barwa.qa',
    interestedProduct: 'Custom TDL Integration Module',
    dealValue: 'QAR 34,000',
    stage: 'negotiation',
    source: 'WhatsApp Business',
    assignedTo: 'John Doe',
    nextFollowUp: '29 Nov 2026',
  },
  {
    key: '4',
    leadId: 'LEAD-00139',
    companyName: 'Gulf Warehousing Logistics',
    contactName: 'Mariam Al-Subaey',
    phone: '+974 3388 9012',
    email: 'm.subaey@gwl.qa',
    interestedProduct: 'TSS Annual Renewal + Multi-device',
    dealValue: 'QAR 9,200',
    stage: 'contacted',
    source: 'Cold Outreach',
    assignedTo: 'Rashid Khan',
    nextFollowUp: '30 Nov 2026',
  },
  {
    key: '5',
    leadId: 'LEAD-00138',
    companyName: 'Doha Oasis Retail Stores',
    contactName: 'Hassan Bin Ali',
    phone: '+974 5544 3210',
    email: 'hassan@dohaoasis.com',
    interestedProduct: 'Tally Multi-Branch Cloud Host',
    dealValue: 'QAR 42,000',
    stage: 'won',
    source: 'Exhibition',
    assignedTo: 'Sarah Jenkins',
    nextFollowUp: 'Completed',
  },
];

const STAGE_TAG_COLORS: Record<string, string> = {
  new: 'default',
  contacted: 'processing',
  qualified: 'cyan',
  proposal: 'purple',
  negotiation: 'warning',
  won: 'success',
};

export const SalesforceWorkspace: React.FC = () => {
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [currentStageId, setCurrentStageId] = useState<string>('proposal');
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [searchFilter, setSearchFilter] = useState('');
  const density = useThemeStore((s) => s.density);

  const filteredData = SAMPLE_LEADS.filter(
    (lead) =>
      lead.companyName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      lead.contactName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      lead.leadId.toLowerCase().includes(searchFilter.toLowerCase())
  );

  const columns: ColumnsType<LeadRecord> = [
    {
      title: 'Lead ID',
      dataIndex: 'leadId',
      key: 'leadId',
      width: 120,
      render: (id) => (
        <span style={{ fontWeight: 700, color: 'var(--crm-brand)' }}>{id}</span>
      ),
    },
    {
      title: 'Company & Contact',
      key: 'company',
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>
            {record.companyName}
          </div>
          <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
            {record.contactName}
          </div>
        </div>
      ),
    },
    {
      title: 'Opportunity Stage',
      dataIndex: 'stage',
      key: 'stage',
      width: 140,
      render: (stage) => (
        <Tag
          color={STAGE_TAG_COLORS[stage] || 'blue'}
          style={{ textTransform: 'capitalize', fontWeight: 600, borderRadius: 10 }}
        >
          {stage.replace(/_/g, ' ')}
        </Tag>
      ),
    },
    {
      title: 'Interested Product',
      dataIndex: 'interestedProduct',
      key: 'interestedProduct',
      render: (text) => (
        <span style={{ fontSize: 13, color: 'var(--crm-text-secondary)' }}>
          {text}
        </span>
      ),
    },
    {
      title: 'Contract Value',
      dataIndex: 'dealValue',
      key: 'dealValue',
      width: 130,
      render: (val) => (
        <span style={{ fontWeight: 700, color: '#10b981' }}>{val}</span>
      ),
    },
    {
      title: 'Assigned Rep',
      dataIndex: 'assignedTo',
      key: 'assignedTo',
      width: 130,
      render: (rep) => (
        <span style={{ fontSize: 13, color: 'var(--crm-text-secondary)' }}>{rep}</span>
      ),
    },
    {
      title: 'Next Follow-up',
      dataIndex: 'nextFollowUp',
      key: 'nextFollowUp',
      width: 150,
      render: (date) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <Calendar size={13} color="var(--crm-text-muted)" />
          <span>{date}</span>
        </div>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 110,
      align: 'center',
      render: () => (
        <Space direction="horizontal" size={6}>
          <Tooltip title="Call Lead">
            <Button
              type="text"
              size="small"
              icon={<Phone size={14} color="#10b981" />}
            />
          </Tooltip>
          <Tooltip title="Send Email">
            <Button
              type="text"
              size="small"
              icon={<Mail size={14} color="var(--crm-brand)" />}
            />
          </Tooltip>
          <Tooltip title="More options">
            <Button
              type="text"
              size="small"
              icon={<MoreHorizontal size={14} />}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Salesforce-style Stage Path Stepper */}
      <SalesforceStagePath
        currentStageId={currentStageId}
        onSelectStage={setCurrentStageId}
        onMarkCurrentComplete={() => {
          const order = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won'];
          const idx = order.indexOf(currentStageId);
          if (idx < order.length - 1) {
            setCurrentStageId(order[idx + 1]);
          }
        }}
      />

      {/* Workspace Control Bar */}
      <div
        className="crm-glass-card"
        style={{
          padding: '14px 18px',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        {/* Left: Search & Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260 }}>
          <Input
            placeholder="Search leads by company, person or ID..."
            prefix={<Search size={15} color="var(--crm-text-muted)" />}
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            style={{ maxWidth: 320 }}
            allowClear
          />

          <Button icon={<Filter size={14} />} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            Filter (Active: 2)
          </Button>

          <Button icon={<Download size={14} />}>
            Export
          </Button>
        </div>

        {/* Right: View Mode Switcher (Table vs Kanban) & Batch Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {selectedRowKeys.length > 0 && (
            <Tag color="blue" style={{ padding: '4px 8px', fontSize: 12 }}>
              {selectedRowKeys.length} items selected
            </Tag>
          )}

          <Segmented
            value={viewMode}
            onChange={(val) => setViewMode(val as any)}
            options={[
              {
                value: 'table',
                icon: <List size={15} style={{ verticalAlign: 'middle', marginRight: 4 }} />,
                label: 'Table Grid',
              },
              {
                value: 'kanban',
                icon: <LayoutGrid size={15} style={{ verticalAlign: 'middle', marginRight: 4 }} />,
                label: 'Kanban Board',
              },
            ]}
          />

          <Button type="primary" icon={<Plus size={15} />} style={{ fontWeight: 600 }}>
            New Lead
          </Button>
        </div>
      </div>

      {/* Main View: Table vs Kanban */}
      {viewMode === 'table' ? (
        <div className="crm-glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <Table
            columns={columns}
            dataSource={filteredData}
            pagination={{
              pageSize: 5,
              showTotal: (total) => `Total ${total} Enterprise Leads`,
              showSizeChanger: true,
            }}
            rowSelection={{
              selectedRowKeys,
              onChange: (keys) => setSelectedRowKeys(keys),
            }}
            size={density === 'compact' ? 'small' : density === 'comfortable' ? 'large' : 'middle'}
          />
        </div>
      ) : (
        /* Kanban Pipeline View */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 16,
          }}
        >
          {['New Leads (3)', 'Contacted (5)', 'Proposal Sent (8)', 'Negotiation (4)', 'Closed Won (12)'].map((col, idx) => (
            <div
              key={col}
              className="crm-glass-card"
              style={{
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                minHeight: 380,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: 8,
                  borderBottom: '1px solid var(--crm-border-subtle)',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 13 }}>{col}</span>
                <span style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>QAR 68k</span>
              </div>

              {SAMPLE_LEADS.slice(0, 2).map((item) => (
                <div
                  key={item.key + idx}
                  className="crm-glass-card"
                  style={{
                    padding: '12px',
                    cursor: 'grab',
                    border: '1px solid var(--crm-border)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-brand)' }}>{item.leadId}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#10b981' }}>{item.dealValue}</span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 2 }}>{item.companyName}</div>
                  <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>{item.contactName}</div>
                  <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Tag color="cyan" style={{ fontSize: 10, margin: 0 }}>{item.assignedTo}</Tag>
                    <span style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>Follow-up: Today</span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
