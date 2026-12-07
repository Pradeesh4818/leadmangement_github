import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Tag,
  Segmented,
  Tooltip,
  Dropdown,
  Space,
  Checkbox,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Target,
  Plus,
  Download,
  Columns,
  UserCheck,
  Phone,
  Eye,
  Edit,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchFilter } from '../../components/common/SearchFilter';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { LeadAssignmentModal } from '../../components/leads/LeadAssignmentModal';
import { leadService } from '../../services/leadService';
import { Lead, LeadStatus, LeadSource, Priority } from '../../types/crm';
import { useThemeStore } from '../../store/themeStore';

interface LeadListPageProps {
  initialViewType?: 'all' | 'my' | 'my_open' | 'hot' | 'unassigned' | 'converted_month';
  onViewTypeChange?: (viewType: 'all' | 'my' | 'my_open' | 'hot' | 'unassigned' | 'converted_month') => void;
  onSelectLead: (leadId: string) => void;
  onAddNewLead: () => void;
  onEditLead: (lead: Lead) => void;
}

const LEAD_VIEW_META: Record<
  'all' | 'my' | 'my_open' | 'hot' | 'unassigned' | 'converted_month',
  { title: string; breadcrumb: string }
> = {
  all: { title: 'All Inbound Leads', breadcrumb: 'All Leads' },
  my: { title: 'My Assigned Leads', breadcrumb: 'My Leads' },
  my_open: { title: 'My Open Leads', breadcrumb: 'My Open Leads' },
  hot: { title: 'Hot / Ready to Buy Leads', breadcrumb: 'Hot / Ready to Buy' },
  unassigned: { title: 'Unassigned Leads Queue', breadcrumb: 'Unassigned' },
  converted_month: { title: 'Converted Leads (This Month)', breadcrumb: 'Converted this Month' },
};

