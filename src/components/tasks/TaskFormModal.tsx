import React, { useEffect, useState } from 'react';
import { Form, Input, Modal, Select, DatePicker, Row, Col, message } from 'antd';
import dayjs from 'dayjs';
import {
  CRMTask,
  Employee,
  Lead,
  Priority,
  TaskType,
} from '../../types/crm';
import { leadService } from '../../services/leadService';
import { taskService } from '../../services/taskService';
import { useTaskCountsStore } from '../../store/taskCountsStore';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  taskToEdit?: CRMTask | null;
  defaultLeadId?: string;
  onSuccess: (saved: CRMTask) => void;
}

const TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: 'follow_up', label: 'Follow-up Activity' },
  { value: 'call', label: 'Scheduled Call' },
  { value: 'meeting', label: 'Client Meeting' },
  { value: 'proposal', label: 'Proposal Preparation' },
  { value: 'task', label: 'General Task' },
];

const PRIORITIES: Priority[] = ['High', 'Medium', 'Low'];

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  open,
  onClose,
  taskToEdit,
  defaultLeadId,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    if (!open) return;

    Promise.all([
      leadService.getLeads().catch(() => []),
      leadService.getEmployees().catch(() => []),
    ]).then(([leadList, empList]) => {
      setLeads(leadList || []);
      setEmployees(empList || []);
    });

    if (taskToEdit) {
      form.setFieldsValue({
        title: taskToEdit.title,
        lead: taskToEdit.leadId || defaultLeadId || undefined,
        type: taskToEdit.type || 'follow_up',
        priority: taskToEdit.priority || 'Medium',
        dueDate: taskToEdit.dueDate ? dayjs(taskToEdit.dueDate) : dayjs().add(2, 'hour'),
        assignedTo: taskToEdit.assignedToId || undefined,
        description: taskToEdit.description || '',
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        lead: defaultLeadId || undefined,
        type: 'follow_up',
        priority: 'Medium',
        dueDate: dayjs().hour(15).minute(30).second(0),
      });
    }
  }, [open, taskToEdit, defaultLeadId, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const dueIso = values.dueDate
        ? dayjs(values.dueDate).toISOString()
        : new Date().toISOString();

      const saved = taskToEdit
        ? await taskService.updateTask(taskToEdit.id, {
            title: values.title,
            type: values.type,
            priority: values.priority,
            dueDate: dueIso,
            assignedTo: values.assignedTo || undefined,
            description: values.description || '',
          })
        : await taskService.createTask({
            lead: values.lead,
            title: values.title,
            type: values.type,
            priority: values.priority,
            dueDate: dueIso,
            assignedTo: values.assignedTo || undefined,
            description: values.description || undefined,
          });

      message.success(
        taskToEdit ? 'Task & follow-up updated' : 'Task & follow-up scheduled'
      );
      useTaskCountsStore.getState().fetchCounts();
      onSuccess(saved);
      onClose();
    } catch (err: any) {
      if (!err?.errorFields) {
        message.error(err?.response?.data?.message || 'Failed to save task');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={taskToEdit ? 'Edit / Reschedule Task' : 'Schedule New Task / Follow-up'}
      okText={taskToEdit ? 'Save Changes' : 'Create Task'}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={submitting}
      width={620}
      destroyOnClose
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item
          name="title"
          label="Task / Follow-up Title"
          rules={[
            { required: true, message: 'Please enter a task title' },
            { min: 3, message: 'Title must be at least 3 characters' },
          ]}
        >
          <Input placeholder="e.g. Follow up on TallyPrime Gold multi-branch proposal" />
        </Form.Item>

        <Form.Item
          name="lead"
          label="Linked Lead / Account"
          rules={[{ required: true, message: 'Please select the associated Lead' }]}
        >
          <Select
            showSearch
            disabled={Boolean(taskToEdit)}
            placeholder="Select Lead (LEAD-##### • Company)"
            optionFilterProp="label"
            options={leads.map((l) => ({
              value: l.id,
              label: `${l.leadNumber} • ${l.company} (${l.customerName})`,
            }))}
          />
        </Form.Item>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="type" label="Activity Type" rules={[{ required: true }]}>
              <Select options={TASK_TYPES} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="priority" label="Priority" rules={[{ required: true }]}>
              <Select
                options={PRIORITIES.map((p) => ({
                  value: p,
                  label: p,
                }))}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="dueDate"
              label="Due Date & Time"
              rules={[{ required: true, message: 'Select a due date and time' }]}
            >
              <DatePicker
                showTime={{ format: 'HH:mm' }}
                format="YYYY-MM-DD HH:mm"
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="assignedTo" label="Assigned Rep">
              <Select
                allowClear
                showSearch
                placeholder="Default to lead owner / current user"
                optionFilterProp="label"
                options={employees.map((emp) => ({
                  value: emp.id,
                  label: `${emp.name} (${emp.role})`,
                }))}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="Action Notes / Call Agenda">
          <Input.TextArea
            rows={3}
            placeholder="Call agenda, key client questions, or next action details..."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
