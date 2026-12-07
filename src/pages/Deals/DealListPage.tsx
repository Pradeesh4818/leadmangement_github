import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Input,
  Select,
  Segmented,
  Tag,
  Space,
  Card,
  Row,
  Col,
  Progress,
  Tooltip,
  message,
} from 'antd';
import {
  Search,
  Plus,
  Kanban,
  Eye,
  Edit,
  CheckCircle2,
  XCircle,
  TrendingUp,
  DollarSign,
  Building2,
  User as UserIcon,
} from 'lucide-react';
import { Deal, DealFilterParams, DealStage } from '../../types/crm';
import { dealService } from '../../services/dealService';
import { DealFormModal } from '../../components/deals/DealFormModal';
import { CloseDealModal } from '../../components/deals/CloseDealModal';

const { Option } = Select;

export type DealListViewMode = 'all_deals' | 'won_deals' | 'closing_this_month';

interface DealListPageProps {
  initialViewMode?: DealListViewMode;
  onViewModeChange?: (mode: DealListViewMode) => void;
  newDealTrigger?: number;
  onSelectDeal: (dealId: string) => void;
  onSwitchToKanban: () => void;
  onSelectCompany?: (companyId: string) => void;
}

const getCurrentMonthKey = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const getCurrentMonthLabel = (): string =>
  new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

const buildFiltersForViewMode = (mode: DealListViewMode): DealFilterParams => ({
  search: '',
  stage: mode === 'won_deals' ? 'Closed Won' : 'all',
  priority: 'all',
  dealType: 'all',
  closingMonth: mode === 'closing_this_month' ? getCurrentMonthKey() : undefined,
  page: 1,
  limit: 20,
});

const STAGE_COLORS: Record<DealStage, string> = {
  'Qualification': 'blue',
  'Needs Analysis': 'cyan',
  'Proposal/Quote': 'purple',
  'Negotiation/Review': 'orange',
  'Closed Won': 'green',
  'Closed Lost': 'red',
};

