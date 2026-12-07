import { apiClient } from './apiClient';
import {
  Quotation,
  QuotationFilterParams,
  QuotationSummary,
  QuotationLineItem,
  QuotationStatus,
} from '../types/crm';

export const normalizeQuotation = (doc: any): Quotation => {
  if (!doc) return {} as Quotation;

  const comp = doc.company;
  const companyId = comp?._id ? comp._id.toString() : typeof comp === 'string' ? comp : '';
  const companyName = doc.companyName || comp?.name || '';

  const cont = doc.contact;
  const contactId = cont?._id ? cont._id.toString() : typeof cont === 'string' ? cont : '';
  const contactName =
    doc.contactName ||
    cont?.fullName ||
    (cont?.firstName ? `${cont.firstName} ${cont.lastName || ''}`.trim() : '');
  const contactEmail = doc.contactEmail || cont?.email || '';

  const deal = doc.deal;
  const dealId = deal?._id ? deal._id.toString() : typeof deal === 'string' ? deal : '';
  const dealTitle = doc.dealTitle || deal?.title || '';

  const items: QuotationLineItem[] = Array.isArray(doc.items)
    ? doc.items.map((it: any) => ({
        id: it._id ? it._id.toString() : it.id,
        _id: it._id ? it._id.toString() : it.id,
        itemDescription: it.itemDescription || '',
        productCode: it.productCode || '',
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        discountPercent: Number(it.discountPercent) || 0,
        taxPercent: Number(it.taxPercent) || 0,
        lineSubtotal: Number(it.lineSubtotal) || 0,
        lineDiscount: Number(it.lineDiscount) || 0,
        lineTaxable: Number(it.lineTaxable) || 0,
        lineTax: Number(it.lineTax) || 0,
        lineTotal: Number(it.lineTotal) || 0,
      }))
    : [];

  const statusHistory = Array.isArray(doc.statusHistory)
    ? doc.statusHistory.map((h: any) => ({
        id: h._id ? h._id.toString() : undefined,
        _id: h._id ? h._id.toString() : undefined,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        changedBy: h.changedBy,
        changedByName: h.changedByName || h.changedBy?.name,
        timestamp: h.timestamp ? new Date(h.timestamp).toISOString() : new Date().toISOString(),
        note: h.note,
      }))
    : [];

  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    _id: doc._id ? doc._id.toString() : doc.id || '',
    quotationNumber: doc.quotationNumber || 'QUO-00000',
    version: Number(doc.version) || 1,
    isCurrentVersion: doc.isCurrentVersion !== false,
    parentQuotationId: doc.parentQuotationId
      ? doc.parentQuotationId._id
        ? doc.parentQuotationId._id.toString()
        : doc.parentQuotationId.toString()
      : undefined,
    title: doc.title || '',
    deal,
    dealId,
    dealTitle,
    company: comp,
    companyId,
    companyName,
    contact: cont,
    contactId,
    contactName,
    contactEmail,
    status: (doc.status as QuotationStatus) || 'Draft',
    issueDate: doc.issueDate ? new Date(doc.issueDate).toISOString() : new Date().toISOString(),
    validUntil: doc.validUntil ? new Date(doc.validUntil).toISOString() : new Date().toISOString(),
    currency: doc.currency || 'QAR',
    items,
    subtotal: Number(doc.subtotal) || 0,
    totalDiscount: Number(doc.totalDiscount) || 0,
    taxableAmount: Number(doc.taxableAmount) || 0,
    totalTax: Number(doc.totalTax) || 0,
    grandTotal: Number(doc.grandTotal) || 0,
    effectiveDiscountPercent: Number(doc.effectiveDiscountPercent) || 0,
    requiresApproval: Boolean(doc.requiresApproval),
    approvedBy: doc.approvedBy,
    approvedByName: doc.approvedByName || doc.approvedBy?.name,
    approvedAt: doc.approvedAt ? new Date(doc.approvedAt).toISOString() : undefined,
    approvalRemarks: doc.approvalRemarks,
    rejectionReason: doc.rejectionReason,
    sentAt: doc.sentAt ? new Date(doc.sentAt).toISOString() : undefined,
    sentToEmail: doc.sentToEmail,
    termsAndConditions: doc.termsAndConditions,
    notes: doc.notes,
    statusHistory,
    isActive: doc.isActive !== false,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
};

