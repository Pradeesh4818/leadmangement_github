import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Radio,
  Row,
  Space,
  Spin,
  Switch,
  Tag,
  message,
} from 'antd';
import {
  CheckCircle2,
  FileCode2,
  History,
  Lock,
  Mail,
  Save,
  Send,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { emailService } from '../../services/emailService';
import { useAuthStore } from '../../store/authStore';
import { EmailLogDrawer } from '../../components/email/EmailLogDrawer';

interface EmailSettingsPageProps {
  onOpenTemplates?: () => void;
}

export const EmailSettingsPage: React.FC<EmailSettingsPageProps> = ({
  onOpenTemplates,
}) => {
  const [form] = Form.useForm();
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [logDrawerOpen, setLogDrawerOpen] = useState(false);

  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const roleName = (currentUser?.role?.name || '').toUpperCase();
  const isPrivileged = roleName === 'ADMIN' || roleName === 'MANAGER';

  const provider = Form.useWatch('provider', form) || 'SMTP';

  const { data: settings, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['email-settings'],
    queryFn: emailService.getSettings,
    enabled: isPrivileged,
  });

  useEffect(() => {
    if (settings) {
      form.setFieldsValue({
        provider: settings.provider || 'SMTP',
        isActive: settings.isActive !== false,
        fromName: settings.fromName || 'WELCOME TRADING CRM',
        fromEmail: settings.fromEmail || '',
        replyToEmail: settings.replyToEmail || '',
        smtpHost: settings.smtpHost || '',
        smtpPort: settings.smtpPort || 587,
        smtpSecure: Boolean(settings.smtpSecure),
        smtpUser: settings.smtpUser || '',
        smtpPassword: settings.hasSmtpPassword ? '••••••••' : '',
        sesRegion: settings.sesRegion || 'us-east-1',
        sesAccessKeyId: settings.sesAccessKeyId || '',
        sesSecretKey: settings.hasSesSecretKey ? '••••••••' : '',
      });
    }
    if (currentUser?.email && !testEmailAddress) {
      setTestEmailAddress(currentUser.email);
    }
  }, [settings, currentUser, form]);

  const saveMutation = useMutation({
    mutationFn: (values: any) => emailService.updateSettings(values),
    onSuccess: () => {
      message.success('Email gateway settings saved and encrypted cleanly');
      queryClient.invalidateQueries({ queryKey: ['email-settings'] });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Failed to save email settings');
    },
  });

  const verifyMutation = useMutation({
    mutationFn: emailService.verifySettings,
    onSuccess: (res) => {
      message.success(res.message || 'Gateway connection verified successfully');
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Gateway connection verification failed');
    },
  });

  const testEmailMutation = useMutation({
    mutationFn: (to: string) => emailService.sendTestEmail(to),
    onSuccess: (res) => {
      message.success(`Test email delivered (Message ID: ${res.emailLog?.providerMessageId || 'sent'})`);
      queryClient.invalidateQueries({ queryKey: ['email-logs'] });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Failed to send test email');
    },
  });

  if (!isPrivileged) {
    return (
      <div style={{ padding: 24, maxWidth: 800, margin: '0 auto' }}>
        <Alert
          type="error"
          showIcon
          icon={<ShieldAlert size={20} />}
          message="Access Restricted (RBAC)"
          description="Only System Administrators and Sales Managers can view or modify outbound SMTP / Amazon SES gateway configurations."
        />
      </div>
    );
  }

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
            <Mail size={22} color="var(--crm-brand, #4f46e5)" />
            Email Gateway & Credentials
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'var(--crm-text-muted)' }}>
            Configure SMTP or Amazon SES delivery with AES-256-GCM encrypted credential storage.
          </p>
        </div>

        <Space wrap>
          {onOpenTemplates && (
            <Button icon={<FileCode2 size={15} />} onClick={onOpenTemplates}>
              Email Templates
            </Button>
          )}
          <Button icon={<History size={15} />} onClick={() => setLogDrawerOpen(true)}>
            View Delivery Logs
          </Button>
        </Space>
      </div>

      {isLoading ? (
        <Card className="crm-glass-card">
          <div style={{ padding: 48, textAlign: 'center' }}>
            <Spin size="large" />
            <div style={{ marginTop: 10, fontSize: 13, color: 'var(--crm-text-muted)' }}>
              Loading email gateway configuration...
            </div>
          </div>
        </Card>
      ) : isError ? (
        <Alert
          type="error"
          showIcon
          message="Failed to load email settings"
          description={(error as any)?.response?.data?.message || 'API error'}
          action={
            <Button size="small" onClick={() => refetch()}>
              Retry
            </Button>
          }
        />
      ) : (
        <Row gutter={[20, 20]}>
          <Col xs={24} lg={16}>
            <Card className="crm-glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Lock size={16} color="#10b981" />
                  <span style={{ fontWeight: 700, fontSize: 15 }}>Gateway Provider Settings</span>
                </div>
                {settings?.isConfigured ? (
                  <Tag color="success" icon={<CheckCircle2 size={12} style={{ display: 'inline', marginRight: 4 }} />}>
                    Configured ({settings.provider})
                  </Tag>
                ) : (
                  <Tag color="warning">Not Configured</Tag>
                )}
              </div>

              <Form
                form={form}
                layout="vertical"
                onFinish={(values) => saveMutation.mutate(values)}
              >
                <Row gutter={16}>
                  <Col xs={24} sm={16}>
                    <Form.Item label="Outbound Email Provider" name="provider" rules={[{ required: true }]}>
                      <Radio.Group optionType="button" buttonStyle="solid">
                        <Radio.Button value="SMTP">SMTP Gateway</Radio.Button>
                        <Radio.Button value="SES">Amazon SES</Radio.Button>
                      </Radio.Group>
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item label="Gateway Active" name="isActive" valuePropName="checked">
                      <Switch checkedChildren="Active" unCheckedChildren="Disabled" />
                    </Form.Item>
                  </Col>
                </Row>

                <Divider style={{ margin: '12px 0 18px 0' }}>Sender Identity</Divider>

                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Sender Name (From Name)"
                      name="fromName"
                      rules={[{ required: true, message: 'From Name is required' }]}
                    >
                      <Input placeholder="WELCOME TRADING CRM" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Sender Email (From Email)"
                      name="fromEmail"
                      rules={[
                        { required: true, message: 'From Email is required' },
                        { type: 'email', message: 'Enter a valid email address' },
                      ]}
                    >
                      <Input placeholder="sales@welcometech.qa" />
                    </Form.Item>
                  </Col>
                  <Col xs={24}>
                    <Form.Item
                      label="Reply-To Email (Optional)"
                      name="replyToEmail"
                      rules={[{ type: 'email', message: 'Enter a valid Reply-To email address' }]}
                    >
                      <Input placeholder="support@welcometech.qa" />
                    </Form.Item>
                  </Col>
                </Row>

                {provider === 'SMTP' ? (
                  <>
                    <Divider style={{ margin: '12px 0 18px 0' }}>SMTP Server Credentials</Divider>
                    <Row gutter={16}>
                      <Col xs={24} sm={14}>
                        <Form.Item
                          label="SMTP Host"
                          name="smtpHost"
                          rules={[{ required: true, message: 'SMTP Host is required' }]}
                        >
                          <Input placeholder="smtp.office365.com" />
                        </Form.Item>
                      </Col>
                      <Col xs={12} sm={5}>
                        <Form.Item
                          label="Port"
                          name="smtpPort"
                          rules={[{ required: true, message: 'Port required' }]}
                        >
                          <InputNumber min={1} max={65535} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col xs={12} sm={5}>
                        <Form.Item label="TLS/SSL (465)" name="smtpSecure" valuePropName="checked">
                          <Switch checkedChildren="SSL" unCheckedChildren="STARTTLS" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12}>
                        <Form.Item
                          label="SMTP Username"
                          name="smtpUser"
                          rules={[{ required: true, message: 'SMTP Username is required' }]}
                        >
                          <Input placeholder="crm@welcometech.qa" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12}>
                        <Form.Item
                          label="SMTP Password (AES-256-GCM Encrypted)"
                          name="smtpPassword"
                          extra={
                            settings?.hasSmtpPassword
                              ? 'Stored encrypted. Leave masked to keep existing password.'
                              : 'Encrypted securely before storage.'
                          }
                        >
                          <Input.Password placeholder="Enter SMTP password" />
                        </Form.Item>
                      </Col>
                    </Row>
                  </>
                ) : (
                  <>
                    <Divider style={{ margin: '12px 0 18px 0' }}>Amazon SES API Credentials</Divider>
                    <Row gutter={16}>
                      <Col xs={24} sm={12}>
                        <Form.Item
                          label="AWS Region"
                          name="sesRegion"
                          rules={[{ required: true, message: 'SES region is required' }]}
                        >
                          <Input placeholder="me-south-1" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12}>
                        <Form.Item
                          label="AWS Access Key ID"
                          name="sesAccessKeyId"
                          rules={[{ required: true, message: 'Access Key ID is required' }]}
                        >
                          <Input placeholder="AKIA..." />
                        </Form.Item>
                      </Col>
                      <Col xs={24}>
                        <Form.Item
                          label="AWS Secret Access Key (AES-256-GCM Encrypted)"
                          name="sesSecretKey"
                          extra={
                            settings?.hasSesSecretKey
                              ? 'Stored encrypted. Leave masked to keep existing secret key.'
                              : 'Encrypted securely before storage.'
                          }
                        >
                          <Input.Password placeholder="Enter AWS Secret Access Key" />
                        </Form.Item>
                      </Col>
                    </Row>
                  </>
                )}

                <Space wrap style={{ marginTop: 8 }}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    icon={<Save size={15} />}
                    loading={saveMutation.isPending}
                  >
                    Save Configuration
                  </Button>
                  <Button
                    icon={<Wifi size={15} />}
                    loading={verifyMutation.isPending}
                    disabled={!settings?.isConfigured}
                    onClick={() => verifyMutation.mutate()}
                  >
                    Verify Connection
                  </Button>
                </Space>
              </Form>
            </Card>
          </Col>

          <Col xs={24} lg={8}>
            <Card className="crm-glass-card" style={{ marginBottom: 16 }}>
              <h3 style={{ marginTop: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Send size={16} color="#2563eb" />
                Send Verification Test Email
              </h3>
              <p style={{ fontSize: 13, color: 'var(--crm-text-muted)' }}>
                Save your gateway settings first, then send a live verification message to confirm outbound delivery.
              </p>
              <Input
                value={testEmailAddress}
                onChange={(e) => setTestEmailAddress(e.target.value)}
                placeholder="recipient@welcometech.qa"
                style={{ marginBottom: 12 }}
              />
              <Button
                type="primary"
                block
                icon={<Send size={15} />}
                disabled={!settings?.isConfigured || !testEmailAddress}
                loading={testEmailMutation.isPending}
                onClick={() => testEmailMutation.mutate(testEmailAddress)}
              >
                Send Test Email
              </Button>
            </Card>

            <Alert
              type="info"
              showIcon
              message="Credential Security Policy"
              description="Passwords and AWS secret keys are encrypted via AES-256-GCM using environment-managed keys and are never exposed in plaintext in API responses."
            />
          </Col>
        </Row>
      )}

      <EmailLogDrawer open={logDrawerOpen} onClose={() => setLogDrawerOpen(false)} />
    </div>
  );
};
