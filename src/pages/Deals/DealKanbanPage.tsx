import React, { useEffect, useState } from 'react';
import {
  Card,
  Button,
  Tag,
  Space,
  Row,
  Col,
  Select,
  Tooltip,
  Dropdown,
  message,
  Spin,
} from 'antd';
import {
  Table as TableIcon,
  Plus,
  TrendingUp,
  DollarSign,
  Building2,
  Calendar,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Eye,
  Edit,
  ArrowRight,
} from 'lucide-react';
import { Deal, DealStage, KanbanBoardData } from '../../types/crm';
import { dealService } from '../../services/dealService';
import { DealFormModal } from '../../components/deals/DealFormModal';
import { CloseDealModal } from '../../components/deals/CloseDealModal';

const { Option } = Select;

interface DealKanbanPageProps {
  newDealTrigger?: number;
  onSelectDeal: (dealId: string) => void;
  onSwitchToTable: () => void;
  onSelectCompany?: (companyId: string) => void;
}

const STAGE_ORDER: DealStage[] = [
  'Qualification',
  'Needs Analysis',
  'Proposal/Quote',
  'Negotiation/Review',
  'Closed Won',
  'Closed Lost',
];

const STAGE_METADATA: Record<
  DealStage,
  { label: string; prob: string; headerColor: string; bgTint: string }
> = {
  'Qualification': {
    label: 'Qualification',
    prob: '10%',
    headerColor: '#3b82f6',
    bgTint: 'rgba(59, 130, 246, 0.03)',
  },
  'Needs Analysis': {
    label: 'Needs Analysis',
    prob: '25%',
    headerColor: '#06b6d4',
    bgTint: 'rgba(6, 182, 212, 0.03)',
  },
  'Proposal/Quote': {
    label: 'Proposal / Quote',
    prob: '50%',
    headerColor: '#8b5cf6',
    bgTint: 'rgba(139, 92, 246, 0.03)',
  },
  'Negotiation/Review': {
    label: 'Negotiation',
    prob: '75%',
    headerColor: '#f59e0b',
    bgTint: 'rgba(245, 158, 11, 0.03)',
  },
  'Closed Won': {
    label: 'Closed Won',
    prob: '100%',
    headerColor: '#10b981',
    bgTint: 'rgba(16, 185, 129, 0.03)',
  },
  'Closed Lost': {
    label: 'Closed Lost',
    prob: '0%',
    headerColor: '#ef4444',
    bgTint: 'rgba(239, 68, 68, 0.03)',
  },
};

