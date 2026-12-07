import { apiClient } from './apiClient';
import { Contact, ContactFilterParams } from '../types/crm';

export const normalizeContact = (doc: any): Contact => {
  if (!doc) return {} as Contact;

  const emp = doc.assignedEmployee;
  const empId = emp?._id || (typeof emp === 'string' ? emp : null);
  const empName = emp?.name || (emp?.firstName ? `${emp.firstName} ${emp.lastName || ''}`.trim() : 'Unassigned');

  const comp = doc.company;
  const compId = comp?._id || (typeof comp === 'string' ? comp : null);
  const compName = doc.companyName || comp?.name || '';

  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    contactNumber: doc.contactNumber || 'CON-00000',
    firstName: doc.firstName || '',
    lastName: doc.lastName || '',
    fullName: doc.fullName || `${doc.firstName || ''} ${doc.lastName || ''}`.trim() || 'Contact',
    email: doc.email || '',
    phone: doc.phone || '',
    mobile: doc.mobile || '',
    jobTitle: doc.jobTitle || 'Contact',
    department: doc.department || '',
    companyId: compId,
    companyName: compName,
    isPrimaryContact: Boolean(doc.isPrimaryContact),
    assignedEmployeeId: empId,
    assignedEmployeeName: empName,
    originLeadId: doc.originLead?._id ? doc.originLead._id.toString() : doc.originLead?.toString(),
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
  };
};

export const contactService = {
  getContacts: async (params?: ContactFilterParams): Promise<{ contacts: Contact[]; total: number }> => {
    const queryParams: any = {};
    if (params) {
      if (params.search) queryParams.search = params.search;
      if (params.company) queryParams.company = params.company;
      if (params.assignedEmployee) queryParams.assignedEmployee = params.assignedEmployee;
      if (params.page) queryParams.page = params.page;
      if (params.limit) queryParams.limit = params.limit;
    }
    queryParams.limit = queryParams.limit || 100;

    const response = await apiClient.get('/contacts', { params: queryParams });
    const raw = response.data.data.contacts || [];
    const total = response.data.data.total || raw.length;

    return {
      contacts: raw.map(normalizeContact),
      total,
    };
  },

  getContactById: async (id: string): Promise<Contact> => {
    const response = await apiClient.get(`/contacts/${id}`);
    return normalizeContact(response.data.data.contact);
  },

  createContact: async (data: Partial<Contact>): Promise<Contact> => {
    const payload = {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      mobile: data.mobile,
      jobTitle: data.jobTitle,
      department: data.department,
      company: data.companyId || undefined,
      isPrimaryContact: data.isPrimaryContact,
      assignedEmployee: data.assignedEmployeeId || undefined,
    };

    const response = await apiClient.post('/contacts', payload);
    return normalizeContact(response.data.data.contact);
  },

  updateContact: async (id: string, updates: Partial<Contact>): Promise<Contact> => {
    const payload: any = { ...updates };
    if (updates.companyId !== undefined) {
      payload.company = updates.companyId || null;
    }
    if (updates.assignedEmployeeId !== undefined) {
      payload.assignedEmployee = updates.assignedEmployeeId || null;
    }

    const response = await apiClient.put(`/contacts/${id}`, payload);
    return normalizeContact(response.data.data.contact);
  },

  deleteContact: async (id: string): Promise<void> => {
    await apiClient.delete(`/contacts/${id}`);
  },
};
