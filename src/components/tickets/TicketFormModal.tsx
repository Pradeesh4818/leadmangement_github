import React, { useEffect, useState } from 'react';
import { Form, Input, Modal, Select, Row, Col, message } from 'antd';
import {
  Company,
  Employee,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../../types/crm';
import { ticketService } from '../../services/ticketService';
import { companyService } from '../../services/companyService';
import { leadService } from '../../services/leadService';
import { useTicketCountsStore } from '../../store/ticketCountsStore';

interface TicketFormModalProps {
  open: boolean;
  onClose: () => void;
  ticketToEdit?: Ticket | null;
  onSuccess: (saved: Ticket) => void;
}

const CATEGORIES: TicketCategory[] = [
  'Technical',
  'Billing',
  'Onboarding',
  'Feature Request',
  'General',
];

const PRIORITIES: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

const STATUSES: TicketStatus[] = [
  'Open',
  'In Progress',
  'Waiting on Customer',
  'Resolved',
  'Closed',
];

export const TicketFormModal: React.FC<TicketFormModalProps> = ({
  open,
  onClose,
  ticketToEdit,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    if (!open) return;
    Promise.all([
      companyService.getCompanies({ limit: 100 }).catch(() => ({ companies: [] })),
      leadService.getEmployees().catch(() => []),
    ]).then(([compRes, empList]) => {
      setCompanies(compRes.companies || []);
      setEmployees(empList || []);
    });

    if (ticketToEdit) {
      form.setFieldsValue({
        subject: ticketToEdit.subject,
        category: ticketToEdit.category,
        priority: ticketToEdit.priority,
        status: ticketToEdit.status,
        company: ticketToEdit.companyId || undefined,
        assignedTo: ticketToEdit.assignedToId || undefined,
        requesterEmail: ticketToEdit.requesterEmail || '',
        description: ticketToEdit.description || '',
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        category: 'Technical',
        priority: 'Medium',
        status: 'Open',
      });
    }
  }, [open, ticketToEdit, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const payload: Record<string, any> = {
        subject: values.subject,
        category: values.category,
        priority: values.priority,
        status: values.status,
        company: values.company || undefined,
        assignedTo: values.assignedTo || null,
        requesterEmail: values.requesterEmail || undefined,
        description: values.description || undefined,
      };

      const saved = ticketToEdit
        ? await ticketService.updateTicket(ticketToEdit.id, payload)
        : await ticketService.createTicket(payload);

      message.success(
        ticketToEdit
          ? `Ticket ${saved.ticketNumber} updated`
          : `Ticket ${saved.ticketNumber} created`
      );
      useTicketCountsStore.getState().fetchCounts();
      onSuccess(saved);
      onClose();
    } catch (err: any) {
      if (!err?.errorFields) {
        message.error(err?.response?.data?.message || 'Failed to save support ticket');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={
        ticketToEdit
          ? `Edit Support Ticket (${ticketToEdit.ticketNumber})`
          : 'Create New Support Ticket'
      }
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={submitting}
      okText={ticketToEdit ? 'Save Changes' : 'Create Ticket'}
      width={620}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item
          name="subject"
          label="Ticket Subject"
          rules={[{ required: true, message: 'Please enter a concise ticket subject' }]}
        >
          <Input placeholder="e.g. API webhook timeout on ERP invoice sync" maxLength={200} />
        </Form.Item>

        <Row gutter={12}>
          <Col span={8}>
            <Form.Item name="category" label="Category" rules={[{ required: true }]}>
              <Select options={CATEGORIES.map((c) => ({ label: c, value: c }))} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="priority" label="Priority / SLA Tier" rules={[{ required: true }]}>
              <Select
                options={PRIORITIES.map((p) => ({
                  label:
                    p === 'Urgent'
                      ? 'Urgent (4h SLA)'
                      : p === 'High'
                      ? 'High (8h SLA)'
                      : p === 'Medium'
                      ? 'Medium (24h SLA)'
                      : 'Low (48h SLA)',
                  value: p,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="status" label="Status" rules={[{ required: true }]}>
              <Select options={STATUSES.map((s) => ({ label: s, value: s }))} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="company" label="Customer Account (Company)">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="Select corporate account"
                options={companies.map((c) => ({ label: c.name, value: c.id }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="assignedTo" label="Assign Agent">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="Unassigned Queue"
                options={employees.map((e) => ({ label: `${e.name} (${e.role})`, value: e.id }))}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="requesterEmail"
          label="Requester Email"
          rules={[{ type: 'email', message: 'Please provide a valid email address' }]}
        >
          <Input placeholder="contact@company.qa" />
        </Form.Item>

        <Form.Item name="description" label="Issue Description & Reproduction Details">
          <Input.TextArea
            rows={4}
            placeholder="Describe the customer issue, error messages, and expected resolution..."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
