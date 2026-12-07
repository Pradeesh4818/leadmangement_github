import React, { useState } from 'react';
import { Modal, Form, Radio, Select, Input, Alert, message } from 'antd';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Deal } from '../../types/crm';
import { dealService } from '../../services/dealService';

const { TextArea } = Input;
const { Option } = Select;

interface CloseDealModalProps {
  open: boolean;
  onClose: () => void;
  deal: Deal | null;
  targetOutcome?: 'won' | 'lost';
  onSuccess: (updatedDeal: Deal) => void;
}

const WON_REASONS = [
  'Best Technical Architecture & Performance',
  'Competitive Pricing & Clear ROI',
  'Superior SLA & 24/7 Local Qatar Support',
  'Executive & Stakeholder Trust',
  'Fastest Delivery & Implementation Timeline',
  'Other',
];

const LOST_REASONS = [
  'Budget Constraint / Deferred Capital Expenditure',
  'Competitor Selected',
  'Pricing Exceeded Client Budget',
  'Feature / Scope Requirement Gap',
  'Project Cancelled by Client Board',
  'Timeline Too Tight / Delivery Constraints',
  'Other',
];

export const CloseDealModal: React.FC<CloseDealModalProps> = ({
  open,
  onClose,
  deal,
  targetOutcome = 'won',
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [outcome, setOutcome] = useState<'won' | 'lost'>(targetOutcome);

  React.useEffect(() => {
    if (open && deal) {
      setOutcome(targetOutcome);
      form.setFieldsValue({
        outcome: targetOutcome,
        wonReason: WON_REASONS[0],
        lostReason: LOST_REASONS[0],
        note: '',
      });
    }
  }, [open, deal, targetOutcome, form]);

  const handleSubmit = async () => {
    if (!deal) return;
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const payload = {
        outcome: values.outcome,
        wonReason: values.outcome === 'won' ? values.wonReason : undefined,
        lostReason: values.outcome === 'lost' ? values.lostReason : undefined,
        lostReasonDescription: values.outcome === 'lost' ? values.note : undefined,
        note: values.note,
      };

      const updated = await dealService.closeDeal(deal.id, payload);
      message.success(
        values.outcome === 'won'
          ? `Deal successfully marked as WON! 🎉`
          : `Deal closed as Lost.`
      );
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || 'Failed to close deal');
    } finally {
      setSubmitting(false);
    }
  };

  if (!deal) return null;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={submitting}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {outcome === 'won' ? (
            <CheckCircle2 size={22} color="#10b981" />
          ) : (
            <XCircle size={22} color="#ef4444" />
          )}
          <span>
            Close Deal: <strong style={{ color: 'var(--crm-brand)' }}>{deal.dealNumber}</strong>
          </span>
        </div>
      }
      okText={outcome === 'won' ? 'Confirm Closed Won' : 'Confirm Closed Lost'}
      okButtonProps={{
        style: {
          background: outcome === 'won' ? '#10b981' : '#ef4444',
          borderColor: outcome === 'won' ? '#10b981' : '#ef4444',
        },
      }}
      width={520}
      destroyOnClose
    >
      <div style={{ padding: '8px 0 16px 0' }}>
        <p style={{ margin: '0 0 16px 0', color: 'var(--crm-text-muted)' }}>
          Record the final outcome and strategic rationale for{' '}
          <strong>{deal.title}</strong> valued at{' '}
          <strong>
            {deal.currency} {deal.amount.toLocaleString()}
          </strong>
          .
        </p>

        <Form form={form} layout="vertical">
          <Form.Item name="outcome" label="Final Deal Status" required>
            <Radio.Group
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              buttonStyle="solid"
              style={{ width: '100%', display: 'flex' }}
            >
              <Radio.Button
                value="won"
                style={{
                  flex: 1,
                  textAlign: 'center',
                  background: outcome === 'won' ? '#10b981' : undefined,
                  borderColor: outcome === 'won' ? '#10b981' : undefined,
                  fontWeight: 600,
                }}
              >
                Closed Won (100%)
              </Radio.Button>
              <Radio.Button
                value="lost"
                style={{
                  flex: 1,
                  textAlign: 'center',
                  background: outcome === 'lost' ? '#ef4444' : undefined,
                  borderColor: outcome === 'lost' ? '#ef4444' : undefined,
                  fontWeight: 600,
                }}
              >
                Closed Lost (0%)
              </Radio.Button>
            </Radio.Group>
          </Form.Item>

          {outcome === 'won' ? (
            <>
              <Alert
                type="success"
                showIcon
                message="Deal Won Confirmation"
                description="This opportunity will be closed with 100% win probability. Contract value will contribute to closed revenue metrics."
                style={{ marginBottom: 16 }}
              />
              <Form.Item
                name="wonReason"
                label="Primary Reason for Winning"
                rules={[{ required: true, message: 'Please select a reason' }]}
              >
                <Select placeholder="Select primary factor">
                  {WON_REASONS.map((r) => (
                    <Option key={r} value={r}>
                      {r}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </>
          ) : (
            <>
              <Alert
                type="warning"
                showIcon
                message="Deal Lost Record"
                description="This opportunity will be archived with 0% win probability. Recording the reason helps analyze lost pipeline patterns."
                style={{ marginBottom: 16 }}
              />
              <Form.Item
                name="lostReason"
                label="Primary Reason for Lost Deal"
                rules={[{ required: true, message: 'Please select lost reason' }]}
              >
                <Select placeholder="Select lost reason">
                  {LOST_REASONS.map((r) => (
                    <Option key={r} value={r}>
                      {r}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </>
          )}

          <Form.Item
            name="note"
            label="Executive Summary / Closing Remarks"
            rules={[
              {
                required: outcome === 'lost',
                message: 'Please provide context for losing this opportunity',
              },
            ]}
          >
            <TextArea
              rows={3}
              placeholder={
                outcome === 'won'
                  ? 'Key factors, contract execution notes, executive sponsors...'
                  : 'Client feedback, competitor details, future re-engagement timeline...'
              }
            />
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
};
