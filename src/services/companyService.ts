import { apiClient } from './apiClient';
import { Company, CompanyFilterParams, Contact } from '../types/crm';
import { normalizeContact } from './contactService';

export const normalizeCompany = (doc: any): Company => {
  if (!doc) return {} as Company;

  const mgr = doc.accountManager;
  const mgrId = mgr?._id || (typeof mgr === 'string' ? mgr : null);
  const mgrName = mgr?.name || (mgr?.firstName ? `${mgr.firstName} ${mgr.lastName || ''}`.trim() : 'Unassigned');

  const team = doc.team;
  const teamId = team?._id || (typeof team === 'string' ? team : null);
  const teamName = team?.name || '';

  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    companyNumber: doc.companyNumber || 'ACC-00000',
    name: doc.name || '',
    industry: doc.industry || 'Trading & Distribution',
    crNumber: doc.crNumber || '',
    tier: doc.tier || 'SMB',
    phone: doc.phone || '',
    email: doc.email || '',
    website: doc.website || '',
    city: doc.city || 'Doha',
    country: doc.country || 'Qatar',
    address: doc.address || '',
    accountManagerId: mgrId,
    accountManagerName: mgrName,
    teamId,
    teamName,
    description: doc.description || '',
    originLeadId: doc.originLead?._id ? doc.originLead._id.toString() : doc.originLead?.toString(),
    originLeadNumber: doc.originLead?.leadNumber,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
  };
};

export const companyService = {
  getCompanies: async (params?: CompanyFilterParams): Promise<{ companies: Company[]; total: number }> => {
    const queryParams: any = {};
    if (params) {
      if (params.search) queryParams.search = params.search;
      if (params.tier && params.tier !== 'all') queryParams.tier = params.tier;
      if (params.industry && params.industry !== 'all') queryParams.industry = params.industry;
      if (params.accountManager) queryParams.accountManager = params.accountManager;
      if (params.page) queryParams.page = params.page;
      if (params.limit) queryParams.limit = params.limit;
    }
    queryParams.limit = queryParams.limit || 100;

    const response = await apiClient.get('/companies', { params: queryParams });
    const raw = response.data.data.companies || [];
    const total = response.data.data.total || raw.length;

    return {
      companies: raw.map(normalizeCompany),
      total,
    };
  },

  getCompanyById: async (id: string): Promise<Company> => {
    const response = await apiClient.get(`/companies/${id}`);
    return normalizeCompany(response.data.data.company);
  },

  createCompany: async (data: Partial<Company>): Promise<Company> => {
    const payload = {
      name: data.name,
      industry: data.industry,
      crNumber: data.crNumber,
      tier: data.tier,
      phone: data.phone,
      email: data.email,
      website: data.website,
      city: data.city,
      country: data.country,
      address: data.address,
      accountManager: data.accountManagerId || undefined,
      description: data.description,
      originLead: data.originLeadId || undefined,
    };

    const response = await apiClient.post('/companies', payload);
    return normalizeCompany(response.data.data.company);
  },

  updateCompany: async (id: string, updates: Partial<Company>): Promise<Company> => {
    const payload: Record<string, any> = { ...updates };
    if (updates.accountManagerId !== undefined) {
      payload.accountManager = updates.accountManagerId || null;
      delete payload.accountManagerId;
    }
    if (updates.originLeadId !== undefined) {
      payload.originLead = updates.originLeadId || null;
      delete payload.originLeadId;
    }
    const response = await apiClient.put(`/companies/${id}`, payload);
    return normalizeCompany(response.data.data.company);
  },

  deleteCompany: async (id: string): Promise<void> => {
    await apiClient.delete(`/companies/${id}`);
  },

  getCompanyContacts: async (companyId: string): Promise<Contact[]> => {
    const response = await apiClient.get(`/companies/${companyId}/contacts`);
    const raw = response.data.data.contacts || [];
    return raw.map(normalizeContact);
  },
};
