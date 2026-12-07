import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Award,
  Download,
  RefreshCw,
  Target,
  DollarSign,
  Percent,
  CheckCircle2,
  Briefcase,
  FileText,
  Users,
  Plus,
} from 'lucide-react';
import {
  Button,
  Col,
  Empty,
  Form,
  Modal,
  Progress,
  Row,
  Segmented,
  Select,
  Table,
  Tag,
  message,
} from 'antd';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '../../components/common/PageHeader';
import { StatsCard } from '../../components/common/StatsCard';
import { LoadingState } from '../../components/common/LoadingState';
import {
  AnalyticsReportData,
  AnalyticsSubView,
  dashboardService,
} from '../../services/dashboardService';

interface AnalyticsPageProps {
  activeView?: AnalyticsSubView;
  onViewChange?: (view: AnalyticsSubView) => void;
  newReportTrigger?: number;
  onSelectDeal?: (dealId: string) => void;
}

const VIEW_META: Record<
  AnalyticsSubView,
  { title: string; subtitle: string; breadcrumb: string; icon: typeof BarChart3 }
> = {
  lead_conversion: {
    title: 'Lead Velocity & Conversion Analytics',
    subtitle: 'Track inbound lead velocity, source ROI, stage progression, and conversion efficiency.',
    breadcrumb: 'Lead Velocity',
    icon: TrendingUp,
  },
  revenue_forecast: {
    title: 'Revenue Forecast & Pipeline Valuation',
    subtitle: 'Weighted deal probability forecasting, closed-won revenue, and upcoming closing commitments.',
    breadcrumb: 'Revenue Forecast',
    icon: BarChart3,
  },
  sales_rep_ranking: {
    title: 'Sales Team Performance Leaderboard',
    subtitle: 'Rank account representatives by closed-won QAR revenue, weighted pipeline, and win rate.',
    breadcrumb: 'Team Leaderboard',
    icon: Award,
  },
};

const DATE_RANGE_OPTIONS = [
  { label: 'All Time (Full History)', value: 'all' },
  { label: 'Today', value: 'today' },
  { label: 'Last 7 Days', value: '7d' },
  { label: 'This Month (30d)', value: '30d' },
  { label: 'Year to Date', value: 'ytd' },
];

const formatQar = (val: number) =>
  `QAR ${Math.round(val || 0).toLocaleString('en-US')}`;

