import { apiClient } from './apiClient';
import { EmailSetting, EmailTemplate, EmailLog, EmailLogStatus } from '../types/crm';

export const emailService = {
  getSettings: async (): Promise<EmailSetting> => {
    const response = await apiClient.get('/email/settings');
    return response.data.data.settings;
  },

  updateSettings: async (payload: Partial<EmailSetting>): Promise<EmailSetting> => {
    const response = await apiClient.put('/email/settings', payload);
    return response.data.data.settings;
  },

  verifySettings: async (): Promise<{ success: boolean; provider: string; message: string }> => {
    const response = await apiClient.post('/email/settings/verify');
    return response.data.data.verification;
  },

  sendTestEmail: async (to: string): Promise<{ emailLog: EmailLog }> => {
    const response = await apiClient.post('/email/settings/test', { to });
    return response.data.data;
  },

  getTemplates: async (activeOnly = false): Promise<EmailTemplate[]> => {
    const response = await apiClient.get('/email/templates', {
      params: activeOnly ? { activeOnly: 'true' } : undefined,
    });
    return response.data.data.templates || [];
  },

  createTemplate: async (payload: {
    code: string;
    name: string;
    description?: string;
    subject: string;
    htmlBody: string;
    availableMergeTags?: string[];
    isActive?: boolean;
  }): Promise<EmailTemplate> => {
    const response = await apiClient.post('/email/templates', payload);
    return response.data.data.template;
  },

  updateTemplate: async (
    id: string,
    payload: Partial<EmailTemplate>
  ): Promise<EmailTemplate> => {
    const response = await apiClient.put(`/email/templates/${id}`, payload);
    return response.data.data.template;
  },

  getEmailLogs: async (params?: {
    status?: EmailLogStatus | '';
    referenceModel?: string;
    referenceId?: string;
    recipientEmail?: string;
    page?: number;
    limit?: number;
  }): Promise<{ logs: EmailLog[]; total: number; page: number; totalPages: number }> => {
    const response = await apiClient.get('/email/logs', { params });
    const data = response.data.data || {};
    const meta = response.data.meta || {};
    return {
      logs: data.logs || [],
      total: Number(meta.total) || 0,
      page: Number(meta.page) || 1,
      totalPages: Number(meta.totalPages) || 1,
    };
  },

  retryEmailLog: async (logId: string): Promise<EmailLog> => {
    const response = await apiClient.post(`/email/logs/${logId}/retry`);
    return response.data.data.emailLog;
  },
};
