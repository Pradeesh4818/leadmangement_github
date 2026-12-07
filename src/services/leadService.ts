import { apiClient } from './apiClient';
import {
  Lead,
  LeadFilterParams,
  ActivityItem,
  AssignmentHistoryItem,
  Employee,
  Team,
  LeadStatus,
  PipelineStage,
} from '../types/crm';

/**
 * Normalizes backend MongoDB document into the frontend Lead interface
 */
export const normalizeLead = (doc: any): Lead => {
  if (!doc) return {} as Lead;

  const assignedEmp = doc.assignedEmployee;
  const assignedEmpId = assignedEmp?._id || (typeof assignedEmp === 'string' ? assignedEmp : null);
  const assignedEmpName = assignedEmp?.name || (assignedEmp ? 'Assigned' : 'Unassigned');

  const teamName = doc.team?.name || (typeof doc.team === 'string' ? doc.team : '');

  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    leadNumber: doc.leadNumber || 'LEAD-00000',
    firstName: doc.firstName || '',
    lastName: doc.lastName || '',
    customerName: doc.customerName || `${doc.firstName || ''} ${doc.lastName || ''}`.trim() || 'Unknown',
    email: doc.email || '',
    phone: doc.phone || '',
    company: doc.company || '',
    leadSource: doc.leadSource || 'Website Inbound',
    leadStatus: doc.leadStatus || 'New',
    pipelineStage: doc.pipelineStage || 'Prospecting',
    priority: doc.priority || 'Medium',
    requirement: doc.requirement || '',
    productService: doc.productService || '',
    expectedValue: typeof doc.expectedValue === 'number' ? doc.expectedValue : 0,
    currency: doc.currency || 'QAR',
    assignedEmployeeId: assignedEmpId,
    assignedEmployeeName: assignedEmpName,
    team: teamName,
    createdDate: doc.createdDate
      ? new Date(doc.createdDate).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
    nextFollowUpDate: doc.nextFollowUpDate
      ? new Date(doc.nextFollowUpDate).toISOString().split('T')[0]
      : '',
    description: doc.description || '',
    lastContactedDate: doc.lastContactedDate
      ? new Date(doc.lastContactedDate).toISOString().split('T')[0]
      : undefined,
    countryCode: doc.countryCode || 'QA',
    city: doc.city || 'Doha',
  };
};

/**
 * Normalizes backend MongoDB activity document into frontend ActivityItem interface
 */
export const normalizeActivity = (doc: any): ActivityItem => {
  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    leadId: doc.lead?._id ? doc.lead._id.toString() : doc.lead?.toString() || '',
    type: doc.type,
    title: doc.title,
    description: doc.description,
    author: doc.authorName || doc.author?.name || 'System User',
    authorRole: doc.authorRole || doc.author?.role?.displayName || 'User',
    timestamp: doc.timestamp ? new Date(doc.timestamp).toLocaleString() : new Date().toLocaleString(),
    metadata: doc.metadata || {},
  };
};

/**
 * Normalizes assignment history item
 */
export const normalizeAssignmentHistory = (doc: any, leadId: string): AssignmentHistoryItem => {
  return {
    id: doc._id ? doc._id.toString() : `hist-${Date.now()}`,
    leadId,
    assignedBy: doc.assignedByName || doc.assignedBy?.name || 'Administrator',
    assignedTo: doc.assignedToName || doc.assignedTo?.name || 'Representative',
    team: doc.teamName || doc.team?.name || 'Sales Team',
    timestamp: doc.timestamp ? new Date(doc.timestamp).toLocaleString() : new Date().toLocaleString(),
    note: doc.note || '',
  };
};

/**
 * Lead API Services (Connected to live backend REST API with caching & error handling)
 */
