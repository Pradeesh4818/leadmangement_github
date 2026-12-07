import React, { useState } from 'react';
import { Modal, Form, Input, Radio, Button, Card, message } from 'antd';
import { ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';
import { Quotation } from '../../types/crm';
import { quotationService } from '../../services/quotationService';

const { TextArea } = Input;

interface QuotationApprovalModalProps {
  open: boolean;
  onClose: () => void;
  quotation: Quotation | null;
  onSuccess: (updated: Quotation) => void;
}

export const QuotationApprovalModal: React.FC<QuotationApprovalModalProps> = ({
  open,
  onClose,
  quotation,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  if (!quotation) return null;

  const handleDecision = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const updated = await quotationService.approveQuotation(
        quotation.id,
        values.decision,
        values.remarks
      );

      message.success(
        `Quotation discount ${values.decision === 'approved' ? 'authorized' : 'rejected'} successfully`
      );
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || err.message || 'Failed to process approval');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={
        <div className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <ShieldCheck className="text-amber-600" size={22} />
          Review Commercial Discount Authorization Request
        </div>
      }
      open={open}
      onCancel={onClose}
      width={600}
      footer={[
        <Button key="cancel" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={submitting}
          onClick={handleDecision}
        >
          Submit Authorization Decision
        </Button>,
      ]}
      destroyOnHidden
    >
      <div className="py-2">
        <Card size="small" className="bg-amber-50/50 border border-amber-200 rounded-lg mb-4">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-gray-500">Proposal ID:</span>{' '}
              <span className="font-semibold text-gray-800">{quotation.quotationNumber}</span>
            </div>
            <div>
              <span className="text-gray-500">Corporate Account:</span>{' '}
              <span className="font-semibold text-gray-800">{quotation.companyName}</span>
            </div>
            <div>
              <span className="text-gray-500">Gross Subtotal:</span>{' '}
              <span className="font-mono font-medium">QAR {quotation.subtotal.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-gray-500">Total Discount:</span>{' '}
              <span className="font-mono font-bold text-amber-700">
                QAR {quotation.totalDiscount.toLocaleString()} ({quotation.effectiveDiscountPercent}%)
              </span>
            </div>
            <div className="col-span-2 pt-1 border-t border-amber-200 text-amber-800">
              <strong>Approval Policy Rule:</strong> Discounts above 15% require managerial
              review. Approver identity and timestamp will be permanently logged.
            </div>
          </div>
        </Card>

        <Form
          form={form}
          layout="vertical"
          initialValues={{
            decision: 'approved',
            remarks: 'Approved for strategic enterprise client expansion.',
          }}
        >
          <Form.Item
            name="decision"
            label="Managerial Authorization Decision"
            rules={[{ required: true, message: 'Please select authorization decision' }]}
          >
            <Radio.Group className="w-full">
              <div className="grid grid-cols-2 gap-4">
                <Radio.Button
                  value="approved"
                  className="h-auto p-3 text-center flex flex-col items-center justify-center border-emerald-300 hover:border-emerald-500"
                >
                  <CheckCircle2 size={20} className="text-emerald-600 mb-1" />
                  <span className="font-semibold text-emerald-800">Authorize Discount</span>
                  <span className="text-xs text-gray-500">Quotation moves to 'Approved'</span>
                </Radio.Button>

                <Radio.Button
                  value="rejected"
                  className="h-auto p-3 text-center flex flex-col items-center justify-center border-red-300 hover:border-red-500"
                >
                  <XCircle size={20} className="text-red-600 mb-1" />
                  <span className="font-semibold text-red-800">Reject Request</span>
                  <span className="text-xs text-gray-500">Reverts to 'Draft' for revision</span>
                </Radio.Button>
              </div>
            </Radio.Group>
          </Form.Item>

          <Form.Item
            name="remarks"
            label="Managerial Remarks & Directives"
            rules={[{ required: true, message: 'Please provide approval/rejection remarks' }]}
          >
            <TextArea
              rows={3}
              placeholder="Record justification, margin concessions, or required revisions..."
            />
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
};
