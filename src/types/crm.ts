export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'In Discussion'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export type PipelineStage =
  | 'Prospecting'
  | 'Qualification'
  | 'Needs Analysis'
  | 'Proposal/Quote'
  | 'Negotiation/Review'
  | 'Closed Won'
  | 'Closed Lost';

export type Priority = 'High' | 'Medium' | 'Low';

export type LeadSource =
  | 'Website Inbound'
  | 'Referral'
  | 'WhatsApp Business'
  | 'Exhibition / Event'
  | 'Cold Outreach'
  | 'Partner'
  | 'Google Search';

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  role: string;
  team: string;
  activeLeadsCount: number;
}

export interface Team {
  id: string;
  name: string;
  lead: string;
  membersCount: number;
}

export type ActivityType =
  | 'call'
  | 'email'
  | 'meeting'
  | 'note'
  | 'follow_up'
  | 'status_change';

export interface ActivityItem {
  id: string;
  leadId: string;
  type: ActivityType;
  title: string;
  description: string;
  author: string;
  authorRole?: string;
  timestamp: string;
  metadata?: {
    duration?: string;
    outcome?: string;
    stageFrom?: string;
    stageTo?: string;
    dueDate?: string;
    meetingLocation?: string;
  };
}

export interface AssignmentHistoryItem {
  id: string;
  leadId: string;
  assignedBy: string;
  assignedTo: string;
  team: string;
  timestamp: string;
  note?: string;
}

export interface Lead {
  id: string;
  leadNumber: string; // e.g. "LEAD-00142"
  firstName: string;
  lastName: string;
  customerName: string; // Combined full name
  email: string;
  phone: string;
  company: string;
  leadSource: LeadSource;
  leadStatus: LeadStatus;
  pipelineStage: PipelineStage;
  priority: Priority;
  requirement: string;
  productService: string;
  expectedValue: number;
  currency: string;
  assignedEmployeeId: string | null;
  assignedEmployeeName: string;
  team: string;
  createdDate: string;
  nextFollowUpDate: string;
  description?: string;
  lastContactedDate?: string;
  countryCode?: string;
  city?: string;
}

export type LeadViewType =
  | 'all'
  | 'my'
  | 'my_open'
  | 'hot'
  | 'unassigned'
  | 'converted_month';

export interface LeadViewCounts {
  all_leads: number;
  my_leads: number;
  hot_leads: number;
  unassigned: number;
  converted_month: number;
}

export interface LeadFilterParams {
  search?: string;
  status?: LeadStatus[];
  source?: LeadSource[];
  priority?: Priority[];
  employeeId?: string;
  dateRange?: [string, string] | null;
  viewType?: LeadViewType;
}

export interface DashboardKPIs {
  totalLeads: number;
  newLeads: number;
  myLeads: number;
  unassignedLeads: number;
  qualifiedLeads: number;
  wonDeals: number;
  lostLeads: number;
  conversionRate: number; // percentage
  totalPipelineValue: number;
  wonPipelineValue: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  secondaryValue?: number;
  fill?: string;
}

export type CompanyTier = 'Enterprise' | 'Mid-Market' | 'SMB';

export interface Company {
  id: string;
  companyNumber: string; // e.g. "ACC-00001"
  name: string;
  industry?: string;
  crNumber?: string;
  tier?: CompanyTier;
  phone?: string;
  email?: string;
  website?: string;
  city: string;
  country: string;
  address?: string;
  accountManagerId?: string | null;
  accountManagerName?: string;
  teamId?: string | null;
  teamName?: string;
  description?: string;
  originLeadId?: string;
  originLeadNumber?: string;
  createdAt: string;
}

export interface CompanyFilterParams {
  search?: string;
  tier?: string;
  industry?: string;
  accountManager?: string;
  page?: number;
  limit?: number;
}

export interface Contact {
  id: string;
  contactNumber: string; // e.g. "CON-00001"
  firstName: string;
  lastName: string;
  fullName: string;
  email?: string;
  phone: string;
  mobile?: string;
  jobTitle?: string;
  department?: string;
  companyId?: string | null;
  companyName?: string;
  isPrimaryContact: boolean;
  assignedEmployeeId?: string | null;
  assignedEmployeeName?: string;
  originLeadId?: string;
  createdAt: string;
}

