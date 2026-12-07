import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Button, Alert, Tag, Select, message } from 'antd';
import { Send, FileText, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Quotation } from '../../types/crm';
import { quotationService } from '../../services/quotationService';
import { emailService } from '../../services/emailService';

const { TextArea } = Input;

interface SendQuotationModalProps {
  open: boolean;
  onClose: () => void;
  quotation: Quotation | null;
  onSuccess: (updated: Quotation) => void;
}

export const SendQuotationModal: React.FC<SendQuotationModalProps> = ({
  open,
  onClose,
  quotation,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [sending, setSending] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: templates = [] } = useQuery({
    queryKey: ['email-templates', 'active'],
    queryFn: () => emailService.getTemplates(true),
    enabled: open,
  });

  useEffect(() => {
    if (open && quotation) {
      setIdempotencyKey(`ui-${quotation.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      setDispatchError(null);
      form.setFieldsValue({
        templateCode: 'QUOTATION_SEND',
        recipientEmail: quotation.sentToEmail || quotation.contactEmail || '',
        cc: '',
        subject: `[WELCOME CRM] Commercial Proposal ${quotation.quotationNumber} (v${quotation.version}) – ${quotation.title}`,
        personalNote: `Please find attached our commercial sales proposal for ${quotation.title}. The quotation is valid until ${new Date(quotation.validUntil).toISOString().split('T')[0]}.`,
      });
    }
  }, [open, quotation, form]);

  if (!quotation) return null;

  const isPendingApproval = quotation.status === 'Pending Approval';

  const handleSend = async () => {
    try {
      setDispatchError(null);
      const values = await form.validateFields();
      setSending(true);

      const ccList = values.cc
        ? String(values.cc)
            .split(',')
            .map((e) => e.trim())
            .filter(Boolean)
        : undefined;

      const result = await quotationService.sendQuotationEmail(quotation.id, {
        to: values.recipientEmail.trim(),
        cc: ccList,
        subject: values.subject?.trim(),
        personalNote: values.personalNote?.trim(),
        templateCode: values.templateCode || 'QUOTATION_SEND',
        idempotencyKey,
      });

      queryClient.invalidateQueries({ queryKey: ['email-logs'] });

      if (result.deduplicated) {
        message.info(`Duplicate dispatch prevented; quotation ${quotation.quotationNumber} was already processed.`);
      } else if (result.emailLog?.status === 'RETRYING') {
        message.warning(
          `Temporary gateway glitch on initial send; ${quotation.quotationNumber} PDF is queued for automatic retry.`
        );
      } else {
        message.success(
          `Quotation ${quotation.quotationNumber} PDF emailed successfully to ${values.recipientEmail.trim()}`
        );
      }

      onSuccess(result.quotation);
      onClose();
    } catch (err: any) {
      if (err?.errorFields) return;
      const errMsg =
        err?.response?.data?.message || err?.message || 'Failed to dispatch quotation email';
      setDispatchError(errMsg);
      message.error(errMsg);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 17, fontWeight: 700 }}>
          <Send color="#2563eb" size={19} />
          <span>Email Commercial Proposal (PDF Attachment)</span>
        </div>
      }
      open={open}
      onCancel={onClose}
      width="min(650px, 96vw)"
      centered
      styles={{ body: { maxHeight: '66vh', overflowY: 'auto', paddingRight: 4 } }}
      footer={[
        <Button key="cancel" onClick={onClose} disabled={sending}>
          Cancel
        </Button>,
        <Button
          key="submit"
          type="primary"
          icon={<Send size={16} />}
          loading={sending}
          disabled={isPendingApproval}
          onClick={handleSend}
        >
          Send Quotation PDF
        </Button>,
      ]}
      destroyOnHidden
    >
      <div style={{ paddingTop: 6 }}>
        {isPendingApproval ? (
          <Alert
            message="Quotation Blocked from Sending"
            description="This quotation has an effective discount exceeding 15% and is currently Pending Approval. A Sales Manager or Administrator must approve the discount before it can be emailed."
            type="error"
            showIcon
            icon={<ShieldAlert size={20} color="#dc2626" />}
            style={{ marginBottom: 14 }}
          />
        ) : (
          <Alert
            message="Live Email Delivery with Attached PDF"
            description="Generates the official vector quotation PDF and dispatches it through your configured SMTP or Amazon SES gateway with idempotency protection and retry logging."
            type="info"
            showIcon
            icon={<CheckCircle2 size={18} color="#2563eb" />}
            style={{ marginBottom: 14 }}
          />
        )}

        {dispatchError && (
          <Alert
            type="error"
            showIcon
            message="Email Dispatch Error"
            description={dispatchError}
            style={{ marginBottom: 14 }}
          />
        )}

        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            padding: 12,
            marginBottom: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: '#64748b', fontWeight: 600 }}>Document:</span>
            <span style={{ fontWeight: 700 }}>
              {quotation.quotationNumber} (v{quotation.version})
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: '#64748b', fontWeight: 600 }}>Client Account:</span>
            <span>{quotation.companyName}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: '#64748b', fontWeight: 600 }}>Total Valuation:</span>
            <span style={{ fontWeight: 700, color: '#1d4ed8', fontFamily: 'monospace' }}>
              {quotation.currency}{' '}
              {quotation.grandTotal.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
          <div style={{ paddingTop: 6, borderTop: '1px solid #e2e8f0' }}>
            <Tag color="blue" icon={<FileText size={12} style={{ display: 'inline', marginRight: 4 }} />}>
              Attachment: {quotation.quotationNumber}_v{quotation.version}.pdf
            </Tag>
          </div>
        </div>

        <Form form={form} layout="vertical">
          {templates.length > 0 && (
            <Form.Item name="templateCode" label="Email Template">
              <Select
                options={templates.map((t) => ({
                  label: `${t.name} (${t.code})`,
                  value: t.code,
                }))}
                onChange={(code) => {
                  const chosen = templates.find((t) => t.code === code);
                  if (chosen) {
                    const mergedSubj = chosen.subject
                      .replace(/\{\{quotationNumber\}\}/g, quotation.quotationNumber)
                      .replace(/\{\{version\}\}/g, String(quotation.version))
                      .replace(/\{\{title\}\}/g, quotation.title)
                      .replace(/\{\{companyName\}\}/g, quotation.companyName);
                    form.setFieldsValue({ subject: mergedSubj });
                  }
                }}
              />
            </Form.Item>
          )}

          <Form.Item
            name="recipientEmail"
            label="Client Recipient Email"
            rules={[
              { required: true, message: 'Recipient email is required' },
              { type: 'email', message: 'Enter a valid email address' },
            ]}
          >
            <Input size="large" placeholder="recipient@client.qa" />
          </Form.Item>

          <Form.Item name="cc" label="CC Recipients (Optional, comma-separated)">
            <Input placeholder="finance@client.qa, manager@client.qa" />
          </Form.Item>

          <Form.Item
            name="subject"
            label="Email Subject Line"
            rules={[{ required: true, message: 'Subject line is required' }]}
          >
            <Input size="large" />
          </Form.Item>

          <Form.Item name="personalNote" label="Personalized Cover Message">
            <TextArea rows={4} />
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
};
