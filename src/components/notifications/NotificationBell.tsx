import React, { useState } from 'react';
import { Badge, Button, Empty, Popover, Spin, Tag, Tooltip, message } from 'antd';
import { Bell, CheckCheck, ExternalLink, AlertCircle, Inbox } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '../../services/notificationService';
import { NotificationItem } from '../../types/crm';

interface NotificationBellProps {
  onNavigateDeepLink: (actionUrl?: string) => void;
  onOpenNotificationCenter: () => void;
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

export const NotificationBell: React.FC<NotificationBellProps> = ({
  onNavigateDeepLink,
  onOpenNotificationCenter,
}) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: notificationService.getUnreadCount,
    refetchInterval: 15000,
  });

  const {
    data: previewData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['notifications', 'bell-preview'],
    queryFn: () => notificationService.getNotifications({ page: 1, limit: 8 }),
    enabled: open,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: notificationService.markAllAsRead,
    onSuccess: (count) => {
      message.success(count > 0 ? `Marked ${count} notifications as read` : 'All notifications already read');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => {
      message.error('Failed to mark notifications as read');
    },
  });

  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      markReadMutation.mutate(item.id);
    }
    setOpen(false);
    if (item.actionUrl) {
      onNavigateDeepLink(item.actionUrl);
    } else {
      onOpenNotificationCenter();
    }
  };

  const formatTimeAgo = (iso: string) => {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const notifications = previewData?.notifications || [];

  const popoverContent = (
    <div style={{ width: 'min(380px, 88vw)' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 10,
          borderBottom: '1px solid var(--crm-border-subtle, #e2e8f0)',
          marginBottom: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
          {unreadCount > 0 && (
            <Tag color="blue" style={{ margin: 0, borderRadius: 10, fontSize: 11 }}>
              {unreadCount} unread
            </Tag>
          )}
        </div>
        <Button
          type="link"
          size="small"
          icon={<CheckCheck size={14} />}
          loading={markAllMutation.isPending}
          disabled={unreadCount === 0}
          onClick={() => markAllMutation.mutate()}
          style={{ padding: 0, display: 'flex', alignItems: 'center', gap: 4 }}
        >
          Mark all read
        </Button>
      </div>

      {isLoading ? (
        <div style={{ padding: 32, textAlign: 'center' }}>
          <Spin size="small" />
        </div>
      ) : isError ? (
        <div style={{ padding: 20, textAlign: 'center', color: '#ef4444' }}>
          <AlertCircle size={20} style={{ margin: '0 auto 6px auto' }} />
          <div style={{ fontSize: 12, marginBottom: 8 }}>Failed to load notifications</div>
          <Button size="small" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : notifications.length === 0 ? (
        <Empty
          image={<Inbox size={32} style={{ color: '#94a3b8', margin: '0 auto' }} />}
          description={<span style={{ fontSize: 12, color: '#64748b' }}>You are all caught up!</span>}
          style={{ margin: '20px 0' }}
        />
      ) : (
        <div style={{ maxHeight: 360, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => handleNotificationClick(item)}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: item.isRead ? 'var(--crm-border-subtle, #e2e8f0)' : '#bfdbfe',
                background: item.isRead ? 'transparent' : 'rgba(59, 130, 246, 0.06)',
                transition: 'background 150ms ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {!item.isRead && (
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: '#2563eb',
                        display: 'inline-block',
                      }}
                    />
                  )}
                  <Tag color={CATEGORY_COLORS[item.category] || 'default'} style={{ margin: 0, fontSize: 10 }}>
                    {item.category}
                  </Tag>
                  <Tag color={PRIORITY_COLORS[item.priority] || 'default'} style={{ margin: 0, fontSize: 10 }}>
                    {item.priority}
                  </Tag>
                </div>
                <span style={{ fontSize: 11, color: '#64748b' }}>{formatTimeAgo(item.createdAt)}</span>
              </div>

              <div style={{ fontWeight: item.isRead ? 500 : 700, fontSize: 13, marginBottom: 2 }}>
                {item.title}
              </div>
              <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.4 }}>{item.message}</div>

              {item.actionUrl && (
                <div style={{ marginTop: 6, fontSize: 11, color: '#2563eb', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ExternalLink size={11} />
                  Open details
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div
        style={{
          marginTop: 10,
          paddingTop: 8,
          borderTop: '1px solid var(--crm-border-subtle, #e2e8f0)',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Button
          type="link"
          block
          onClick={() => {
            setOpen(false);
            onOpenNotificationCenter();
          }}
        >
          Open Notification Center
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      content={popoverContent}
      trigger="click"
      open={open}
      onOpenChange={(visible) => setOpen(visible)}
      placement="bottomRight"
    >
      <Tooltip
        title={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        open={open ? false : undefined}
      >
        <Badge
          count={unreadCount}
          size="small"
          offset={[-2, 4]}
          overflowCount={99}
          style={{ pointerEvents: 'none' }}
        >
          <Button
            aria-label="Notifications"
            icon={<Bell size={16} />}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderColor: 'var(--crm-border)',
            }}
          />
        </Badge>
      </Tooltip>
    </Popover>
  );
};
