import React, { useState, useEffect } from 'react';
import {
  Users,
  Target,
  UserCheck,
  UserX,
  Award,
  TrendingUp,
  AlertCircle,
  Percent,
  RefreshCw,
  Calendar,
  Phone,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  CalendarDays,
  DollarSign,
  Activity as ActivityIcon,
  FileText,
  Trophy,
  Search,
  Radio,
} from 'lucide-react';
import {
  Button,
  Empty,
  Input,
  Progress,
  Segmented,
  Select,
  Switch,
  Table,
  Tag,
  Tooltip,
  message,
} from 'antd';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import { PageHeader } from '../../components/common/PageHeader';
import { StatsCard } from '../../components/common/StatsCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import {
  dashboardService,
  DashboardData,
  AnalyticsReportData,
  DashboardSubView,
  RealtimeFeedItem,
} from '../../services/dashboardService';
import { taskService } from '../../services/taskService';
import { useAuthStore } from '../../store/authStore';
import { Lead } from '../../types/crm';

interface DashboardPageProps {
  activeView?: DashboardSubView;
  onViewChange?: (view: DashboardSubView) => void;
  onNavigateToLeads?: (filterType?: 'all' | 'my' | 'unassigned') => void;
  onSelectLead?: (leadId: string) => void;
  onSelectDeal?: (dealId: string) => void;
}

const VIEW_HEADERS: Record<
  DashboardSubView,
  { title: string; subtitle: string; breadcrumb: string; icon: any }
> = {
  overview: {
    title: 'Executive CRM Command Center',
    subtitle: 'Real-time sales velocity, lead acquisition performance, and follow-up activities.',
    breadcrumb: 'Executive Overview',
    icon: TrendingUp,
  },
  sales_kpis: {
    title: 'Sales Performance & Revenue Execution',
    subtitle: 'Pipeline revenue conversion, team quota attainment, weighted forecasts, and channel ROI.',
    breadcrumb: 'Sales Performance',
    icon: Trophy,
  },
  activity_stream: {
    title: 'Realtime CRM Activity & Audit Feed',
    subtitle: 'Live customer outreach timeline, pipeline updates, approvals, and scheduled queues.',
    breadcrumb: 'Realtime Feed',
    icon: Radio,
  },
};

