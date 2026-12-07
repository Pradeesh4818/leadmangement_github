import { apiClient } from './apiClient';
import { NotificationItem, NotificationCategory, NotificationPriority } from '../types/crm';

export interface GetNotificationsParams {
  isRead?: boolean | '';
  category?: NotificationCategory | '';
  priority?: NotificationPriority | '';
  page?: number;
  limit?: number;
}

const normalizeNotification = (doc: any): NotificationItem => ({
  ...doc,
  id: doc._id ? String(doc._id) : String(doc.id || ''),
  _id: doc._id ? String(doc._id) : String(doc.id || ''),
});

export const notificationService = {
  getNotifications: async (
    params: GetNotificationsParams = {}
  ): Promise<{
    notifications: NotificationItem[];
    unreadCount: number;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  }> => {
    const query: Record<string, any> = {};
    if (params.isRead !== undefined && params.isRead !== '') query.isRead = params.isRead;
    if (params.category) query.category = params.category;
    if (params.priority) query.priority = params.priority;
    if (params.page) query.page = params.page;
    if (params.limit) query.limit = params.limit;

    const response = await apiClient.get('/notifications', { params: query });
    const data = response.data.data || {};
    const meta = response.data.meta || {};

    return {
      notifications: (data.notifications || []).map(normalizeNotification),
      unreadCount: Number(data.unreadCount) || 0,
      page: Number(meta.page) || 1,
      limit: Number(meta.limit) || 20,
      total: Number(meta.total) || 0,
      totalPages: Number(meta.totalPages) || 1,
    };
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await apiClient.get('/notifications/unread-count');
    return Number(response.data?.data?.unreadCount) || 0;
  },

  markAsRead: async (notificationId: string): Promise<NotificationItem> => {
    const response = await apiClient.patch(`/notifications/${notificationId}/read`);
    return normalizeNotification(response.data.data.notification);
  },

  markAllAsRead: async (): Promise<number> => {
    const response = await apiClient.post('/notifications/mark-all-read');
    return Number(response.data?.data?.modifiedCount) || 0;
  },

  deleteNotification: async (notificationId: string): Promise<void> => {
    await apiClient.delete(`/notifications/${notificationId}`);
  },
};
