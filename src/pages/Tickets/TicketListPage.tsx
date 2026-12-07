import React, { useEffect, useState } from 'react';
import {
  LifeBuoy,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Edit,
  Send,
  RefreshCw,
  Building2,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';
import {
  Button,
  Col,
  Drawer,
  Input,
  Row,
  Segmented,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  message,
} from 'antd';
import { PageHeader } from '../../components/common/PageHeader';
import { StatsCard } from '../../components/common/StatsCard';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { TicketFormModal } from '../../components/tickets/TicketFormModal';
import { ticketService } from '../../services/ticketService';
import { useTicketCountsStore } from '../../store/ticketCountsStore';
import {
  Ticket,
  TicketPriority,
  TicketStatus,
  TicketViewType,
} from '../../types/crm';

interface TicketListPageProps {
  initialViewType?: TicketViewType;
  onViewTypeChange?: (view: TicketViewType) => void;
  newTicketTrigger?: number;
  onSelectCompany?: (companyId: string) => void;
}

const VIEW_META: Record<
  TicketViewType,
  { title: string; subtitle: string; breadcrumb: string }
> = {
  open_tickets: {
    title: 'Open Support Tickets',
    subtitle: 'Track active customer issues, SLA deadlines, and support engineer assignments.',
    breadcrumb: 'Open Support Tickets',
  },
  escalated: {
    title: 'High Priority & SLA Escalations',
    subtitle: 'Urgent, High-priority, and SLA-breached tickets requiring immediate resolution.',
    breadcrumb: 'High Priority / SLA',
  },
  resolved: {
    title: 'Resolved & Closed Tickets',
    subtitle: 'Completed support cases and historical resolution audit threads.',
    breadcrumb: 'Resolved Tickets',
  },
  all: {
    title: 'All Help Desk Tickets',
    subtitle: 'Complete customer support queue across open, escalated, and resolved tickets.',
    breadcrumb: 'All Tickets',
  },
};

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  Urgent: 'red',
  High: 'orange',
  Medium: 'blue',
  Low: 'default',
};

const STATUS_COLORS: Record<TicketStatus, string> = {
  Open: 'processing',
  'In Progress': 'purple',
  'Waiting on Customer': 'warning',
  Resolved: 'success',
  Closed: 'default',
};

