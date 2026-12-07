import { apiClient } from './apiClient';
import { Deal, DealFilterParams, KanbanBoardData, DealStage } from '../types/crm';
import { normalizeCompany } from './companyService';
import { normalizeContact } from './contactService';

export const normalizeDeal = (doc: any): Deal => {
  if (!doc) return {} as Deal;

  const owner = doc.owner;
  const ownerId = owner?._id ? owner._id.toString() : typeof owner === 'string' ? owner : '';
  const ownerName =
    doc.ownerName ||
    owner?.name ||
    (owner?.firstName ? `${owner.firstName} ${owner.lastName || ''}`.trim() : 'Unassigned');

  const comp = doc.company;
  const companyId = comp?._id ? comp._id.toString() : typeof comp === 'string' ? comp : '';
  const companyName = doc.companyName || comp?.name || '';

  const cont = doc.contact;
  const contactId = cont?._id ? cont._id.toString() : typeof cont === 'string' ? cont : '';
  const contactName =
    doc.contactName ||
    cont?.fullName ||
    (cont?.firstName ? `${cont.firstName} ${cont.lastName || ''}`.trim() : '');

  const stageHistory = Array.isArray(doc.stageHistory)
    ? doc.stageHistory.map((h: any) => ({
        id: h._id ? h._id.toString() : undefined,
        fromStage: h.fromStage,
        toStage: h.toStage,
        changedBy: h.changedBy
          ? {
              id: h.changedBy._id ? h.changedBy._id.toString() : h.changedBy,
              name: h.changedBy.name || h.changedByName || 'System',
              email: h.changedBy.email || '',
            }
          : undefined,
        changedByName: h.changedByName || h.changedBy?.name,
        timestamp: h.timestamp
          ? new Date(h.timestamp).toISOString()
          : new Date().toISOString(),
        note: h.note,
        durationDays: h.durationDays || 0,
      }))
    : [];

  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    dealNumber: doc.dealNumber || 'DEAL-00000',
    title: doc.title || '',
    companyId: companyId || undefined,
    companyName: companyName || undefined,
    company: comp && typeof comp === 'object' ? normalizeCompany(comp) : undefined,
    contactId: contactId || undefined,
    contactName: contactName || undefined,
    contact: cont && typeof cont === 'object' ? normalizeContact(cont) : undefined,
    leadId: doc.lead?._id ? doc.lead._id.toString() : doc.lead?.toString(),
    leadNumber: doc.lead?.leadNumber,
    amount: Number(doc.amount) || 0,
    currency: doc.currency || 'QAR',
    stage: doc.stage || 'Qualification',
    probability: Number(doc.probability) || 10,
    weightedAmount: Number(doc.weightedAmount) || 0,
    expectedCloseDate: doc.expectedCloseDate
      ? new Date(doc.expectedCloseDate).toISOString().split('T')[0]
      : '',
    actualCloseDate: doc.actualCloseDate
      ? new Date(doc.actualCloseDate).toISOString().split('T')[0]
      : undefined,
    priority: doc.priority || 'Medium',
    dealType: doc.dealType || 'New Business',
    ownerId: ownerId || undefined,
    ownerName,
    owner:
      owner && typeof owner === 'object'
        ? {
            id: ownerId,
            name: ownerName,
            email: owner.email || '',
            avatar: owner.avatar,
          }
        : undefined,
    teamId: doc.team?._id ? doc.team._id.toString() : doc.team?.toString(),
    stageHistory,
    lostReason: doc.lostReason,
    lostReasonDescription: doc.lostReasonDescription,
    wonReason: doc.wonReason,
    description: doc.description || '',
    isActive: doc.isActive !== false,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
  };
};

