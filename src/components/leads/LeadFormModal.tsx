import React, { useState, useEffect } from 'react';
import {
  Modal,
  Button,
  Input,
  Select,
  InputNumber,
  Row,
  Col,
  Divider,
  message,
} from 'antd';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Edit, RotateCcw, UserPlus, Save } from 'lucide-react';
import { leadFormSchema, LeadFormData } from './leadFormSchema';
import { Lead, Employee } from '../../types/crm';
import { MOCK_EMPLOYEES } from '../../fixtures/mockData';
import { leadService } from '../../services/leadService';

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  leadToEdit?: Lead | null;
  onSuccess: (lead: Lead, shouldAssign?: boolean) => void;
}

export const LeadFormModal: React.FC<LeadFormModalProps> = ({
  open,
  onClose,
  leadToEdit,
  onSuccess,
}) => {
  const isEdit = Boolean(leadToEdit);
  const [employees, setEmployees] = useState<Employee[]>(MOCK_EMPLOYEES);

  useEffect(() => {
    if (open) {
      leadService.getEmployees().then((data) => {
        if (data && data.length > 0) setEmployees(data);
      }).catch(() => {});
    }
  }, [open]);

  const defaultValues: LeadFormData = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    leadSource: 'Website Inbound',
    requirement: '',
    productService: 'TallyPrime Gold Server (10 Users)',
    expectedValue: 15000,
    priority: 'Medium',
    leadStatus: 'New',
    pipelineStage: 'Prospecting',
    assignedEmployeeId: null,
    nextFollowUpDate: new Date().toISOString().split('T')[0],
    description: '',
  };

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (leadToEdit) {
      reset({
        firstName: leadToEdit.firstName || leadToEdit.customerName.split(' ')[0] || '',
        lastName: leadToEdit.lastName || leadToEdit.customerName.split(' ').slice(1).join(' ') || '',
        email: leadToEdit.email || '',
        phone: leadToEdit.phone || '',
        company: leadToEdit.company || '',
        leadSource: leadToEdit.leadSource || 'Website Inbound',
        requirement: leadToEdit.requirement || '',
        productService: leadToEdit.productService || '',
        expectedValue: leadToEdit.expectedValue || 0,
        priority: leadToEdit.priority || 'Medium',
        leadStatus: leadToEdit.leadStatus || 'New',
        pipelineStage: leadToEdit.pipelineStage || 'Prospecting',
        assignedEmployeeId: leadToEdit.assignedEmployeeId || null,
        nextFollowUpDate: leadToEdit.nextFollowUpDate || new Date().toISOString().split('T')[0],
        description: leadToEdit.description || '',
      });
    } else {
      reset(defaultValues);
    }
  }, [leadToEdit, open]);

  const onSave = async (data: LeadFormData, shouldAssign = false) => {
    try {
      let savedLead: Lead;
      const assignedEmp = employees.find((e) => e.id === data.assignedEmployeeId);

      const payload = {
        ...data,
        assignedEmployeeName: assignedEmp ? assignedEmp.name : 'Unassigned',
        team: assignedEmp ? assignedEmp.team : 'Direct Inbound',
        currency: 'QAR',
      };

      if (isEdit && leadToEdit) {
        savedLead = await leadService.updateLead(leadToEdit.id, payload);
        message.success(`Lead ${leadToEdit.leadNumber} updated successfully!`);
      } else {
        savedLead = await leadService.createLead(payload as any);
        message.success(`Lead ${savedLead.leadNumber} created successfully!`);
      }

      onSuccess(savedLead, shouldAssign);
      onClose();
    } catch {
      message.error('An error occurred while saving the lead.');
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isEdit ? <Edit size={18} color="var(--crm-brand)" /> : <Plus size={18} color="var(--crm-brand)" />}
          <span>{isEdit ? `Edit Lead: ${leadToEdit?.leadNumber}` : 'Register New Inbound Lead'}</span>
        </div>
      }
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Button
            type="text"
            icon={<RotateCcw size={14} />}
            onClick={() => reset(defaultValues)}
            disabled={isSubmitting}
          >
            Clear Form
          </Button>

          <div style={{ display: 'flex', gap: 8 }}>
            <Button onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            {!isEdit && (
              <Button
                icon={<UserPlus size={14} />}
                loading={isSubmitting}
                onClick={handleSubmit((data) => onSave(data, true))}
              >
                Save & Assign
              </Button>
            )}
            <Button
              type="primary"
              icon={<Save size={14} />}
              loading={isSubmitting}
              onClick={handleSubmit((data) => onSave(data, false))}
              style={{ fontWeight: 600 }}
            >
              {isEdit ? 'Save Changes' : 'Save Lead'}
            </Button>
          </div>
        </div>
      }
      width={720}
      style={{ top: 40 }}
    >
      <form style={{ paddingTop: 10 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--crm-brand)', textTransform: 'uppercase', marginBottom: 10 }}>
          1. Contact & Organization Information
        </div>

        <Row gutter={16}>
          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                First Name *
              </label>
              <Controller
                name="firstName"
                control={control}
                render={({ field }) => (
                  <Input {...field} placeholder="e.g. Nasser" status={errors.firstName ? 'error' : ''} />
                )}
              />
              {errors.firstName && (
                <span style={{ fontSize: 11, color: '#ef4444' }}>{errors.firstName.message}</span>
              )}
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Last Name
              </label>
              <Controller
                name="lastName"
                control={control}
                render={({ field }) => <Input {...field} placeholder="e.g. Al-Kuwari" />}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Mobile Number *
              </label>
              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <Input {...field} placeholder="+974 5512 8890" status={errors.phone ? 'error' : ''} />
                )}
              />
              {errors.phone && (
                <span style={{ fontSize: 11, color: '#ef4444' }}>{errors.phone.message}</span>
              )}
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Official Email
              </label>
              <Controller
                name="email"
                control={control}
                render={({ field }) => (
                  <Input {...field} placeholder="nasser@qatarhotels.qa" status={errors.email ? 'error' : ''} />
                )}
              />
              {errors.email && (
                <span style={{ fontSize: 11, color: '#ef4444' }}>{errors.email.message}</span>
              )}
            </div>
          </Col>

          <Col span={24}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Company Name *
              </label>
              <Controller
                name="company"
                control={control}
                render={({ field }) => (
                  <Input {...field} placeholder="e.g. Qatar National Hotels Co." status={errors.company ? 'error' : ''} />
                )}
              />
              {errors.company && (
                <span style={{ fontSize: 11, color: '#ef4444' }}>{errors.company.message}</span>
              )}
            </div>
          </Col>
        </Row>

        <Divider style={{ margin: '10px 0 16px 0' }} />

        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--crm-brand)', textTransform: 'uppercase', marginBottom: 10 }}>
          2. Requirements & Product Details
        </div>

        <Row gutter={16}>
          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Lead Source *
              </label>
              <Controller
                name="leadSource"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    style={{ width: '100%' }}
                    options={[
                      { value: 'Website Inbound', label: 'Website Inbound' },
                      { value: 'Referral', label: 'Referral' },
                      { value: 'WhatsApp Business', label: 'WhatsApp Business' },
                      { value: 'Exhibition / Event', label: 'Exhibition / Event' },
                      { value: 'Cold Outreach', label: 'Cold Outreach' },
                      { value: 'Partner', label: 'Partner' },
                      { value: 'Google Search', label: 'Google Search' },
                    ]}
                  />
                )}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Target Product / Service *
              </label>
              <Controller
                name="productService"
                control={control}
                render={({ field }) => (
                  <Input {...field} placeholder="e.g. TallyPrime Gold Server (10 Users)" status={errors.productService ? 'error' : ''} />
                )}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Expected Deal Value (QAR) *
              </label>
              <Controller
                name="expectedValue"
                control={control}
                render={({ field }) => (
                  <InputNumber
                    {...field}
                    min={0}
                    style={{ width: '100%' }}
                    formatter={(value) => `QAR ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/QAR\s?|(,*)/g, '') as any}
                  />
                )}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Priority *
              </label>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    style={{ width: '100%' }}
                    options={[
                      { value: 'High', label: 'High Priority (Urgent Deal)' },
                      { value: 'Medium', label: 'Medium Priority' },
                      { value: 'Low', label: 'Low Priority' },
                    ]}
                  />
                )}
              />
            </div>
          </Col>

          <Col span={24}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Customer Requirements Scope *
              </label>
              <Controller
                name="requirement"
                control={control}
                render={({ field }) => (
                  <Input.TextArea
                    {...field}
                    rows={2}
                    placeholder="Specify license pack, multi-device sync, cloud hosting specs, or report customization..."
                    status={errors.requirement ? 'error' : ''}
                  />
                )}
              />
              {errors.requirement && (
                <span style={{ fontSize: 11, color: '#ef4444' }}>{errors.requirement.message}</span>
              )}
            </div>
          </Col>
        </Row>

        <Divider style={{ margin: '10px 0 16px 0' }} />

        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--crm-brand)', textTransform: 'uppercase', marginBottom: 10 }}>
          3. Pipeline Stage & Follow-Up
        </div>

        <Row gutter={16}>
          <Col span={8}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Lead Status *
              </label>
              <Controller
                name="leadStatus"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    style={{ width: '100%' }}
                    options={[
                      { value: 'New', label: 'New' },
                      { value: 'Contacted', label: 'Contacted' },
                      { value: 'In Discussion', label: 'In Discussion' },
                      { value: 'Proposal Sent', label: 'Proposal Sent' },
                      { value: 'Negotiation', label: 'Negotiation' },
                      { value: 'Won', label: 'Won' },
                      { value: 'Lost', label: 'Lost' },
                    ]}
                  />
                )}
              />
            </div>
          </Col>

          <Col span={8}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Pipeline Stage *
              </label>
              <Controller
                name="pipelineStage"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    style={{ width: '100%' }}
                    options={[
                      { value: 'Prospecting', label: 'Prospecting' },
                      { value: 'Qualification', label: 'Qualification' },
                      { value: 'Needs Analysis', label: 'Needs Analysis' },
                      { value: 'Proposal/Quote', label: 'Proposal/Quote' },
                      { value: 'Negotiation/Review', label: 'Negotiation/Review' },
                      { value: 'Closed Won', label: 'Closed Won' },
                      { value: 'Closed Lost', label: 'Closed Lost' },
                    ]}
                  />
                )}
              />
            </div>
          </Col>

          <Col span={8}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Assigned Rep
              </label>
              <Controller
                name="assignedEmployeeId"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    value={field.value || undefined}
                    placeholder="Unassigned (Queue)"
                    style={{ width: '100%' }}
                    allowClear
                    options={employees.map((e) => ({
                      label: `${e.name} (${e.team})`,
                      value: e.id,
                    }))}
                  />
                )}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Next Follow-up Date *
              </label>
              <Controller
                name="nextFollowUpDate"
                control={control}
                render={({ field }) => (
                  <Input {...field} type="date" style={{ width: '100%' }} />
                )}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Internal Notes / Description
              </label>
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <Input {...field} placeholder="Specific notes or remarks for team..." />
                )}
              />
            </div>
          </Col>
        </Row>
      </form>
    </Modal>
  );
};
