import React, { useEffect, useState } from 'react';
import {
  Card,
  Button,
  Tag,
  Space,
  Row,
  Col,
  Alert,
  Breadcrumb,
  Timeline,
  Dropdown,
  Spin,
  message,
} from 'antd';
import {
  ArrowLeft,
  Edit,
  CheckCircle2,
  XCircle,
  Building2,
  ArrowRight,
  Mail,
  Phone,
} from 'lucide-react';
import { Deal, DealStage, Quotation } from '../../types/crm';
import { dealService } from '../../services/dealService';
import { quotationService } from '../../services/quotationService';
import { DealFormModal } from '../../components/deals/DealFormModal';
import { CloseDealModal } from '../../components/deals/CloseDealModal';

interface DealDetailsPageProps {
  dealId: string;
  onBack: () => void;
  onSelectCompany?: (companyId: string) => void;
  onSelectLead?: (leadId: string) => void;
  onSelectQuotation?: (quotationId: string) => void;
}

const STAGE_ORDER: DealStage[] = [
  'Qualification',
  'Needs Analysis',
  'Proposal/Quote',
  'Negotiation/Review',
  'Closed Won',
  'Closed Lost',
];

const STAGE_COLORS: Record<DealStage, string> = {
  'Qualification': 'blue',
  'Needs Analysis': 'cyan',
  'Proposal/Quote': 'purple',
  'Negotiation/Review': 'orange',
  'Closed Won': 'green',
  'Closed Lost': 'red',
};

