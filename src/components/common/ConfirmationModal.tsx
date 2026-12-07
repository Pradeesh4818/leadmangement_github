import React from 'react';
import { Modal, Button } from 'antd';
import { AlertTriangle, AlertCircle, CheckCircle, Info } from 'lucide-react';

interface ConfirmationModalProps {
  open: boolean;
  title: string;
  content: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info' | 'success';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  open,
  title,
  content,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'warning',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  let icon = <AlertTriangle size={22} color="#f59e0b" />;
  let buttonType: 'primary' | 'default' = 'primary';
  let danger = false;

  if (type === 'danger') {
    icon = <AlertCircle size={22} color="#ef4444" />;
    danger = true;
  } else if (type === 'success') {
    icon = <CheckCircle size={22} color="#10b981" />;
  } else if (type === 'info') {
    icon = <Info size={22} color="#3b82f6" />;
  }

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      closable={!loading}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button onClick={onCancel} disabled={loading}>
            {cancelText}
          </Button>
          <Button
            type={buttonType}
            danger={danger}
            loading={loading}
            onClick={onConfirm}
            style={{ fontWeight: 600 }}
          >
            {confirmText}
          </Button>
        </div>
      }
      width={440}
    >
      <div style={{ display: 'flex', gap: 14, paddingTop: 10 }}>
        <div style={{ flexShrink: 0 }}>{icon}</div>
        <div>
          <h4 style={{ margin: '0 0 6px 0', fontSize: 16, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
            {title}
          </h4>
          <div style={{ fontSize: 13, color: 'var(--crm-text-secondary)', lineHeight: 1.5 }}>
            {content}
          </div>
        </div>
      </div>
    </Modal>
  );
};