export const leadService = {
  getLeads: async (params?: LeadFilterParams): Promise<Lead[]> => {
    const queryParams: any = {};
    if (params) {
      if (params.search) queryParams.search = params.search;
      if (params.viewType) queryParams.viewType = params.viewType;
      if (params.employeeId) queryParams.employeeId = params.employeeId;
      if (params.status && params.status.length > 0) queryParams.status = params.status.join(',');
      if (params.source && params.source.length > 0) queryParams.source = params.source.join(',');
      if (params.priority && params.priority.length > 0) queryParams.priority = params.priority.join(',');
      if (params.dateRange && params.dateRange[0]) {
        queryParams.startDate = params.dateRange[0];
        queryParams.endDate = params.dateRange[1];
      }
    }
    queryParams.limit = 100;

    const response = await apiClient.get('/leads', { params: queryParams });
    const rawLeads = response.data.data.leads || [];
    return rawLeads.map(normalizeLead);
  },

  getLeadById: async (id: string): Promise<Lead> => {
    const response = await apiClient.get(`/leads/${id}`);
    return normalizeLead(response.data.data.lead);
  },

  createLead: async (data: Omit<Lead, 'id' | 'leadNumber' | 'createdDate'>): Promise<Lead> => {
    const payload = {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      company: data.company,
      leadSource: data.leadSource,
      productService: data.productService,
      requirement: data.requirement,
      expectedValue: data.expectedValue,
      currency: data.currency || 'QAR',
      leadStatus: data.leadStatus || 'New',
      pipelineStage: data.pipelineStage || 'Prospecting',
      priority: data.priority || 'Medium',
      assignedEmployee: data.assignedEmployeeId || undefined,
      nextFollowUpDate: data.nextFollowUpDate || undefined,
      description: data.description,
      countryCode: data.countryCode || 'QA',
      city: data.city || 'Doha',
    };

    const response = await apiClient.post('/leads', payload);
    return normalizeLead(response.data.data.lead);
  },

  updateLead: async (id: string, updates: Partial<Lead>): Promise<Lead> => {
    const response = await apiClient.put(`/leads/${id}`, updates);
    return normalizeLead(response.data.data.lead);
  },

  assignLead: async (leadId: string, employeeId: string, note?: string): Promise<Lead> => {
    const response = await apiClient.patch(`/leads/${leadId}/assign`, {
      employeeId,
      note,
    });
    return normalizeLead(response.data.data.lead);
  },

  getLeadCounts: async (): Promise<{
    all_leads: number;
    my_leads: number;
    hot_leads: number;
    unassigned: number;
    converted_month: number;
  }> => {
    const response = await apiClient.get('/leads/counts');
    return response.data.data.counts;
  },

  bulkAssign: async (leadIds: string[], employeeId: string): Promise<Lead[]> => {
    const response = await apiClient.patch('/leads/bulk-assign', {
      leadIds,
      employeeId,
    });
    const leads = response.data.data.leads || [];
    return leads.map(normalizeLead);
  },

  updateLeadStatus: async (leadId: string, status: LeadStatus, remarks?: string): Promise<Lead> => {
    const response = await apiClient.patch(`/leads/${leadId}/status`, {
      status,
      remarks,
    });
    return normalizeLead(response.data.data.lead);
  },

  updatePipelineStage: async (
    leadId: string,
    stage: PipelineStage,
    remarks?: string
  ): Promise<Lead> => {
    const response = await apiClient.patch(`/leads/${leadId}/stage`, {
      stage,
      remarks,
    });
    return normalizeLead(response.data.data.lead);
  },

  archiveLead: async (leadId: string): Promise<void> => {
    await apiClient.delete(`/leads/${leadId}`);
  },

  getActivities: async (leadId: string, type?: string): Promise<ActivityItem[]> => {
    const params = type && type !== 'all' ? { type } : {};
    const response = await apiClient.get(`/leads/${leadId}/activities`, { params });
    const activities = response.data.data.activities || [];
    return activities.map(normalizeActivity);
  },

  addActivity: async (
    leadId: string,
    activity: Omit<ActivityItem, 'id' | 'leadId'>
  ): Promise<ActivityItem> => {
    const payload = {
      type: activity.type,
      title: activity.title,
      description: activity.description,
      metadata: activity.metadata || {},
    };
    const response = await apiClient.post(`/leads/${leadId}/activities`, payload);
    return normalizeActivity(response.data.data.activity);
  },

  getAssignmentHistory: async (leadId: string): Promise<AssignmentHistoryItem[]> => {
    const response = await apiClient.get(`/leads/${leadId}`);
    const leadDoc = response.data.data.lead;
    const history = leadDoc?.assignmentHistory || [];
    return history.map((h: any) => normalizeAssignmentHistory(h, leadId));
  },

  getEmployees: async (): Promise<Employee[]> => {
    const response = await apiClient.get('/users?limit=100');
    const users = response.data.data.users || [];
    return users.map((u: any) => ({
      id: u._id.toString(),
      name: u.name || `${u.firstName} ${u.lastName}`,
      email: u.email,
      phone: u.phone || '',
      avatar: u.avatar,
      role: u.role?.displayName || u.role?.name || 'Representative',
      team: u.team?.name || 'Sales Team',
      activeLeadsCount: 0,
    }));
  },

  getTeams: async (): Promise<Team[]> => {
    try {
      const response = await apiClient.get('/users?limit=100');
      const users = response.data.data.users || [];
      const teamMap = new Map<string, { id: string; name: string; membersCount: number }>();

      users.forEach((u: any) => {
        if (u.team?.name) {
          const current = teamMap.get(u.team.name) || {
            id: u.team._id || u.team.code,
            name: u.team.name,
            membersCount: 0,
          };
          current.membersCount++;
          teamMap.set(u.team.name, current);
        }
      });

      return Array.from(teamMap.values()).map((t) => ({
        id: t.id,
        name: t.name,
        lead: 'Lead Manager',
        membersCount: t.membersCount,
      }));
    } catch {
      return [];
    }
  },

  getTasks: async (params?: any): Promise<any[]> => {
    const response = await apiClient.get('/tasks', { params });
    return response.data.data.tasks || [];
  },

  createTask: async (data: any): Promise<any> => {
    const response = await apiClient.post('/tasks', data);
    return response.data.data.task;
  },

  completeTask: async (taskId: string, remarks?: string): Promise<any> => {
    const response = await apiClient.patch(`/tasks/${taskId}/complete`, { remarks });
    return response.data.data.task;
  },

  cancelTask: async (taskId: string, reason?: string): Promise<any> => {
    const response = await apiClient.patch(`/tasks/${taskId}/cancel`, { reason });
    return response.data.data.task;
  },

  convertLead: async (
    leadId: string,
    options?: { tier?: string; industry?: string; jobTitle?: string }
  ): Promise<{ lead: Lead; company: any; contact: any }> => {
    const response = await apiClient.post(`/leads/${leadId}/convert`, options || {});
    return {
      lead: normalizeLead(response.data.data.lead),
      company: response.data.data.company,
      contact: response.data.data.contact,
    };
  },
};

// Export leadStore compatibility layer for backwards-compatibility
export const leadStore = {
  getLeads: () => [] as Lead[],
  getLeadById: () => undefined as Lead | undefined,
  getEmployees: () => [] as Employee[],
  getTeams: () => [] as Team[],
  getAssignmentHistory: () => [] as AssignmentHistoryItem[],
  getActivities: () => [] as ActivityItem[],
};