export const DealListPage: React.FC<DealListPageProps> = ({
  initialViewMode = 'all_deals',
  onViewModeChange,
  newDealTrigger = 0,
  onSelectDeal,
  onSwitchToKanban,
  onSelectCompany,
}) => {
  const [viewMode, setViewMode] = useState<DealListViewMode>(initialViewMode);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState({
    totalValue: 0,
    totalWeightedValue: 0,
    averageProbability: 0,
  });

  const [filters, setFilters] = useState<DealFilterParams>(() =>
    buildFiltersForViewMode(initialViewMode)
  );

  // Modal states
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [dealToEdit, setDealToEdit] = useState<Deal | null>(null);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [dealToClose, setDealToClose] = useState<Deal | null>(null);
  const [closeOutcome, setCloseOutcome] = useState<'won' | 'lost'>('won');

  useEffect(() => {
    setViewMode(initialViewMode);
    setFilters(buildFiltersForViewMode(initialViewMode));
  }, [initialViewMode]);

  useEffect(() => {
    if (newDealTrigger > 0) {
      setDealToEdit(null);
      setDealModalOpen(true);
    }
  }, [newDealTrigger]);

  const loadDeals = async () => {
    try {
      setLoading(true);
      const res = await dealService.getDeals(filters);
      setDeals(res.deals);
      setTotal(res.total);
      setSummary(res.summary);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to load opportunities');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeals();
  }, [filters]);

  const handleOpenCloseModal = (deal: Deal, outcome: 'won' | 'lost') => {
    setDealToClose(deal);
    setCloseOutcome(outcome);
    setCloseModalOpen(true);
  };

  const columns = [
    {
      title: 'Deal ID',
      dataIndex: 'dealNumber',
      key: 'dealNumber',
      width: 120,
      render: (dealNumber: string, record: Deal) => (
        <span
          onClick={() => onSelectDeal(record.id)}
          style={{
            fontWeight: 700,
            color: 'var(--crm-brand)',
            cursor: 'pointer',
            fontFamily: 'monospace',
          }}
        >
          {dealNumber}
        </span>
      ),
    },
    {
      title: 'Deal Title & Account',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: Deal) => (
        <div>
          <div
            onClick={() => onSelectDeal(record.id)}
            style={{ fontWeight: 600, color: 'var(--crm-text-primary)', cursor: 'pointer' }}
          >
            {title}
          </div>
          <div style={{ fontSize: 12, color: 'var(--crm-text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <Building2 size={12} />
            {record.companyId && onSelectCompany ? (
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCompany(record.companyId!);
                }}
                style={{ color: 'var(--crm-brand)', cursor: 'pointer', textDecoration: 'underline' }}
              >
                {record.companyName || 'Corporate Account'}
              </span>
            ) : (
              <span>{record.companyName || 'Individual Deal'}</span>
            )}
            {record.contactName && <span>• {record.contactName}</span>}
            {record.leadNumber && (
              <Tag color="purple" style={{ margin: 0, fontSize: 10, padding: '0 5px', borderRadius: 4 }}>
                {record.leadNumber}
              </Tag>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Stage & Probability',
      dataIndex: 'stage',
      key: 'stage',
      width: 200,
      render: (stage: DealStage, record: Deal) => (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <Tag color={STAGE_COLORS[stage]} style={{ margin: 0, fontWeight: 600 }}>
              {stage}
            </Tag>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--crm-text-muted)' }}>
              {record.probability}%
            </span>
          </div>
          <Progress
            percent={record.probability}
            size="small"
            showInfo={false}
            strokeColor={
              stage === 'Closed Won'
                ? '#10b981'
                : stage === 'Closed Lost'
                ? '#ef4444'
                : 'var(--crm-brand)'
            }
          />
        </div>
      ),
    },
    {
      title: 'Deal Value',
      dataIndex: 'amount',
      key: 'amount',
      width: 160,
      render: (amount: number, record: Deal) => (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--crm-text-primary)' }}>
            {record.currency} {amount.toLocaleString()}
          </div>
          <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
            Weighted: {record.currency} {record.weightedAmount.toLocaleString()}
          </div>
        </div>
      ),
    },
    {
      title: 'Target Close',
      dataIndex: 'expectedCloseDate',
      key: 'expectedCloseDate',
      width: 120,
      render: (date: string) => <span style={{ fontSize: 12 }}>{date}</span>,
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (priority: string) => {
        const color = priority === 'High' ? 'red' : priority === 'Medium' ? 'orange' : 'default';
        return <Tag color={color}>{priority}</Tag>;
      },
    },
    {
      title: 'Owner',
      dataIndex: 'ownerName',
      key: 'ownerName',
      width: 160,
      render: (ownerName: string) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: 'var(--crm-surface-subtle)',
              border: '1px solid var(--crm-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--crm-brand)',
            }}
          >
            {(ownerName || 'U').charAt(0).toUpperCase()}
          </div>
          <span>{ownerName || 'Unassigned'}</span>
        </div>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 150,
      align: 'right' as const,
      render: (_: any, record: Deal) => (
        <Space size={4}>
          <Tooltip title="View Deal 360">
            <Button
              type="text"
              size="small"
              icon={<Eye size={15} color="var(--crm-brand)" />}
              onClick={() => onSelectDeal(record.id)}
            />
          </Tooltip>
          {record.stage !== 'Closed Won' && record.stage !== 'Closed Lost' && (
            <>
              <Tooltip title="Mark Closed Won">
                <Button
                  type="text"
                  size="small"
                  icon={<CheckCircle2 size={15} color="#10b981" />}
                  onClick={() => handleOpenCloseModal(record, 'won')}
                />
              </Tooltip>
              <Tooltip title="Mark Closed Lost">
                <Button
                  type="text"
                  size="small"
                  icon={<XCircle size={15} color="#ef4444" />}
                  onClick={() => handleOpenCloseModal(record, 'lost')}
                />
              </Tooltip>
            </>
          )}
          <Tooltip title="Edit Deal">
            <Button
              type="text"
              size="small"
              icon={<Edit size={15} color="var(--crm-text-muted)" />}
              onClick={() => {
                setDealToEdit(record);
                setDealModalOpen(true);
              }}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px 32px' }}>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 16,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
              {viewMode === 'won_deals'
                ? 'Closed Won Deals'
                : viewMode === 'closing_this_month'
                ? 'Deals Closing This Month'
                : 'Opportunities & Deals'}
            </h1>
            <Tag
              color={viewMode === 'won_deals' ? 'green' : viewMode === 'closing_this_month' ? 'cyan' : 'blue'}
              style={{ fontSize: 13, padding: '2px 10px', borderRadius: 12 }}
            >
              {viewMode === 'won_deals'
                ? `${total} Won Deals`
                : viewMode === 'closing_this_month'
                ? `${total} Closing (${getCurrentMonthLabel()})`
                : `${total} Total Opportunities`}
            </Tag>
          </div>
          <p style={{ margin: '4px 0 0 0', color: 'var(--crm-text-muted)', fontSize: 13 }}>
            {viewMode === 'won_deals'
              ? 'Completed commercial wins, finalized contract values, and closed-won account revenue.'
              : viewMode === 'closing_this_month'
              ? `Active opportunities and commitments with expected close dates in ${getCurrentMonthLabel()}.`
              : 'Track sales deal values, stage probabilities, weighted forecasts, and corporate buyer pipelines.'}
          </p>
        </div>

        <Space>
          <Button
            icon={<Kanban size={16} />}
            onClick={onSwitchToKanban}
            style={{ fontWeight: 600 }}
          >
            Kanban Board View
          </Button>
          <Button
            type="primary"
            icon={<Plus size={16} />}
            onClick={() => {
              setDealToEdit(null);
              setDealModalOpen(true);
            }}
            style={{ fontWeight: 600 }}
          >
            New Deal
          </Button>
        </Space>
      </div>

      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <Segmented
          value={viewMode}
          onChange={(val) => {
            const nextMode = val as DealListViewMode;
            setViewMode(nextMode);
            setFilters(buildFiltersForViewMode(nextMode));
            onViewModeChange?.(nextMode);
          }}
          options={[
            { value: 'all_deals', label: 'All Opportunities' },
            { value: 'won_deals', label: 'Closed Won Deals' },
            { value: 'closing_this_month', label: `Closing This Month (${getCurrentMonthLabel()})` },
          ]}
        />

        {filters.closingMonth && (
          <Tag
            color="cyan"
            closable
            onClose={() => {
              setFilters((prev) => ({ ...prev, closingMonth: undefined, page: 1 }));
              setViewMode('all_deals');
              onViewModeChange?.('all_deals');
            }}
            style={{ borderRadius: 8, padding: '4px 10px', fontWeight: 600 }}
          >
            Closing Window: {filters.closingMonth}
          </Tag>
        )}
      </div>

      {/* KPI Metric Summary Strip */}
      <Row gutter={16} style={{ marginBottom: 20 }}>
        <Col span={8}>
          <Card size="small" style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: 'rgba(59, 130, 246, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2563eb',
                }}
              >
                <DollarSign size={22} />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Total Pipeline Value
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                  QAR {summary.totalValue.toLocaleString()}
                </div>
              </div>
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card size="small" style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: 'rgba(16, 185, 129, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#10b981',
                }}
              >
                <TrendingUp size={22} />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Weighted Forecast Revenue
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#10b981' }}>
                  QAR {summary.totalWeightedValue.toLocaleString()}
                </div>
              </div>
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card size="small" style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: 'rgba(147, 51, 234, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#9333ea',
                }}
              >
                <UserIcon size={22} />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Average Win Probability
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#9333ea' }}>
                  {summary.averageProbability}% Avg Probability
                </div>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Filter and Search Bar */}
      <Card
        size="small"
        style={{
          marginBottom: 16,
          borderRadius: 8,
          border: '1px solid var(--crm-border)',
        }}
      >
        <Row gutter={12} align="middle">
          <Col flex="auto">
            <Input
              prefix={<Search size={16} color="var(--crm-text-muted)" />}
              placeholder="Search deals by Lead ID (LEAD-...), Company name, Deal ID, title, or contact..."
              allowClear
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
            />
          </Col>
          <Col style={{ width: 180 }}>
            <Select
              style={{ width: '100%' }}
              value={filters.stage}
              onChange={(val) => setFilters((prev) => ({ ...prev, stage: val, page: 1 }))}
            >
              <Option value="all">All Stages</Option>
              <Option value="Qualification">Qualification (10%)</Option>
              <Option value="Needs Analysis">Needs Analysis (25%)</Option>
              <Option value="Proposal/Quote">Proposal/Quote (50%)</Option>
              <Option value="Negotiation/Review">Negotiation/Review (75%)</Option>
              <Option value="Closed Won">Closed Won (100%)</Option>
              <Option value="Closed Lost">Closed Lost (0%)</Option>
            </Select>
          </Col>
          <Col style={{ width: 140 }}>
            <Select
              style={{ width: '100%' }}
              value={filters.priority}
              onChange={(val) => setFilters((prev) => ({ ...prev, priority: val, page: 1 }))}
            >
              <Option value="all">All Priorities</Option>
              <Option value="High">High Priority</Option>
              <Option value="Medium">Medium Priority</Option>
              <Option value="Low">Low Priority</Option>
            </Select>
          </Col>
          <Col style={{ width: 160 }}>
            <Select
              style={{ width: '100%' }}
              value={filters.dealType}
              onChange={(val) => setFilters((prev) => ({ ...prev, dealType: val, page: 1 }))}
            >
              <Option value="all">All Types</Option>
              <Option value="New Business">New Business</Option>
              <Option value="Existing Business">Existing Business</Option>
              <Option value="Renewal">Renewal</Option>
              <Option value="Upgrade">Upgrade</Option>
            </Select>
          </Col>
        </Row>
      </Card>

      {/* Main Deals Table */}
      <Card bodyStyle={{ padding: 0 }} style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}>
        <Table
          columns={columns}
          dataSource={deals}
          rowKey="id"
          loading={loading}
          pagination={{
            current: filters.page,
            pageSize: filters.limit,
            total,
            onChange: (p) => setFilters((prev) => ({ ...prev, page: p })),
            showTotal: (tot) => `Total ${tot} deals`,
          }}
        />
      </Card>

      {/* Deal Create / Edit Modal */}
      <DealFormModal
        open={dealModalOpen}
        onClose={() => {
          setDealModalOpen(false);
          setDealToEdit(null);
        }}
        dealToEdit={dealToEdit}
        onSuccess={() => loadDeals()}
      />

      {/* Close Deal Modal (Won / Lost) */}
      <CloseDealModal
        open={closeModalOpen}
        onClose={() => {
          setCloseModalOpen(false);
          setDealToClose(null);
        }}
        deal={dealToClose}
        targetOutcome={closeOutcome}
        onSuccess={() => loadDeals()}
      />
    </div>
  );
};