export interface ContactFilterParams {
  search?: string;
  company?: string;
  assignedEmployee?: string;
  page?: number;
  limit?: number;
}

export type DealStage =
  | 'Qualification'
  | 'Needs Analysis'
  | 'Proposal/Quote'
  | 'Negotiation/Review'
  | 'Closed Won'
  | 'Closed Lost';

export type DealPriority = 'High' | 'Medium' | 'Low';
export type DealType = 'New Business' | 'Existing Business' | 'Renewal' | 'Upgrade';

export interface DealStageHistoryItem {
  id?: string;
  fromStage?: DealStage;
  toStage: DealStage;
  changedBy?: {
    id: string;
    name: string;
    email: string;
  };
  changedByName?: string;
  timestamp: string;
  note?: string;
  durationDays?: number;
}

export interface Deal {
  id: string;
  dealNumber: string; // e.g. "DEAL-00001"
  title: string;
  companyId?: string;
  companyName?: string;
  company?: Company;
  contactId?: string;
  contactName?: string;
  contact?: Contact;
  leadId?: string;
  leadNumber?: string;
  amount: number;
  currency: string;
  stage: DealStage;
  probability: number;
  weightedAmount: number;
  expectedCloseDate: string;
  actualCloseDate?: string;
  priority: DealPriority;
  dealType: DealType;
  ownerId?: string;
  ownerName?: string;
  owner?: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  teamId?: string;
  stageHistory: DealStageHistoryItem[];
  lostReason?: string;
  lostReasonDescription?: string;
  wonReason?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DealFilterParams {
  search?: string;
  stage?: string;
  priority?: string;
  dealType?: string;
  company?: string;
  contact?: string;
  owner?: string;
  closingMonth?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface KanbanStageColumn {
  stage: DealStage;
  count: number;
  totalAmount: number;
  totalWeightedAmount: number;
  deals: Deal[];
}

export interface KanbanBoardData {
  stages: KanbanStageColumn[];
  metrics: {
    totalDeals: number;
    totalPipelineValue: number;
    totalWeightedValue: number;
    averageDealSize: number;
    winRate: number;
    wonCount: number;
    wonValue: number;
    lostCount: number;
  };
}

export type QuotationStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Sent'
  | 'Accepted'
  | 'Rejected'
  | 'Expired';

export interface QuotationLineItem {
  _id?: string;
  id?: string;
  itemDescription: string;
  productCode?: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number;
  lineSubtotal: number;
  lineDiscount: number;
  lineTaxable: number;
  lineTax: number;
  lineTotal: number;
}

export interface QuotationStatusHistoryItem {
  _id?: string;
  fromStatus?: QuotationStatus;
  toStatus: QuotationStatus;
  changedBy?: any;
  changedByName?: string;
  timestamp: string;
  note?: string;
}

export interface Quotation {
  id: string;
  _id?: string;
  quotationNumber: string;
  version: number;
  isCurrentVersion: boolean;
  parentQuotationId?: string;
  title: string;
  deal?: any;
  dealId?: string;
  dealTitle?: string;
  company: any;
  companyId?: string;
  companyName: string;
  contact?: any;
  contactId?: string;
  contactName?: string;
  contactEmail?: string;
  status: QuotationStatus;
  issueDate: string;
  validUntil: string;
  currency: string;
  items: QuotationLineItem[];
  subtotal: number;
  totalDiscount: number;
  taxableAmount: number;
  totalTax: number;
  grandTotal: number;
  effectiveDiscountPercent: number;
  requiresApproval: boolean;
  approvedBy?: any;
  approvedByName?: string;
  approvedAt?: string;
  approvalRemarks?: string;
  rejectionReason?: string;
  sentAt?: string;
  sentToEmail?: string;
  termsAndConditions?: string;
  notes?: string;
  statusHistory: QuotationStatusHistoryItem[];
  isActive: boolean;
  createdBy?: any;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationFilterParams {
  search?: string;
  status?: string;
  deal?: string;
  company?: string;
  contact?: string;
  requiresApproval?: boolean | string;
  isCurrentVersion?: boolean | string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface QuotationSummary {
  totalCount: number;
  totalValue: number;
  pendingApprovalCount: number;
  acceptedCount: number;
  draftCount: number;
}

export type NotificationCategory = 'LEAD' | 'DEAL' | 'QUOTATION' | 'TASK' | 'SYSTEM';
export type NotificationPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface NotificationItem {
  id: string;
  _id: string;
  recipient: string;
  sender?: {
    _id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    name?: string;
  };
  category: NotificationCategory;
  title: string;
  message: string;
  priority: NotificationPriority;
  isRead: boolean;
  readAt?: string;
  referenceModel?: 'Lead' | 'Deal' | 'Quotation' | 'Task' | 'Company' | 'Contact';
  referenceId?: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export type EmailProviderType = 'SMTP' | 'SES';
export type EmailLogStatus = 'QUEUED' | 'PROCESSING' | 'SENT' | 'FAILED' | 'RETRYING';

export interface EmailSetting {
  isConfigured: boolean;
  provider: EmailProviderType;
  isActive: boolean;
  fromName: string;
  fromEmail: string;
  replyToEmail?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPassword?: string;
  hasSmtpPassword?: boolean;
  sesRegion?: string;
  sesAccessKeyId?: string;
  sesSecretKey?: string;
  hasSesSecretKey?: boolean;
  updatedAt?: string;
}

export interface EmailTemplate {
  _id: string;
  code: string;
  name: string;
  description?: string;
  subject: string;
  htmlBody: string;
  availableMergeTags: string[];
  isSystem: boolean;
  isActive: boolean;
  updatedAt: string;
}

export interface EmailLog {
  _id: string;
  idempotencyKey: string;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  templateCode?: string;
  referenceModel?: 'Quotation' | 'Deal' | 'Lead' | 'Task';
  referenceId?: string;
  senderUser?: {
    _id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  } | string;
  status: EmailLogStatus;
  provider: 'SMTP' | 'SES' | 'MOCK';
  providerMessageId?: string;
  providerStatus?: string;
  attempts: number;
  maxAttempts: number;
  nextRetryAt?: string;
  hasAttachment: boolean;
  attachmentFileName?: string;
  errorMessage?: string;
  dispatchedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type TicketStatus =
  | 'Open'
  | 'In Progress'
  | 'Waiting on Customer'
  | 'Resolved'
  | 'Closed';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TicketCategory =
  | 'Technical'
  | 'Billing'
  | 'Onboarding'
  | 'Feature Request'
  | 'General';

export type TicketViewType = 'open_tickets' | 'escalated' | 'resolved' | 'all';

export interface TicketComment {
  id: string;
  authorId?: string;
  authorName: string;
  authorRole?: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description?: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  companyId?: string;
  companyName?: string;
  contactId?: string;
  contactName?: string;
  requesterEmail?: string;
  assignedToId?: string | null;
  assignedToName: string;
  slaDueAt: string;
  resolvedAt?: string;
  comments: TicketComment[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TicketViewCounts {
  open_tickets: number;
  escalated: number;
  resolved: number;
}

export interface TicketFilterParams {
  search?: string;
  viewType?: TicketViewType;
  status?: string;
  priority?: string;
  category?: string;
  assignedTo?: string;
  company?: string;
  page?: number;
  limit?: number;
}

export type TaskType = 'follow_up' | 'call' | 'meeting' | 'proposal' | 'task';

export type TaskStatus = 'pending' | 'completed' | 'cancelled';

export type TaskViewType =
  | 'today_tasks'
  | 'overdue_tasks'
  | 'call_queue'
  | 'all'
  | 'completed';

export interface CRMTask {
  id: string;
  leadId?: string;
  leadNumber?: string;
  customerName?: string;
  companyName?: string;
  leadPhone?: string;
  leadEmail?: string;
  leadStatus?: string;
  title: string;
  description?: string;
  dueDate: string;
  priority: Priority;
  type: TaskType;
  status: TaskStatus;
  isCompleted: boolean;
  completedAt?: string;
  completedByName?: string;
  isCancelled: boolean;
  cancelledAt?: string;
  cancelReason?: string;
  assignedToId?: string | null;
  assignedToName: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskViewCounts {
  today_tasks: number;
  overdue_tasks: number;
  call_queue: number;
  completed_tasks: number;
  all_pending: number;
}

export interface TaskFilterParams {
  search?: string;
  viewType?: TaskViewType | 'my';
  status?: string;
  priority?: string;
  type?: string;
  leadId?: string;
  assignedTo?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}