export const quotationService = {
  /**
   * Fetch Paginated Quotations with Filters and Real-time Summary
   */
  getQuotations: async (
    params?: QuotationFilterParams
  ): Promise<{
    quotations: Quotation[];
    total: number;
    summary: QuotationSummary;
  }> => {
    const queryParams: any = {};
    if (params) {
      if (params.search) queryParams.search = params.search;
      if (params.status && params.status !== 'all') queryParams.status = params.status;
      if (params.deal) queryParams.deal = params.deal;
      if (params.company) queryParams.company = params.company;
      if (params.contact) queryParams.contact = params.contact;
      if (params.requiresApproval !== undefined)
        queryParams.requiresApproval = params.requiresApproval;
      if (params.isCurrentVersion !== undefined)
        queryParams.isCurrentVersion = params.isCurrentVersion;
      if (params.page) queryParams.page = params.page;
      if (params.limit) queryParams.limit = params.limit;
      if (params.sortBy) queryParams.sortBy = params.sortBy;
      if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
    }
    queryParams.limit = queryParams.limit || 50;

    const response = await apiClient.get('/quotations', { params: queryParams });
    const data = response.data.data;
    const rawQuotes = data.quotations || [];
    const total = data.total || rawQuotes.length;
    const summary = data.summary || {
      totalCount: 0,
      totalValue: 0,
      pendingApprovalCount: 0,
      acceptedCount: 0,
      draftCount: 0,
    };

    return {
      quotations: rawQuotes.map(normalizeQuotation),
      total,
      summary,
    };
  },

  /**
   * Fetch Single Quotation by ID along with its revision version history
   */
  getQuotationById: async (
    id: string
  ): Promise<{
    quotation: Quotation;
    versions: Quotation[];
  }> => {
    const response = await apiClient.get(`/quotations/${id}`);
    const data = response.data.data;
    const quotation = normalizeQuotation(data.quotation);
    const versions = Array.isArray(data.versions)
      ? data.versions.map(normalizeQuotation)
      : [quotation];

    return {
      quotation,
      versions,
    };
  },

  /**
   * Create a New Commercial Quotation
   */
  createQuotation: async (payload: {
    title: string;
    company: string;
    deal?: string;
    contact?: string;
    validUntil: string;
    currency?: string;
    items: QuotationLineItem[];
    termsAndConditions?: string;
    notes?: string;
    status?: QuotationStatus;
  }): Promise<Quotation> => {
    const response = await apiClient.post('/quotations', payload);
    return normalizeQuotation(response.data.data);
  },

  /**
   * Update an existing Draft / Pending Quotation
   */
  updateQuotation: async (
    id: string,
    payload: Partial<{
      title: string;
      company: string;
      deal?: string;
      contact?: string;
      validUntil: string;
      currency?: string;
      items: QuotationLineItem[];
      termsAndConditions?: string;
      notes?: string;
    }>
  ): Promise<Quotation> => {
    const response = await apiClient.put(`/quotations/${id}`, payload);
    return normalizeQuotation(response.data.data);
  },

  /**
   * Update Quotation Status (Draft, Sent, Accepted, Rejected, Expired)
   */
  updateStatus: async (
    id: string,
    status: QuotationStatus,
    extra?: {
      rejectionReason?: string;
      sentToEmail?: string;
      note?: string;
      syncDealWon?: boolean;
    }
  ): Promise<Quotation> => {
    const response = await apiClient.patch(`/quotations/${id}/status`, {
      status,
      ...extra,
    });
    return normalizeQuotation(response.data.data);
  },

  /**
   * Approve / Reject Discount Threshold (Manager & Admin only)
   */
  approveQuotation: async (
    id: string,
    decision: 'approved' | 'rejected',
    remarks: string
  ): Promise<Quotation> => {
    const response = await apiClient.patch(`/quotations/${id}/approve`, {
      decision,
      remarks,
    });
    return normalizeQuotation(response.data.data);
  },

  /**
   * Create New Revision Version
   */
  reviseQuotation: async (
    id: string,
    payload: Partial<{
      title: string;
      items: QuotationLineItem[];
      validUntil: string;
      termsAndConditions?: string;
      notes?: string;
    }>
  ): Promise<Quotation> => {
    const response = await apiClient.post(`/quotations/${id}/revise`, payload);
    return normalizeQuotation(response.data.data);
  },

  /**
   * Soft Delete / Archive Quotation
   */
  deleteQuotation: async (id: string): Promise<void> => {
    await apiClient.delete(`/quotations/${id}`);
  },

  /**
   * Email quotation PDF to client via real backend Email Gateway
   */
  sendQuotationEmail: async (
    id: string,
    payload: {
      to: string;
      cc?: string[];
      subject?: string;
      personalNote?: string;
      templateCode?: string;
      idempotencyKey?: string;
    }
  ): Promise<{ quotation: Quotation; emailLog: any; deduplicated: boolean }> => {
    const response = await apiClient.post(`/quotations/${id}/send-email`, payload, {
      headers: payload.idempotencyKey ? { 'Idempotency-Key': payload.idempotencyKey } : undefined,
    });
    const data = response.data.data;
    return {
      quotation: normalizeQuotation(data.quotation),
      emailLog: data.emailLog,
      deduplicated: Boolean(data.deduplicated),
    };
  },

  /**
   * Fetch email delivery logs for a specific quotation
   */
  getQuotationEmailLogs: async (id: string): Promise<{ logs: any[]; total: number }> => {
    const response = await apiClient.get(`/quotations/${id}/email-logs`);
    return {
      logs: response.data.data.logs || [],
      total: Number(response.data.data.total) || 0,
    };
  },

  /**
   * Download Generated Vector PDF Document
   */
  downloadPdf: async (id: string, quotationNumber: string, version: number = 1): Promise<void> => {
    const response = await apiClient.get(`/quotations/${id}/pdf`, {
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `${quotationNumber}_v${version}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  },
};
