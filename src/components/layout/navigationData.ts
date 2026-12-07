import {
  Users,
  Target,
  Briefcase,
  CheckSquare,
  FileText,
  LifeBuoy,
  BarChart3,
  Settings,
  LayoutDashboard,
  Bell,
  LucideIcon,
} from 'lucide-react';

export interface SubViewItem {
  id: string;
  label: string;
  count?: number;
}

export interface NavModule {
  id: string;
  label: string;
  shortName: string;
  icon: LucideIcon;
  subViews: SubViewItem[];
}

export const CRM_NAV_MODULES: NavModule[] = [
  {
    id: 'dashboard',
    label: 'Command Center',
    shortName: 'Home',
    icon: LayoutDashboard,
    subViews: [
      { id: 'overview', label: 'Executive Overview' },
      { id: 'sales_kpis', label: 'Sales Performance' },
      { id: 'activity_stream', label: 'Realtime Feed' },
    ],
  },
  {
    id: 'leads',
    label: 'Lead Management',
    shortName: 'Leads',
    icon: Target,
    subViews: [
      { id: 'all_leads', label: 'All Leads' },
      { id: 'my_leads', label: 'My Open Leads' },
      { id: 'hot_leads', label: 'Hot / Ready to Buy' },
      { id: 'unassigned', label: 'Unassigned Queue' },
      { id: 'converted_month', label: 'Converted this Month' },
    ],
  },
  {
    id: 'customers',
    label: 'Customer Accounts',
    shortName: 'Accounts',
    icon: Users,
    subViews: [
      { id: 'active_customers', label: 'Company Accounts' },
      { id: 'all_contacts', label: 'Stakeholder Contacts' },
    ],
  },
  {
    id: 'deals',
    label: 'Deals & Pipeline',
    shortName: 'Deals',
    icon: Briefcase,
    subViews: [
      { id: 'pipeline_board', label: 'Sales Pipeline Kanban' },
      { id: 'all_deals', label: 'All Opportunities' },
      { id: 'won_deals', label: 'Closed Won Deals' },
      { id: 'closing_this_month', label: 'Closing This Month' },
    ],
  },
  {
    id: 'tasks',
    label: 'Tasks & Follow-ups',
    shortName: 'Tasks',
    icon: CheckSquare,
    subViews: [
      { id: 'today_tasks', label: 'Today\'s Agenda' },
      { id: 'overdue_tasks', label: 'Overdue Follow-ups' },
      { id: 'call_queue', label: 'Scheduled Calls' },
    ],
  },
  {
    id: 'quotes',
    label: 'Quotes & Proposals',
    shortName: 'Quotes',
    icon: FileText,
    subViews: [
      { id: 'all_quotes', label: 'All Quotations' },
      { id: 'pending_approval', label: 'Pending Approval' },
      { id: 'approved_quotes', label: 'Approved Proposals' },
      { id: 'sent_quotes', label: 'Sent to Clients' },
      { id: 'accepted_quotes', label: 'Accepted Proposals' },
    ],
  },
  {
    id: 'tickets',
    label: 'Help Desk / Tickets',
    shortName: 'Desk',
    icon: LifeBuoy,
    subViews: [
      { id: 'open_tickets', label: 'Open Support Tickets' },
      { id: 'escalated', label: 'High Priority / SLA' },
      { id: 'resolved', label: 'Resolved Tickets' },
    ],
  },
  {
    id: 'analytics',
    label: 'Analytics & Reports',
    shortName: 'Reports',
    icon: BarChart3,
    subViews: [
      { id: 'lead_conversion', label: 'Lead Velocity' },
      { id: 'revenue_forecast', label: 'Revenue Forecast' },
      { id: 'sales_rep_ranking', label: 'Team Leaderboard' },
    ],
  },
  {
    id: 'notifications',
    label: 'Notifications & Alerts',
    shortName: 'Alerts',
    icon: Bell,
    subViews: [
      { id: 'all_notifications', label: 'Notification Center' },
      { id: 'unread_notifications', label: 'Unread Alerts' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings & Admin',
    shortName: 'Settings',
    icon: Settings,
    subViews: [
      { id: 'email_settings', label: 'Email Gateway (SMTP / SES)' },
      { id: 'email_templates', label: 'Email Templates' },
      { id: 'general_settings', label: 'Company Profile' },
      { id: 'theme_settings', label: 'Appearance & Theme' },
      { id: 'rbac_roles', label: 'Roles & Permissions' },
    ],
  },
];