const csvEscape = (value: unknown): string => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  activeView = 'lead_conversion',
  onViewChange,
  newReportTrigger = 0,
  onSelectDeal,
}) => {
  const [currentView, setCurrentView] = useState<AnalyticsSubView>(activeView);
  const [dateRange, setDateRange] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [data, setData] = useState<AnalyticsReportData | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportForm] = Form.useForm();

  useEffect(() => {
    setCurrentView(activeView);
  }, [activeView]);

  useEffect(() => {
    if (newReportTrigger > 0) {
      reportForm.setFieldsValue({
        reportType: currentView,
        period: dateRange,
        action: 'view',
      });
      setReportModalOpen(true);
    }
  }, [newReportTrigger]);

  const fetchAnalytics = async (range = dateRange, isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const result = await dashboardService.getAnalyticsReports(range);
      setData(result);
      if (isManualRefresh) {
        message.success('Analytics reports refreshed from live MongoDB');
      }
    } catch {
      message.error('Failed to load analytics & reports');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(dateRange);
  }, [dateRange]);

  const handleViewSwitch = (view: AnalyticsSubView) => {
    setCurrentView(view);
    onViewChange?.(view);
  };

  const handleExportCsv = (targetView: AnalyticsSubView = currentView, sourceData = data) => {
    if (!sourceData) {
      message.warning('Report data is not loaded yet');
      return;
    }

    let headers: string[] = [];
    let rows: Array<Array<string | number>> = [];
    let filename = `welcome-crm-${targetView}.csv`;

    if (targetView === 'lead_conversion') {
      headers = ['Lead Source', 'Total Leads', 'Open Leads', 'Won Leads', 'Conversion Rate (%)', 'Expected Value (QAR)'];
      rows = sourceData.leadVelocity.bySource.map((r) => [
        r.source,
        r.total,
        r.open,
        r.won,
        r.conversionRate,
        r.totalValue,
      ]);
      filename = 'welcome-crm-lead-velocity-report.csv';
    } else if (targetView === 'revenue_forecast') {
      headers = ['Deal #', 'Title', 'Company', 'Stage', 'Probability (%)', 'Amount (QAR)', 'Weighted Forecast (QAR)', 'Expected Close', 'Owner'];
      rows = sourceData.revenueForecast.upcomingDeals.map((d) => [
        d.dealNumber,
        d.title,
        d.companyName,
        d.stage,
        d.probability,
        d.amount,
        d.weightedAmount,
        d.expectedCloseDate,
        d.ownerName,
      ]);
      filename = 'welcome-crm-revenue-forecast-report.csv';
    } else {
      headers = ['Rank', 'Representative', 'Role', 'Team', 'Assigned Leads', 'Won Leads', 'Open Deals', 'Won Deals', 'Closed Won Revenue (QAR)', 'Weighted Pipeline (QAR)', 'Accepted Quotes', 'Win Rate (%)'];
      rows = sourceData.teamLeaderboard.map((rep, idx) => [
        idx + 1,
        rep.name,
        rep.role,
        rep.team,
        rep.assignedLeads,
        rep.wonLeads,
        rep.openDeals,
        rep.wonDeals,
        rep.closedWonRevenue,
        rep.weightedPipeline,
        rep.acceptedQuotes,
        rep.winRate,
      ]);
      filename = 'welcome-crm-team-leaderboard-report.csv';
    }

    const csvContent = [
      headers.map(csvEscape).join(','),
      ...rows.map((row) => row.map(csvEscape).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    message.success(`Exported ${filename}`);
  };

  const handleRunCustomReport = async () => {
    const values = await reportForm.validateFields();
    const targetType = values.reportType as AnalyticsSubView;
    const targetPeriod = values.period as string;
    const action = values.action as 'view' | 'csv';

    handleViewSwitch(targetType);
    if (targetPeriod !== dateRange) {
      setDateRange(targetPeriod);
      const fresh = await dashboardService.getAnalyticsReports(targetPeriod);
      setData(fresh);
      if (action === 'csv') handleExportCsv(targetType, fresh);
    } else if (action === 'csv') {
      handleExportCsv(targetType, data);
    }
    setReportModalOpen(false);
    message.success(`Generated ${VIEW_META[targetType].breadcrumb} report`);
  };

  const meta = VIEW_META[currentView] || VIEW_META.lead_conversion;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <PageHeader
        title={meta.title}
        subtitle={meta.subtitle}
        icon={meta.icon}
        badge={<Tag color="geekblue">Live MongoDB Analytics</Tag>}
        breadcrumbs={[
          { label: 'WELCOME CRM' },
          { label: 'Analytics & Reports' },
          { label: meta.breadcrumb },
        ]}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Select
              value={dateRange}
              onChange={setDateRange}
              options={DATE_RANGE_OPTIONS}
              style={{ width: 190 }}
            />
            <Button
              icon={<RefreshCw size={14} />}
              loading={refreshing}
              onClick={() => fetchAnalytics(dateRange, true)}
            >
              Refresh
            </Button>
            <Button icon={<Download size={14} />} onClick={() => handleExportCsv()}>
              Export CSV
            </Button>
            <Button
              type="primary"
              icon={<Plus size={14} />}
              onClick={() => {
                reportForm.setFieldsValue({
                  reportType: currentView,
                  period: dateRange,
                  action: 'view',
                });
                setReportModalOpen(true);
              }}
              style={{ fontWeight: 600 }}
            >
              New Report
            </Button>
          </div>
        }
      />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <Segmented
          value={currentView}
          onChange={(val) => handleViewSwitch(val as AnalyticsSubView)}
          options={[
            { value: 'lead_conversion', label: 'Lead Velocity' },
            { value: 'revenue_forecast', label: 'Revenue Forecast' },
            { value: 'sales_rep_ranking', label: 'Team Leaderboard' },
          ]}
        />
      </div>

      {loading || !data ? (
        <LoadingState tip="Aggregating live CRM pipeline analytics..." minHeight={360} />
      ) : currentView === 'lead_conversion' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Total Leads Analyzed"
                value={data.leadVelocity.summary.totalLeads}
                subtitle={`${data.leadVelocity.summary.openLeads} open in active funnel`}
                icon={Target}
                iconColor="#4f46e5"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Converted / Won Leads"
                value={data.leadVelocity.summary.convertedLeads}
                subtitle={`${data.leadVelocity.summary.lostLeads} closed lost`}
                icon={CheckCircle2}
                iconColor="#10b981"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Conversion Rate"
                value={`${data.leadVelocity.summary.conversionRate}%`}
                subtitle="Won leads / total acquired"
                icon={Percent}
                iconColor="#f59e0b"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Avg Expected Deal Size"
                value={formatQar(data.leadVelocity.summary.avgExpectedValue)}
                subtitle={`Total: ${formatQar(data.leadVelocity.summary.totalExpectedValue)}`}
                icon={DollarSign}
                iconColor="#0ea5e9"
              />
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={14}>
              <div className="crm-glass-card" style={{ padding: 20 }}>
                <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                  Monthly Lead Acquisition & Conversion Velocity
                </h3>
                <p style={{ margin: '0 0 16px 0', fontSize: 12, color: 'var(--crm-text-muted)' }}>
                  Comparison of monthly inbound leads vs. converted deals and target trajectory
                </p>
                <div style={{ width: '100%', height: 280 }}>
                  <ResponsiveContainer>
                    <AreaChart data={data.leadVelocity.monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <RechartsTooltip />
                      <Legend />
                      <Area type="monotone" dataKey="leads" name="Acquired Leads" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.2} />
                      <Area type="monotone" dataKey="won" name="Converted (Won)" stroke="#10b981" fill="#10b981" fillOpacity={0.25} />
                      <Area type="monotone" dataKey="target" name="Target" stroke="#94a3b8" fill="none" strokeDasharray="4 4" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Col>

            <Col xs={24} lg={10}>
              <div className="crm-glass-card" style={{ padding: 20 }}>
                <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                  Lead Volume by Channel Source
                </h3>
                <p style={{ margin: '0 0 16px 0', fontSize: 12, color: 'var(--crm-text-muted)' }}>
                  Distribution of inbound channels and conversion performance
                </p>
                <div style={{ width: '100%', height: 280 }}>
                  {data.leadVelocity.bySource.length === 0 ? (
                    <Empty description="No lead source records for selected range" />
                  ) : (
                    <ResponsiveContainer>
                      <BarChart data={data.leadVelocity.bySource}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                        <XAxis dataKey="source" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <RechartsTooltip />
                        <Legend />
                        <Bar dataKey="total" name="Total Leads" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="won" name="Won" fill="#10b981" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </Col>
          </Row>

          <div className="crm-glass-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
              Channel Attribution & ROI Breakdown
            </h3>
            <Table
              rowKey="source"
              pagination={false}
              dataSource={data.leadVelocity.bySource}
              columns={[
                { title: 'Channel Source', dataIndex: 'source', key: 'source', render: (v: string) => <strong>{v}</strong> },
                { title: 'Total Leads', dataIndex: 'total', key: 'total', align: 'right' as const },
                { title: 'Open Pipeline', dataIndex: 'open', key: 'open', align: 'right' as const },
                {
                  title: 'Converted (Won)',
                  dataIndex: 'won',
                  key: 'won',
                  align: 'right' as const,
                  render: (v: number) => <Tag color="green">{v}</Tag>,
                },
                {
                  title: 'Conversion Rate',
                  dataIndex: 'conversionRate',
                  key: 'conversionRate',
                  render: (rate: number) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 140 }}>
                      <Progress percent={rate} size="small" style={{ flex: 1, margin: 0 }} />
                    </div>
                  ),
                },
                {
                  title: 'Pipeline Valuation',
                  dataIndex: 'totalValue',
                  key: 'totalValue',
                  align: 'right' as const,
                  render: (v: number) => <strong>{formatQar(v)}</strong>,
                },
              ]}
            />
          </div>
        </div>
      ) : currentView === 'revenue_forecast' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Open Deal Pipeline"
                value={formatQar(data.revenueForecast.summary.openPipelineAmount)}
                subtitle={`${data.revenueForecast.summary.openDealsCount} active opportunities`}
                icon={Briefcase}
                iconColor="#4f46e5"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Weighted Forecast"
                value={formatQar(data.revenueForecast.summary.weightedForecastAmount)}
                subtitle="Probability-adjusted pipeline"
                icon={TrendingUp}
                iconColor="#0ea5e9"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Closed Won Revenue"
                value={formatQar(data.revenueForecast.summary.closedWonAmount)}
                subtitle={`${data.revenueForecast.summary.wonDealsCount} won · ${data.revenueForecast.summary.winRate}% win rate`}
                icon={CheckCircle2}
                iconColor="#10b981"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Accepted Proposals"
                value={formatQar(data.revenueForecast.summary.acceptedQuotesAmount)}
                subtitle={`${data.revenueForecast.summary.acceptedQuotesCount} accepted commercial quotes`}
                icon={FileText}
                iconColor="#8b5cf6"
              />
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={14}>
              <div className="crm-glass-card" style={{ padding: 20 }}>
                <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                  Pipeline Value vs. Weighted Forecast by Stage (QAR)
                </h3>
                <p style={{ margin: '0 0 16px 0', fontSize: 12, color: 'var(--crm-text-muted)' }}>
                  Full deal exposure compared against stage-probability weighted revenue
                </p>
                <div style={{ width: '100%', height: 290 }}>
                  <ResponsiveContainer>
                    <BarChart data={data.revenueForecast.byStage}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <RechartsTooltip formatter={(v: any) => formatQar(Number(v))} />
                      <Legend />
                      <Bar dataKey="amount" name="Gross Amount (QAR)" fill="#6366f1" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="weightedAmount" name="Weighted Forecast (QAR)" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Col>

            <Col xs={24} lg={10}>
              <div className="crm-glass-card" style={{ padding: 20 }}>
                <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                  Monthly Revenue Horizon (QAR)
                </h3>
                <p style={{ margin: '0 0 16px 0', fontSize: 12, color: 'var(--crm-text-muted)' }}>
                  Closed-won bookings vs. weighted open deal close schedule
                </p>
                <div style={{ width: '100%', height: 290 }}>
                  {data.revenueForecast.monthlyForecast.length === 0 ? (
                    <Empty description="No deal close timeline data yet" />
                  ) : (
                    <ResponsiveContainer>
                      <BarChart data={data.revenueForecast.monthlyForecast}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <RechartsTooltip formatter={(v: any) => formatQar(Number(v))} />
                        <Legend />
                        <Bar dataKey="closedWon" name="Closed Won" fill="#10b981" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="weightedOpen" name="Weighted Open" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </Col>
          </Row>

          <div className="crm-glass-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
              Upcoming Expected Deal Closings
            </h3>
            <Table
              rowKey="id"
              pagination={{ pageSize: 8 }}
              dataSource={data.revenueForecast.upcomingDeals}
              locale={{ emptyText: 'No open opportunities scheduled in this date range' }}
              columns={[
                {
                  title: 'Deal #',
                  dataIndex: 'dealNumber',
                  key: 'dealNumber',
                  render: (num: string, rec: any) =>
                    onSelectDeal ? (
                      <a onClick={() => onSelectDeal(rec.id)} style={{ fontWeight: 700 }}>
                        {num}
                      </a>
                    ) : (
                      <strong>{num}</strong>
                    ),
                },
                { title: 'Opportunity', dataIndex: 'title', key: 'title' },
                { title: 'Account', dataIndex: 'companyName', key: 'companyName' },
                { title: 'Stage', dataIndex: 'stage', key: 'stage', render: (s: string) => <Tag color="blue">{s}</Tag> },
                {
                  title: 'Win Prob.',
                  dataIndex: 'probability',
                  key: 'probability',
                  align: 'right' as const,
                  render: (p: number) => `${p}%`,
                },
                {
                  title: 'Deal Amount',
                  dataIndex: 'amount',
                  key: 'amount',
                  align: 'right' as const,
                  render: (a: number) => formatQar(a),
                },
                {
                  title: 'Weighted Value',
                  dataIndex: 'weightedAmount',
                  key: 'weightedAmount',
                  align: 'right' as const,
                  render: (w: number) => <strong style={{ color: '#10b981' }}>{formatQar(w)}</strong>,
                },
                { title: 'Expected Close', dataIndex: 'expectedCloseDate', key: 'expectedCloseDate' },
                { title: 'Owner', dataIndex: 'ownerName', key: 'ownerName' },
              ]}
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Active Team Members"
                value={data.teamLeaderboard.length}
                subtitle="Ranked representatives & managers"
                icon={Users}
                iconColor="#4f46e5"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Top Revenue Leader"
                value={data.teamLeaderboard[0]?.name || 'N/A'}
                subtitle={
                  data.teamLeaderboard[0]
                    ? formatQar(data.teamLeaderboard[0].closedWonRevenue)
                    : 'No revenue yet'
                }
                icon={Award}
                iconColor="#f59e0b"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Team Closed Revenue"
                value={formatQar(
                  data.teamLeaderboard.reduce((sum, r) => sum + r.closedWonRevenue, 0)
                )}
                subtitle="Across active representatives"
                icon={DollarSign}
                iconColor="#10b981"
              />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatsCard
                title="Team Weighted Pipeline"
                value={formatQar(
                  data.teamLeaderboard.reduce((sum, r) => sum + r.weightedPipeline, 0)
                )}
                subtitle="Expected active deal value"
                icon={TrendingUp}
                iconColor="#0ea5e9"
              />
            </Col>
          </Row>

          <div className="crm-glass-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
              Revenue & Pipeline Comparison by Representative (QAR)
            </h3>
            <p style={{ margin: '0 0 16px 0', fontSize: 12, color: 'var(--crm-text-muted)' }}>
              Closed-won bookings compared against open weighted pipeline per representative
            </p>
            <div style={{ width: '100%', height: 280 }}>
              {data.teamLeaderboard.length === 0 ? (
                <Empty description="No representative performance records found" />
              ) : (
                <ResponsiveContainer>
                  <BarChart data={data.teamLeaderboard}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <RechartsTooltip formatter={(v: any) => formatQar(Number(v))} />
                    <Legend />
                    <Bar dataKey="closedWonRevenue" name="Closed Won Revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="weightedPipeline" name="Weighted Pipeline" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="crm-glass-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: 15, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
              Representative Performance Ranking
            </h3>
            <Table
              rowKey="id"
              pagination={false}
              dataSource={data.teamLeaderboard}
              columns={[
                {
                  title: 'Rank',
                  key: 'rank',
                  width: 72,
                  render: (_: any, __: any, index: number) => (
                    <Tag color={index === 0 ? 'gold' : index === 1 ? 'blue' : index === 2 ? 'cyan' : 'default'}>
                      #{index + 1}
                    </Tag>
                  ),
                },
                {
                  title: 'Representative',
                  dataIndex: 'name',
                  key: 'name',
                  render: (name: string, rec: any) => (
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>{name}</div>
                      <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
                        {rec.role} · {rec.team}
                      </div>
                    </div>
                  ),
                },
                { title: 'Assigned Leads', dataIndex: 'assignedLeads', key: 'assignedLeads', align: 'right' as const },
                { title: 'Open Deals', dataIndex: 'openDeals', key: 'openDeals', align: 'right' as const },
                {
                  title: 'Won Deals',
                  dataIndex: 'wonDeals',
                  key: 'wonDeals',
                  align: 'right' as const,
                  render: (v: number) => <Tag color="green">{v}</Tag>,
                },
                {
                  title: 'Closed Won Revenue',
                  dataIndex: 'closedWonRevenue',
                  key: 'closedWonRevenue',
                  align: 'right' as const,
                  render: (v: number) => <strong style={{ color: '#10b981' }}>{formatQar(v)}</strong>,
                },
                {
                  title: 'Weighted Pipeline',
                  dataIndex: 'weightedPipeline',
                  key: 'weightedPipeline',
                  align: 'right' as const,
                  render: (v: number) => formatQar(v),
                },
                { title: 'Accepted Quotes', dataIndex: 'acceptedQuotes', key: 'acceptedQuotes', align: 'right' as const },
                {
                  title: 'Win Rate',
                  dataIndex: 'winRate',
                  key: 'winRate',
                  render: (rate: number) => (
                    <div style={{ minWidth: 110 }}>
                      <Progress percent={rate} size="small" style={{ margin: 0 }} />
                    </div>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      <Modal
        title="Create / Export Custom CRM Report"
        open={reportModalOpen}
        onCancel={() => setReportModalOpen(false)}
        onOk={handleRunCustomReport}
        okText="Generate Report"
      >
        <Form form={reportForm} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item name="reportType" label="Report View" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'lead_conversion', label: 'Lead Velocity & Channel Conversion' },
                { value: 'revenue_forecast', label: 'Revenue Forecast & Weighted Pipeline' },
                { value: 'sales_rep_ranking', label: 'Team Leaderboard & Quota Ranking' },
              ]}
            />
          </Form.Item>
          <Form.Item name="period" label="Reporting Period" rules={[{ required: true }]}>
            <Select options={DATE_RANGE_OPTIONS} />
          </Form.Item>
          <Form.Item name="action" label="Output Action" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'view', label: 'Render Interactive Analytics View' },
                { value: 'csv', label: 'Render View & Download CSV Report' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
