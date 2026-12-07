import React, { useEffect, useState } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Tag,
  Space,
  Row,
  Col,
  Tabs,
  Dropdown,
  Modal,
  message,
  Tooltip,
} from 'antd';
import {
  FileText,
  Plus,
  Search,
  Download,
  Send,
  ShieldCheck,
  RotateCcw,
  CheckCircle,
  Eye,
  Trash2,
  MoreVertical,
  Clock,
  Building2,
} from 'lucide-react';
import { Quotation, QuotationStatus, QuotationSummary } from '../../types/crm';
import { quotationService } from '../../services/quotationService';
import { QuotationFormModal } from '../../components/quotations/QuotationFormModal';
import { SendQuotationModal } from '../../components/quotations/SendQuotationModal';
import { QuotationApprovalModal } from '../../components/quotations/QuotationApprovalModal';

interface QuotationListPageProps {
  initialStatusFilter?: string;
  onSelectQuotation: (quotationId: string) => void;
  onSelectCompany?: (companyId: string) => void;
  onSelectDeal?: (dealId: string) => void;
}

export const QuotationListPage: React.FC<QuotationListPageProps> = ({
  initialStatusFilter = 'all',
  onSelectQuotation,
  onSelectCompany,
  onSelectDeal,
}) => {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<QuotationSummary>({
    totalCount: 0,
    totalValue: 0,
    pendingApprovalCount: 0,
    acceptedCount: 0,
    draftCount: 0,
  });

  // Filters & Pagination
  const [activeTab, setActiveTab] = useState<string>(initialStatusFilter);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);

  // Modals state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [quotationToEdit, setQuotationToEdit] = useState<Quotation | null>(null);
  const [isRevisionMode, setIsRevisionMode] = useState(false);

  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [quotationToSend, setQuotationToSend] = useState<Quotation | null>(null);

  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [quotationToApprove, setQuotationToApprove] = useState<Quotation | null>(null);

  useEffect(() => {
    setActiveTab(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => {
    fetchQuotations();
  }, [activeTab, searchTerm, page, limit]);

  const fetchQuotations = async () => {
    try {
      setLoading(true);
      const res = await quotationService.getQuotations({
        status: activeTab === 'all' ? undefined : activeTab,
        search: searchTerm || undefined,
        page,
        limit,
        isCurrentVersion: true,
      });

      setQuotations(res.quotations);
      setTotal(res.total);
      setSummary(res.summary);
    } catch (err: any) {
      console.error('Failed to load quotations:', err);
      message.error(err.response?.data?.message || 'Failed to load quotations');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async (q: Quotation) => {
    try {
      message.loading({ content: 'Generating vector PDF proposal...', key: 'pdf' });
      await quotationService.downloadPdf(q.id, q.quotationNumber, q.version);
      message.success({ content: 'Quotation PDF downloaded successfully', key: 'pdf' });
    } catch (err: any) {
      message.error({ content: 'Failed to generate PDF document', key: 'pdf' });
    }
  };

  const handleQuickAccept = (q: Quotation) => {
    Modal.confirm({
      title: `Accept Quotation ${q.quotationNumber}?`,
      content: (
        <div>
          <p>
            Marking this quotation as <strong>Accepted</strong> records client approval for{' '}
            <strong>QAR {q.grandTotal.toLocaleString()}</strong>.
          </p>
          {q.dealId && (
            <div className="p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900 mt-2">
              💡 <strong>Deal Won Synchronization:</strong> The associated deal "
              {q.dealTitle}" will be closed as Won.
            </div>
          )}
        </div>
      ),
      okText: 'Confirm Client Acceptance',
      okType: 'primary',
      onOk: async () => {
        try {
          await quotationService.updateStatus(q.id, 'Accepted', {
            syncDealWon: Boolean(q.dealId),
            note: 'Client accepted formal quotation proposal',
          });
          message.success(`Quotation ${q.quotationNumber} marked as Accepted`);
          fetchQuotations();
        } catch (err: any) {
          message.error(err.response?.data?.message || 'Failed to accept quotation');
        }
      },
    });
  };

  const handleDeleteQuotation = (q: Quotation) => {
    Modal.confirm({
      title: `Archive Quotation ${q.quotationNumber}?`,
      content: 'This will soft-delete the quotation from active lists. Previous versions are retained in audit logs.',
      okText: 'Archive',
      okType: 'danger',
      onOk: async () => {
        try {
          await quotationService.deleteQuotation(q.id);
          message.success('Quotation archived successfully');
          fetchQuotations();
        } catch (err: any) {
          message.error(err.response?.data?.message || 'Failed to delete quotation');
        }
      },
    });
  };

  const getStatusTag = (status: QuotationStatus) => {
    switch (status) {
      case 'Draft':
        return <Tag color="default">Draft</Tag>;
      case 'Pending Approval':
        return <Tag color="warning" icon={<Clock size={12} className="inline mr-1" />}>Pending Approval</Tag>;
      case 'Approved':
        return <Tag color="cyan" icon={<CheckCircle size={12} className="inline mr-1" />}>Approved</Tag>;
      case 'Sent':
        return <Tag color="blue" icon={<Send size={12} className="inline mr-1" />}>Sent</Tag>;
      case 'Accepted':
        return <Tag color="success" icon={<CheckCircle size={12} className="inline mr-1" />}>Accepted</Tag>;
      case 'Rejected':
        return <Tag color="error">Rejected</Tag>;
      case 'Expired':
        return <Tag color="magenta">Expired</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const columns = [
    {
      title: 'Quotation #',
      dataIndex: 'quotationNumber',
      key: 'quotationNumber',
      width: 115,
      render: (num: string, record: Quotation) => (
        <div>
          <a
            onClick={() => onSelectQuotation(record.id)}
            style={{ fontWeight: 700, color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}
          >
            <FileText size={14} />
            <span>{num}</span>
          </a>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>v{record.version}</div>
        </div>
      ),
    },
    {
      title: 'Proposal Title',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      render: (title: string, record: Quotation) => (
        <div style={{ minWidth: 0 }}>
          <span
            onClick={() => onSelectQuotation(record.id)}
            style={{ fontWeight: 600, color: 'var(--crm-text-primary, #0f172a)', cursor: 'pointer', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            title={title}
          >
            {title}
          </span>
          {record.dealTitle && (
            <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
              <span>Deal:</span>
              <a
                onClick={(e) => {
                  e.stopPropagation();
                  if (onSelectDeal && record.dealId) onSelectDeal(record.dealId);
                }}
                style={{ color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', cursor: 'pointer' }}
              >
                {record.dealTitle}
              </a>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Company Account',
      dataIndex: 'companyName',
      key: 'companyName',
      width: 150,
      ellipsis: true,
      render: (name: string, record: Quotation) => (
        <div style={{ minWidth: 0 }}>
          <a
            onClick={() => {
              if (onSelectCompany && record.companyId) onSelectCompany(record.companyId);
            }}
            style={{ color: 'var(--crm-text-primary, #1e293b)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer', maxWidth: '100%' }}
            title={name}
          >
            <Building2 size={13} color="#94a3b8" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {name || 'Client Account'}
            </span>
          </a>
          {record.contactName && (
            <div style={{ fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {record.contactName}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Valuation (QAR)',
      dataIndex: 'grandTotal',
      key: 'grandTotal',
      align: 'right' as const,
      width: 132,
      render: (val: number, record: Quotation) => (
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700, color: 'var(--crm-text-primary, #0f172a)', fontFamily: 'monospace' }}>
            QAR {val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          {record.effectiveDiscountPercent > 0 && (
            <div style={{ fontSize: 11, color: '#d97706', fontWeight: 600 }}>
              {record.effectiveDiscountPercent}% discount
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 135,
      render: (status: QuotationStatus, record: Quotation) => (
        <div>
          {getStatusTag(status)}
          {record.requiresApproval && status === 'Pending Approval' && (
            <div style={{ fontSize: 10, color: '#b45309', fontWeight: 600, marginTop: 3 }}>
              Approval Required (&gt;15%)
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Valid Until',
      dataIndex: 'validUntil',
      key: 'validUntil',
      width: 105,
      render: (d: string) => (
        <span style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
          {new Date(d).toLocaleDateString()}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 95,
      align: 'center' as const,
      render: (_: any, record: Quotation) => {
        const menuItems = [
          {
            key: 'view',
            label: 'View Proposal Canvas',
            icon: <Eye size={14} />,
            onClick: () => onSelectQuotation(record.id),
          },
          {
            key: 'pdf',
            label: 'Download Vector PDF',
            icon: <Download size={14} />,
            onClick: () => handleDownloadPdf(record),
          },
          ...(record.status === 'Draft' || record.status === 'Pending Approval'
            ? [
                {
                  key: 'edit',
                  label: 'Edit Details',
                  icon: <FileText size={14} />,
                  onClick: () => {
                    setQuotationToEdit(record);
                    setIsRevisionMode(false);
                    setFormModalOpen(true);
                  },
                },
              ]
            : []),
          {
            key: 'revise',
            label: 'Create Revision Version',
            icon: <RotateCcw size={14} />,
            onClick: () => {
              setQuotationToEdit(record);
              setIsRevisionMode(true);
              setFormModalOpen(true);
            },
          },
          ...(record.status !== 'Sent' && record.status !== 'Accepted'
            ? [
                {
                  key: 'send',
                  label: 'Send to Client',
                  icon: <Send size={14} />,
                  disabled: record.status === 'Pending Approval',
                  onClick: () => {
                    setQuotationToSend(record);
                    setSendModalOpen(true);
                  },
                },
              ]
            : []),
          ...(record.status === 'Pending Approval'
            ? [
                {
                  key: 'approve',
                  label: 'Authorize Discount',
                  icon: <ShieldCheck size={14} className="text-amber-600" />,
                  onClick: () => {
                    setQuotationToApprove(record);
                    setApprovalModalOpen(true);
                  },
                },
              ]
            : []),
          ...(record.status === 'Sent' || record.status === 'Approved'
            ? [
                {
                  key: 'accept',
                  label: 'Mark as Accepted',
                  icon: <CheckCircle size={14} className="text-emerald-600" />,
                  onClick: () => handleQuickAccept(record),
                },
              ]
            : []),
          {
            type: 'divider' as const,
          },
          {
            key: 'delete',
            label: 'Archive Quotation',
            icon: <Trash2 size={14} className="text-red-500" />,
            danger: true,
            onClick: () => handleDeleteQuotation(record),
          },
        ];

        return (
          <Space>
            <Tooltip title="Download PDF">
              <Button
                type="text"
                size="small"
                icon={<Download size={15} className="text-gray-600" />}
                onClick={() => handleDownloadPdf(record)}
              />
            </Tooltip>
            <Dropdown menu={{ items: menuItems }} trigger={['click']}>
              <Button type="text" size="small" icon={<MoreVertical size={16} />} />
            </Dropdown>
          </Space>
        );
      },
    },
  ];

  const tabItems = [
    { key: 'all', label: `All (${summary.totalCount})` },
    { key: 'Draft', label: `Draft (${summary.draftCount})` },
    {
      key: 'Pending Approval',
      label: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#d97706', fontWeight: 600 }}>
          Pending Approval
          {summary.pendingApprovalCount > 0 && (
            <span
              style={{
                background: '#fef3c7',
                color: '#92400e',
                fontSize: 11,
                padding: '1px 7px',
                borderRadius: 999,
                fontWeight: 700,
              }}
            >
              {summary.pendingApprovalCount}
            </span>
          )}
        </span>
      ),
    },
    { key: 'Approved', label: 'Approved' },
    { key: 'Sent', label: 'Sent' },
    {
      key: 'Accepted',
      label: (
        <span style={{ color: '#059669', fontWeight: 600 }}>
          Accepted ({summary.acceptedCount})
        </span>
      ),
    },
    { key: 'Rejected', label: 'Rejected' },
    { key: 'Expired', label: 'Expired' },
  ];

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1320, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Banner & Creation Action */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <div style={{ flex: '1 1 320px', minWidth: 0 }}>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: 'var(--crm-text-primary, #0f172a)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              margin: 0,
            }}
          >
            <FileText color="#2563eb" size={24} style={{ flexShrink: 0 }} />
            <span>Quotation & Commercial Proposal Management</span>
          </h1>
          <p style={{ fontSize: 13, color: 'var(--crm-text-muted, #64748b)', margin: '4px 0 0 0' }}>
            Draft, review, authorize discounts, and generate official vector PDF quotations for Qatari corporate accounts.
          </p>
        </div>

        <Button
          type="primary"
          icon={<Plus size={16} />}
          size="large"
          style={{ flexShrink: 0 }}
          onClick={() => {
            setQuotationToEdit(null);
            setIsRevisionMode(false);
            setFormModalOpen(true);
          }}
        >
          New Commercial Proposal
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card
            size="small"
            className="crm-glass-card"
            style={{ borderLeft: '4px solid #2563eb' }}
          >
            <div style={{ fontSize: 11, color: 'var(--crm-text-muted, #64748b)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Total Proposals
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--crm-text-primary, #0f172a)', marginTop: 4 }}>
              {summary.totalCount}
            </div>
            <div style={{ fontSize: 12, color: 'var(--crm-text-muted, #94a3b8)', marginTop: 2 }}>
              Active commercial quotes
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card
            size="small"
            className="crm-glass-card"
            style={{ borderLeft: '4px solid #4f46e5' }}
          >
            <div style={{ fontSize: 11, color: 'var(--crm-text-muted, #64748b)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Total Pipeline Value
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#4338ca', fontFamily: 'monospace', marginTop: 4 }}>
              QAR {summary.totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div style={{ fontSize: 12, color: 'var(--crm-text-muted, #94a3b8)', marginTop: 2 }}>
              Combined proposal valuation
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card
            size="small"
            className="crm-glass-card"
            style={{ borderLeft: '4px solid #f59e0b' }}
          >
            <div style={{ fontSize: 11, color: 'var(--crm-text-muted, #64748b)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Pending Approval
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 4 }}>
              {summary.pendingApprovalCount}
            </div>
            <div style={{ fontSize: 12, color: '#b45309', opacity: 0.85, marginTop: 2 }}>
              Discounts exceeding 15%
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card
            size="small"
            className="crm-glass-card"
            style={{ borderLeft: '4px solid #059669' }}
          >
            <div style={{ fontSize: 11, color: 'var(--crm-text-muted, #64748b)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Accepted Proposals
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#047857', marginTop: 4 }}>
              {summary.acceptedCount}
            </div>
            <div style={{ fontSize: 12, color: '#047857', opacity: 0.85, marginTop: 2 }}>
              Won commercial agreements
            </div>
          </Card>
        </Col>
      </Row>

      {/* Main Table Card */}
      <Card className="crm-glass-card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div style={{ flex: 1, minWidth: 260, overflowX: 'auto' }}>
            <Tabs
              activeKey={activeTab}
              onChange={(key) => {
                setActiveTab(key);
                setPage(1);
              }}
              items={tabItems}
              style={{ marginBottom: 0 }}
            />
          </div>

          <div style={{ width: 'min(280px, 100%)' }}>
            <Input
              placeholder="Search quotes, clients, items..."
              prefix={<Search size={16} color="#94a3b8" />}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              allowClear
            />
          </div>
        </div>

        <Table
          dataSource={quotations}
          columns={columns}
          rowKey="id"
          loading={loading}
          scroll={{ x: 820 }}
          pagination={{
            current: page,
            pageSize: limit,
            total,
            onChange: (p, l) => {
              setPage(p);
              setLimit(l);
            },
            showSizeChanger: true,
            showTotal: (t) => `Total ${t} proposals`,
          }}
          onRow={(record) => ({
            onClick: (e) => {
              const target = e.target as HTMLElement;
              if (
                target.closest('button') ||
                target.closest('.ant-dropdown') ||
                target.closest('.ant-dropdown-trigger') ||
                target.closest('a')
              ) {
                return;
              }
              onSelectQuotation(record.id);
            },
            className: 'cursor-pointer hover:bg-slate-50 transition-colors',
          })}
          className="overflow-x-auto"
        />
      </Card>

      {/* Creation & Revision Modal */}
      <QuotationFormModal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        quotationToEdit={quotationToEdit}
        isRevisionMode={isRevisionMode}
        onSuccess={() => fetchQuotations()}
      />

      {/* Send Modal */}
      <SendQuotationModal
        open={sendModalOpen}
        onClose={() => setSendModalOpen(false)}
        quotation={quotationToSend}
        onSuccess={() => fetchQuotations()}
      />

      {/* Approval Modal */}
      <QuotationApprovalModal
        open={approvalModalOpen}
        onClose={() => setApprovalModalOpen(false)}
        quotation={quotationToApprove}
        onSuccess={() => fetchQuotations()}
      />
    </div>
  );
};
