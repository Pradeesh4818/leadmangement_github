import React from 'react';
import {
  Alert,
  Button,
  Drawer,
  Empty,
  Space,
  Spin,
  Tag,
  Tooltip,
  message,
} from 'antd';
import { FileText, Mail, RefreshCw, RotateCw } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { emailService } from '../../services/emailService';
import { EmailLog } from '../../types/crm';

interface EmailLogDrawerProps {
  open: boolean;
  onClose: () => void;
  quotationId?: string;
  quotationNumber?: string;
}

const STATUS_TAG_COLORS: Record<string, string> = {
  SENT: 'success',
  QUEUED: 'default',
  PROCESSING: 'processing',
  RETRYING: 'warning',
  FAILED: 'error',
};

export const EmailLogDrawer: React.FC<EmailLogDrawerProps> = ({
  open,
  onClose,
  quotationId,
  quotationNumber,
}) => {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['email-logs', quotationId || 'all'],
    queryFn: () =>
      emailService.getEmailLogs({
        referenceModel: quotationId ? 'Quotation' : undefined,
        referenceId: quotationId,
        page: 1,
        limit: 50,
      }),
    enabled: open,
  });

  const retryMutation = useMutation({
    mutationFn: (logId: string) => emailService.retryEmailLog(logId),
    onSuccess: (updatedLog) => {
      message.success(`Retry processed (status: ${updatedLog.status})`);
      queryClient.invalidateQueries({ queryKey: ['email-logs'] });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Retry attempt failed');
    },
  });

  const logs: EmailLog[] = data?.logs || [];

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Mail size={18} color="#2563eb" />
          <span>
            {quotationNumber
              ? `Email Delivery History (${quotationNumber})`
              : 'Email Delivery Logs'}
          </span>
        </div>
      }
      open={open}
      onClose={onClose}
      width="min(680px, 100vw)"
      extra={
        <Button icon={<RefreshCw size={14} />} size="small" onClick={() => refetch()}>
          Refresh
        </Button>
      }
    >
      {isLoading ? (
        <div style={{ padding: 48, textAlign: 'center' }}>
          <Spin />
          <div style={{ marginTop: 10, fontSize: 13, color: '#64748b' }}>
            Loading email delivery logs...
          </div>
        </div>
      ) : isError ? (
        <Alert
          type="error"
          showIcon
          message="Could not load email logs"
          description={(error as any)?.response?.data?.message || 'Unexpected API error'}
          action={
            <Button size="small" onClick={() => refetch()}>
              Retry
            </Button>
          }
        />
      ) : logs.length === 0 ? (
        <Empty
          description={
            quotationNumber
              ? `No email dispatches recorded yet for ${quotationNumber}.`
              : 'No email dispatches found.'
          }
          style={{ marginTop: 48 }}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {logs.map((log) => (
            <div
              key={log._id}
              style={{
                border: '1px solid var(--crm-border-subtle, #e2e8f0)',
                borderRadius: 10,
                padding: 14,
                background: 'var(--crm-surface, #ffffff)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <Space wrap size={6}>
                  <Tag color={STATUS_TAG_COLORS[log.status] || 'default'}>{log.status}</Tag>
                  <Tag color="geekblue">{log.provider}</Tag>
                  <Tag>
                    Attempts: {log.attempts} / {log.maxAttempts}
                  </Tag>
                </Space>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  {new Date(log.dispatchedAt || log.createdAt).toLocaleString()}
                </span>
              </div>

              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{log.subject}</div>
              <div style={{ fontSize: 13, color: '#334155', marginBottom: 6 }}>
                Recipient: <strong>{log.recipientEmail}</strong>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                {log.hasAttachment && (
                  <Tag color="blue" icon={<FileText size={12} style={{ display: 'inline', marginRight: 4 }} />}>
                    {log.attachmentFileName || 'PDF Attachment'}
                  </Tag>
                )}
                {log.providerMessageId && (
                  <Tooltip title="Provider Gateway Message ID">
                    <span style={{ fontSize: 11, fontFamily: 'monospace', color: '#64748b' }}>
                      ID: {log.providerMessageId}
                    </span>
                  </Tooltip>
                )}
              </div>

              {log.errorMessage && (
                <Alert
                  type="error"
                  showIcon
                  message={log.errorMessage}
                  style={{ marginTop: 10, fontSize: 12 }}
                />
              )}

              {log.status === 'RETRYING' && log.nextRetryAt && (
                <div style={{ marginTop: 8, fontSize: 12, color: '#d97706' }}>
                  Next automatic retry scheduled: {new Date(log.nextRetryAt).toLocaleString()}
                </div>
              )}

              {(log.status === 'FAILED' || log.status === 'RETRYING') &&
                log.attempts < log.maxAttempts && (
                  <div style={{ marginTop: 10 }}>
                    <Button
                      size="small"
                      icon={<RotateCw size={13} />}
                      loading={retryMutation.isPending}
                      onClick={() => retryMutation.mutate(log._id)}
                    >
                      Retry Delivery Now
                    </Button>
                  </div>
                )}
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
};
