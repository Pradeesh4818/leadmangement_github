import React, { useEffect, useState } from 'react';
import {
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  Row,
  Col,
  Slider,
  message,
  Card,
} from 'antd';
import dayjs from 'dayjs';
import { Search } from 'lucide-react';
import { Deal, DealStage, Company, Contact, Lead } from '../../types/crm';
import { dealService } from '../../services/dealService';
import { companyService } from '../../services/companyService';
import { contactService } from '../../services/contactService';
import { leadService } from '../../services/leadService';
import { apiClient } from '../../services/apiClient';

const { TextArea } = Input;
const { Option } = Select;

interface DealFormModalProps {
  open: boolean;
  onClose: () => void;
  dealToEdit?: Deal | null;
  defaultCompanyId?: string;
  defaultContactId?: string;
  defaultLeadId?: string;
  onSuccess: (savedDeal: Deal) => void;
}

const STAGE_DEFAULT_PROBABILITIES: Record<DealStage, number> = {
  'Qualification': 10,
  'Needs Analysis': 25,
  'Proposal/Quote': 50,
  'Negotiation/Review': 75,
  'Closed Won': 100,
  'Closed Lost': 0,
};

export const DealFormModal: React.FC<DealFormModalProps> = ({
  open,
  onClose,
  dealToEdit,
  defaultCompanyId,
  defaultContactId,
  defaultLeadId,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // Local state for interactive weighted amount preview
  const [amount, setAmount] = useState<number>(100000);
  const [probability, setProbability] = useState<number>(10);

  useEffect(() => {
    if (open) {
      loadDependencies();
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      if (dealToEdit) {
        setAmount(dealToEdit.amount || 0);
        setProbability(dealToEdit.probability !== undefined ? dealToEdit.probability : 10);
        form.setFieldsValue({
          title: dealToEdit.title,
          amount: dealToEdit.amount,
          currency: dealToEdit.currency || 'QAR',
          stage: dealToEdit.stage || 'Qualification',
          probability: dealToEdit.probability !== undefined ? dealToEdit.probability : 10,
          expectedCloseDate: dealToEdit.expectedCloseDate ? dayjs(dealToEdit.expectedCloseDate) : dayjs().add(30, 'day'),
          priority: dealToEdit.priority || 'Medium',
          dealType: dealToEdit.dealType || 'New Business',
          companyId: dealToEdit.companyId || defaultCompanyId,
          contactId: dealToEdit.contactId || defaultContactId,
          leadId: dealToEdit.leadId || defaultLeadId || undefined,
          ownerId: dealToEdit.ownerId,
          description: dealToEdit.description || '',
        });
      } else {
        const initStage: DealStage = 'Qualification';
        const initProb = STAGE_DEFAULT_PROBABILITIES[initStage];
        const initAmt = 150000;
        setAmount(initAmt);
        setProbability(initProb);

        form.resetFields();
        form.setFieldsValue({
          title: '',
          amount: initAmt,
          currency: 'QAR',
          stage: initStage,
          probability: initProb,
          expectedCloseDate: dayjs().add(30, 'day'),
          priority: 'Medium',
          dealType: 'New Business',
          companyId: defaultCompanyId || undefined,
          contactId: defaultContactId || undefined,
          leadId: defaultLeadId || undefined,
          description: '',
        });
      }
    }
  }, [open, dealToEdit, defaultCompanyId, defaultContactId, defaultLeadId, form]);

  const loadDependencies = async () => {
    try {
      const [compRes, contRes, leadList, usrRes] = await Promise.all([
        companyService.getCompanies({ limit: 100 }),
        contactService.getContacts({ limit: 100 }),
        leadService.getLeads().catch(() => []),
        apiClient.get('/users').catch(() => ({ data: { data: { users: [] } } })),
      ]);
      setCompanies(compRes.companies);
      setContacts(contRes.contacts);
      setLeads(leadList || []);
      setUsers(usrRes.data?.data?.users || []);
    } catch (e) {
      console.error('Failed loading deal form dependencies', e);
    }
  };

  const handleLeadSelect = (selectedLeadId?: string) => {
    if (!selectedLeadId) return;
    const foundLead = leads.find((l) => l.id === selectedLeadId);
    if (!foundLead) return;

    const currentTitle = form.getFieldValue('title');
    if (!currentTitle || !String(currentTitle).trim()) {
      form.setFieldsValue({
        title: `${foundLead.company} — ${foundLead.productService || 'Enterprise Opportunity'}`,
      });
    }

    if (typeof foundLead.expectedValue === 'number' && foundLead.expectedValue > 0 && !dealToEdit) {
      setAmount(foundLead.expectedValue);
      form.setFieldsValue({ amount: foundLead.expectedValue });
    }

    // Match corporate account by originLeadId or exact/partial company name
    const matchedComp =
      companies.find((c) => c.originLeadId === foundLead.id) ||
      companies.find(
        (c) => c.name.trim().toLowerCase() === (foundLead.company || '').trim().toLowerCase()
      );
    if (matchedComp) {
      form.setFieldsValue({ companyId: matchedComp.id });
    }

    // Match contact by originLeadId or email/name
    const matchedContact =
      contacts.find((ct) => ct.originLeadId === foundLead.id) ||
      contacts.find(
        (ct) =>
          (foundLead.email && ct.email?.toLowerCase() === foundLead.email.toLowerCase()) ||
          ct.fullName.trim().toLowerCase() === (foundLead.customerName || '').trim().toLowerCase()
      );
    if (matchedContact) {
      form.setFieldsValue({ contactId: matchedContact.id });
    }

    if (foundLead.assignedEmployeeId && !form.getFieldValue('ownerId')) {
      form.setFieldsValue({ ownerId: foundLead.assignedEmployeeId });
    }
  };

  const handleStageChange = (newStage: DealStage) => {
    const defaultProb = STAGE_DEFAULT_PROBABILITIES[newStage] ?? 10;
    setProbability(defaultProb);
    form.setFieldsValue({ probability: defaultProb });
  };

  const weightedValue = Math.round((amount || 0) * ((probability || 0) / 100));

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const payload = {
        ...values,
        expectedCloseDate: values.expectedCloseDate.format('YYYY-MM-DD'),
        leadId: values.leadId || defaultLeadId || (dealToEdit ? dealToEdit.leadId : undefined),
      };

      let saved: Deal;
      if (dealToEdit) {
        saved = await dealService.updateDeal(dealToEdit.id, payload);
        message.success('Deal updated successfully');
      } else {
        saved = await dealService.createDeal(payload);
        message.success(`New deal created successfully: ${saved.dealNumber}`);
      }

      onSuccess(saved);
      onClose();
    } catch (err: any) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || 'Failed to save deal');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={submitting}
      title={dealToEdit ? `Edit Deal: ${dealToEdit.dealNumber}` : 'Create New Sales Deal / Opportunity'}
      okText={dealToEdit ? 'Save Changes' : 'Create Opportunity'}
      width={720}
      destroyOnClose
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        {/* Extra Search & Select Panel: Lead ID & Company Name */}
        <div
          style={{
            background: 'var(--crm-surface-subtle)',
            border: '1px solid var(--crm-border)',
            borderRadius: 8,
            padding: '10px 12px',
            marginBottom: 14,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: 'var(--crm-brand)',
              marginBottom: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Search size={13} />
            Search &amp; Select Source (Lead ID &amp; Company Name)
          </div>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="leadId"
                label="Search & Select by Lead ID (Optional)"
                style={{ marginBottom: 4 }}
              >
                <Select
                  showSearch
                  allowClear
                  placeholder="Search LEAD-#####, Company, or Customer..."
                  optionFilterProp="label"
                  onChange={(val) => handleLeadSelect(val)}
                  options={leads.map((l) => ({
                    value: l.id,
                    label: `${l.leadNumber} • ${l.company} — ${l.customerName} (QAR ${(l.expectedValue || 0).toLocaleString()})`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="companyId"
                label="Search & Select Company Name *"
                rules={[{ required: true, message: 'Please search & select a Corporate Account (Company)' }]}
                style={{ marginBottom: 4 }}
              >
                <Select
                  showSearch
                  allowClear
                  placeholder="Search Company Name or ACC-#####..."
                  optionFilterProp="label"
                  options={companies.map((c) => ({
                    value: c.id,
                    label: `${c.name} (${c.companyNumber} • ${c.tier})`,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>
        </div>

        <Form.Item
          name="title"
          label="Deal / Opportunity Title"
          rules={[{ required: true, message: 'Please enter a descriptive deal title' }]}
        >
          <Input placeholder="e.g. Cloud ERP Infrastructure & Fleet Telematics Overhaul" />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="contactId" label="Key Stakeholder / Contact">
              <Select
                showSearch
                placeholder="Search & Select Contact"
                optionFilterProp="label"
                allowClear
                options={contacts.map((ct) => ({
                  value: ct.id,
                  label: `${ct.fullName} — ${ct.jobTitle || 'Contact'} (${ct.companyName || 'Individual'})`,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="ownerId" label="Assigned Account Rep">
              <Select
                showSearch
                placeholder="Search & Assign Team Member"
                optionFilterProp="label"
                allowClear
                options={users.map((u) => ({
                  value: u._id,
                  label: `${u.name} (${u.role?.displayName || u.role?.name || 'Sales Rep'})`,
                }))}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="amount"
              label="Deal Value (QAR)"
              rules={[{ required: true, message: 'Amount is required' }]}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={0}
                step={1000}
                formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(val) => (val ? Number(val.replace(/,/g, '')) : 0) as any}
                onChange={(val) => setAmount(Number(val) || 0)}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="stage"
              label="Pipeline Stage"
              rules={[{ required: true, message: 'Stage is required' }]}
            >
              <Select onChange={handleStageChange}>
                <Option value="Qualification">Qualification (10%)</Option>
                <Option value="Needs Analysis">Needs Analysis (25%)</Option>
                <Option value="Proposal/Quote">Proposal / Quote (50%)</Option>
                <Option value="Negotiation/Review">Negotiation / Review (75%)</Option>
                <Option value="Closed Won">Closed Won (100%)</Option>
                <Option value="Closed Lost">Closed Lost (0%)</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="expectedCloseDate"
              label="Target Close Date"
              rules={[{ required: true, message: 'Target date required' }]}
            >
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>

        <Card
          size="small"
          style={{
            background: 'var(--crm-surface-subtle)',
            marginBottom: 16,
            borderRadius: 6,
            border: '1px solid var(--crm-border)',
          }}
        >
          <Row gutter={16} align="middle">
            <Col span={14}>
              <Form.Item
                name="probability"
                label={`Win Probability: ${probability}%`}
                style={{ marginBottom: 0 }}
              >
                <Slider
                  min={0}
                  max={100}
                  step={5}
                  value={probability}
                  onChange={(val) => setProbability(val)}
                  marks={{ 0: '0%', 25: '25%', 50: '50%', 75: '75%', 100: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col span={10}>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: 11, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                  Weighted Forecast Value
                </span>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--crm-brand)' }}>
                  QAR {weightedValue.toLocaleString()}
                </div>
              </div>
            </Col>
          </Row>
        </Card>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="priority" label="Priority Level">
              <Select>
                <Option value="High">High Priority</Option>
                <Option value="Medium">Medium Priority</Option>
                <Option value="Low">Low Priority</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="dealType" label="Opportunity Type">
              <Select>
                <Option value="New Business">New Business</Option>
                <Option value="Existing Business">Existing Business</Option>
                <Option value="Renewal">Renewal</Option>
                <Option value="Upgrade">Upgrade / Expansion</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="Scope, Technical Requirements & Notes">
          <TextArea rows={3} placeholder="Key deliverables, commercial timeline, competing bids, SLA constraints..." />
        </Form.Item>
      </Form>
    </Modal>
  );
};
