import { apiClient } from './apiClient';
import { DashboardKPIs, ChartDataPoint, Lead } from '../types/crm';
import { normalizeLead } from './leadService';

export type DashboardSubView = 'overview' | 'sales_kpis' | 'activity_stream';

export interface RealtimeFeedItem {
  id: string;
  source: 'activity' | 'audit';
  category: string;
  entityType: string;
  entityId?: string;
  entityLabel?: string;
  companyName?: string;
  customerName?: string;
  title: string;
  description: string;
  actorName: string;
  timestamp: string;
}

export interface DashboardData {
  kpis: DashboardKPIs;
  leadsByStatus: ChartDataPoint[];
  leadsBySource: ChartDataPoint[];
  monthlyPerformance: Array<{ month: string; leads: number; target: number; won: number }>;
  recentLeads: Lead[];
  todayFollowUps: Lead[];
  overdueTasks: Array<{
    id: string;
    title: string;
    leadName: string;
    company: string;
    dueDate: string;
    priority: string;
    assignedTo: string;
  }>;
  upcomingActivities: Array<{
    id: string;
    type: 'call' | 'meeting' | 'email';
    title: string;
    leadName: string;
    time: string;
    participant: string;
  }>;
  realtimeFeed: RealtimeFeedItem[];
}

const DEFAULT_KPIS: DashboardKPIs = {
  totalLeads: 0,
  newLeads: 0,
  myLeads: 0,
  unassignedLeads: 0,
  qualifiedLeads: 0,
  wonDeals: 0,
  lostLeads: 0,
  conversionRate: 0,
  totalPipelineValue: 0,
  wonPipelineValue: 0,
};

export type AnalyticsSubView = 'lead_conversion' | 'revenue_forecast' | 'sales_rep_ranking';

export interface AnalyticsReportData {
  leadVelocity: {
    summary: {
      totalLeads: number;
      openLeads: number;
      convertedLeads: number;
      lostLeads: number;
      conversionRate: number;
      totalExpectedValue: number;
      avgExpectedValue: number;
    };
    monthlyTrend: Array<{ month: string; leads: number; target: number; won: number }>;
    bySource: Array<{
      source: string;
      total: number;
      won: number;
      open: number;
      totalValue: number;
      conversionRate: number;
    }>;
    byStatus: ChartDataPoint[];
    byStage: ChartDataPoint[];
  };
  revenueForecast: {
    summary: {
      openPipelineAmount: number;
      weightedForecastAmount: number;
      closedWonAmount: number;
      closedLostAmount: number;
      acceptedQuotesAmount: number;
      acceptedQuotesCount: number;
      openDealsCount: number;
      wonDealsCount: number;
      winRate: number;
    };
    byStage: Array<{
      stage: string;
      count: number;
      amount: number;
      weightedAmount: number;
      color: string;
    }>;
    monthlyForecast: Array<{
      month: string;
      closedWon: number;
      weightedOpen: number;
      totalPipeline: number;
    }>;
    upcomingDeals: Array<{
      id: string;
      dealNumber: string;
      title: string;
      companyName: string;
      stage: string;
      probability: number;
      amount: number;
      weightedAmount: number;
      expectedCloseDate: string;
      ownerName: string;
    }>;
  };
  teamLeaderboard: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    team: string;
    assignedLeads: number;
    wonLeads: number;
    openDeals: number;
    wonDeals: number;
    closedWonRevenue: number;
    weightedPipeline: number;
    acceptedQuotes: number;
    acceptedQuotesValue: number;
    winRate: number;
  }>;
}

export const dashboardService = {
  /**
   * Fetches real live aggregation metrics from backend MongoDB /api/v1/dashboard/analytics
   */
  getAnalyticsReports: async (dateRange?: string): Promise<AnalyticsReportData> => {
    let rangeParam = dateRange;
    if (dateRange === '7d') rangeParam = 'week';
    if (dateRange === '30d') rangeParam = 'month';
    if (dateRange === 'ytd' || dateRange === 'year') rangeParam = 'year';
    if (dateRange === 'all') rangeParam = undefined;

    const response = await apiClient.get('/dashboard/analytics', {
      params: rangeParam ? { range: rangeParam } : {},
    });

    return response.data.data;
  },

  /**
   * Fetches real live aggregation metrics from backend MongoDB /api/v1/dashboard/overview
   */
  getDashboardData: async (dateRange?: string): Promise<DashboardData> => {
    let rangeParam = dateRange;
    if (dateRange === '7d') rangeParam = 'week';
    if (dateRange === '30d') rangeParam = 'month';
    if (dateRange === '90d' || dateRange === 'quarter') rangeParam = 'year';
    if (dateRange === '1y' || dateRange === 'year') rangeParam = 'year';

    const response = await apiClient.get('/dashboard/overview', {
      params: { range: rangeParam },
    });

    const data = response.data.data;

    return {
      kpis: data.kpis || DEFAULT_KPIS,
      leadsByStatus: (data.leadsByStatus || []).map((s: any) => ({
        name: s.name,
        value: s.value,
        percentage: s.percentage || 0,
        color: s.color || '#1890ff',
      })),
      leadsBySource: (data.leadsBySource || []).map((s: any) => ({
        name: s.name,
        value: s.value,
        percentage: s.percentage || 0,
        color: s.color || '#52c41a',
      })),
      monthlyPerformance: data.monthlyPerformance || [],
      recentLeads: (data.recentLeads || []).map(normalizeLead),
      todayFollowUps: (data.todayFollowUps || []).map(normalizeLead),
      overdueTasks: data.overdueTasks || [],
      upcomingActivities: data.upcomingActivities || [],
      realtimeFeed: data.realtimeFeed || [],
    };
  },
};