const FEED_CATEGORY_COLORS: Record<string, string> = {
  call: 'cyan',
  email: 'blue',
  meeting: 'purple',
  whatsapp: 'green',
  follow_up: 'gold',
  note: 'default',
  created: 'green',
  updated: 'blue',
  stage_changed: 'purple',
  status_changed: 'orange',
  approved: 'green',
  rejected: 'red',
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  activeView = 'overview',
  onViewChange,
  onNavigateToLeads,
  onSelectLead,
  onSelectDeal,
}) => {
  const currentUser = useAuthStore((s) => s.user);
  const [view, setView] = useState<DashboardSubView>(activeView);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateFilter, setDateFilter] = useState('30d');
  const [data, setData] = useState<DashboardData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsReportData | null>(null);

  // Realtime Feed UI filters
  const [feedFilter, setFeedFilter] = useState<string>('all');
  const [feedSearch, setFeedSearch] = useState<string>('');
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

  useEffect(() => {
    setView(activeView);
  }, [activeView]);

  const fetchDashboard = async (isRefresh = false, silent = false) => {
    if (isRefresh) setRefreshing(true);
    else if (!silent) setLoading(true);

    try {
      const [overviewRes, analyticsRes] = await Promise.all([
        dashboardService.getDashboardData(dateFilter),
        dashboardService.getAnalyticsReports(dateFilter).catch(() => null),
      ]);
      setData(overviewRes);
      if (analyticsRes) setAnalytics(analyticsRes);
      if (isRefresh) {
        message.success('Command Center metrics updated in real-time');
      }
    } catch {
      if (!silent) message.error('Failed to load dashboard metrics');
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [dateFilter]);

  useEffect(() => {
    if (view !== 'activity_stream' || !autoRefresh) return;
    const timer = setInterval(() => {
      fetchDashboard(false, true);
    }, 15000);
    return () => clearInterval(timer);
  }, [view, autoRefresh, dateFilter]);

  const handleViewSwitch = (next: DashboardSubView) => {
    setView(next);
    onViewChange?.(next);
  };

  const handleCompleteOverdueTask = async (taskId: string, title: string) => {
    try {
      setCompletingTaskId(taskId);
      await taskService.completeTask(taskId, 'Completed from Command Center');
      message.success(`Task "${title}" marked completed`);
      fetchDashboard(false, true);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to complete task');
    } finally {
      setCompletingTaskId(null);
    }
  };

  if (loading || !data) {
    return <LoadingState tip="Loading Executive CRM Command Center..." minHeight={400} />;
  }

  const {
    kpis,
    leadsByStatus,
    leadsBySource,
    monthlyPerformance,
    recentLeads,
    todayFollowUps,
    upcomingActivities,
    overdueTasks,
    realtimeFeed,
  } = data;

  const dateFilterOptions = [
    { label: 'Today', value: 'today' },
    { label: 'Last 7 Days', value: '7d' },
    { label: 'Last 30 Days (Standard)', value: '30d' },
    { label: 'Current Quarter (Q4)', value: 'q4' },
    { label: 'Year to Date (2026)', value: 'ytd' },
  ];

  const recentLeadColumns = [
    {
      title: 'Lead ID',
      dataIndex: 'leadNumber',
      key: 'leadNumber',
      render: (num: string, record: Lead) => (
        <a
          onClick={() => onSelectLead?.(record.id)}
          style={{ fontWeight: 700, color: 'var(--crm-brand)' }}
        >
          {num}
        </a>
      ),
    },
    {
      title: 'Company & Contact',
      key: 'company',
      render: (_: any, record: Lead) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>
            {record.company}
          </div>
          <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
            {record.customerName}
          </div>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'leadStatus',
      key: 'leadStatus',
      render: (st: any) => <StatusBadge status={st} size="small" />,
    },
    {
      title: 'Deal Value',
      dataIndex: 'expectedValue',
      key: 'expectedValue',
      render: (val: number) => (
        <span style={{ fontWeight: 700, color: '#10b981' }}>
          QAR {val?.toLocaleString()}
        </span>
      ),
    },
    {
      title: 'Assigned To',
      dataIndex: 'assignedEmployeeName',
      key: 'assignedEmployeeName',
      render: (name: string) => (
        <span style={{ fontSize: 12, color: 'var(--crm-text-secondary)' }}>
          {name}
        </span>
      ),
    },
  ];

  // Live conversion funnel computed from real leadsByStatus + kpis
  const statusMap = new Map(leadsByStatus.map((s) => [s.name, s.value]));
  const totalCount = Math.max(kpis.totalLeads, 1);
  const contactedPlusCount = Math.max(kpis.totalLeads - (statusMap.get('New') || 0), 0);
  const discussionPlusCount =
    (statusMap.get('In Discussion') || 0) +
    (statusMap.get('Proposal Sent') || 0) +
    (statusMap.get('Negotiation') || 0) +
    (statusMap.get('Won') || 0);
  const proposalPlusCount =
    (statusMap.get('Proposal Sent') || 0) +
    (statusMap.get('Negotiation') || 0) +
    (statusMap.get('Won') || 0);
  const wonCount = kpis.wonDeals || 0;

  const liveFunnelRows = [
    {
      stage: 'Inbound Inquiry to Contacted+',
      count: `${contactedPlusCount} / ${kpis.totalLeads} leads`,
      pct: Math.round((contactedPlusCount / totalCount) * 100),
      color: '#3b82f6',
    },
    {
      stage: 'Contacted to Qualified Discussion',
      count: `${discussionPlusCount} / ${kpis.totalLeads} leads`,
      pct: Math.round((discussionPlusCount / totalCount) * 100),
      color: '#06b6d4',
    },
    {
      stage: 'Qualified to Proposal / Negotiation',
      count: `${proposalPlusCount} / ${kpis.totalLeads} leads`,
      pct: Math.round((proposalPlusCount / totalCount) * 100),
      color: 'var(--crm-brand)',
    },
    {
      stage: 'Proposal to Closed Won Deals',
      count: `${wonCount} / ${kpis.totalLeads} leads`,
      pct: Math.round((wonCount / totalCount) * 100),
      color: '#10b981',
    },
  ];

  const filteredFeed = (realtimeFeed || []).filter((item: RealtimeFeedItem) => {
    if (feedFilter === 'outreach') {
      if (!['call', 'email', 'meeting', 'whatsapp', 'follow_up', 'note'].includes(item.category)) {
        return false;
      }
    } else if (feedFilter === 'pipeline') {
      if (!['Lead', 'Deal', 'Company'].includes(item.entityType)) return false;
    } else if (feedFilter === 'ops') {
      if (!['Quotation', 'Task', 'Ticket'].includes(item.entityType)) return false;
    }

    if (feedSearch.trim()) {
      const q = feedSearch.trim().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.actorName.toLowerCase().includes(q) ||
        (item.entityLabel || '').toLowerCase().includes(q) ||
        (item.companyName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const headerMeta = VIEW_HEADERS[view] || VIEW_HEADERS.overview;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* 1. Header with Date Filter and Refresh */}
      <PageHeader
        title={headerMeta.title}
        subtitle={headerMeta.subtitle}
        icon={headerMeta.icon}
        breadcrumbs={[
          { label: 'WELCOME CRM' },
          { label: 'Command Center' },
          { label: headerMeta.breadcrumb },
        ]}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Select
              value={dateFilter}
              onChange={setDateFilter}
              options={dateFilterOptions}
              style={{ width: 190 }}
            />
            <Button
              icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
              onClick={() => fetchDashboard(true)}
              loading={refreshing}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {/* Command Center Sub-View Switcher */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <Segmented
          value={view}
          onChange={(val) => handleViewSwitch(val as DashboardSubView)}
          options={[
            { value: 'overview', label: 'Executive Overview' },
            { value: 'sales_kpis', label: 'Sales Performance' },
            { value: 'activity_stream', label: `Realtime Feed (${realtimeFeed?.length || 0})` },
          ]}
        />
        {view === 'activity_stream' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
            <Tag color={autoRefresh ? 'green' : 'default'} style={{ margin: 0 }}>
              {autoRefresh ? 'Live Auto-Refresh (15s)' : 'Paused'}
            </Tag>
            <Switch size="small" checked={autoRefresh} onChange={setAutoRefresh} />
          </div>
        )}
      </div>

      {/* ================================================================ */}
      {/* SUB-VIEW 2: SALES PERFORMANCE                                     */}
      {/* ================================================================ */}
      {view === 'sales_kpis' ? (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
            }}
          >
            <StatsCard
              title="Open Sales Pipeline"
              value={`QAR ${(analytics?.revenueForecast.summary.openPipelineAmount ?? kpis.totalPipelineValue ?? 0).toLocaleString()}`}
              subtitle={`${analytics?.revenueForecast.summary.openDealsCount ?? 0} active opportunities`}
              icon={DollarSign}
              iconColor="#3b82f6"
              iconBg="rgba(59, 130, 246, 0.12)"
            />
            <StatsCard
              title="Weighted Forecast"
              value={`QAR ${(analytics?.revenueForecast.summary.weightedForecastAmount ?? 0).toLocaleString()}`}
              subtitle="Stage probability-adjusted pipeline"
              icon={TrendingUp}
              iconColor="var(--crm-brand)"
              iconBg="rgba(99, 102, 241, 0.12)"
            />
            <StatsCard
              title="Closed Won Revenue"
              value={`QAR ${(analytics?.revenueForecast.summary.closedWonAmount ?? kpis.wonPipelineValue ?? 0).toLocaleString()}`}
              subtitle={`${analytics?.revenueForecast.summary.wonDealsCount ?? kpis.wonDeals} won • ${analytics?.revenueForecast.summary.winRate ?? kpis.conversionRate}% win rate`}
              icon={Trophy}
              iconColor="#10b981"
              iconBg="rgba(16, 185, 129, 0.12)"
            />
            <StatsCard
              title="Accepted Quotations"
              value={`QAR ${(analytics?.revenueForecast.summary.acceptedQuotesAmount ?? 0).toLocaleString()}`}
              subtitle={`${analytics?.revenueForecast.summary.acceptedQuotesCount ?? 0} customer-accepted quotes`}
              icon={FileText}
              iconColor="#8b5cf6"
              iconBg="rgba(139, 92, 246, 0.12)"
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
              gap: 16,
            }}
          >
            <div className="crm-glass-card" style={{ padding: '18px 20px', minHeight: 330 }}>
              <div style={{ marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                  Deal Pipeline Valuation vs Weighted Forecast by Stage
                </h3>
                <span style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                  Live breakdown across Qualification, Needs Analysis, Proposal &amp; Negotiation
                </span>
              </div>
              <div style={{ width: '100%', height: 245 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics?.revenueForecast.byStage || []}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--crm-border-subtle)" vertical={false} />
                    <XAxis dataKey="stage" stroke="var(--crm-text-muted)" fontSize={11} />
                    <YAxis stroke="var(--crm-text-muted)" fontSize={11} />
                    <RechartsTooltip
                      formatter={(v: any) => `QAR ${Number(v || 0).toLocaleString()}`}
                      contentStyle={{
                        backgroundColor: 'var(--crm-surface-elevated)',
                        borderColor: 'var(--crm-border)',
                        borderRadius: 8,
                      }}
                    />
                    <Legend />
                    <Bar dataKey="amount" name="Pipeline Value" fill="#3b82f6" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="weightedAmount" name="Weighted Forecast" fill="#10b981" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="crm-glass-card" style={{ padding: '18px 20px', minHeight: 330 }}>
              <div style={{ marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                  Lead Source Performance &amp; Channel Value
                </h3>
                <span style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                  Conversion rate &amp; commercial value generated per acquisition source
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(analytics?.leadVelocity.bySource || []).slice(0, 6).map((src) => (
                  <div key={src.source}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                      <span style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>
                        {src.source} ({src.won}/{src.total} won)
                      </span>
                      <span style={{ fontWeight: 700, color: '#10b981' }}>
                        QAR {(src.totalValue || 0).toLocaleString()} ({src.conversionRate}%)
                      </span>
                    </div>
                    <Progress
                      percent={Math.min(100, Math.max(8, src.conversionRate))}
                      size="small"
                      showInfo={false}
                      strokeColor="var(--crm-brand)"
                    />
                  </div>
                ))}
                {(analytics?.leadVelocity.bySource || []).length === 0 && (
                  <Empty description="No source metrics available for this period" />
                )}
              </div>
            </div>
          </div>

          <div className="crm-glass-card" style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                  Sales Representative Quota &amp; Leaderboard Performance
                </h3>
                <span style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                  Individual contribution across Leads, Deals, Closed Won Revenue &amp; Accepted Quotes
                </span>
              </div>
              <Tag color="blue">{analytics?.teamLeaderboard?.length || 0} Active Reps</Tag>
            </div>
            <Table
              rowKey="id"
              dataSource={analytics?.teamLeaderboard || []}
              pagination={false}
              size="small"
              columns={[
                {
                  title: 'Representative',
                  key: 'name',
                  render: (_: any, r: any) => (
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
                        {r.role} • {r.team}
                      </div>
                    </div>
                  ),
                },
                { title: 'Assigned Leads', dataIndex: 'assignedLeads', key: 'assignedLeads', align: 'center' as const },
                { title: 'Open Deals', dataIndex: 'openDeals', key: 'openDeals', align: 'center' as const },
                { title: 'Won Deals', dataIndex: 'wonDeals', key: 'wonDeals', align: 'center' as const },
                {
                  title: 'Closed Won',
                  dataIndex: 'closedWonRevenue',
                  key: 'closedWonRevenue',
                  render: (v: number) => <strong style={{ color: '#10b981' }}>QAR {(v || 0).toLocaleString()}</strong>,
                },
                {
                  title: 'Weighted Pipeline',
                  dataIndex: 'weightedPipeline',
                  key: 'weightedPipeline',
                  render: (v: number) => <span>QAR {(v || 0).toLocaleString()}</span>,
                },
                {
                  title: 'Win Rate',
                  dataIndex: 'winRate',
                  key: 'winRate',
                  width: 140,
                  render: (rate: number) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Progress percent={rate} size="small" showInfo={false} style={{ width: 65, margin: 0 }} />
                      <Tag color={rate >= 40 ? 'green' : 'blue'} style={{ margin: 0 }}>{rate}%</Tag>
                    </div>
                  ),
                },
              ]}
            />
          </div>

          {(analytics?.revenueForecast.upcomingDeals || []).length > 0 && (
            <div className="crm-glass-card" style={{ padding: '18px 20px' }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: 15, fontWeight: 700 }}>
                Priority Closing Opportunities
              </h3>
              <Table
                rowKey="id"
                dataSource={analytics?.revenueForecast.upcomingDeals || []}
                pagination={false}
                size="small"
                columns={[
                  {
                    title: 'Deal ID',
                    dataIndex: 'dealNumber',
                    key: 'dealNumber',
                    render: (num: string, d: any) => (
                      <a onClick={() => onSelectDeal?.(d.id)} style={{ fontWeight: 700, color: 'var(--crm-brand)' }}>
                        {num}
                      </a>
                    ),
                  },
                  { title: 'Opportunity', dataIndex: 'title', key: 'title' },
                  { title: 'Company', dataIndex: 'companyName', key: 'companyName' },
                  { title: 'Stage', dataIndex: 'stage', key: 'stage', render: (s: string) => <Tag color="blue">{s}</Tag> },
                  {
                    title: 'Amount (QAR)',
                    dataIndex: 'amount',
                    key: 'amount',
                    render: (v: number) => <strong>QAR {(v || 0).toLocaleString()}</strong>,
                  },
                  { title: 'Close Date', dataIndex: 'expectedCloseDate', key: 'expectedCloseDate' },
                  { title: 'Owner', dataIndex: 'ownerName', key: 'ownerName' },
                ]}
              />
            </div>
          )}
        </>
      ) : view === 'activity_stream' ? (
        /* ================================================================ */
        /* SUB-VIEW 3: REALTIME FEED                                         */
        /* ================================================================ */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.55fr) minmax(300px, 1fr)',
            gap: 16,
            alignItems: 'start',
          }}
        >
          <div className="crm-glass-card" style={{ padding: '18px 20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ActivityIcon size={16} color="var(--crm-brand)" />
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                  Live Activity &amp; Audit Timeline ({filteredFeed.length})
                </h3>
              </div>
              <Segmented
                size="small"
                value={feedFilter}
                onChange={(v) => setFeedFilter(String(v))}
                options={[
                  { value: 'all', label: 'All Events' },
                  { value: 'outreach', label: 'Calls & Notes' },
                  { value: 'pipeline', label: 'Leads & Deals' },
                  { value: 'ops', label: 'Quotes & Tasks' },
                ]}
              />
            </div>

            <Input
              prefix={<Search size={14} color="var(--crm-text-muted)" />}
              placeholder="Filter feed by user, company, action, or ID..."
              value={feedSearch}
              onChange={(e) => setFeedSearch(e.target.value)}
              allowClear
              style={{ marginBottom: 14 }}
            />

            {filteredFeed.length === 0 ? (
              <Empty description="No realtime events match your current filter" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {filteredFeed.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--crm-radius)',
                      background: 'var(--crm-surface-subtle)',
                      border: '1px solid var(--crm-border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <Tag color={FEED_CATEGORY_COLORS[item.category] || 'blue'} style={{ margin: 0, textTransform: 'capitalize' }}>
                          {item.category.replace(/_/g, ' ')}
                        </Tag>
                        <Tag style={{ margin: 0 }}>{item.entityType}</Tag>
                        <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--crm-text-primary)' }}>
                          {item.title}
                        </span>
                        {item.entityLabel && (
                          <span
                            onClick={() => {
                              if (item.entityType === 'Lead' && item.entityId) {
                                onSelectLead?.(item.entityId);
                              } else if (item.entityType === 'Deal' && item.entityId) {
                                onSelectDeal?.(item.entityId);
                              }
                            }}
                            style={{
                              fontWeight: 700,
                              fontSize: 12,
                              color: 'var(--crm-brand)',
                              cursor: item.entityId && (item.entityType === 'Lead' || item.entityType === 'Deal') ? 'pointer' : 'default',
                            }}
                          >
                            {item.entityLabel}
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
                        {new Date(item.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {item.description && (
                      <div style={{ fontSize: 12.5, color: 'var(--crm-text-secondary)' }}>
                        {item.description}
                      </div>
                    )}
                    <div style={{ fontSize: 11.5, color: 'var(--crm-text-muted)', display: 'flex', gap: 10 }}>
                      <span>By <strong>{item.actorName}</strong></span>
                      {item.companyName && <span>• {item.companyName}</span>}
                      {item.customerName && <span>({item.customerName})</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="crm-glass-card" style={{ padding: '16px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CalendarDays size={16} color="#10b981" />
                  <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Today's Follow-ups ({todayFollowUps.length})</h3>
                </div>
                <Tag color="green" style={{ margin: 0 }}>Live</Tag>
              </div>
              {todayFollowUps.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>No follow-ups scheduled for today.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {todayFollowUps.slice(0, 5).map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => onSelectLead?.(lead.id)}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 6,
                        background: 'var(--crm-surface-subtle)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 12.5 }}>
                        <span style={{ color: 'var(--crm-brand)' }}>{lead.leadNumber}</span> • {lead.company}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--crm-text-muted)' }}>
                        {lead.customerName} • {lead.phone}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="crm-glass-card" style={{ padding: '16px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} color="#ef4444" />
                  <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Overdue Tasks ({overdueTasks.length})</h3>
                </div>
                <Tag color="red" style={{ margin: 0 }}>Action</Tag>
              </div>
              {overdueTasks.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>All tasks are on schedule.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {overdueTasks.slice(0, 5).map((task) => (
                    <div
                      key={task.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 6,
                        background: 'rgba(239, 68, 68, 0.05)',
                        border: '1px solid rgba(239, 68, 68, 0.18)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 12.5 }}>{task.title}</div>
                        <div style={{ fontSize: 11, color: '#ef4444' }}>
                          {task.company} • Due: {task.dueDate}
                        </div>
                      </div>
                      <Button
                        size="small"
                        type="primary"
                        loading={completingTaskId === task.id}
                        onClick={() => handleCompleteOverdueTask(task.id, task.title)}
                      >
                        Done
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ================================================================ */
        /* SUB-VIEW 1: EXECUTIVE OVERVIEW                                    */
        /* ================================================================ */
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
            }}
          >
            <StatsCard
              title="Total Inbound Leads"
              value={kpis.totalLeads}
              subtitle="All active records"
              icon={Users}
              iconColor="#3b82f6"
              iconBg="rgba(59, 130, 246, 0.12)"
              trend={{ value: 14.2, isPositive: true }}
              onClick={() => onNavigateToLeads?.('all')}
            />

            <StatsCard
              title="New Leads (Uncontacted)"
              value={kpis.newLeads}
              subtitle="Requires first outreach"
              icon={Target}
              iconColor="#06b6d4"
              iconBg="rgba(6, 182, 212, 0.12)"
              trend={{ value: 8.5, isPositive: true }}
              onClick={() => onNavigateToLeads?.('all')}
            />

            <StatsCard
              title="My Active Leads"
              value={kpis.myLeads}
              subtitle={`Assigned to ${currentUser?.name || 'You'}`}
              icon={UserCheck}
              iconColor="var(--crm-brand)"
              iconBg="rgba(99, 102, 241, 0.12)"
              onClick={() => onNavigateToLeads?.('my')}
              isActive
            />

            <StatsCard
              title="Unassigned Leads"
              value={kpis.unassignedLeads}
              subtitle="Waiting for assignment"
              icon={UserX}
              iconColor="#f59e0b"
              iconBg="rgba(245, 158, 11, 0.12)"
              onClick={() => onNavigateToLeads?.('unassigned')}
            />

            <StatsCard
              title="Qualified In Pipeline"
              value={kpis.qualifiedLeads}
              subtitle="In Discussion / Proposal"
              icon={Award}
              iconColor="#8b5cf6"
              iconBg="rgba(139, 92, 246, 0.12)"
              trend={{ value: 18.0, isPositive: true }}
            />

            <StatsCard
              title="Deals Won"
              value={kpis.wonDeals}
              subtitle={`QAR ${kpis.wonPipelineValue?.toLocaleString()}`}
              icon={CheckCircle2}
              iconColor="#10b981"
              iconBg="rgba(16, 185, 129, 0.12)"
              trend={{ value: 22.4, isPositive: true }}
            />

            <StatsCard
              title="Lost / Closed Lost"
              value={kpis.lostLeads}
              subtitle="Disqualified or Budget"
              icon={AlertCircle}
              iconColor="#ef4444"
              iconBg="rgba(239, 68, 68, 0.12)"
            />

            <StatsCard
              title="Lead Conversion Rate"
              value={`${kpis.conversionRate}%`}
              subtitle="Inbound to Client"
              icon={Percent}
              iconColor="#ec4899"
              iconBg="rgba(236, 72, 153, 0.12)"
              trend={{ value: 3.2, isPositive: true }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
              gap: 16,
            }}
          >
            <div className="crm-glass-card" style={{ padding: '18px 20px', minHeight: 330 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                    Monthly Lead Velocity &amp; Revenue Pipeline
                  </h3>
                  <span style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                    Lead volume vs closed won revenue (Last 6 Months)
                  </span>
                </div>
                <Tag color="purple">Total: QAR {kpis.totalPipelineValue?.toLocaleString()}</Tag>
              </div>

              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyPerformance} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <defs>
                      <linearGradient id="leadGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--crm-brand)" stopOpacity={0.6} />
                        <stop offset="95%" stopColor="var(--crm-brand)" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="wonGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.5} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--crm-border-subtle)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--crm-text-muted)" fontSize={12} />
                    <YAxis stroke="var(--crm-text-muted)" fontSize={12} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: 'var(--crm-surface-elevated)',
                        borderColor: 'var(--crm-border)',
                        borderRadius: 8,
                        color: 'var(--crm-text-primary)',
                      }}
                    />
                    <Area type="monotone" dataKey="leads" stroke="var(--crm-brand)" fillOpacity={1} fill="url(#leadGrad)" name="Total Inbound" />
                    <Area type="monotone" dataKey="won" stroke="#10b981" fillOpacity={1} fill="url(#wonGrad)" name="Deals Won" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="crm-glass-card" style={{ padding: '18px 20px', minHeight: 330 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                    Active Leads by Lifecycle Status
                  </h3>
                  <span style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                    Distribution across current sales pipeline stages
                  </span>
                </div>
              </div>

              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={leadsByStatus} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--crm-border-subtle)" vertical={false} />
                    <XAxis dataKey="name" stroke="var(--crm-text-muted)" fontSize={11} interval={0} angle={-15} textAnchor="end" height={36} />
                    <YAxis stroke="var(--crm-text-muted)" fontSize={12} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: 'var(--crm-surface-elevated)',
                        borderColor: 'var(--crm-border)',
                        borderRadius: 8,
                      }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {leadsByStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill || 'var(--crm-brand)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: 16,
            }}
          >
            <div className="crm-glass-card" style={{ padding: '18px 20px', minHeight: 300 }}>
              <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                Acquisition Channels (Leads by Source)
              </h3>
              <span style={{ fontSize: 12, color: 'var(--crm-text-muted)', display: 'block', marginBottom: 12 }}>
                Breakdown of channel contribution
              </span>

              <div style={{ width: '100%', height: 200, display: 'flex', alignItems: 'center' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={leadsBySource}
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {leadsBySource.map((entry, index) => (
                        <Cell key={`source-cell-${index}`} fill={entry.fill || 'var(--crm-brand)'} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                    <Legend layout="vertical" align="right" verticalAlign="middle" iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="crm-glass-card" style={{ padding: '18px 20px', minHeight: 300 }}>
              <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                Lead Conversion Funnel Analytics
              </h3>
              <span style={{ fontSize: 12, color: 'var(--crm-text-muted)', display: 'block', marginBottom: 16 }}>
                Live conversion velocity across pipeline stages
              </span>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {liveFunnelRows.map((f, i) => (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>{f.stage}</span>
                      <span style={{ fontWeight: 700, color: f.color }}>
                        {f.pct}% ({f.count})
                      </span>
                    </div>
                    <div style={{ height: 8, width: '100%', background: 'var(--crm-surface-subtle)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.min(100, f.pct)}%`, background: f.color, borderRadius: 4 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))',
              gap: 16,
            }}
          >
            <div className="crm-glass-card" style={{ padding: '18px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={16} color="var(--crm-brand)" />
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Recent Inbound Leads</h3>
                </div>
                <Button type="link" size="small" onClick={() => onNavigateToLeads?.('all')}>
                  View All <ArrowUpRight size={13} style={{ display: 'inline' }} />
                </Button>
              </div>

              <Table
                columns={recentLeadColumns}
                dataSource={recentLeads}
                rowKey="id"
                pagination={false}
                size="small"
              />
            </div>

            <div className="crm-glass-card" style={{ padding: '18px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CalendarDays size={16} color="#10b981" />
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Today's Follow-ups ({todayFollowUps.length})</h3>
                </div>
                <Tag color="green">Action Required Today</Tag>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {todayFollowUps.slice(0, 3).map((lead) => (
                  <div
                    key={lead.id}
                    className="crm-glass-card"
                    style={{
                      padding: '12px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      cursor: 'pointer',
                    }}
                    onClick={() => onSelectLead?.(lead.id)}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 700, color: 'var(--crm-brand)', fontSize: 12 }}>{lead.leadNumber}</span>
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{lead.company}</span>
                        <StatusBadge status={lead.leadStatus} size="small" />
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--crm-text-secondary)', marginTop: 2 }}>
                        Contact: {lead.customerName} ({lead.phone})
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', marginTop: 2 }}>
                        Product: {lead.productService}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <Tooltip title="Call Lead">
                        <Button
                          type="primary"
                          size="small"
                          icon={<Phone size={13} />}
                          onClick={(e) => {
                            e.stopPropagation();
                            message.info(`Initiating call with ${lead.customerName}...`);
                          }}
                        />
                      </Tooltip>
                      <Tooltip title="Send WhatsApp">
                        <Button
                          size="small"
                          style={{ color: '#22c55e', borderColor: '#22c55e' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            window.open(`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`, '_blank');
                          }}
                        >
                          WA
                        </Button>
                      </Tooltip>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))',
              gap: 16,
            }}
          >
            <div className="crm-glass-card" style={{ padding: '18px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Calendar size={16} color="var(--crm-brand)" />
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Upcoming Meetings &amp; Demos</h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {upcomingActivities.map((act) => (
                  <div
                    key={act.id}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 'var(--crm-radius)',
                      background: 'var(--crm-surface-subtle)',
                      border: '1px solid var(--crm-border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--crm-text-primary)' }}>
                        {act.title}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--crm-text-secondary)', marginTop: 2 }}>
                        {act.leadName} • {act.participant}
                      </div>
                    </div>
                    <Tag color="blue" style={{ fontSize: 11, margin: 0 }}>
                      {act.time}
                    </Tag>
                  </div>
                ))}
              </div>
            </div>

            <div className="crm-glass-card" style={{ padding: '18px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} color="#ef4444" />
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Overdue Tasks ({overdueTasks.length})</h3>
                </div>
                <Tag color="red">Immediate Attention</Tag>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {overdueTasks.map((task) => (
                  <div
                    key={task.id}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 'var(--crm-radius)',
                      background: 'rgba(239, 68, 68, 0.05)',
                      border: '1px solid rgba(239, 68, 68, 0.2)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--crm-text-primary)' }}>
                        {task.title}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--crm-text-secondary)', marginTop: 2 }}>
                        {task.company} ({task.leadName}) • Assigned: {task.assignedTo}
                      </div>
                      <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 600, marginTop: 2 }}>
                        Due: {task.dueDate}
                      </div>
                    </div>

                    <Button
                      size="small"
                      type="primary"
                      loading={completingTaskId === task.id}
                      onClick={() => handleCompleteOverdueTask(task.id, task.title)}
                    >
                      Complete
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