export const TicketListPage: React.FC<TicketListPageProps> = ({
  initialViewType = 'open_tickets',
  onViewTypeChange,
  newTicketTrigger = 0,
  onSelectCompany,
}) => {
  const [viewType, setViewType] = useState<TicketViewType>(initialViewType);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({
    open_tickets: 0,
    escalated: 0,
    resolved: 0,
    slaBreachedCount: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [page, setPage] = useState(1);

  // Modals & Detail Drawer
  const [formOpen, setFormOpen] = useState(false);
  const [ticketToEdit, setTicketToEdit] = useState<Ticket | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [commentText, setCommentText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    setViewType(initialViewType);
    setPage(1);
  }, [initialViewType]);

  useEffect(() => {
    if (newTicketTrigger > 0) {
      setTicketToEdit(null);
      setFormOpen(true);
    }
  }, [newTicketTrigger]);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const res = await ticketService.getTickets({
        viewType,
        search: search || undefined,
        priority: priorityFilter,
        category: categoryFilter,
        page,
        limit: 20,
      });
      setTickets(res.tickets);
      setTotal(res.total);
      setSummary(res.summary);
      useTicketCountsStore.getState().fetchCounts();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [viewType, search, priorityFilter, categoryFilter, page]);

  const handleViewSwitch = (nextView: TicketViewType) => {
    setViewType(nextView);
    setPage(1);
    onViewTypeChange?.(nextView);
  };

  const handleQuickStatus = async (ticket: Ticket, nextStatus: TicketStatus) => {
    try {
      const updated = await ticketService.updateStatus(ticket.id, nextStatus);
      message.success(`${ticket.ticketNumber} marked as ${nextStatus}`);
      if (selectedTicket?.id === ticket.id) {
        setSelectedTicket(updated);
      }
      loadTickets();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to update ticket status');
    }
  };

  const handleAddComment = async () => {
    if (!selectedTicket || !commentText.trim()) return;
    try {
      setPostingComment(true);
      const updated = await ticketService.addComment(
        selectedTicket.id,
        commentText.trim(),
        isInternalNote
      );
      setSelectedTicket(updated);
      setCommentText('');
      message.success(isInternalNote ? 'Internal note saved' : 'Reply sent to ticket thread');
      loadTickets();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to post reply');
    } finally {
      setPostingComment(false);
    }
  };

  const isSlaBreached = (t: Ticket) =>
    t.status !== 'Resolved' &&
    t.status !== 'Closed' &&
    new Date(t.slaDueAt).getTime() < Date.now();

  const meta = VIEW_META[viewType] || VIEW_META.open_tickets;

  const columns = [
    {
      title: 'Ticket ID',
      dataIndex: 'ticketNumber',
      key: 'ticketNumber',
      width: 96,
      render: (num: string, record: Ticket) => (
        <a
          href={`#${num}`}
          onClick={(e) => {
            e.preventDefault();
            setSelectedTicket(record);
          }}
          style={{
            fontWeight: 700,
            color: 'var(--crm-brand)',
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
          }}
        >
          {num}
        </a>
      ),
    },
    {
      title: 'Subject & Account',
      dataIndex: 'subject',
      key: 'subject',
      render: (subject: string, record: Ticket) => (
        <div>
          <div
            onClick={() => setSelectedTicket(record)}
            style={{ fontWeight: 600, color: 'var(--crm-text-primary)', cursor: 'pointer' }}
          >
            {subject}
          </div>
          <div style={{ fontSize: 12, color: 'var(--crm-text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
            {record.companyName && (
              <span
                onClick={() => record.companyId && onSelectCompany?.(record.companyId)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  color: record.companyId && onSelectCompany ? 'var(--crm-brand)' : 'inherit',
                  cursor: record.companyId && onSelectCompany ? 'pointer' : 'default',
                }}
              >
                <Building2 size={12} />
                {record.companyName}
              </span>
            )}
            {record.requesterEmail && <span>• {record.requesterEmail}</span>}
          </div>
        </div>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (cat: string) => <Tag style={{ borderRadius: 8 }}>{cat}</Tag>,
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      render: (priority: TicketPriority) => (
        <Tag color={PRIORITY_COLORS[priority]} style={{ fontWeight: 600, borderRadius: 8 }}>
          {priority}
        </Tag>
      ),
    },
    {
      title: 'SLA Target',
      dataIndex: 'slaDueAt',
      key: 'slaDueAt',
      render: (slaDueAt: string, record: Ticket) => {
        const breached = isSlaBreached(record);
        return (
          <Tag
            color={breached ? 'red' : record.status === 'Resolved' || record.status === 'Closed' ? 'green' : 'default'}
            icon={breached ? <AlertTriangle size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} /> : undefined}
          >
            {breached
              ? 'SLA Breached'
              : new Date(slaDueAt).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
          </Tag>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (st: TicketStatus) => <Tag color={STATUS_COLORS[st]}>{st}</Tag>,
    },
    {
      title: 'Assignee',
      dataIndex: 'assignedToName',
      key: 'assignedToName',
      width: 126,
      render: (name: string, record: Ticket) => (
        <Tag
          color={record.assignedToId ? 'blue' : 'orange'}
          style={{ borderRadius: 8, maxWidth: 112, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {record.assignedToId ? name : 'Unassigned'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 104,
      align: 'center' as const,
      render: (_: any, record: Ticket) => (
        <Space size={4}>
          <Tooltip title="View Ticket & Thread">
            <Button
              type="text"
              size="small"
              icon={<Eye size={14} color="var(--crm-brand)" />}
              onClick={() => setSelectedTicket(record)}
            />
          </Tooltip>
          <Tooltip title="Edit Ticket">
            <Button
              type="text"
              size="small"
              icon={<Edit size={14} color="#0ea5e9" />}
              onClick={() => {
                setTicketToEdit(record);
                setFormOpen(true);
              }}
            />
          </Tooltip>
          {record.status !== 'Resolved' && record.status !== 'Closed' ? (
            <Tooltip title="Mark Resolved">
              <Button
                type="text"
                size="small"
                icon={<CheckCircle2 size={14} color="#10b981" />}
                onClick={() => handleQuickStatus(record, 'Resolved')}
              />
            </Tooltip>
          ) : (
            <Tooltip title="Reopen Ticket">
              <Button
                type="text"
                size="small"
                icon={<RefreshCw size={14} color="#f59e0b" />}
                onClick={() => handleQuickStatus(record, 'Open')}
              />
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <PageHeader
        title={meta.title}
        subtitle={meta.subtitle}
        icon={LifeBuoy}
        badge={<Tag color="blue">{total} Tickets</Tag>}
        breadcrumbs={[
          { label: 'WELCOME CRM' },
          { label: 'Help Desk' },
          { label: meta.breadcrumb },
        ]}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Button icon={<RefreshCw size={14} />} onClick={loadTickets}>
              Refresh
            </Button>
            <Button
              type="primary"
              icon={<Plus size={15} />}
              onClick={() => {
                setTicketToEdit(null);
                setFormOpen(true);
              }}
              style={{ fontWeight: 600 }}
            >
              New Ticket
            </Button>
          </div>
        }
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatsCard
            title="Open Support Queue"
            value={summary.open_tickets}
            subtitle="Active open & in-progress cases"
            icon={Clock}
            iconColor="#3b82f6"
            isActive={viewType === 'open_tickets'}
            onClick={() => handleViewSwitch('open_tickets')}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatsCard
            title="High Priority / SLA"
            value={summary.escalated}
            subtitle="Urgent, High & SLA-risk tickets"
            icon={ShieldAlert}
            iconColor="#f59e0b"
            isActive={viewType === 'escalated'}
            onClick={() => handleViewSwitch('escalated')}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatsCard
            title="SLA Breached"
            value={summary.slaBreachedCount}
            subtitle="Past target response deadline"
            icon={AlertTriangle}
            iconColor="#ef4444"
            onClick={() => handleViewSwitch('escalated')}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatsCard
            title="Resolved Tickets"
            value={summary.resolved}
            subtitle="Closed & customer-verified cases"
            icon={CheckCircle2}
            iconColor="#10b981"
            isActive={viewType === 'resolved'}
            onClick={() => handleViewSwitch('resolved')}
          />
        </Col>
      </Row>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <Segmented
          value={viewType}
          onChange={(val) => handleViewSwitch(val as TicketViewType)}
          options={[
            { value: 'open_tickets', label: `Open Support Tickets (${summary.open_tickets})` },
            { value: 'escalated', label: `High Priority / SLA (${summary.escalated})` },
            { value: 'resolved', label: `Resolved Tickets (${summary.resolved})` },
            { value: 'all', label: 'All Tickets' },
          ]}
        />
      </div>

      <div className="crm-glass-card" style={{ padding: 14 }}>
        <Row gutter={12} align="middle">
          <Col flex="auto">
            <Input
              prefix={<Search size={15} color="var(--crm-text-muted)" />}
              placeholder="Search by Ticket ID, subject, customer account, or email..."
              allowClear
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </Col>
          <Col style={{ width: 160 }}>
            <Select
              style={{ width: '100%' }}
              value={priorityFilter}
              onChange={(v) => {
                setPriorityFilter(v);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Priorities' },
                { value: 'Urgent', label: 'Urgent' },
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
          </Col>
          <Col style={{ width: 170 }}>
            <Select
              style={{ width: '100%' }}
              value={categoryFilter}
              onChange={(v) => {
                setCategoryFilter(v);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Categories' },
                { value: 'Technical', label: 'Technical' },
                { value: 'Billing', label: 'Billing' },
                { value: 'Onboarding', label: 'Onboarding' },
                { value: 'Feature Request', label: 'Feature Request' },
                { value: 'General', label: 'General' },
              ]}
            />
          </Col>
        </Row>
      </div>

      <div className="crm-glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <LoadingState tip="Loading Help Desk ticket queue..." minHeight={280} />
        ) : tickets.length === 0 ? (
          <EmptyState
            title="No Support Tickets in This View"
            description="No tickets match the selected queue or filters. Create a new support ticket or switch views."
            actionText="Create New Ticket"
            onAction={() => {
              setTicketToEdit(null);
              setFormOpen(true);
            }}
          />
        ) : (
          <Table
            columns={columns}
            dataSource={tickets}
            rowKey="id"
            size="small"
            pagination={{
              current: page,
              pageSize: 20,
              total,
              onChange: setPage,
              showTotal: (tot) => `${tot} tickets`,
            }}
          />
        )}
      </div>

      <TicketFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setTicketToEdit(null);
        }}
        ticketToEdit={ticketToEdit}
        onSuccess={() => loadTickets()}
      />

      <Drawer
        title={
          selectedTicket ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Tag color="blue" style={{ fontFamily: 'monospace', margin: 0 }}>
                {selectedTicket.ticketNumber}
              </Tag>
              <span style={{ fontWeight: 700 }}>{selectedTicket.subject}</span>
            </div>
          ) : (
            'Ticket Details'
          )
        }
        open={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        width={520}
      >
        {selectedTicket && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <Tag color={PRIORITY_COLORS[selectedTicket.priority]}>{selectedTicket.priority}</Tag>
              <Tag color={STATUS_COLORS[selectedTicket.status]}>{selectedTicket.status}</Tag>
              <Tag>{selectedTicket.category}</Tag>
              <Tag icon={<UserCheck size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />}>
                {selectedTicket.assignedToName}
              </Tag>
            </div>

            <div className="crm-glass-card" style={{ padding: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--crm-text-muted)', marginBottom: 4 }}>
                DESCRIPTION
              </div>
              <div style={{ fontSize: 13, color: 'var(--crm-text-primary)', whiteSpace: 'pre-wrap' }}>
                {selectedTicket.description || 'No additional description provided.'}
              </div>
              <div style={{ marginTop: 10, fontSize: 12, color: 'var(--crm-text-muted)' }}>
                SLA Deadline: {new Date(selectedTicket.slaDueAt).toLocaleString()}
                {selectedTicket.companyName ? ` · Account: ${selectedTicket.companyName}` : ''}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--crm-text-secondary)' }}>
                UPDATE STATUS
              </span>
              <Select
                style={{ width: 220 }}
                value={selectedTicket.status}
                onChange={(val) => handleQuickStatus(selectedTicket, val)}
                options={[
                  { value: 'Open', label: 'Open' },
                  { value: 'In Progress', label: 'In Progress' },
                  { value: 'Waiting on Customer', label: 'Waiting on Customer' },
                  { value: 'Resolved', label: 'Resolved' },
                  { value: 'Closed', label: 'Closed' },
                ]}
              />
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--crm-text-secondary)', marginBottom: 8 }}>
                ACTIVITY & REPLIES ({selectedTicket.comments.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
                {selectedTicket.comments.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                    No replies or notes yet.
                  </div>
                ) : (
                  selectedTicket.comments.map((c) => (
                    <div
                      key={c.id}
                      className="crm-glass-card"
                      style={{
                        padding: '10px 12px',
                        borderLeft: c.isInternal ? '3px solid #f59e0b' : '3px solid var(--crm-brand)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                        <strong>
                          {c.authorName} {c.isInternal ? '(Internal Note)' : ''}
                        </strong>
                        <span style={{ color: 'var(--crm-text-muted)' }}>
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div style={{ fontSize: 13 }}>{c.body}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="crm-glass-card" style={{ padding: 12 }}>
              <Input.TextArea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a customer reply or internal troubleshooting note..."
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                  <Switch size="small" checked={isInternalNote} onChange={setIsInternalNote} />
                  <span>Internal Note</span>
                </div>
                <Button
                  type="primary"
                  icon={<Send size={13} />}
                  loading={postingComment}
                  disabled={!commentText.trim()}
                  onClick={handleAddComment}
                >
                  Post Reply
                </Button>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
