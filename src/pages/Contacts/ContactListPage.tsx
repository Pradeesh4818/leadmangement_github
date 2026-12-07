import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Tag,
  Input,
  Select,
  Space,
  Avatar,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Plus,
  Search,
  Phone,
  Mail,
  Building2,
  Edit,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { ContactFormModal } from '../../components/contacts/ContactFormModal';
import { contactService } from '../../services/contactService';
import { companyService } from '../../services/companyService';
import { Contact, Company } from '../../types/crm';
import { useThemeStore } from '../../store/themeStore';

interface ContactListPageProps {
  onSelectCompany?: (companyId: string) => void;
  onNavigateToCompanies?: () => void;
}

export const ContactListPage: React.FC<ContactListPageProps> = ({
  onSelectCompany,
  onNavigateToCompanies,
}) => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCompany, setSelectedCompany] = useState<string>('all');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [contactToEdit, setContactToEdit] = useState<Contact | null>(null);

  const density = useThemeStore((s) => s.density);

  const fetchContacts = async () => {
    setLoading(true);
    try {
      const res = await contactService.getContacts({
        search,
        company: selectedCompany !== 'all' ? selectedCompany : undefined,
      });
      setContacts(res.contacts);
      setTotal(res.total);
    } catch {
      message.error('Failed to load contacts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    companyService
      .getCompanies({ limit: 100 })
      .then((res) => setCompanies(res.companies))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchContacts();
  }, [search, selectedCompany]);

  const handleOpenCreate = () => {
    setContactToEdit(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (c: Contact) => {
    setContactToEdit(c);
    setModalOpen(true);
  };

  const columns: ColumnsType<Contact> = [
    {
      title: 'Contact ID',
      dataIndex: 'contactNumber',
      key: 'contactNumber',
      width: 120,
      render: (num: string) => (
        <span style={{ fontWeight: 700, color: 'var(--crm-brand)' }}>{num}</span>
      ),
    },
    {
      title: 'Contact Name & Designation',
      key: 'name',
      render: (_: any, record: Contact) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar size={34} style={{ backgroundColor: 'var(--crm-brand)', fontWeight: 700, fontSize: 13 }}>
            {record.firstName[0]}
            {record.lastName?.[0] || ''}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>
              {record.fullName}
              {record.isPrimaryContact && (
                <Tag color="gold" style={{ fontSize: 10, marginLeft: 6, fontWeight: 600 }}>
                  Primary
                </Tag>
              )}
            </div>
            <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
              {record.jobTitle} {record.department ? `• ${record.department}` : ''}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Company Account',
      dataIndex: 'companyName',
      key: 'companyName',
      render: (cName: string, record: Contact) => (
        cName ? (
          <a
            onClick={() => record.companyId && onSelectCompany?.(record.companyId)}
            style={{ fontWeight: 600, color: 'var(--crm-brand)', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <Building2 size={13} />
            <span>{cName}</span>
          </a>
        ) : (
          <span style={{ color: 'var(--crm-text-muted)', fontSize: 12 }}>Unlinked</span>
        )
      ),
    },
    {
      title: 'Direct Phone',
      dataIndex: 'phone',
      key: 'phone',
      render: (ph: string) => (
        <a href={`tel:${ph}`} style={{ fontSize: 12, color: 'var(--crm-text-primary)', fontFamily: 'monospace' }}>
          {ph}
        </a>
      ),
    },
    {
      title: 'Email Address',
      dataIndex: 'email',
      key: 'email',
      render: (em: string) => (
        em ? (
          <a href={`mailto:${em}`} style={{ fontSize: 12, color: 'var(--crm-brand)' }}>
            {em}
          </a>
        ) : (
          <span style={{ color: 'var(--crm-text-muted)', fontSize: 12 }}>N/A</span>
        )
      ),
    },
    {
      title: 'Assigned Rep',
      dataIndex: 'assignedEmployeeName',
      key: 'assignedEmployeeName',
      render: (rep: string) => (
        <span style={{ fontSize: 12, color: 'var(--crm-text-secondary)' }}>
          {rep || 'Unassigned'}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 110,
      align: 'right',
      render: (_: any, record: Contact) => (
        <Space size="small">
          <Button
            size="small"
            icon={<Phone size={12} color="#10b981" />}
            onClick={() => message.info(`Calling ${record.fullName} at ${record.phone}...`)}
            title="Call Contact"
          />
          {record.email && (
            <Button
              size="small"
              icon={<Mail size={12} color="var(--crm-brand)" />}
              onClick={() => window.open(`mailto:${record.email}`, '_blank')}
              title="Send Email"
            />
          )}
          <Button
            size="small"
            icon={<Edit size={12} />}
            onClick={() => handleOpenEdit(record)}
            title="Edit Contact"
          />
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Stakeholder Contacts"
        subtitle={`Directory of ${total} verified client contacts, decision makers, and technical buyers`}
        badge={
          <Tag color="cyan" style={{ borderRadius: 12, padding: '1px 10px', fontWeight: 600 }}>
            {total} Stakeholders
          </Tag>
        }
        breadcrumbs={[
          { label: 'WELCOME CRM' },
          { label: 'Accounts' },
          { label: 'Contacts' },
        ]}
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            {onNavigateToCompanies && (
              <Button icon={<Building2 size={14} />} onClick={onNavigateToCompanies}>
                View Companies
              </Button>
            )}
            <Button
              type="primary"
              icon={<Plus size={15} />}
              onClick={handleOpenCreate}
              style={{ fontWeight: 600 }}
            >
              Add Contact
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div
        className="crm-glass-card"
        style={{
          padding: '14px 18px',
          marginBottom: 16,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ flex: '1 1 260px', minWidth: 220 }}>
          <Input
            placeholder="Search contact by name, phone, email, job title..."
            prefix={<Search size={15} color="var(--crm-text-muted)" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            allowClear
          />
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <Select
            value={selectedCompany}
            onChange={setSelectedCompany}
            style={{ width: 220 }}
            showSearch
            optionFilterProp="label"
            options={[
              { value: 'all', label: 'All Companies' },
              ...companies.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </div>
      </div>

      {/* Table */}
      <div className="crm-glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <Table<Contact>
          columns={columns}
          dataSource={contacts}
          rowKey="id"
          loading={loading}
          size={density === 'compact' ? 'small' : density === 'comfortable' ? 'large' : 'middle'}
          pagination={{
            pageSize: 15,
            showTotal: (tot) => `Total ${tot} contacts`,
            showSizeChanger: false,
          }}
        />
      </div>

      {/* Form Modal */}
      <ContactFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        contactToEdit={contactToEdit}
        onSuccess={() => fetchContacts()}
      />
    </div>
  );
};
