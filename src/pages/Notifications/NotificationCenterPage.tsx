import React, { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Pagination,
  Row,
  Segmented,
  Select,
  Space,
  Spin,
  Statistic,
  Tag,
  message,
} from 'antd';
import {
  Bell,
  CheckCheck,
  Check,
  ExternalLink,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '../../services/notificationService';
import { NotificationCategory, NotificationItem } from '../../types/crm';

interface NotificationCenterPageProps {
  onNavigateDeepLink: (actionUrl?: string) => void;
  initialReadFilter?: 'all' | 'unread' | 'read';
}

const PRIORITY_COLORS: Record<string, string> = {
  URGENT: 'red',
  HIGH: 'orange',
  MEDIUM: 'blue',
  LOW: 'default',
};

const CATEGORY_COLORS: Record<string, string> = {
  LEAD: 'geekblue',
  TASK: 'purple',
  QUOTATION: 'cyan',
  DEAL: 'green',
  SYSTEM: 'gold',
};

export const NotificationCenterPage: React.FC<NotificationCenterPageProps> = ({
  onNavigateDeepLink,
  initialReadFilter = 'all',
}) => {
  const queryClient = useQueryClient();
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>(initialReadFilter);
  const [categoryFilter, setCategoryFilter] = useState<NotificationCategory | ''>('');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  React.useEffect(() => {
    setReadFilter(initialReadFilter);
    setPage(1);
  }, [initialReadFilter]);

  const isReadQueryParam = readFilter === 'all' ? '' : readFilter === 'read';

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications', 'center', readFilter, categoryFilter, page],
    queryFn: () =>
      notificationService.getNotifications({
        isRead: isReadQueryParam,
        category: categoryFilter,
        page,
        limit: pageSize,
      }),
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => message.error('Failed to update notification status'),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationService.markAllAsRead,
    onSuccess: (count) => {
      message.success(`Marked ${count} notification(s) as read`);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => message.error('Failed to mark all notifications as read'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => notificationService.deleteNotification(id),
    onSuccess: () => {
      message.success('Notification removed');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => message.error('Failed to remove notification'),
  });

  const notifications = data?.notifications || [];
  const total = data?.total || 0;
  const unreadCount = data?.unreadCount || 0;

  const handleOpenLink = (item: NotificationItem) => {
    if (!item.isRead) {
      markAsReadMutation.mutate(item.id);
    }
    if (item.actionUrl) {
      onNavigateDeepLink(item.actionUrl);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: 1120, margin: '0 auto' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={22} color="var(--crm-brand, #4f46e5)" />
            Notification Center
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'var(--crm-text-muted)' }}>
            Real-time event alerts, automated reminders, and workflow notifications scoped to your account.
          </p>
        </div>

        <Space wrap>
          <Button icon={<RefreshCw size={15} />} onClick={() => refetch()}>
            Refresh
          </Button>
          <Button
            type="primary"
            icon={<CheckCheck size={15} />}
            loading={markAllMutation.isPending}
            disabled={unreadCount === 0}
            onClick={() => markAllMutation.mutate()}
          >
            Mark All as Read
          </Button>
        </Space>
      </div>

      {/* Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={8}>
          <Card size="small" className="crm-glass-card">
            <Statistic title="Filtered Total" value={total} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small" className="crm-glass-card">
            <Statistic
              title="Unread Alerts"
              value={unreadCount}
              valueStyle={{ color: unreadCount > 0 ? '#2563eb' : '#10b981' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small" className="crm-glass-card">
            <Statistic
              title="Urgent / High on Page"
              value={notifications.filter((n) => n.priority === 'URGENT' || n.priority === 'HIGH').length}
              valueStyle={{ color: '#ea580c' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Filter Bar */}
      <Card size="small" className="crm-glass-card" style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ maxWidth: '100%', overflowX: 'auto' }}>
            <Segmented
              value={readFilter}
              onChange={(val) => {
                setReadFilter(val as any);
                setPage(1);
              }}
              options={[
                { label: 'All', value: 'all' },
                { label: `Unread (${unreadCount})`, value: 'unread' },
                { label: 'Read', value: 'read' },
              ]}
            />
          </div>

          <Select
            style={{ minWidth: 200 }}
            value={categoryFilter}
            onChange={(val) => {
              setCategoryFilter(val);
              setPage(1);
            }}
            options={[
              { label: 'All Categories', value: '' },
              { label: 'Leads', value: 'LEAD' },
              { label: 'Tasks & Reminders', value: 'TASK' },
              { label: 'Quotations', value: 'QUOTATION' },
              { label: 'Deals & Pipeline', value: 'DEAL' },
              { label: 'System Alerts', value: 'SYSTEM' },
            ]}
          />
        </div>
      </Card>

      {/* Notification List */}
      <Card className="crm-glass-card">
        {isLoading ? (
          <div style={{ padding: 48, textAlign: 'center' }}>
            <Spin size="large" />
            <div style={{ marginTop: 10, fontSize: 13, color: 'var(--crm-text-muted)' }}>
              Loading notifications...
            </div>
          </div>
        ) : isError ? (
          <Alert
            type="error"
            showIcon
            message="Failed to load notifications"
            description={(error as any)?.response?.data?.message || 'Unable to fetch notification history.'}
            action={
              <Button size="small" onClick={() => refetch()}>
                Retry
              </Button>
            }
          />
        ) : notifications.length === 0 ? (
          <Empty description="No notifications match your selected filters." style={{ padding: '40px 0' }} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {notifications.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: '14px 16px',
                  borderRadius: 10,
                  border: '1px solid',
                  borderColor: item.isRead ? 'var(--crm-border-subtle, #e2e8f0)' : '#93c5fd',
                  background: item.isRead ? 'var(--crm-surface, #ffffff)' : 'rgba(37, 99, 235, 0.05)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    {!item.isRead && <Tag color="blue">UNREAD</Tag>}
                    <Tag color={CATEGORY_COLORS[item.category] || 'default'}>{item.category}</Tag>
                    <Tag color={PRIORITY_COLORS[item.priority] || 'default'}>{item.priority}</Tag>
                    <span style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{item.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--crm-text-secondary)' }}>{item.message}</div>
                </div>

                <Space wrap>
                  {item.actionUrl && (
                    <Button
                      size="small"
                      type="primary"
                      ghost
                      icon={<ExternalLink size={14} />}
                      onClick={() => handleOpenLink(item)}
                    >
                      Open Record
                    </Button>
                  )}
                  {!item.isRead && (
                    <Button
                      size="small"
                      icon={<Check size={14} />}
                      loading={markAsReadMutation.isPending}
                      onClick={() => markAsReadMutation.mutate(item.id)}
                    >
                      Mark Read
                    </Button>
                  )}
                  <Button
                    size="small"
                    danger
                    type="text"
                    icon={<Trash2 size={14} />}
                    loading={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(item.id)}
                  />
                </Space>
              </div>
            ))}

            {total > pageSize && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                <Pagination
                  current={page}
                  pageSize={pageSize}
                  total={total}
                  onChange={(p) => setPage(p)}
                  showSizeChanger={false}
                />
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
};
