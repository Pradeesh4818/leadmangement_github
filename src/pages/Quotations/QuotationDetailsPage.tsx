import React, { useEffect, useState } from 'react';
import {
  Card,
  Button,
  Tag,
  Space,
  Row,
  Col,
  Table,
  Modal,
  Alert,
  message,
  Timeline,
} from 'antd';
import {
  ArrowLeft,
  Download,
  Send,
  ShieldCheck,
  RotateCcw,
  CheckCircle,
  Building2,
  Clock,
  History,
  Mail,
} from 'lucide-react';
import { Quotation, QuotationLineItem, QuotationStatus } from '../../types/crm';
import { quotationService } from '../../services/quotationService';
import { QuotationFormModal } from '../../components/quotations/QuotationFormModal';
import { SendQuotationModal } from '../../components/quotations/SendQuotationModal';
import { QuotationApprovalModal } from '../../components/quotations/QuotationApprovalModal';
import { EmailLogDrawer } from '../../components/email/EmailLogDrawer';

interface QuotationDetailsPageProps {
  quotationId: string;
  onBack: () => void;
  onSelectCompany?: (companyId: string) => void;
  onSelectDeal?: (dealId: string) => void;
}

export const QuotationDetailsPage: React.FC<QuotationDetailsPageProps> = ({
  quotationId,
  onBack,
  onSelectCompany,
  onSelectDeal,
}) => {
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [versions, setVersions] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isRevisionMode, setIsRevisionMode] = useState(false);
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [emailLogDrawerOpen, setEmailLogDrawerOpen] = useState(false);

  useEffect(() => {
    loadQuotationDetails();
  }, [quotationId]);

  const loadQuotationDetails = async () => {
    try {
      setLoading(true);
      const res = await quotationService.getQuotationById(quotationId);
      setQuotation(res.quotation);
      setVersions(res.versions);
    } catch (err: any) {
      console.error('Failed to load quotation details:', err);
      message.error(err.response?.data?.message || 'Failed to load quotation');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!quotation) return;
    try {
      message.loading({ content: 'Generating vector PDF document...', key: 'pdf' });
      await quotationService.downloadPdf(quotation.id, quotation.quotationNumber, quotation.version);
      message.success({ content: 'Quotation PDF downloaded successfully', key: 'pdf' });
    } catch (err) {
      message.error({ content: 'Failed to download PDF document', key: 'pdf' });
    }
  };

  const handleAcceptProposal = () => {
    if (!quotation) return;
    Modal.confirm({
      title: `Accept Proposal ${quotation.quotationNumber}?`,
      content: (
        <div>
          <p>
            Confirm client acceptance of proposal version <strong>v{quotation.version}</strong> for{' '}
            <strong>QAR {quotation.grandTotal.toLocaleString()}</strong>.
          </p>
          {quotation.dealId && (
            <div className="p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900 mt-2">
              💡 <strong>Deal Won Synchronization:</strong> Associated deal "{quotation.dealTitle}"
              will be updated to <strong>Closed Won</strong>.
            </div>
          )}
        </div>
      ),
      okText: 'Confirm Acceptance',
      okType: 'primary',
      onOk: async () => {
        try {
          const updated = await quotationService.updateStatus(quotation.id, 'Accepted', {
            syncDealWon: Boolean(quotation.dealId),
            note: 'Client formally approved commercial proposal',
          });
          setQuotation(updated);
          message.success('Quotation accepted and deal successfully synchronized');
          loadQuotationDetails();
        } catch (err: any) {
          message.error(err.response?.data?.message || 'Failed to accept quotation');
        }
      },
    });
  };

  const getStatusBadge = (status: QuotationStatus) => {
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

  const lineColumns = [
    {
      title: '#',
      dataIndex: 'index',
      key: 'index',
      width: 45,
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: 'Item / Service Specification',
      dataIndex: 'itemDescription',
      key: 'itemDescription',
      render: (text: string, item: QuotationLineItem) => (
        <div>
          <div className="font-semibold text-gray-900">{text}</div>
          {item.productCode && (
            <div className="text-xs text-gray-400 font-mono">Code: {item.productCode}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Qty',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 70,
      align: 'center' as const,
    },
    {
      title: 'Unit Price',
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      width: 130,
      align: 'right' as const,
      render: (val: number) => `QAR ${val.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
    },
    {
      title: 'Discount',
      dataIndex: 'discountPercent',
      key: 'discountPercent',
      width: 100,
      align: 'right' as const,
      render: (val: number, item: QuotationLineItem) => (
        <div>
          <div>{val}%</div>
          {item.lineDiscount > 0 && (
            <div className="text-[11px] text-amber-600 font-mono">
              -QAR {item.lineDiscount.toLocaleString()}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Tax',
      dataIndex: 'taxPercent',
      key: 'taxPercent',
      width: 80,
      align: 'right' as const,
      render: (val: number) => `${val}%`,
    },
    {
      title: 'Total (QAR)',
      dataIndex: 'lineTotal',
      key: 'lineTotal',
      width: 140,
      align: 'right' as const,
      render: (val: number) => (
        <span className="font-bold text-gray-900 font-mono">
          QAR {val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
  ];

  if (loading || !quotation) {
    return (
      <div className="p-12 text-center text-gray-500">
        Loading commercial proposal details...
      </div>
    );
  }

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Navigation & Action Header */}
      <div
        className="crm-glass-card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          padding: 16,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <Button icon={<ArrowLeft size={16} />} onClick={onBack}>
            Back to Quotations
          </Button>
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: 19, fontWeight: 800, margin: 0, color: 'var(--crm-text-primary, #0f172a)' }}>
                {quotation.title}
              </h2>
              <Tag color="geekblue" style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                {quotation.quotationNumber} (v{quotation.version})
              </Tag>
              {getStatusBadge(quotation.status)}
              {!quotation.isCurrentVersion && (
                <Tag color="volcano">Archived Revision</Tag>
              )}
            </div>
            <div style={{ fontSize: 12, color: 'var(--crm-text-muted, #64748b)', marginTop: 4 }}>
              Issued: {new Date(quotation.issueDate).toLocaleDateString()} • Valid Until:{' '}
              {new Date(quotation.validUntil).toLocaleDateString()}
            </div>
          </div>
        </div>

        <Space wrap>
          <Button
            type="primary"
            icon={<Download size={16} />}
            onClick={handleDownloadPdf}
            className="bg-blue-600"
          >
            Download PDF
          </Button>

          {quotation.status === 'Draft' && (
            <Button
              onClick={() => {
                setIsRevisionMode(false);
                setEditModalOpen(true);
              }}
            >
              Edit Quote
            </Button>
          )}

          <Button
            icon={<RotateCcw size={16} />}
            onClick={() => {
              setIsRevisionMode(true);
              setEditModalOpen(true);
            }}
          >
            Create Revision
          </Button>

          {quotation.status === 'Pending Approval' && (
            <Button
              icon={<ShieldCheck size={16} className="text-amber-600" />}
              onClick={() => setApprovalModalOpen(true)}
              className="border-amber-400 text-amber-700 bg-amber-50"
            >
              Review Authorization
            </Button>
          )}

          {quotation.status !== 'Accepted' && quotation.status !== 'Rejected' && quotation.status !== 'Expired' && (
            <Button
              icon={<Send size={16} />}
              disabled={quotation.status === 'Pending Approval'}
              onClick={() => setSendModalOpen(true)}
            >
              {quotation.status === 'Sent' ? 'Resend Email' : 'Email to Client'}
            </Button>
          )}

          <Button
            icon={<Mail size={16} />}
            onClick={() => setEmailLogDrawerOpen(true)}
          >
            Email Logs
          </Button>

          {(quotation.status === 'Sent' || quotation.status === 'Approved') && (
            <Button
              type="primary"
              icon={<CheckCircle size={16} />}
              onClick={handleAcceptProposal}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              Accept Proposal
            </Button>
          )}
        </Space>
      </div>

      {/* Warning for Pending Approval */}
      {quotation.status === 'Pending Approval' && (
        <Alert
          message="Discount Authorization Pending"
          description={`This quotation features an effective discount of ${quotation.effectiveDiscountPercent}%, which exceeds the 15% threshold. It cannot be dispatched to the client until a Sales Manager or Administrator reviews and approves the pricing.`}
          type="warning"
          showIcon
          icon={<ShieldCheck size={20} className="text-amber-600" />}
        />
      )}

      {/* Main Printable Proposal Canvas */}
      <Card className="crm-glass-card" style={{ padding: 12 }}>
        {/* Printable Header */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
            paddingBottom: 20,
            borderBottom: '1px solid var(--crm-border-subtle, #e2e8f0)',
          }}
        >
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 900, color: '#1e3a8a', letterSpacing: '-0.02em', margin: 0 }}>
              WELCOME CRM
            </h1>
            <p style={{ fontSize: 12, color: '#64748b', margin: '4px 0 0 0' }}>
              Enterprise Cloud Solutions & Business Systems W.L.L
            </p>
            <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
              West Bay Financial Center, Tower 3, 14th Floor, Doha, Qatar
            </p>
            <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>
              CR: 10293801 • support@welcometech.qa • +974 4455 1000
            </p>
          </div>

          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              padding: 12,
              minWidth: 210,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
              Commercial Proposal
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
              {quotation.quotationNumber}{' '}
              <span style={{ fontSize: 12, color: '#64748b' }}>(Rev v{quotation.version})</span>
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
              Date: {new Date(quotation.issueDate).toLocaleDateString()}
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              Expires: {new Date(quotation.validUntil).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Client & Deal Coordinates */}
        <Row gutter={[24, 16]} style={{ margin: '20px 0' }}>
          <Col xs={24} md={12}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
              Prepared For (Client Account):
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={16} color="#94a3b8" />
              <a
                onClick={() => {
                  if (onSelectCompany && quotation.companyId) onSelectCompany(quotation.companyId);
                }}
                style={{ color: '#0f172a', cursor: 'pointer' }}
              >
                {quotation.companyName}
              </a>
            </div>
            {quotation.contactName && (
              <div style={{ fontSize: 13, color: '#334155', marginTop: 4, fontWeight: 500 }}>
                Attention: {quotation.contactName}
              </div>
            )}
            {quotation.contactEmail && (
              <div style={{ fontSize: 12, color: '#64748b' }}>{quotation.contactEmail}</div>
            )}
          </Col>

          <Col xs={24} md={12}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
              Proposal Context & Assignment:
            </div>
            {quotation.dealTitle ? (
              <div style={{ fontSize: 13, color: '#1e293b' }}>
                <span>Associated Deal: </span>
                <a
                  onClick={() => {
                    if (onSelectDeal && quotation.dealId) onSelectDeal(quotation.dealId);
                  }}
                  style={{ fontWeight: 600, color: '#2563eb', cursor: 'pointer' }}
                >
                  {quotation.dealTitle}
                </a>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: '#94a3b8', fontStyle: 'italic' }}>Direct corporate quote</div>
            )}
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
              Currency: <strong>{quotation.currency} (Qatari Riyal)</strong>
            </div>
          </Col>
        </Row>

        {/* Line Items Table */}
        <div className="mb-6">
          <Table
            dataSource={quotation.items}
            columns={lineColumns}
            rowKey={(r) => r.id || r._id || r.itemDescription}
            pagination={false}
            size="middle"
            bordered
          />
        </div>

        {/* Valuation Totals & Terms */}
        <Row gutter={[24, 16]} style={{ margin: '24px 0' }}>
          <Col xs={24} md={14} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                Commercial Terms & Conditions
              </div>
              <p style={{ fontSize: 12, color: '#475569', lineHeight: 1.6, background: '#f8fafc', padding: 12, borderRadius: 6, border: '1px solid #e2e8f0', margin: 0 }}>
                {quotation.termsAndConditions ||
                  'Payment terms: 30 days net from invoice date. Quotation valid for 30 calendar days from issue date.'}
              </p>
            </div>

            {quotation.notes && (
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                  Proposal Notes
                </div>
                <p style={{ fontSize: 12, color: '#475569', background: '#f8fafc', padding: 12, borderRadius: 6, border: '1px solid #e2e8f0', margin: 0 }}>
                  {quotation.notes}
                </p>
              </div>
            )}

            {quotation.approvedByName && (
              <div style={{ padding: 12, background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, fontSize: 12, color: '#064e3b' }}>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <CheckCircle size={14} color="#059669" />
                  Discount Authorization Record:
                </div>
                <div>Authorized by: <strong>{quotation.approvedByName}</strong></div>
                {quotation.approvedAt && (
                  <div>Timestamp: {new Date(quotation.approvedAt).toLocaleString()}</div>
                )}
                {quotation.approvalRemarks && (
                  <div>Remarks: "{quotation.approvalRemarks}"</div>
                )}
              </div>
            )}
          </Col>

          <Col xs={24} md={10}>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#475569' }}>
                <span>Gross Subtotal:</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                  QAR {quotation.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#b45309' }}>
                <span>Total Discount ({quotation.effectiveDiscountPercent}%):</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                  - QAR {quotation.totalDiscount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#475569' }}>
                <span>Taxable Amount:</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                  QAR {quotation.taxableAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#475569' }}>
                <span>Total Tax:</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                  QAR {quotation.totalTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div style={{ paddingTop: 8, borderTop: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                <span>Net Total:</span>
                <span style={{ fontSize: 19, fontFamily: 'monospace', color: '#1e3a8a', fontWeight: 800 }}>
                  QAR {quotation.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </Col>
        </Row>

        {/* Signature & Acceptance Block */}
        <Row gutter={[24, 16]} style={{ marginTop: 32, paddingTop: 20, borderTop: '1px solid #e2e8f0' }}>
          <Col xs={24} sm={12}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 32 }}>
              Prepared By (WELCOME CRM):
            </div>
            <div style={{ borderBottom: '1px solid #cbd5e1', width: 200, marginBottom: 4 }}></div>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#334155' }}>Authorized Commercial Signature</div>
          </Col>
          <Col xs={24} sm={12}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 32 }}>
              Client Acceptance & Sign-off:
            </div>
            <div style={{ borderBottom: '1px solid #cbd5e1', width: 200, marginBottom: 4 }}></div>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#334155' }}>Signature, Name & Corporate Stamp</div>
          </Col>
        </Row>
      </Card>

      {/* Version History & Audit Trail */}
      <Card
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={18} color="#2563eb" />
            <span style={{ fontWeight: 700 }}>
              Revision History & Status Audit Trail ({quotation.quotationNumber})
            </span>
          </div>
        }
        className="crm-glass-card"
      >
        <Row gutter={[24, 16]}>
          <Col xs={24} md={12}>
            <h4 style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: 12 }}>
              Document Versions ({versions.length})
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {versions.map((v) => (
                <div
                  key={v.id || v._id}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: '1px solid',
                    borderColor: v.version === quotation.version ? '#60a5fa' : '#e2e8f0',
                    background: v.version === quotation.version ? '#eff6ff' : '#f8fafc',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <span style={{ fontWeight: 700, color: '#1e293b' }}>Version {v.version}</span>
                    {v.isCurrentVersion && (
                      <Tag color="green" style={{ marginLeft: 8, fontSize: 10 }}>
                        Active Current
                      </Tag>
                    )}
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Created: {new Date(v.createdAt).toLocaleDateString()} • QAR{' '}
                      {v.grandTotal?.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    {getStatusBadge(v.status)}
                    {v.id !== quotation.id && (
                      <Button
                        type="link"
                        size="small"
                        onClick={() => {
                          window.location.hash = `#quotation-${v.id}`;
                        }}
                      >
                        Inspect
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Col>

          <Col xs={24} md={12}>
            <h4 style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: 12 }}>
              Lifecycle Event Timeline
            </h4>
            <Timeline
              items={quotation.statusHistory.map((h) => ({
                color:
                  h.toStatus === 'Accepted'
                    ? 'green'
                    : h.toStatus === 'Approved'
                    ? 'blue'
                    : h.toStatus === 'Pending Approval'
                    ? 'orange'
                    : 'gray',
                children: (
                  <div>
                    <span className="font-bold text-gray-800">{h.toStatus}</span>
                    <span className="text-xs text-gray-400 ml-2">
                      {new Date(h.timestamp).toLocaleString()}
                    </span>
                    {h.changedByName && (
                      <div className="text-xs text-gray-500">By: {h.changedByName}</div>
                    )}
                    {h.note && <div className="text-xs text-gray-600 mt-0.5">{h.note}</div>}
                  </div>
                ),
              }))}
            />
          </Col>
        </Row>
      </Card>

      {/* Modals */}
      <QuotationFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        quotationToEdit={quotation}
        isRevisionMode={isRevisionMode}
        onSuccess={() => loadQuotationDetails()}
      />

      <SendQuotationModal
        open={sendModalOpen}
        onClose={() => setSendModalOpen(false)}
        quotation={quotation}
        onSuccess={(updated) => {
          setQuotation(updated);
          loadQuotationDetails();
        }}
      />

      <EmailLogDrawer
        open={emailLogDrawerOpen}
        onClose={() => setEmailLogDrawerOpen(false)}
        quotationId={quotation.id}
        quotationNumber={quotation.quotationNumber}
      />

      <QuotationApprovalModal
        open={approvalModalOpen}
        onClose={() => setApprovalModalOpen(false)}
        quotation={quotation}
        onSuccess={(updated) => setQuotation(updated)}
      />
    </div>
  );
};
