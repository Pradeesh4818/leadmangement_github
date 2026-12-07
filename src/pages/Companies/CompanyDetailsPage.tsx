import React, { useState, useEffect } from 'react';
import {
  Row,
  Col,
  Button,
  Avatar,
  Tag,
  Tabs,
  Table,
  Space,
  message,
} from 'antd';
import {
  ArrowLeft,
  Building2,
  Edit,
  Plus,
  Phone,
  Mail,
  ExternalLink,
  MapPin,
  Users,
  Briefcase,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { CompanyFormModal } from '../../components/companies/CompanyFormModal';
import { ContactFormModal } from '../../components/contacts/ContactFormModal';
import { DealFormModal } from '../../components/deals/DealFormModal';
import { companyService } from '../../services/companyService';
import { dealService } from '../../services/dealService';
import { Company, Contact, Deal, DealStage } from '../../types/crm';

interface CompanyDetailsPageProps {
  companyId: string;
  onBack: () => void;
  onSelectContact?: (contactId: string) => void;
  onSelectDeal?: (dealId: string) => void;
}

export const CompanyDetailsPage: React.FC<CompanyDetailsPageProps> = ({
  companyId,
  onBack,
  onSelectContact,
  onSelectDeal,
}) => {
  const [company, setCompany] = useState<Company | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [addContactModalOpen, setAddContactModalOpen] = useState(false);
  const [addDealModalOpen, setAddDealModalOpen] = useState(false);

  const fetchCompanyData = async () => {
    setLoading(true);
    try {
      const [comp, contactList, dealData] = await Promise.all([
        companyService.getCompanyById(companyId),
        companyService.getCompanyContacts(companyId),
        dealService.getDeals({ company: companyId, limit: 100 }),
      ]);
      setCompany(comp);
      setContacts(contactList);
      setDeals(dealData.deals);
    } catch {
      message.error('Failed to load company 360 profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanyData();
  }, [companyId]);

  if (loading || !company) {
    return <LoadingState tip="Loading 360-Degree Corporate Account View..." minHeight={400} />;
  }

  const contactColumns = [
    {
      title: 'Contact Name',
      key: 'name',
      render: (_: any, record: Contact) => (
        <div>
          <div
            onClick={() => onSelectContact?.(record.id)}
            style={{ fontWeight: 600, color: 'var(--crm-brand)', cursor: 'pointer' }}
          >
            {record.fullName}
          </div>
          <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
            {record.jobTitle} {record.department ? `• ${record.department}` : ''}
          </div>
        </div>
      ),
    },
    {
      title: 'Role / Designation',
      dataIndex: 'jobTitle',
      key: 'jobTitle',
      render: (jt: string, record: Contact) => (
        <Space>
          <span style={{ fontSize: 12 }}>{jt}</span>
          {record.isPrimaryContact && (
            <Tag color="gold" style={{ fontSize: 10, margin: 0, fontWeight: 600 }}>
              Primary Decision Maker
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
      render: (ph: string) => (
        <a href={`tel:${ph}`} style={{ fontSize: 12, color: 'var(--crm-text-primary)', fontFamily: 'monospace' }}>
          {ph}
        </a>
      ),
    },
    {
      title: 'Email',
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
      title: 'Actions',
      key: 'actions',
      align: 'right' as const,
      render: (_: any, record: Contact) => (
        <Space size="small">
          <Button
            size="small"
            icon={<Phone size={12} color="#10b981" />}
            onClick={() => message.info(`Calling ${record.fullName} at ${record.phone}...`)}
          />
          {record.email && (
            <Button
              size="small"
              icon={<Mail size={12} color="var(--crm-brand)" />}
              onClick={() => window.open(`mailto:${record.email}`, '_blank')}
            />
          )}
        </Space>
      ),
    },
  ];

  const dealColumns = [
    {
      title: 'Deal ID',
      dataIndex: 'dealNumber',
      key: 'dealNumber',
      render: (dealNum: string, record: Deal) => (
        <span
          onClick={() => onSelectDeal && onSelectDeal(record.id)}
          style={{
            fontFamily: 'monospace',
            fontWeight: 700,
            color: 'var(--crm-brand)',
            cursor: onSelectDeal ? 'pointer' : 'default',
          }}
        >
          {dealNum}
        </span>
      ),
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: Deal) => (
        <div
          onClick={() => onSelectDeal && onSelectDeal(record.id)}
          style={{
            fontWeight: 600,
            color: 'var(--crm-text-primary)',
            cursor: onSelectDeal ? 'pointer' : 'default',
          }}
        >
          {title}
        </div>
      ),
    },
    {
      title: 'Stage',
      dataIndex: 'stage',
      key: 'stage',
      render: (stage: DealStage, record: Deal) => {
        const color =
          stage === 'Closed Won'
            ? 'green'
            : stage === 'Closed Lost'
            ? 'red'
            : stage === 'Negotiation/Review'
            ? 'orange'
            : 'blue';
        return (
          <Tag color={color} style={{ fontWeight: 600 }}>
            {stage} ({record.probability}%)
          </Tag>
        );
      },
    },
    {
      title: 'Value (QAR)',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number, record: Deal) => (
        <div>
          <div style={{ fontWeight: 700 }}>
            {record.currency} {amount.toLocaleString()}
          </div>
          <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
            Weighted: {record.currency} {record.weightedAmount.toLocaleString()}
          </div>
        </div>
      ),
    },
    {
      title: 'Target Close',
      dataIndex: 'expectedCloseDate',
      key: 'expectedCloseDate',
      render: (dt: string) => <span style={{ fontSize: 12 }}>{dt}</span>,
    },
    {
      title: 'Owner',
      dataIndex: 'ownerName',
      key: 'ownerName',
      render: (name: string) => <span style={{ fontSize: 13 }}>{name || 'Unassigned'}</span>,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Page Header */}
      <PageHeader
        title={`${company.companyNumber}: ${company.name}`}
        subtitle={`Established Account • Managed by ${company.accountManagerName || 'Unassigned'}`}
        badge={
          <Tag color="purple" style={{ borderRadius: 12, padding: '1px 10px', fontWeight: 600 }}>
            {company.tier || 'SMB'} Tier
          </Tag>
        }
        breadcrumbs={[
          { label: 'WELCOME CRM' },
          { label: 'Accounts' },
          { label: company.name },
        ]}
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button icon={<ArrowLeft size={14} />} onClick={onBack}>
              Back to Accounts
            </Button>
            <Button icon={<Edit size={14} />} onClick={() => setEditModalOpen(true)}>
              Edit Account
            </Button>
            <Button
              type="primary"
              icon={<Plus size={14} />}
              onClick={() => setAddContactModalOpen(true)}
              style={{ fontWeight: 600 }}
            >
              Add Stakeholder
            </Button>
          </div>
        }
      />

      {/* 360-Degree Account Tabs */}
      <div className="crm-glass-card" style={{ padding: '16px 20px', minHeight: 480 }}>
        <Tabs
          defaultActiveKey="overview"
          items={[
            {
              key: 'overview',
              label: (
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Building2 size={15} />
                  <span>Account 360 Overview</span>
                </span>
              ),
              children: (
                <Row gutter={[20, 20]} style={{ marginTop: 12 }}>
                  {/* Left Column: Properties */}
                  <Col xs={24} md={14}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div
                        style={{
                          padding: '16px 18px',
                          borderRadius: 'var(--crm-radius)',
                          background: 'var(--crm-surface-subtle)',
                          border: '1px solid var(--crm-border-subtle)',
                        }}
                      >
                        <h4 style={{ margin: '0 0 14px 0', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', color: 'var(--crm-text-muted)' }}>
                          Corporate Identification
                        </h4>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
                          <div>
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-muted)' }}>
                              LEGAL ENTITY NAME
                            </span>
                            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--crm-text-primary)', marginTop: 2 }}>
                              {company.name}
                            </div>
                          </div>

                          <div>
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-muted)' }}>
                              COMMERCIAL REGISTRATION (CR)
                            </span>
                            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--crm-brand)', marginTop: 2 }}>
                              {company.crNumber || 'Not specified'}
                            </div>
                          </div>

                          <div>
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-muted)' }}>
                              INDUSTRY SECTOR
                            </span>
                            <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>
                              {company.industry}
                            </div>
                          </div>

                          <div>
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-muted)' }}>
                              ACCOUNT TIER
                            </span>
                            <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>
                              {company.tier}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Contact & Location Strip */}
                      <div
                        style={{
                          padding: '16px 18px',
                          borderRadius: 'var(--crm-radius)',
                          background: 'var(--crm-surface-subtle)',
                          border: '1px solid var(--crm-border-subtle)',
                        }}
                      >
                        <h4 style={{ margin: '0 0 14px 0', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', color: 'var(--crm-text-muted)' }}>
                          Headquarters & Billing Coordinates
                        </h4>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <MapPin size={16} color="var(--crm-brand)" />
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 600 }}>
                                {company.address || `${company.city}, ${company.country}`}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>
                                {company.city}, {company.country}
                              </div>
                            </div>
                          </div>

                          {company.website && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <ExternalLink size={16} color="var(--crm-brand)" />
                              <a
                                href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{ fontSize: 13, fontWeight: 600 }}
                              >
                                {company.website}
                              </a>
                            </div>
                          )}

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginTop: 4 }}>
                            <div>
                              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-muted)' }}>
                                GENERAL OFFICE PHONE
                              </span>
                              <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>
                                {company.phone || 'N/A'}
                              </div>
                            </div>

                            <div>
                              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-muted)' }}>
                                OFFICIAL EMAIL
                              </span>
                              <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>
                                {company.email || 'N/A'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Overview Notes */}
                      {company.description && (
                        <div
                          style={{
                            padding: '16px 18px',
                            borderRadius: 'var(--crm-radius)',
                            background: 'var(--crm-surface-subtle)',
                            border: '1px solid var(--crm-border-subtle)',
                          }}
                        >
                          <h4 style={{ margin: '0 0 8px 0', fontSize: 13, fontWeight: 700 }}>Company Notes</h4>
                          <p style={{ margin: 0, fontSize: 13, color: 'var(--crm-text-secondary)', lineHeight: 1.6 }}>
                            {company.description}
                          </p>
                        </div>
                      )}
                    </div>
                  </Col>

                  {/* Right Column: Ownership & Quick Actions */}
                  <Col xs={24} md={10}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {/* Account Manager Card */}
                      <div
                        style={{
                          padding: '16px 18px',
                          borderRadius: 'var(--crm-radius)',
                          background: 'var(--crm-surface-subtle)',
                          border: '1px solid var(--crm-border-subtle)',
                        }}
                      >
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 10 }}>
                          Account Ownership
                        </span>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <Avatar size={44} style={{ backgroundColor: 'var(--crm-brand)', fontWeight: 700 }}>
                            {company.accountManagerName ? company.accountManagerName[0] : 'U'}
                          </Avatar>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>
                              {company.accountManagerName || 'Unassigned'}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                              Sales Account Executive
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Key Stakeholders Preview */}
                      <div
                        style={{
                          padding: '16px 18px',
                          borderRadius: 'var(--crm-radius)',
                          background: 'var(--crm-surface-subtle)',
                          border: '1px solid var(--crm-border-subtle)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                            Key Stakeholders ({contacts.length})
                          </span>
                          <Button
                            type="link"
                            size="small"
                            onClick={() => setAddContactModalOpen(true)}
                            style={{ padding: 0 }}
                          >
                            + Add
                          </Button>
                        </div>

                        {contacts.length === 0 ? (
                          <div style={{ fontSize: 12, color: 'var(--crm-text-muted)', fontStyle: 'italic' }}>
                            No contacts linked yet. Click 'Add Stakeholder' above.
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {contacts.slice(0, 4).map((c) => (
                              <div
                                key={c.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '6px 8px',
                                  borderRadius: 6,
                                  background: 'var(--crm-bg-surface)',
                                }}
                              >
                                <div>
                                  <div style={{ fontWeight: 600, fontSize: 13 }}>{c.fullName}</div>
                                  <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>{c.jobTitle}</div>
                                </div>
                                {c.isPrimaryContact && (
                                  <Tag color="gold" style={{ fontSize: 10, margin: 0 }}>Primary</Tag>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Col>
                </Row>
              ),
            },
            {
              key: 'contacts',
              label: (
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Users size={15} />
                  <span>Stakeholders & Contacts ({contacts.length})</span>
                </span>
              ),
              children: (
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ fontSize: 13, color: 'var(--crm-text-secondary)' }}>
                      Individual professionals, decision makers, and technical evaluators linked to {company.name}.
                    </div>
                    <Button
                      type="primary"
                      icon={<Plus size={14} />}
                      onClick={() => setAddContactModalOpen(true)}
                      style={{ fontWeight: 600 }}
                    >
                      Add Contact
                    </Button>
                  </div>

                  <Table<Contact>
                    columns={contactColumns}
                    dataSource={contacts}
                    rowKey="id"
                    pagination={false}
                  />
                </div>
              ),
            },
            {
              key: 'deals',
              label: (
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Briefcase size={15} />
                  <span>Opportunities & Deals ({deals.length})</span>
                </span>
              ),
              children: (
                <div style={{ marginTop: 12 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 12,
                    }}
                  >
                    <div style={{ fontSize: 13, color: 'var(--crm-text-secondary)' }}>
                      Active commercial deals, sales pipeline stages, and weighted forecasts for {company.name}.
                    </div>
                    <Button
                      type="primary"
                      icon={<Plus size={14} />}
                      onClick={() => setAddDealModalOpen(true)}
                      style={{ fontWeight: 600 }}
                    >
                      New Opportunity
                    </Button>
                  </div>

                  <Table<Deal>
                    columns={dealColumns}
                    dataSource={deals}
                    rowKey="id"
                    pagination={false}
                    locale={{
                      emptyText: (
                        <div style={{ padding: '30px 0', textAlign: 'center' }}>
                          <p style={{ color: 'var(--crm-text-muted)', marginBottom: 12 }}>
                            No opportunities currently recorded for this corporate account.
                          </p>
                          <Button
                            type="dashed"
                            icon={<Plus size={14} />}
                            onClick={() => setAddDealModalOpen(true)}
                          >
                            Create First Opportunity
                          </Button>
                        </div>
                      ),
                    }}
                  />
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Edit Company Modal */}
      <CompanyFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        companyToEdit={company}
        onSuccess={() => fetchCompanyData()}
      />

      {/* Add Contact Modal */}
      <ContactFormModal
        open={addContactModalOpen}
        onClose={() => setAddContactModalOpen(false)}
        defaultCompanyId={company.id}
        onSuccess={() => fetchCompanyData()}
      />

      {/* Add Deal Modal */}
      <DealFormModal
        open={addDealModalOpen}
        onClose={() => setAddDealModalOpen(false)}
        defaultCompanyId={company.id}
        onSuccess={() => fetchCompanyData()}
      />
    </div>
  );
};
