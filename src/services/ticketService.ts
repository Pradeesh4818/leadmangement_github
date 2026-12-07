import { apiClient } from './apiClient';
import {
  Ticket,
  TicketFilterParams,
  TicketStatus,
  TicketViewCounts,
} from '../types/crm';

export const normalizeTicket = (doc: any): Ticket => {
  if (!doc) return {} as Ticket;

  const comp = doc.company;
  const companyId = comp?._id ? comp._id.toString() : typeof comp === 'string' ? comp : undefined;
  const companyName = doc.companyName || comp?.name || undefined;

  const cont = doc.contact;
  const contactId = cont?._id ? cont._id.toString() : typeof cont === 'string' ? cont : undefined;
  const contactName =
    doc.contactName ||
    cont?.fullName ||
    (cont?.firstName ? `${cont.firstName} ${cont.lastName || ''}`.trim() : undefined);

  const assignee = doc.assignedTo;
  const assignedToId = assignee?._id
    ? assignee._id.toString()
    : typeof assignee === 'string'
    ? assignee
    : null;
  const assignedToName =
    doc.assignedToName ||
    assignee?.name ||
    (assignee?.firstName
      ? `${assignee.firstName} ${assignee.lastName || ''}`.trim()
      : 'Unassigned Queue');

  const comments = Array.isArray(doc.comments)
    ? doc.comments.map((c: any) => ({
        id: c._id ? c._id.toString() : `${Date.now()}-${Math.random()}`,
        authorId: c.author?._id ? c.author._id.toString() : c.author?.toString(),
        authorName: c.authorName || c.author?.name || 'Support Agent',
        authorRole: c.authorRole,
        body: c.body || '',
        isInternal: Boolean(c.isInternal),
        createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
      }))
    : [];

  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    ticketNumber: doc.ticketNumber || 'TKT-00000',
    subject: doc.subject || '',
    description: doc.description || '',
    category: doc.category || 'Technical',
    priority: doc.priority || 'Medium',
    status: doc.status || 'Open',
    companyId,
    companyName,
    contactId,
    contactName,
    requesterEmail: doc.requesterEmail || cont?.email || '',
    assignedToId,
    assignedToName,
    slaDueAt: doc.slaDueAt ? new Date(doc.slaDueAt).toISOString() : new Date().toISOString(),
    resolvedAt: doc.resolvedAt ? new Date(doc.resolvedAt).toISOString() : undefined,
    comments,
    isActive: doc.isActive !== false,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
};

export const ticketService = {
  getTicketCounts: async (): Promise<TicketViewCounts> => {
    const response = await apiClient.get('/tickets/counts');
    return response.data.data.counts;
  },

  getTickets: async (
    params?: TicketFilterParams
  ): Promise<{
    tickets: Ticket[];
    total: number;
    summary: TicketViewCounts & { slaBreachedCount: number };
  }> => {
    const queryParams: any = {};
    if (params) {
      if (params.search) queryParams.search = params.search;
      if (params.viewType && params.viewType !== 'all') queryParams.viewType = params.viewType;
      if (params.status && params.status !== 'all') queryParams.status = params.status;
      if (params.priority && params.priority !== 'all') queryParams.priority = params.priority;
      if (params.category && params.category !== 'all') queryParams.category = params.category;
      if (params.assignedTo) queryParams.assignedTo = params.assignedTo;
      if (params.company) queryParams.company = params.company;
      if (params.page) queryParams.page = params.page;
      if (params.limit) queryParams.limit = params.limit;
    }

    const response = await apiClient.get('/tickets', { params: queryParams });
    const data = response.data.data;
    return {
      tickets: (data.tickets || []).map(normalizeTicket),
      total: data.total || 0,
      summary: data.summary || {
        open_tickets: 0,
        escalated: 0,
        resolved: 0,
        slaBreachedCount: 0,
      },
    };
  },

  getTicketById: async (id: string): Promise<Ticket> => {
    const response = await apiClient.get(`/tickets/${id}`);
    return normalizeTicket(response.data.data.ticket);
  },

  createTicket: async (payload: Partial<Ticket> & { company?: string; contact?: string; assignedTo?: string }): Promise<Ticket> => {
    const response = await apiClient.post('/tickets', payload);
    return normalizeTicket(response.data.data.ticket);
  },

  updateTicket: async (id: string, payload: Record<string, any>): Promise<Ticket> => {
    const response = await apiClient.put(`/tickets/${id}`, payload);
    return normalizeTicket(response.data.data.ticket);
  },

  updateStatus: async (id: string, status: TicketStatus, note?: string): Promise<Ticket> => {
    const response = await apiClient.patch(`/tickets/${id}/status`, { status, note });
    return normalizeTicket(response.data.data.ticket);
  },

  addComment: async (id: string, body: string, isInternal = false): Promise<Ticket> => {
    const response = await apiClient.post(`/tickets/${id}/comments`, { body, isInternal });
    return normalizeTicket(response.data.data.ticket);
  },

  archiveTicket: async (id: string): Promise<void> => {
    await apiClient.delete(`/tickets/${id}`);
  },
};