export const DealKanbanPage: React.FC<DealKanbanPageProps> = ({
  newDealTrigger = 0,
  onSelectDeal,
  onSwitchToTable,
  onSelectCompany,
}) => {
  const [board, setBoard] = useState<KanbanBoardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dealTypeFilter, setDealTypeFilter] = useState<string>('all');

  // Dragging state
  const [draggedDeal, setDraggedDeal] = useState<Deal | null>(null);
  const [activeDropStage, setActiveDropStage] = useState<DealStage | null>(null);

  // Modals
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [dealToEdit, setDealToEdit] = useState<Deal | null>(null);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [dealToClose, setDealToClose] = useState<Deal | null>(null);
  const [closeOutcome, setCloseOutcome] = useState<'won' | 'lost'>('won');

  useEffect(() => {
    if (newDealTrigger > 0) {
      setDealToEdit(null);
      setDealModalOpen(true);
    }
  }, [newDealTrigger]);

  const loadBoard = async () => {
    try {
      setLoading(true);
      const data = await dealService.getKanbanBoard({ dealType: dealTypeFilter });
      setBoard(data);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed loading pipeline kanban board');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard();
  }, [dealTypeFilter]);

  // Drag Handlers
  const handleDragStart = (e: React.DragEvent, deal: Deal) => {
    setDraggedDeal(deal);
    e.dataTransfer.setData('text/plain', deal.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, stage: DealStage) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (activeDropStage !== stage) {
      setActiveDropStage(stage);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStage: DealStage) => {
    e.preventDefault();
    setActiveDropStage(null);

    if (!draggedDeal || draggedDeal.stage === targetStage) {
      setDraggedDeal(null);
      return;
    }

    // Intercept if target is Closed Won or Closed Lost to collect rationale
    if (targetStage === 'Closed Won') {
      setDealToClose(draggedDeal);
      setCloseOutcome('won');
      setCloseModalOpen(true);
      setDraggedDeal(null);
      return;
    }

    if (targetStage === 'Closed Lost') {
      setDealToClose(draggedDeal);
      setCloseOutcome('lost');
      setCloseModalOpen(true);
      setDraggedDeal(null);
      return;
    }

    // Direct stage update for open stages
    try {
      await dealService.updateDealStage(draggedDeal.id, targetStage);
      message.success(`Moved ${draggedDeal.dealNumber} to ${targetStage}`);
      loadBoard();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to update deal stage');
    } finally {
      setDraggedDeal(null);
    }
  };

  const handleMoveStage = async (deal: Deal, targetStage: DealStage) => {
    if (targetStage === 'Closed Won') {
      setDealToClose(deal);
      setCloseOutcome('won');
      setCloseModalOpen(true);
      return;
    }
    if (targetStage === 'Closed Lost') {
      setDealToClose(deal);
      setCloseOutcome('lost');
      setCloseModalOpen(true);
      return;
    }
    try {
      await dealService.updateDealStage(deal.id, targetStage);
      message.success(`Moved to ${targetStage}`);
      loadBoard();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Stage transition failed');
    }
  };

  return (
    <div style={{ padding: '24px 32px', display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: 'var(--crm-text-primary)' }}>
              Sales Pipeline Kanban
            </h1>
            <Tag color="purple" style={{ fontSize: 13, padding: '2px 10px', borderRadius: 12 }}>
              Interactive Visual Pipeline
            </Tag>
          </div>
          <p style={{ margin: '4px 0 0 0', color: 'var(--crm-text-muted)', fontSize: 13 }}>
            Drag and drop deals across stages to advance negotiations, recalculate forecasts, and record close outcomes.
          </p>
        </div>

        <Space>
          <Select
            value={dealTypeFilter}
            onChange={(val) => setDealTypeFilter(val)}
            style={{ width: 160 }}
          >
            <Option value="all">All Deal Types</Option>
            <Option value="New Business">New Business</Option>
            <Option value="Existing Business">Existing Business</Option>
            <Option value="Renewal">Renewal</Option>
            <Option value="Upgrade">Expansion / Upgrade</Option>
          </Select>

          <Button
            icon={<TableIcon size={16} />}
            onClick={onSwitchToTable}
            style={{ fontWeight: 600 }}
          >
            Table View
          </Button>

          <Button
            type="primary"
            icon={<Plus size={16} />}
            onClick={() => {
              setDealToEdit(null);
              setDealModalOpen(true);
            }}
            style={{ fontWeight: 600 }}
          >
            New Deal
          </Button>
        </Space>
      </div>

      {/* Pipeline Metric Bar */}
      {board && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={5}>
            <Card size="small" style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <DollarSign size={20} color="#2563eb" />
                <div>
                  <div style={{ fontSize: 10, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                    Pipeline Volume
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>
                    QAR {board.metrics.totalPipelineValue.toLocaleString()}
                  </div>
                </div>
              </div>
            </Card>
          </Col>
          <Col span={5}>
            <Card size="small" style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <TrendingUp size={20} color="#10b981" />
                <div>
                  <div style={{ fontSize: 10, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                    Weighted Forecast
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#10b981' }}>
                    QAR {board.metrics.totalWeightedValue.toLocaleString()}
                  </div>
                </div>
              </div>
            </Card>
          </Col>
          <Col span={5}>
            <Card size="small" style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                  Total Opportunities
                </div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>
                  {board.metrics.totalDeals} Deals Active
                </div>
              </div>
            </Card>
          </Col>
          <Col span={4}>
            <Card size="small" style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                  Pipeline Win Rate
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#8b5cf6' }}>
                  {board.metrics.winRate}% Win Rate
                </div>
              </div>
            </Card>
          </Col>
          <Col span={5}>
            <Card size="small" style={{ borderRadius: 8, border: '1px solid var(--crm-border)' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                  Closed Won Revenue
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#10b981' }}>
                  QAR {board.metrics.wonValue.toLocaleString()}
                </div>
              </div>
            </Card>
          </Col>
        </Row>
      )}

      {/* Kanban Board Container */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <Spin size="large" />
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, 1fr)',
            gap: 14,
            overflowX: 'auto',
            alignItems: 'start',
            flex: 1,
            paddingBottom: 16,
          }}
        >
          {STAGE_ORDER.map((stageKey) => {
            const col = board?.stages.find((s) => s.stage === stageKey) || {
              stage: stageKey,
              count: 0,
              totalAmount: 0,
              totalWeightedAmount: 0,
              deals: [],
            };
            const meta = STAGE_METADATA[stageKey];
            const isTarget = activeDropStage === stageKey;

            return (
              <div
                key={stageKey}
                onDragOver={(e) => handleDragOver(e, stageKey)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, stageKey)}
                style={{
                  background: isTarget ? 'rgba(59, 130, 246, 0.08)' : 'var(--crm-surface)',
                  borderRadius: 8,
                  border: isTarget
                    ? '2px dashed var(--crm-brand)'
                    : '1px solid var(--crm-border)',
                  minHeight: 520,
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'background 120ms ease, border-color 120ms ease',
                }}
              >
                {/* Column Header */}
                <div
                  style={{
                    padding: '12px 14px',
                    borderBottom: '1px solid var(--crm-border)',
                    borderTop: `3px solid ${meta.headerColor}`,
                    borderTopLeftRadius: 8,
                    borderTopRightRadius: 8,
                    background: 'var(--crm-surface-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--crm-text-primary)' }}>
                      {meta.label}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        padding: '1px 6px',
                        borderRadius: 10,
                        background: meta.headerColor,
                        color: '#fff',
                        fontWeight: 700,
                      }}
                    >
                      {col.count}
                    </span>
                  </div>

                  <div
                    style={{
                      marginTop: 4,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 11,
                      color: 'var(--crm-text-muted)',
                    }}
                  >
                    <span>Prob: {meta.prob}</span>
                    <span style={{ fontWeight: 600, color: 'var(--crm-text-primary)' }}>
                      QAR {col.totalAmount.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Column Cards Container */}
                <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                  {col.deals.map((deal) => {
                    const priorityColor =
                      deal.priority === 'High' ? 'red' : deal.priority === 'Medium' ? 'orange' : 'default';

                    return (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, deal)}
                        style={{
                          background: 'var(--crm-surface)',
                          borderRadius: 6,
                          border: '1px solid var(--crm-border)',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                          padding: 12,
                          cursor: 'grab',
                          transition: 'transform 120ms ease, box-shadow 120ms ease',
                        }}
                      >
                        {/* Card Top: Deal Number & Priority */}
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 6,
                          }}
                        >
                          <span
                            onClick={() => onSelectDeal(deal.id)}
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: 11,
                              color: 'var(--crm-brand)',
                              cursor: 'pointer',
                            }}
                          >
                            {deal.dealNumber}
                          </span>
                          <Tag color={priorityColor} style={{ fontSize: 10, margin: 0, padding: '0 4px' }}>
                            {deal.priority}
                          </Tag>
                        </div>

                        {/* Title */}
                        <div
                          onClick={() => onSelectDeal(deal.id)}
                          style={{
                            fontWeight: 600,
                            fontSize: 13,
                            color: 'var(--crm-text-primary)',
                            cursor: 'pointer',
                            lineHeight: 1.3,
                            marginBottom: 6,
                          }}
                        >
                          {deal.title}
                        </div>

                        {/* Company Link */}
                        <div
                          style={{
                            fontSize: 11,
                            color: 'var(--crm-text-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            marginBottom: 8,
                          }}
                        >
                          <Building2 size={12} />
                          {deal.companyId && onSelectCompany ? (
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectCompany(deal.companyId!);
                              }}
                              style={{ color: 'var(--crm-brand)', cursor: 'pointer', textDecoration: 'underline' }}
                            >
                              {deal.companyName || 'Corporate Account'}
                            </span>
                          ) : (
                            <span>{deal.companyName || 'Corporate Account'}</span>
                          )}
                        </div>

                        {/* Financial Value Pill */}
                        <div
                          style={{
                            background: 'var(--crm-surface-subtle)',
                            padding: '6px 8px',
                            borderRadius: 4,
                            marginBottom: 8,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <div>
                            <span style={{ fontSize: 10, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                              Value
                            </span>
                            <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--crm-text-primary)' }}>
                              QAR {deal.amount.toLocaleString()}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ fontSize: 10, color: 'var(--crm-text-muted)', textTransform: 'uppercase' }}>
                              Weighted
                            </span>
                            <div style={{ fontWeight: 600, fontSize: 11, color: meta.headerColor }}>
                              QAR {deal.weightedAmount.toLocaleString()}
                            </div>
                          </div>
                        </div>

                        {/* Card Footer: Close Date & Owner Avatar & Quick Actions */}
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            paddingTop: 6,
                            borderTop: '1px solid var(--crm-border)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--crm-text-muted)' }}>
                            <Calendar size={11} />
                            <span>{deal.expectedCloseDate}</span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Tooltip title={`Owner: ${deal.ownerName || 'Unassigned'}`}>
                              <div
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: '50%',
                                  background: 'var(--crm-surface-subtle)',
                                  border: '1px solid var(--crm-border)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 10,
                                  fontWeight: 700,
                                  color: 'var(--crm-brand)',
                                }}
                              >
                                {(deal.ownerName || 'U').charAt(0).toUpperCase()}
                              </div>
                            </Tooltip>

                            <Dropdown
                              trigger={['click']}
                              menu={{
                                items: [
                                  {
                                    key: 'view',
                                    label: 'View Deal 360',
                                    icon: <Eye size={14} />,
                                    onClick: () => onSelectDeal(deal.id),
                                  },
                                  {
                                    key: 'edit',
                                    label: 'Edit Deal Details',
                                    icon: <Edit size={14} />,
                                    onClick: () => {
                                      setDealToEdit(deal);
                                      setDealModalOpen(true);
                                    },
                                  },
                                  { type: 'divider' },
                                  {
                                    key: 'move',
                                    label: 'Move Stage',
                                    icon: <ArrowRight size={14} />,
                                    children: STAGE_ORDER.filter((s) => s !== deal.stage).map((s) => ({
                                      key: `move-${s}`,
                                      label: `Move to ${s}`,
                                      onClick: () => handleMoveStage(deal, s),
                                    })),
                                  },
                                  ...(deal.stage !== 'Closed Won' && deal.stage !== 'Closed Lost'
                                    ? [
                                        {
                                          key: 'won',
                                          label: 'Mark Closed Won',
                                          icon: <CheckCircle2 size={14} color="#10b981" />,
                                          onClick: () => {
                                            setDealToClose(deal);
                                            setCloseOutcome('won');
                                            setCloseModalOpen(true);
                                          },
                                        },
                                        {
                                          key: 'lost',
                                          label: 'Mark Closed Lost',
                                          icon: <XCircle size={14} color="#ef4444" />,
                                          onClick: () => {
                                            setDealToClose(deal);
                                            setCloseOutcome('lost');
                                            setCloseModalOpen(true);
                                          },
                                        },
                                      ]
                                    : []),
                                ],
                              }}
                            >
                              <Button
                                type="text"
                                size="small"
                                icon={<MoreVertical size={13} color="var(--crm-text-muted)" />}
                                style={{ padding: '0 4px', height: 22 }}
                              />
                            </Dropdown>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {col.deals.length === 0 && (
                    <div
                      style={{
                        padding: '30px 10px',
                        textAlign: 'center',
                        color: 'var(--crm-text-muted)',
                        fontSize: 12,
                        fontStyle: 'italic',
                      }}
                    >
                      No opportunities in {meta.label}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Deal Create / Edit Modal */}
      <DealFormModal
        open={dealModalOpen}
        onClose={() => {
          setDealModalOpen(false);
          setDealToEdit(null);
        }}
        dealToEdit={dealToEdit}
        onSuccess={() => loadBoard()}
      />

      {/* Close Deal Modal */}
      <CloseDealModal
        open={closeModalOpen}
        onClose={() => {
          setCloseModalOpen(false);
          setDealToClose(null);
        }}
        deal={dealToClose}
        targetOutcome={closeOutcome}
        onSuccess={() => loadBoard()}
      />
    </div>
  );
};