export const DealDetailsPage: React.FC<DealDetailsPageProps> = ({
  dealId,
  onBack,
  onSelectCompany,
  onSelectQuotation,
}) => {
  const [deal, setDeal] = useState<Deal | null>(null);
  const [dealQuotations, setDealQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closeOutcome, setCloseOutcome] = useState<'won' | 'lost'>('won');

  const loadDeal = async () => {
    try {
      setLoading(true);
      const data = await dealService.getDealById(dealId);
      setDeal(data);
      try {
        const qRes = await quotationService.getQuotations({ deal: dealId });
        setDealQuotations(qRes.quotations || []);
      } catch (qErr) {
        console.warn('Failed loading deal quotations:', qErr);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed loading deal details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeal();
  }, [dealId]);

  const handleStageTransition = async (targetStage: DealStage) => {
    if (!deal) return;
    if (targetStage === 'Closed Won') {
      setCloseOutcome('won');
      setCloseModalOpen(true);
      return;
    }
    if (targetStage === 'Closed Lost') {
      setCloseOutcome('lost');
      setCloseModalOpen(true);
      return;
    }

    try {
      const updated = await dealService.updateDealStage(deal.id, targetStage);
      setDeal(updated);
      message.success(`Deal moved to '${targetStage}'`);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Stage transition failed');
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div style={{ padding: 32 }}>
        <Alert
          type="error"
          message="Deal Not Found"
          description="The requested deal could not be retrieved from the server."
        />
        <Button onClick={onBack} style={{ marginTop: 16 }}>
          Back to Deals
        </Button>
      </div>
    );
  }

  const isClosed = deal.stage === 'Closed Won' || deal.stage === 'Closed Lost';
  const currentStageIndex = STAGE_ORDER.indexOf(deal.stage);

  return (
    <div style={{ padding: '24px 32px' }}>
      {/* Breadcrumb Navigation */}
      <Breadcrumb
        style={{ marginBottom: 12, fontSize: 12 }}
        items={[
          { title: 'WELCOME CRM' },
          { title: 'Deals & Pipeline' },
          { title: 'Opportunity 360' },
          { title: deal.dealNumber },
        ]}
      />

      {/* Header Banner */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 20,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
              {deal.dealNumber}: {deal.title}
            </h1>
            <Tag color={STAGE_COLORS[deal.stage]} style={{ fontSize: 13, padding: '2px 10px', borderRadius: 12 }}>
              {deal.stage}
            </Tag>
            <Tag color="purple" style={{ fontSize: 13, padding: '2px 10px', borderRadius: 12 }}>
              {deal.probability}% Probability
            </Tag>
            <Tag color={deal.priority === 'High' ? 'red' : deal.priority === 'Medium' ? 'orange' : 'default'}>
              {deal.priority} Priority
            </Tag>
          </div>
          <div style={{ marginTop: 6, color: 'var(--crm-text-muted)', fontSize: 13 }}>
            Opportunity Type: <strong>{deal.dealType}</strong> • Target Close:{' '}
            <strong>{deal.expectedCloseDate}</strong> • Owner:{' '}
            <strong>{deal.ownerName || 'Unassigned'}</strong>
          </div>
        </div>

        <Space>
          <Button icon={<ArrowLeft size={16} />} onClick={onBack}>
            Back to Deals
          </Button>
          <Button icon={<Edit size={16} />} onClick={() => setEditModalOpen(true)}>
            Edit Deal
          </Button>

          {/* Quick Stage Transition Dropdown */}
          <Dropdown
            trigger={['click']}
            menu={{
              items: STAGE_ORDER.filter((s) => s !== deal.stage).map((s) => ({
                key: s,
                label: `Move to ${s}`,
                icon: <ArrowRight size={14} />,
                onClick: () => handleStageTransition(s),
              })),
            }}
          >
            <Button style={{ fontWeight: 600 }}>
              Advance Stage <ArrowRight size={14} style={{ marginLeft: 4 }} />
            </Button>
          </Dropdown>

          {!isClosed && (
            <>
              <Button
                type="primary"
                icon={<CheckCircle2 size={16} />}
                onClick={() => {
                  setCloseOutcome('won');
                  setCloseModalOpen(true);
                }}
                style={{ background: '#10b981', borderColor: '#10b981', fontWeight: 600 }}
              >
                Mark Won
              </Button>
              <Button
                danger
                icon={<XCircle size={16} />}
                onClick={() => {
                  setCloseOutcome('lost');
                  setCloseModalOpen(true);
                }}
                style={{ fontWeight: 600 }}
              >
                Mark Lost
              </Button>
            </>
          )}
        </Space>
      </div>

      {/* Visual Stage Progress Stepper */}
      <Card
        size="small"
        style={{
          marginBottom: 20,
          borderRadius: 8,
          border: '1px solid var(--crm-border)',
          background: 'var(--crm-surface-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {STAGE_ORDER.slice(0, 4).map((stageItem, idx) => {
            const isPassed = currentStageIndex > idx;
            const isCurrent = deal.stage === stageItem;

            return (
              <div
                key={stageItem}
                onClick={() => handleStageTransition(stageItem)}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  textAlign: 'center',
                  background: isCurrent
                    ? 'var(--crm-brand)'
                    : isPassed
                    ? 'rgba(16, 185, 129, 0.15)'
                    : 'var(--crm-surface)',
                  color: isCurrent ? '#fff' : isPassed ? '#10b981' : 'var(--crm-text-muted)',
                  border: isCurrent
                    ? '1px solid var(--crm-brand)'
                    : isPassed
                    ? '1px solid rgba(16, 185, 129, 0.3)'
                    : '1px solid var(--crm-border)',
                  transition: 'all 140ms ease',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>
                  {idx + 1}. {stageItem}
                </div>
              </div>
            );
          })}

          {/* Won / Lost Status Terminal Block */}
          <div
            style={{
              padding: '10px 16px',
              borderRadius: 6,
              textAlign: 'center',
              fontWeight: 700,
              fontSize: 11,
              textTransform: 'uppercase',
              background:
                deal.stage === 'Closed Won'
                  ? '#10b981'
                  : deal.stage === 'Closed Lost'
                  ? '#ef4444'
                  : 'var(--crm-surface)',
              color:
                deal.stage === 'Closed Won' || deal.stage === 'Closed Lost'
                  ? '#fff'
                  : 'var(--crm-text-muted)',
              border: '1px solid var(--crm-border)',
            }}
          >
            {deal.stage === 'Closed Won'
              ? '✓ Closed Won (100%)'
              : deal.stage === 'Closed Lost'
              ? '✕ Closed Lost (0%)'
              : 'Open Pipeline'}
          </div>
        </div>
      </Card>

      {/* Main Grid Content */}
      <Row gutter={20}>
        {/* Left Column: Commercials & Details */}
        <Col span={15}>
          {/* Outcome Alert if Closed */}
          {deal.stage === 'Closed Won' && (
            <Alert
              type="success"
              showIcon
              message={<strong>Opportunity Closed as Won</strong>}
              description={
                <div>
                  <div>{deal.wonReason || 'Successfully converted into active account contract.'}</div>
                  {deal.actualCloseDate && (
                    <div style={{ marginTop: 4, fontSize: 12, color: 'var(--crm-text-muted)' }}>
                      Executed on: {deal.actualCloseDate}
                    </div>
                  )}
                </div>
              }
              style={{ marginBottom: 16 }}
            />
          )}

          {deal.stage === 'Closed Lost' && (
            <Alert
              type="error"
              showIcon
              message={<strong>Opportunity Closed as Lost</strong>}
              description={
                <div>
                  <div>
                    Reason: <strong>{deal.lostReason || 'Unspecified'}</strong>
                  </div>
                  {deal.lostReasonDescription && (
                    <div style={{ marginTop: 2 }}>{deal.lostReasonDescription}</div>
                  )}
                  {deal.actualCloseDate && (
                    <div style={{ marginTop: 4, fontSize: 12, color: 'var(--crm-text-muted)' }}>
                      Closed on: {deal.actualCloseDate}
                    </div>
                  )}
                </div>
              }
              style={{ marginBottom: 16 }}
            />
          )}

          {/* Commercial Terms & Valuation Card */}
          <Card
            title="Commercial Terms & Forecast Valuation"
            size="small"
            style={{ borderRadius: 8, marginBottom: 16, border: '1px solid var(--crm-border)' }}
          >
            <Row gutter={[16, 16]}>
              <Col span={8}>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                  Deal Amount
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                  {deal.currency} {deal.amount.toLocaleString()}
                </div>
              </Col>
              <Col span={8}>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                  Win Probability
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--crm-brand)' }}>
                  {deal.probability}%
                </div>
              </Col>
              <Col span={8}>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                  Weighted Forecast
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#10b981' }}>
                  {deal.currency} {deal.weightedAmount.toLocaleString()}
                </div>
              </Col>

              <Col span={8}>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>Target Close Date</div>
                <div style={{ fontWeight: 600 }}>{deal.expectedCloseDate}</div>
              </Col>
              <Col span={8}>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>Actual Close Date</div>
                <div style={{ fontWeight: 600 }}>{deal.actualCloseDate || 'In Progress'}</div>
              </Col>
              <Col span={8}>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)' }}>Deal Type</div>
                <div style={{ fontWeight: 600 }}>{deal.dealType}</div>
              </Col>
            </Row>
          </Card>

          {/* Linked Client Organization & Stakeholder */}
          <Card
            title="Associated Client & Key Stakeholder"
            size="small"
            style={{ borderRadius: 8, marginBottom: 16, border: '1px solid var(--crm-border)' }}
          >
            <Row gutter={16}>
              <Col span={12}>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', marginBottom: 4 }}>
                  Corporate Account (Company)
                </div>
                {deal.companyId && onSelectCompany ? (
                  <div
                    onClick={() => onSelectCompany(deal.companyId!)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      color: 'var(--crm-brand)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontSize: 14,
                    }}
                  >
                    <Building2 size={16} />
                    <span>{deal.companyName || 'Corporate Client'}</span>
                  </div>
                ) : (
                  <div style={{ fontWeight: 600 }}>{deal.companyName || 'None'}</div>
                )}
              </Col>
              <Col span={12}>
                <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', marginBottom: 4 }}>
                  Primary Stakeholder / Contact
                </div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{deal.contactName || 'None assigned'}</div>
                {deal.contact && (
                  <div style={{ fontSize: 12, color: 'var(--crm-text-muted)', marginTop: 4 }}>
                    {deal.contact.email && (
                      <span style={{ marginRight: 12 }}>
                        <Mail size={12} style={{ marginRight: 4 }} />
                        {deal.contact.email}
                      </span>
                    )}
                    {deal.contact.phone && (
                      <span>
                        <Phone size={12} style={{ marginRight: 4 }} />
                        {deal.contact.phone}
                      </span>
                    )}
                  </div>
                )}
              </Col>
            </Row>
          </Card>

          {/* Linked Commercial Quotations */}
          <Card
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Commercial Quotations & Proposals ({dealQuotations.length})</span>
              </div>
            }
            size="small"
            style={{ borderRadius: 8, marginBottom: 16, border: '1px solid var(--crm-border)' }}
          >
            {dealQuotations.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--crm-text-muted)', padding: '8px 0' }}>
                No quotations drafted for this opportunity yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {dealQuotations.map((q) => (
                  <div
                    key={q.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      background: 'var(--crm-surface-subtle)',
                      borderRadius: 6,
                      border: '1px solid var(--crm-border)',
                    }}
                  >
                    <div>
                      <span
                        onClick={() => onSelectQuotation && onSelectQuotation(q.id)}
                        style={{
                          fontWeight: 600,
                          color: 'var(--crm-brand)',
                          cursor: onSelectQuotation ? 'pointer' : 'default',
                        }}
                      >
                        {q.quotationNumber} (v{q.version})
                      </span>
                      <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>{q.title}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, fontFamily: 'monospace' }}>
                        QAR {q.grandTotal.toLocaleString()}
                      </div>
                      <Tag
                        color={
                          q.status === 'Accepted'
                            ? 'green'
                            : q.status === 'Approved'
                            ? 'cyan'
                            : q.status === 'Pending Approval'
                            ? 'orange'
                            : q.status === 'Sent'
                            ? 'blue'
                            : 'default'
                        }
                        style={{ margin: 0, fontSize: 10 }}
                      >
                        {q.status}
                      </Tag>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Description & Scope Notes */}
          <Card
            title="Scope & Strategic Notes"
            size="small"
            style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}
          >
            <p style={{ margin: 0, whiteSpace: 'pre-line', color: 'var(--crm-text-secondary)' }}>
              {deal.description || 'No detailed scope notes provided for this opportunity.'}
            </p>
          </Card>
        </Col>

        {/* Right Column: Account Ownership & Stage History Timeline */}
        <Col span={9}>
          {/* Account Rep Card */}
          <Card
            title="Opportunity Ownership"
            size="small"
            style={{ borderRadius: 8, marginBottom: 16, border: '1px solid var(--crm-border)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: 'var(--crm-surface-subtle)',
                  border: '1px solid var(--crm-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 16,
                  fontWeight: 700,
                  color: 'var(--crm-brand)',
                }}
              >
                {(deal.ownerName || 'U').charAt(0).toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{deal.ownerName || 'Unassigned'}</div>
                <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                  {deal.owner?.email || 'Account Representative'}
                </div>
              </div>
            </div>
          </Card>

          {/* Stage Progression & Audit Timeline */}
          <Card
            title="Stage Progression & History"
            size="small"
            style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}
          >
            <Timeline
              style={{ marginTop: 8 }}
              items={deal.stageHistory.map((item, idx) => ({
                key: idx,
                color:
                  item.toStage === 'Closed Won'
                    ? 'green'
                    : item.toStage === 'Closed Lost'
                    ? 'red'
                    : 'blue',
                children: (
                  <div style={{ fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, color: 'var(--crm-text-primary)' }}>
                        {item.toStage}
                      </span>
                      {item.durationDays !== undefined && item.durationDays > 0 && (
                        <Tag style={{ fontSize: 10, margin: 0 }}>{item.durationDays} days</Tag>
                      )}
                    </div>
                    {item.note && (
                      <div style={{ color: 'var(--crm-text-muted)', marginTop: 2 }}>{item.note}</div>
                    )}
                    <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', marginTop: 4 }}>
                      By {item.changedByName || 'System'} • {item.timestamp ? item.timestamp.split('T')[0] : ''}
                    </div>
                  </div>
                ),
              }))}
            />
          </Card>
        </Col>
      </Row>

      {/* Deal Edit Modal */}
      <DealFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        dealToEdit={deal}
        onSuccess={(updated) => setDeal(updated)}
      />

      {/* Close Deal Modal */}
      <CloseDealModal
        open={closeModalOpen}
        onClose={() => setCloseModalOpen(false)}
        deal={deal}
        targetOutcome={closeOutcome}
        onSuccess={(updated) => setDeal(updated)}
      />
    </div>
  );
};