export const dealService = {
  getDeals: async (
    params?: DealFilterParams
  ): Promise<{
    deals: Deal[];
    total: number;
    summary: { totalValue: number; totalWeightedValue: number; averageProbability: number };
  }> => {
    const queryParams: any = {};
    if (params) {
      if (params.search) queryParams.search = params.search;
      if (params.stage && params.stage !== 'all') queryParams.stage = params.stage;
      if (params.priority && params.priority !== 'all') queryParams.priority = params.priority;
      if (params.dealType && params.dealType !== 'all') queryParams.dealType = params.dealType;
      if (params.company) queryParams.company = params.company;
      if (params.contact) queryParams.contact = params.contact;
      if (params.owner) queryParams.owner = params.owner;
      if (params.closingMonth) queryParams.closingMonth = params.closingMonth;
      if (params.page) queryParams.page = params.page;
      if (params.limit) queryParams.limit = params.limit;
      if (params.sortBy) queryParams.sortBy = params.sortBy;
      if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
    }
    queryParams.limit = queryParams.limit || 50;

    const response = await apiClient.get('/deals', { params: queryParams });
    const rawDeals = response.data.data.deals || [];
    const total = response.data.data.total || rawDeals.length;
    const summary = response.data.data.summary || {
      totalValue: 0,
      totalWeightedValue: 0,
      averageProbability: 0,
    };

    return {
      deals: rawDeals.map(normalizeDeal),
      total,
      summary,
    };
  },

  getKanbanBoard: async (params?: {
    owner?: string;
    company?: string;
    dealType?: string;
  }): Promise<KanbanBoardData> => {
    const queryParams: any = {};
    if (params) {
      if (params.owner) queryParams.owner = params.owner;
      if (params.company) queryParams.company = params.company;
      if (params.dealType && params.dealType !== 'all') queryParams.dealType = params.dealType;
    }

    const response = await apiClient.get('/deals/kanban', { params: queryParams });
    const data = response.data.data;

    return {
      stages: (data.stages || []).map((col: any) => ({
        stage: col.stage,
        count: col.count || 0,
        totalAmount: col.totalAmount || 0,
        totalWeightedAmount: col.totalWeightedAmount || 0,
        deals: (col.deals || []).map(normalizeDeal),
      })),
      metrics: data.metrics || {
        totalDeals: 0,
        totalPipelineValue: 0,
        totalWeightedValue: 0,
        averageDealSize: 0,
        winRate: 0,
        wonCount: 0,
        wonValue: 0,
        lostCount: 0,
      },
    };
  },

  getDealById: async (id: string): Promise<Deal> => {
    const response = await apiClient.get(`/deals/${id}`);
    return normalizeDeal(response.data.data.deal);
  },

  createDeal: async (data: Partial<Deal>): Promise<Deal> => {
    const payload: any = {
      title: data.title,
      amount: data.amount,
      currency: data.currency || 'QAR',
      stage: data.stage || 'Qualification',
      probability: data.probability,
      expectedCloseDate: data.expectedCloseDate,
      priority: data.priority || 'Medium',
      dealType: data.dealType || 'New Business',
      company: data.companyId,
      contact: data.contactId,
      lead: data.leadId,
      owner: data.ownerId,
      description: data.description,
    };

    const response = await apiClient.post('/deals', payload);
    return normalizeDeal(response.data.data.deal);
  },

  updateDeal: async (id: string, data: Partial<Deal>): Promise<Deal> => {
    const payload: any = {};
    if (data.title !== undefined) payload.title = data.title;
    if (data.amount !== undefined) payload.amount = data.amount;
    if (data.currency !== undefined) payload.currency = data.currency;
    if (data.stage !== undefined) payload.stage = data.stage;
    if (data.probability !== undefined) payload.probability = data.probability;
    if (data.expectedCloseDate !== undefined) payload.expectedCloseDate = data.expectedCloseDate;
    if (data.priority !== undefined) payload.priority = data.priority;
    if (data.dealType !== undefined) payload.dealType = data.dealType;
    if (data.companyId !== undefined) payload.company = data.companyId;
    if (data.contactId !== undefined) payload.contact = data.contactId;
    if (data.leadId !== undefined) payload.lead = data.leadId;
    if (data.ownerId !== undefined) payload.owner = data.ownerId;
    if (data.description !== undefined) payload.description = data.description;

    const response = await apiClient.put(`/deals/${id}`, payload);
    return normalizeDeal(response.data.data.deal);
  },

  updateDealStage: async (
    id: string,
    stage: DealStage,
    note?: string,
    probability?: number
  ): Promise<Deal> => {
    const response = await apiClient.patch(`/deals/${id}/stage`, {
      stage,
      note,
      probability,
    });
    return normalizeDeal(response.data.data.deal);
  },

  closeDeal: async (
    id: string,
    data: {
      outcome: 'won' | 'lost';
      wonReason?: string;
      lostReason?: string;
      lostReasonDescription?: string;
      note?: string;
    }
  ): Promise<Deal> => {
    const response = await apiClient.patch(`/deals/${id}/close`, data);
    return normalizeDeal(response.data.data.deal);
  },

  deleteDeal: async (id: string): Promise<void> => {
    await apiClient.delete(`/deals/${id}`);
  },
};
