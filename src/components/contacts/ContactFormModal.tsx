import React, { useState, useEffect } from 'react';
import {
  Modal,
  Button,
  Input,
  Select,
  Checkbox,
  Row,
  Col,
  message,
} from 'antd';
import { User, Save } from 'lucide-react';
import { Contact, Company, Employee } from '../../types/crm';
import { contactService } from '../../services/contactService';
import { companyService } from '../../services/companyService';
import { leadService } from '../../services/leadService';

interface ContactFormModalProps {
  open: boolean;
  onClose: () => void;
  contactToEdit?: Contact | null;
  defaultCompanyId?: string;
  onSuccess: (contact: Contact) => void;
}

export const ContactFormModal: React.FC<ContactFormModalProps> = ({
  open,
  onClose,
  contactToEdit,
  defaultCompanyId,
  onSuccess,
}) => {
  const isEdit = Boolean(contactToEdit);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [mobile, setMobile] = useState('');
  const [jobTitle, setJobTitle] = useState('Contact');
  const [department, setDepartment] = useState('');
  const [companyId, setCompanyId] = useState<string | undefined>(undefined);
  const [isPrimaryContact, setIsPrimaryContact] = useState(false);
  const [assignedEmployeeId, setAssignedEmployeeId] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    if (open) {
      companyService
        .getCompanies({ limit: 100 })
        .then((res) => setCompanies(res.companies))
        .catch(() => {});

      leadService
        .getEmployees()
        .then((emps) => setEmployees(emps))
        .catch(() => {});

      if (contactToEdit) {
        setFirstName(contactToEdit.firstName || '');
        setLastName(contactToEdit.lastName || '');
        setEmail(contactToEdit.email || '');
        setPhone(contactToEdit.phone || '');
        setMobile(contactToEdit.mobile || '');
        setJobTitle(contactToEdit.jobTitle || 'Contact');
        setDepartment(contactToEdit.department || '');
        setCompanyId(contactToEdit.companyId || undefined);
        setIsPrimaryContact(Boolean(contactToEdit.isPrimaryContact));
        setAssignedEmployeeId(contactToEdit.assignedEmployeeId || undefined);
      } else {
        setFirstName('');
        setLastName('');
        setEmail('');
        setPhone('');
        setMobile('');
        setJobTitle('Contact');
        setDepartment('');
        setCompanyId(defaultCompanyId || undefined);
        setIsPrimaryContact(false);
        setAssignedEmployeeId(undefined);
      }
    }
  }, [open, contactToEdit, defaultCompanyId]);

  const handleSubmit = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      message.error('First and last name are required');
      return;
    }
    if (!phone.trim()) {
      message.error('Contact phone number is required');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<Contact> = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim() || undefined,
        phone: phone.trim(),
        mobile: mobile.trim() || undefined,
        jobTitle: jobTitle.trim() || 'Contact',
        department: department.trim() || undefined,
        companyId: companyId || null,
        isPrimaryContact,
        assignedEmployeeId: assignedEmployeeId || null,
      };

      let result: Contact;
      if (isEdit && contactToEdit) {
        result = await contactService.updateContact(contactToEdit.id, payload);
        message.success(`Contact '${result.fullName}' updated successfully!`);
      } else {
        result = await contactService.createContact(payload);
        message.success(`Contact '${result.fullName}' registered (${result.contactNumber})!`);
      }

      onSuccess(result);
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to save contact';
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <User size={18} color="var(--crm-brand)" />
          <span>{isEdit ? `Edit Stakeholder: ${contactToEdit?.fullName}` : 'Add New Stakeholder Contact'}</span>
        </div>
      }
      footer={[
        <Button key="cancel" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>,
        <Button
          key="save"
          type="primary"
          icon={<Save size={14} />}
          loading={submitting}
          onClick={handleSubmit}
          style={{ fontWeight: 600 }}
        >
          {isEdit ? 'Save Changes' : 'Create Contact'}
        </Button>,
      ]}
      width={600}
    >
      <div style={{ padding: '8px 0' }}>
        <Row gutter={16}>
          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                First Name *
              </label>
              <Input
                placeholder="e.g. Nasser"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Last Name *
              </label>
              <Input
                placeholder="e.g. Al-Sulaiti"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Direct Phone / Office *
              </label>
              <Input
                placeholder="+974 4455 0011"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Mobile / WhatsApp
              </label>
              <Input
                placeholder="+974 5511 2233"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
              />
            </div>
          </Col>

          <Col span={24}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Email Address
              </label>
              <Input
                type="email"
                placeholder="nasser@company.qa"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Job Title / Designation
              </label>
              <Input
                placeholder="IT Director, General Manager, CFO..."
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Department
              </label>
              <Input
                placeholder="Management, IT, Procurement..."
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </div>
          </Col>

          <Col span={24}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Associated Company Account
              </label>
              <Select
                placeholder="Link to Company Account"
                value={companyId}
                onChange={setCompanyId}
                allowClear
                style={{ width: '100%' }}
                showSearch
                optionFilterProp="label"
                options={companies.map((c) => ({
                  label: `${c.name} (${c.companyNumber})`,
                  value: c.id,
                }))}
              />
            </div>
          </Col>

          <Col span={24}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Assigned Sales Representative
              </label>
              <Select
                placeholder="Select Representative"
                value={assignedEmployeeId}
                onChange={setAssignedEmployeeId}
                allowClear
                style={{ width: '100%' }}
                options={employees.map((e) => ({
                  label: `${e.name} (${e.team})`,
                  value: e.id,
                }))}
              />
            </div>
          </Col>

          <Col span={24}>
            <Checkbox
              checked={isPrimaryContact}
              onChange={(e) => setIsPrimaryContact(e.target.checked)}
            >
              <strong>Set as Primary Contact for this Account</strong>
            </Checkbox>
          </Col>
        </Row>
      </div>
    </Modal>
  );
};
