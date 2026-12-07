import React, { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Empty,
  Form,
  Input,
  Modal,
  Space,
  Spin,
  Switch,
  Tag,
  message,
} from 'antd';
import { ArrowLeft, Edit3, Eye, FileCode2, Plus, RefreshCw } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { emailService } from '../../services/emailService';
import { EmailTemplate } from '../../types/crm';
import { useAuthStore } from '../../store/authStore';

const { TextArea } = Input;

interface EmailTemplatesPageProps {
  onBackToSettings?: () => void;
}

const SAMPLE_MERGE_DATA: Record<string, string> = {
  recipientName: 'Nasser Al-Kuwari',
  quotationNumber: 'QUO-00042',
  version: '1',
  title: 'Enterprise Port Cloud Licensing',
  companyName: 'Qatar Marine Logistics',
  currency: 'QAR',
  grandTotal: '95,184.13',
  validUntil: '2026-12-31',
  personalNote: 'Please review the attached commercial proposal.',
  senderName: 'Sarah Connors',
  provider: 'SMTP',
  timestamp: new Date().toISOString(),
};

export const EmailTemplatesPage: React.FC<EmailTemplatesPageProps> = ({
  onBackToSettings,
}) => {
  const queryClient = useQueryClient();
  const [form] = Form.useForm();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplate | null>(null);

  const currentUser = useAuthStore((s) => s.user);
  const roleName = (currentUser?.role?.name || '').toUpperCase();
  const canEdit = roleName === 'ADMIN' || roleName === 'MANAGER';

  const { data: templates = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['email-templates'],
    queryFn: () => emailService.getTemplates(false),
  });

  const saveMutation = useMutation({
    mutationFn: (values: any) => {
      if (editingTemplate) {
        return emailService.updateTemplate(editingTemplate._id, values);
      }
      return emailService.createTemplate({
        ...values,
        availableMergeTags: [
          'recipientName',
          'quotationNumber',
          'version',
          'title',
          'companyName',
          'currency',
          'grandTotal',
          'validUntil',
          'personalNote',
          'senderName',
        ],
      });
    },
    onSuccess: () => {
      message.success(editingTemplate ? 'Email template updated' : 'Email template created');
      setEditorOpen(false);
      setEditingTemplate(null);
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Failed to save template');
    },
  });

  const openCreateModal = () => {
    setEditingTemplate(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true });
    setEditorOpen(true);
  };

  const openEditModal = (tpl: EmailTemplate) => {
    setEditingTemplate(tpl);
    form.setFieldsValue({
      code: tpl.code,
      name: tpl.name,
      description: tpl.description,
      subject: tpl.subject,
      htmlBody: tpl.htmlBody,
      isActive: tpl.isActive,
    });
    setEditorOpen(true);
  };

  const renderSamplePreview = (str: string) =>
    str.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, k) => SAMPLE_MERGE_DATA[k] || `[${k}]`);

  return (
    <div style={{ padding: 20, maxWidth: 1120, margin: '0 auto' }}>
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
            <FileCode2 size={22} color="var(--crm-brand, #4f46e5)" />
            Email Templates & Merge Tags
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'var(--crm-text-muted)' }}>
            Manage standardized commercial quotation and system notification templates.
          </p>
        </div>

        <Space wrap>
          {onBackToSettings && (
            <Button icon={<ArrowLeft size={15} />} onClick={onBackToSettings}>
              Gateway Settings
            </Button>
          )}
          <Button icon={<RefreshCw size={15} />} onClick={() => refetch()}>
            Refresh
          </Button>
          {canEdit && (
            <Button type="primary" icon={<Plus size={15} />} onClick={openCreateModal}>
              New Template
            </Button>
          )}
        </Space>
      </div>

      {isLoading ? (
        <Card className="crm-glass-card">
          <div style={{ padding: 48, textAlign: 'center' }}>
            <Spin size="large" />
            <div style={{ marginTop: 10, fontSize: 13, color: 'var(--crm-text-muted)' }}>
              Loading email templates...
            </div>
          </div>
        </Card>
      ) : isError ? (
        <Alert
          type="error"
          showIcon
          message="Failed to load templates"
          description={(error as any)?.response?.data?.message || 'Unexpected error'}
        />
      ) : templates.length === 0 ? (
        <Card className="crm-glass-card">
          <Empty description="No email templates found." />
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {templates.map((tpl) => (
            <Card key={tpl._id} className="crm-glass-card">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                }}
              >
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: 16 }}>{tpl.name}</span>
                    <Tag color="geekblue" style={{ fontFamily: 'monospace' }}>
                      {tpl.code}
                    </Tag>
                    {tpl.isSystem && <Tag color="purple">System</Tag>}
                    <Tag color={tpl.isActive ? 'success' : 'default'}>
                      {tpl.isActive ? 'Active' : 'Inactive'}
                    </Tag>
                  </div>
                  {tpl.description && (
                    <div style={{ fontSize: 13, color: 'var(--crm-text-muted)', marginBottom: 6 }}>
                      {tpl.description}
                    </div>
                  )}
                  <div style={{ fontSize: 13, marginBottom: 8 }}>
                    <strong>Subject:</strong> {tpl.subject}
                  </div>
                  {tpl.availableMergeTags?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {tpl.availableMergeTags.map((tag) => (
                        <Tag key={tag} style={{ fontFamily: 'monospace', fontSize: 11 }}>
                          {`{{${tag}}}`}
                        </Tag>
                      ))}
                    </div>
                  )}
                </div>

                <Space wrap>
                  <Button icon={<Eye size={14} />} onClick={() => setPreviewTemplate(tpl)}>
                    Preview
                  </Button>
                  {canEdit && (
                    <Button icon={<Edit3 size={14} />} onClick={() => openEditModal(tpl)}>
                      Edit
                    </Button>
                  )}
                </Space>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        title={editingTemplate ? `Edit Template: ${editingTemplate.code}` : 'Create Email Template'}
        open={editorOpen}
        onCancel={() => setEditorOpen(false)}
        width="min(760px, 96vw)"
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
        okText="Save Template"
      >
        <Form form={form} layout="vertical" onFinish={(v) => saveMutation.mutate(v)}>
          <Form.Item
            label="Template Code"
            name="code"
            rules={[{ required: true, message: 'Code is required' }]}
          >
            <Input disabled={Boolean(editingTemplate)} placeholder="QUOTATION_FOLLOWUP" />
          </Form.Item>
          <Form.Item
            label="Template Name"
            name="name"
            rules={[{ required: true, message: 'Name is required' }]}
          >
            <Input placeholder="Quotation Follow-up Template" />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input placeholder="Optional summary of when this template is used" />
          </Form.Item>
          <Form.Item
            label="Email Subject"
            name="subject"
            rules={[{ required: true, message: 'Subject is required' }]}
          >
            <Input placeholder="Commercial Proposal {{quotationNumber}} – {{title}}" />
          </Form.Item>
          <Form.Item
            label="HTML Body"
            name="htmlBody"
            rules={[{ required: true, message: 'HTML Body is required' }]}
            extra="Supports merge tags: {{recipientName}}, {{quotationNumber}}, {{version}}, {{title}}, {{companyName}}, {{currency}}, {{grandTotal}}, {{validUntil}}, {{personalNote}}, {{senderName}}"
          >
            <TextArea rows={10} style={{ fontFamily: 'monospace', fontSize: 12 }} />
          </Form.Item>
          <Form.Item label="Active" name="isActive" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      {/* Safe Sandboxed HTML Preview Modal */}
      <Modal
        title={previewTemplate ? `Preview: ${previewTemplate.name}` : 'Preview'}
        open={Boolean(previewTemplate)}
        onCancel={() => setPreviewTemplate(null)}
        footer={[
          <Button key="close" onClick={() => setPreviewTemplate(null)}>
            Close
          </Button>,
        ]}
        width="min(720px, 96vw)"
      >
        {previewTemplate && (
          <div>
            <div style={{ marginBottom: 12, padding: 10, background: '#f8fafc', borderRadius: 6 }}>
              <strong>Rendered Subject:</strong> {renderSamplePreview(previewTemplate.subject)}
            </div>
            <iframe
              title="Email Template Preview"
              sandbox=""
              srcDoc={renderSamplePreview(previewTemplate.htmlBody)}
              style={{
                width: '100%',
                height: 380,
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                background: '#fff',
              }}
            />
          </div>
        )}
      </Modal>
    </div>
  );
};