export const LeadListPage: React.FC<LeadListPageProps> = ({
  initialViewType = 'all',
  onViewTypeChange,
  onSelectLead,
  onAddNewLead,
  onEditLead,
}) => {
  const [viewType, setViewType] = useState<'all' | 'my' | 'my_open' | 'hot' | 'unassigned' | 'converted_month'>(initialViewType);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    setViewType(initialViewType);
    setSelectedRowKeys([]);
  }, [initialViewType]);

  // Search & Filter state
  const [search, setSearch] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState<LeadStatus[]>([]);
  const [selectedSources, setSelectedSources] = useState<LeadSource[]>([]);
  const [selectedPriorities, setSelectedPriorities] = useState<Priority[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<string | undefined>(undefined);

  // Table selection & column visibility
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [assigningLeads, setAssigningLeads] = useState<Lead[]>([]);

  // Column visibility settings
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    leadNumber: true,
    customerName: true,
    company: true,
    email: true,
    phone: true,
    leadSource: true,
    leadStatus: true,
    pipelineStage: true,
    priority: true,
    assignedEmployeeName: true,
    createdDate: true,
    actions: true,
  });

  const density = useThemeStore((s) => s.density);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const data = await leadService.getLeads({
        viewType,
        search,
        status: selectedStatuses,
        source: selectedSources,
        priority: selectedPriorities,
        employeeId: selectedEmployee,
      });
      setLeads(data);
    } catch {
      message.error('Failed to load leads list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [viewType, search, selectedStatuses, selectedSources, selectedPriorities, selectedEmployee]);

  const activeFilterCount =
    (selectedStatuses.length > 0 ? 1 : 0) +
    (selectedSources.length > 0 ? 1 : 0) +
    (selectedPriorities.length > 0 ? 1 : 0) +
    (selectedEmployee ? 1 : 0) +
    (search ? 1 : 0);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedStatuses([]);
    setSelectedSources([]);
    setSelectedPriorities([]);
    setSelectedEmployee(undefined);
  };

  const handleExportCSV = () => {
    if (leads.length === 0) {
      message.warning('No leads to export');
      return;
    }
    const headers = 'Lead ID,Customer Name,Email,Phone,Company,Source,Status,Stage,Priority,Assigned Rep,Expected Value,Created Date\n';
    const rows = leads
      .map(
        (l) =>
          `"${l.leadNumber}","${l.customerName}","${l.email}","${l.phone}","${l.company}","${l.leadSource}","${l.leadStatus}","${l.pipelineStage}","${l.priority}","${l.assignedEmployeeName}","${l.expectedValue}","${l.createdDate}"`
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `welcome_crm_leads_${viewType}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    message.success(`Exported ${leads.length} leads to CSV`);
  };

  const openAssignModalForSelected = () => {
    const selectedLeads = leads.filter((l) => selectedRowKeys.includes(l.id));
    if (selectedLeads.length === 0) return;
    setAssigningLeads(selectedLeads);
    setAssignmentModalOpen(true);
  };

  const openAssignModalForSingle = (lead: Lead) => {
    setAssigningLeads([lead]);
    setAssignmentModalOpen(true);
  };

  const allColumns: ColumnsType<Lead> = [
    {
      title: 'Lead ID',
      dataIndex: 'leadNumber',
      key: 'leadNumber',
      width: 120,
      sorter: (a, b) => a.leadNumber.localeCompare(b.leadNumber),
      render: (num: string, record: Lead) => (
        <a
          onClick={() => onSelectLead(record.id)}
          style={{ fontWeight: 700, color: 'var(--crm-brand)' }}
        >
          {num}
        </a>
      ),
    },
    {
      title: 'Customer Name',
      dataIndex: 'customerName',
      key: 'customerName',
      sorter: (a, b) => a.customerName.localeCompare(b.customerName),
      render: (name: string, record: Lead) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>{name}</div>
          <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>{record.email}</div>
        </div>
      ),
    },
    {
      title: 'Company',
      dataIndex: 'company',
      key: 'company',
      sorter: (a, b) => a.company.localeCompare(b.company),
      render: (comp: string) => (
        <span style={{ fontWeight: 600, color: 'var(--crm-text-secondary)' }}>{comp}</span>
      ),
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
      render: (phone: string) => (
        <span style={{ fontSize: 12, color: 'var(--crm-text-muted)', fontFamily: 'monospace' }}>
          {phone}
        </span>
      ),
    },
    {
      title: 'Lead Source',
      dataIndex: 'leadSource',
      key: 'leadSource',
      render: (src: string) => <Tag style={{ borderRadius: 8, fontSize: 11 }}>{src}</Tag>,
    },
    {
      title: 'Lead Status',
      dataIndex: 'leadStatus',
      key: 'leadStatus',
      sorter: (a, b) => a.leadStatus.localeCompare(b.leadStatus),
      render: (st: any) => <StatusBadge status={st} size="small" />,
    },
    {
      title: 'Pipeline Stage',
      dataIndex: 'pipelineStage',
      key: 'pipelineStage',
      render: (stage: string) => (
        <span style={{ fontSize: 12, color: 'var(--crm-text-secondary)' }}>{stage}</span>
      ),
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      render: (pr: any) => <PriorityBadge priority={pr} />,
    },
    {
      title: 'Assigned Employee',
      dataIndex: 'assignedEmployeeName',
      key: 'assignedEmployeeName',
      render: (name: string, record: Lead) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Tag color={record.assignedEmployeeId ? 'blue' : 'orange'} style={{ borderRadius: 8, fontSize: 11 }}>
            {name}
          </Tag>
          <Tooltip title="Reassign Lead">
            <Button
              type="text"
              size="small"
              icon={<UserCheck size={12} color="var(--crm-brand)" />}
              onClick={() => openAssignModalForSingle(record)}
            />
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Created Date',
      dataIndex: 'createdDate',
      key: 'createdDate',
      sorter: (a, b) => new Date(a.createdDate).getTime() - new Date(b.createdDate).getTime(),
      render: (d: string) => (
        <span style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>{d}</span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 140,
      align: 'center',
      render: (_: any, record: Lead) => (
        <Space direction="horizontal" size={4}>
          <Tooltip title="View HubSpot Record Details">
            <Button
              type="text"
              size="small"
              icon={<Eye size={14} color="var(--crm-brand)" />}
              onClick={() => onSelectLead(record.id)}
            />
          </Tooltip>
          <Tooltip title="Edit Lead Information">
            <Button
              type="text"
              size="small"
              icon={<Edit size={14} color="#0ea5e9" />}
              onClick={() => onEditLead(record)}
            />
          </Tooltip>
          <Tooltip title="Call Customer">
            <Button
              type="text"
              size="small"
              icon={<Phone size={14} color="#10b981" />}
              onClick={() => message.info(`Initiating outbound call to ${record.phone}...`)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  const filteredColumns = allColumns.filter((c) => visibleColumns[c.key as string] !== false);

  const columnVisibilityMenu = {
    items: allColumns.map((c) => ({
      key: c.key as string,
      label: (
        <Checkbox
          checked={visibleColumns[c.key as string] !== false}
          onChange={(e) =>
            setVisibleColumns({ ...visibleColumns, [c.key as string]: e.target.checked })
          }
        >
          {c.title as string}
        </Checkbox>
      ),
    })),
  };

  const activeViewMeta = LEAD_VIEW_META[viewType] || LEAD_VIEW_META.all;

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title={activeViewMeta.title}
        subtitle="Manage prospective clients, stages, follow-up dates, and employee assignments."
        icon={Target}
        badge={<Tag color="purple">{leads.length} Records</Tag>}
        breadcrumbs={[
          { label: 'WELCOME CRM' },
          { label: 'Leads' },
          { label: activeViewMeta.breadcrumb },
        ]}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Button icon={<Download size={14} />} onClick={handleExportCSV}>
              Export CSV
            </Button>
            <Button
              type="primary"
              icon={<Plus size={15} />}
              onClick={onAddNewLead}
              style={{ fontWeight: 600 }}
            >
              Add New Lead
            </Button>
          </div>
        }
      />

      <div
        style={{
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Segmented
          value={viewType === 'my' ? 'my_open' : viewType}
          onChange={(val) => {
            const nextView = val as 'all' | 'my_open' | 'hot' | 'unassigned' | 'converted_month';
            setViewType(nextView);
            setSelectedRowKeys([]);
            onViewTypeChange?.(nextView);
          }}
          options={[
            { value: 'all', label: 'All Leads' },
            { value: 'my_open', label: 'My Open Leads' },
            { value: 'hot', label: 'Hot / Ready to Buy' },
            { value: 'unassigned', label: 'Unassigned Queue' },
            { value: 'converted_month', label: 'Converted this Month' },
          ]}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {selectedRowKeys.length > 0 && (
            <Button
              type="primary"
              icon={<UserCheck size={14} />}
              onClick={openAssignModalForSelected}
              style={{ fontWeight: 600, background: '#10b981', borderColor: '#10b981' }}
            >
              Assign Selected ({selectedRowKeys.length})
            </Button>
          )}

          <Dropdown menu={columnVisibilityMenu} trigger={['click']} placement="bottomRight">
            <Button icon={<Columns size={14} />}>Columns</Button>
          </Dropdown>
        </div>
      </div>

      <SearchFilter
        search={search}
        onSearchChange={setSearch}
        selectedStatuses={selectedStatuses}
        onStatusChange={setSelectedStatuses}
        selectedSources={selectedSources}
        onSourceChange={setSelectedSources}
        selectedPriorities={selectedPriorities}
        onPriorityChange={setSelectedPriorities}
        selectedEmployee={selectedEmployee}
        onEmployeeChange={setSelectedEmployee}
        onResetFilters={handleResetFilters}
        activeFilterCount={activeFilterCount}
      />

      <div className="crm-glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <LoadingState tip="Loading leads pipeline..." minHeight={300} />
        ) : leads.length === 0 ? (
          <EmptyState
            title="No Leads Found"
            description="No leads match your active filters or view queue. Try clearing filters or create a new lead."
            actionText="Create New Lead"
            onAction={onAddNewLead}
          />
        ) : (
          <Table
            columns={filteredColumns}
            dataSource={leads}
            rowKey="id"
            rowSelection={{
              selectedRowKeys,
              onChange: (keys) => setSelectedRowKeys(keys),
            }}
            pagination={{
              pageSize: 10,
              showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} leads`,
              showSizeChanger: true,
              pageSizeOptions: ['5', '10', '20', '50'],
            }}
            size={density === 'compact' ? 'small' : density === 'comfortable' ? 'large' : 'middle'}
            scroll={{ x: 1200 }}
          />
        )}
      </div>

      <LeadAssignmentModal
        open={assignmentModalOpen}
        onClose={() => setAssignmentModalOpen(false)}
        leads={assigningLeads}
        onSuccess={() => {
          setSelectedRowKeys([]);
          fetchLeads();
        }}
      />
    </div>
  );
};
