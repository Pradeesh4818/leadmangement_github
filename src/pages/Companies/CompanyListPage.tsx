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
  Eye,
  Edit,
  MapPin,
  ExternalLink,
  Phone,
  Mail,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { CompanyFormModal } from '../../components/companies/CompanyFormModal';
import { companyService } from '../../services/companyService';
import { Company } from '../../types/crm';
import { useThemeStore } from '../../store/themeStore';

interface CompanyListPageProps {
  newCompanyTrigger?: number;
  onSelectCompany: (companyId: string) => void;
  onNavigateToContacts?: () => void;
}

export const CompanyListPage: React.FC<CompanyListPageProps> = ({
  newCompanyTrigger = 0,
  onSelectCompany,
  onNavigateToContacts,
}) => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('all');
  const [selectedIndustry, setSelectedIndustry] = useState<string>('all');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [companyToEdit, setCompanyToEdit] = useState<Company | null>(null);

  const density = useThemeStore((s) => s.density);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const res = await companyService.getCompanies({
        search,
        tier: selectedTier,
        industry: selectedIndustry,
      });
      setCompanies(res.companies);
      setTotal(res.total);
    } catch {
      message.error('Failed to load corporate accounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, [search, selectedTier, selectedIndustry]);

  useEffect(() => {
    if (newCompanyTrigger > 0) {
      handleOpenCreate();
    }
  }, [newCompanyTrigger]);

  const handleOpenCreate = () => {
    setCompanyToEdit(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (comp: Company) => {
    setCompanyToEdit(comp);
    setModalOpen(true);
  };

  const getTierColor = (tier?: string) => {
    switch (tier) {
      case 'Enterprise':
        return '#6366f1';
      case 'Mid-Market':
        return '#0ea5e9';
      default:
        return '#10b981';
    }
  };

  const columns: ColumnsType<Company> = [
    {
      title: 'Account ID',
      dataIndex: 'companyNumber',
      key: 'companyNumber',
      width: 120,
      render: (num: string, record: Company) => (
        <a
          onClick={() => onSelectCompany(record.id)}
          style={{ fontWeight: 700, color: 'var(--crm-brand)' }}
        >
          {num}
        </a>
      ),
    },
    {
      title: 'Company & Location',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: Company) => (
        <div>
          <div
            onClick={() => onSelectCompany(record.id)}
            style={{ fontWeight: 600, color: 'var(--crm-text-primary)', cursor: 'pointer' }}
          >
            {name}
          </div>
          <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <MapPin size={11} />
            <span>{record.city}, {record.country}</span>
            {record.crNumber && (
              <span style={{ marginLeft: 6, fontStyle: 'italic' }}>CR: {record.crNumber}</span>
            )}
            {record.originLeadNumber && (
              <Tag color="purple" style={{ marginLeft: 4, fontSize: 10, padding: '0 5px', borderRadius: 4 }}>
                {record.originLeadNumber}
              </Tag>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Tier & Segment',
      dataIndex: 'tier',
      key: 'tier',
      width: 130,
      render: (tier: string) => (
        <Tag
          style={{
            borderColor: getTierColor(tier),
            color: getTierColor(tier),
            background: `${getTierColor(tier)}15`,
            fontWeight: 600,
            borderRadius: 4,
          }}
        >
          {tier || 'SMB'}
        </Tag>
      ),
    },
    {
      title: 'Industry Sector',
      dataIndex: 'industry',
      key: 'industry',
      render: (ind: string) => (
        <span style={{ fontSize: 12, color: 'var(--crm-text-secondary)' }}>
          {ind || 'Trading & Distribution'}
        </span>
      ),
    },
    {
      title: 'Contact Channels',
      key: 'contacts',
      render: (_: any, record: Company) => (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {record.phone && (
            <a href={`tel:${record.phone}`} title={record.phone}>
              <Phone size={13} color="var(--crm-text-muted)" />
            </a>
          )}
          {record.email && (
            <a href={`mailto:${record.email}`} title={record.email}>
              <Mail size={13} color="var(--crm-text-muted)" />
            </a>
          )}
          {record.website && (
            <a href={record.website.startsWith('http') ? record.website : `https://${record.website}`} target="_blank" rel="noreferrer">
              <ExternalLink size={13} color="var(--crm-brand)" />
            </a>
          )}
        </div>
      ),
    },
    {
      title: 'Account Manager',
      dataIndex: 'accountManagerName',
      key: 'accountManagerName',
      render: (mgr: string) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Avatar size={24} style={{ backgroundColor: 'var(--crm-brand)', fontSize: 10, fontWeight: 700 }}>
            {mgr ? mgr[0] : 'U'}
          </Avatar>
          <span style={{ fontSize: 12, fontWeight: 500 }}>{mgr || 'Unassigned'}</span>
        </div>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 100,
      align: 'right',
      render: (_: any, record: Company) => (
        <Space size="small">
          <Button
            type="text"
            size="small"
            icon={<Eye size={14} color="var(--crm-brand)" />}
            onClick={() => onSelectCompany(record.id)}
            title="View 360 Account"
          />
          <Button
            type="text"
            size="small"
            icon={<Edit size={14} />}
            onClick={() => handleOpenEdit(record)}
            title="Edit Details"
          />
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Corporate Accounts"
        subtitle={`Managing ${total} client organizations and corporate subsidiaries`}
        badge={
          <Tag color="blue" style={{ borderRadius: 12, padding: '1px 10px', fontWeight: 600 }}>
            {total} Active Accounts
          </Tag>
        }
        breadcrumbs={[
          { label: 'WELCOME CRM' },
          { label: 'Accounts' },
          { label: 'Directory' },
        ]}
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            {onNavigateToContacts && (
              <Button icon={<Users size={14} />} onClick={onNavigateToContacts}>
                View All Contacts
              </Button>
            )}
            <Button
              type="primary"
              icon={<Plus size={15} />}
              onClick={handleOpenCreate}
              style={{ fontWeight: 600 }}
            >
              New Company Account
            </Button>
          </div>
        }
      />

      {/* Filter Strip */}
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
            placeholder="Search by Company name, Lead ID (LEAD-...), Account ID, CR number, city..."
            prefix={<Search size={15} color="var(--crm-text-muted)" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            allowClear
          />
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Select
            value={selectedTier}
            onChange={setSelectedTier}
            style={{ width: 160 }}
            options={[
              { value: 'all', label: 'All Tiers' },
              { value: 'Enterprise', label: 'Enterprise VIP' },
              { value: 'Mid-Market', label: 'Mid-Market' },
              { value: 'SMB', label: 'SMB' },
            ]}
          />

          <Select
            value={selectedIndustry}
            onChange={setSelectedIndustry}
            style={{ width: 190 }}
            options={[
              { value: 'all', label: 'All Industries' },
              { value: 'Trading & Distribution', label: 'Trading & Distribution' },
              { value: 'Construction & Contracting', label: 'Construction & Contracting' },
              { value: 'Hospitality', label: 'Hospitality' },
              { value: 'Oil & Gas', label: 'Oil & Gas' },
              { value: 'Healthcare', label: 'Healthcare' },
              { value: 'Financial Services', label: 'Financial Services' },
              { value: 'Retail & POS', label: 'Retail & POS' },
              { value: 'Information Technology', label: 'Information Technology' },
              { value: 'Other', label: 'Other' },
            ]}
          />
        </div>
      </div>

      {/* Table */}
      <div className="crm-glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <Table<Company>
          columns={columns}
          dataSource={companies}
          rowKey="id"
          loading={loading}
          size={density === 'compact' ? 'small' : density === 'comfortable' ? 'large' : 'middle'}
          pagination={{
            pageSize: 15,
            showTotal: (tot) => `Total ${tot} companies`,
            showSizeChanger: false,
          }}
        />
      </div>

      {/* Form Modal */}
      <CompanyFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        companyToEdit={companyToEdit}
        onSuccess={() => fetchCompanies()}
      />
    </div>
  );
};
