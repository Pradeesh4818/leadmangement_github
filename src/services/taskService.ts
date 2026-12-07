import { apiClient } from './apiClient';
import {
  CRMTask,
  TaskFilterParams,
  TaskViewCounts,
} from '../types/crm';

export const normalizeTask = (doc: any): CRMTask => {
  if (!doc) return {} as CRMTask;

  const leadObj = doc.lead;
  const leadId = leadObj?._id
    ? leadObj._id.toString()
    : typeof leadObj === 'string'
    ? leadObj
    : undefined;

  const assignee = doc.assignedTo;
  const assignedToId = assignee?._id
    ? assignee._id.toString()
    : typeof assignee === 'string'
    ? assignee
    : null;
  const assignedToName =
    assignee?.name ||
    (assignee?.firstName
      ? `${assignee.firstName} ${assignee.lastName || ''}`.trim()
      : 'Unassigned');

  const creator = doc.createdBy;
  const createdByName =
    creator?.name ||
    (creator?.firstName ? `${creator.firstName} ${creator.lastName || ''}`.trim() : undefined);

  const completer = doc.completedBy;
  const completedByName =
    completer?.name ||
    (completer?.firstName
      ? `${completer.firstName} ${completer.lastName || ''}`.trim()
      : undefined);

  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    leadId,
    leadNumber: leadObj?.leadNumber,
    customerName: leadObj?.customerName,
    companyName: leadObj?.company,
    leadPhone: leadObj?.phone,
    leadEmail: leadObj?.email,
    leadStatus: leadObj?.leadStatus,
    title: doc.title || '',
    description: doc.description || '',
    dueDate: doc.dueDate ? new Date(doc.dueDate).toISOString() : new Date().toISOString(),
    priority: doc.priority || 'Medium',
    type: doc.type || 'follow_up',
    status: doc.status || 'pending',
    isCompleted: Boolean(doc.isCompleted || doc.status === 'completed'),
    completedAt: doc.completedAt ? new Date(doc.completedAt).toISOString() : undefined,
    completedByName,
    isCancelled: Boolean(doc.isCancelled || doc.status === 'cancelled'),
    cancelledAt: doc.cancelledAt ? new Date(doc.cancelledAt).toISOString() : undefined,
    cancelReason: doc.cancelReason,
    assignedToId,
    assignedToName,
    createdByName,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
};

export const taskService = {
  getTaskCounts: async (): Promise<TaskViewCounts> => {
    const response = await apiClient.get('/tasks/counts');
    return response.data.data.counts;
  },

  getTasks: async (
    params?: TaskFilterParams
  ): Promise<{ tasks: CRMTask[]; total: number; page: number; limit: number }> => {
    const queryParams: Record<string, any> = {};
    if (params) {
      if (params.search) queryParams.search = params.search;
      if (params.viewType) queryParams.viewType = params.viewType;
      if (params.status && params.status !== 'all') queryParams.status = params.status;
      if (params.priority && params.priority !== 'all') queryParams.priority = params.priority;
      if (params.type && params.type !== 'all') queryParams.type = params.type;
      if (params.leadId) queryParams.leadId = params.leadId;
      if (params.assignedTo) queryParams.assignedTo = params.assignedTo;
      if (params.page) queryParams.page = params.page;
      if (params.limit) queryParams.limit = params.limit;
      if (params.sortBy) queryParams.sortBy = params.sortBy;
      if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
    }

    const response = await apiClient.get('/tasks', { params: queryParams });
    const tasks = (response.data.data?.tasks || []).map(normalizeTask);
    const meta = response.data.meta || {};
    return {
      tasks,
      total: meta.total ?? tasks.length,
      page: meta.page ?? 1,
      limit: meta.limit ?? 20,
    };
  },

  createTask: async (payload: {
    lead: string;
    title: string;
    description?: string;
    dueDate: string;
    priority?: string;
    type?: string;
    assignedTo?: string;
  }): Promise<CRMTask> => {
    const response = await apiClient.post('/tasks', payload);
    return normalizeTask(response.data.data.task);
  },

  updateTask: async (
    id: string,
    payload: {
      title?: string;
      description?: string;
      dueDate?: string;
      priority?: string;
      type?: string;
      assignedTo?: string;
    }
  ): Promise<CRMTask> => {
    const response = await apiClient.put(`/tasks/${id}`, payload);
    return normalizeTask(response.data.data.task);
  },

  completeTask: async (id: string, remarks?: string): Promise<CRMTask> => {
    const response = await apiClient.patch(`/tasks/${id}/complete`, { remarks });
    return normalizeTask(response.data.data.task);
  },

  cancelTask: async (id: string, reason?: string): Promise<CRMTask> => {
    const response = await apiClient.patch(`/tasks/${id}/cancel`, { reason });
    return normalizeTask(response.data.data.task);
  },
};
