import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PhoneCall,
  Eye,
  Edit,
  RefreshCw,
  XCircle,
  CalendarClock,
  Building2,
  UserCheck,
} from 'lucide-react';
import {
  Button,
  Col,
  Drawer,
  Input,
  Modal,
  Row,
  Segmented,
  Select,
  Space,
  Steps,
  Table,
  Tag,
  Tooltip,
  message,
} from 'antd';
import { PageHeader } from '../../components/common/PageHeader';
import { StatsCard } from '../../components/common/StatsCard';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { TaskFormModal } from '../../components/tasks/TaskFormModal';
import { taskService } from '../../services/taskService';
import { useTaskCountsStore } from '../../store/taskCountsStore';
import {
  CRMTask,
  Priority,
  TaskStatus,
  TaskType,
  TaskViewCounts,
  TaskViewType,
} from '../../types/crm';

interface TaskListPageProps {
  initialViewType?: TaskViewType;
  onViewTypeChange?: (view: TaskViewType) => void;
  newTaskTrigger?: number;
  onSelectLead?: (leadId: string) => void;
}

const VIEW_META: Record<
  TaskViewType,
  { title: string; subtitle: string; breadcrumb: string }
> = {
  today_tasks: {
    title: "Today's Agenda & Follow-ups",
    subtitle: 'Track scheduled follow-ups, client calls, and priority actions due today.',
    breadcrumb: "Today's Agenda",
  },
  overdue_tasks: {
    title: 'Overdue Follow-ups',
    subtitle: 'Pending tasks past their scheduled deadline requiring immediate action or rescheduling.',
    breadcrumb: 'Overdue Follow-ups',
  },
  call_queue: {
    title: 'Scheduled Calls Queue',
    subtitle: 'Dedicated outbound and discovery call tasks linked directly to active CRM leads.',
    breadcrumb: 'Scheduled Calls',
  },
  all: {
    title: 'All Open Tasks',
    subtitle: 'Complete pending task & follow-up backlog across all leads and representatives.',
    breadcrumb: 'All Open Tasks',
  },
  completed: {
    title: 'Completed Tasks & Follow-ups',
    subtitle: 'Verified completed follow-ups, calls, and historical task completion records.',
    breadcrumb: 'Completed Tasks',
  },
};

const TYPE_META: Record<TaskType, { label: string; color: string }> = {
  follow_up: { label: 'Follow-up', color: 'blue' },
  call: { label: 'Scheduled Call', color: 'cyan' },
  meeting: { label: 'Meeting', color: 'purple' },
  proposal: { label: 'Proposal', color: 'geekblue' },
  task: { label: 'Task', color: 'default' },
};

const PRIORITY_COLORS: Record<Priority, string> = {
  High: 'red',
  Medium: 'orange',
  Low: 'default',
};

const STATUS_COLORS: Record<TaskStatus, string> = {
  pending: 'processing',
  completed: 'success',
  cancelled: 'default',
};

export const TaskListPage: React.FC<TaskListPageProps> = ({
  initialViewType = 'today_tasks',
  onViewTypeChange,
  newTaskTrigger = 0,
  onSelectLead,
}) => {
  const [viewType, setViewType] = useState<TaskViewType>(initialViewType);
  const [tasks, setTasks] = useState<CRMTask[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<TaskViewCounts>({
    today_tasks: 0,
    overdue_tasks: 0,
    call_queue: 0,
    completed_tasks: 0,
    all_pending: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [page, setPage] = useState(1);

  // Modals & Detail Drawer
  const [formOpen, setFormOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<CRMTask | null>(null);
  const [selectedTask, setSelectedTask] = useState<CRMTask | null>(null);

  // Complete / Cancel Prompt State
  const [actionModal, setActionModal] = useState<{
    mode: 'complete' | 'cancel';
    task: CRMTask;
  } | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  useEffect(() => {
    setViewType(initialViewType);
    setPage(1);
  }, [initialViewType]);

  useEffect(() => {
    if (newTaskTrigger > 0) {
      setTaskToEdit(null);
      setFormOpen(true);
    }
  }, [newTaskTrigger]);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const [listRes, latestCounts] = await Promise.all([
        taskService.getTasks({
          viewType,
          status: viewType === 'all' ? 'pending' : undefined,
          search: search || undefined,
          priority: priorityFilter,
          type: viewType === 'call_queue' ? 'call' : typeFilter,
          page,
          limit: 20,
        }),
        taskService.getTaskCounts().catch(() => counts),
      ]);
      setTasks(listRes.tasks);
      setTotal(listRes.total);
      setCounts(latestCounts);
      useTaskCountsStore.getState().fetchCounts();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to load tasks & follow-ups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [viewType, search, priorityFilter, typeFilter, page]);

  const handleViewSwitch = (nextView: TaskViewType) => {
    setViewType(nextView);
    setPage(1);
    onViewTypeChange?.(nextView);
  };

  const isOverdue = (task: CRMTask) =>
    task.status === 'pending' && new Date(task.dueDate).getTime() < Date.now();

  const handleConfirmAction = async () => {
    if (!actionModal) return;
    try {
      setActionSubmitting(true);
      const updated =
        actionModal.mode === 'complete'
          ? await taskService.completeTask(
              actionModal.task.id,
              actionNote.trim() || 'Completed from Tasks & Follow-ups console'
            )
          : await taskService.cancelTask(
              actionModal.task.id,
              actionNote.trim() || 'Cancelled by user'
            );

      message.success(
        actionModal.mode === 'complete'
          ? `Task "${actionModal.task.title}" marked completed`
          : `Task "${actionModal.task.title}" cancelled`
      );
      if (selectedTask?.id === actionModal.task.id) {
        setSelectedTask(updated);
      }
      setActionModal(null);
      setActionNote('');
      loadTasks();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to update task');
    } finally {
      setActionSubmitting(false);
    }
  };

  const meta = VIEW_META[viewType] || VIEW_META.today_tasks;

  const columns = [
    {
      title: 'Task & Linked Lead',
      key: 'title',
      render: (_: any, record: CRMTask) => {
        const overdue = isOverdue(record);
        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span
                onClick={() => setSelectedTask(record)}
                style={{
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: 'var(--crm-text-primary)',
                }}
              >
                {record.title}
              </span>
              {overdue && (
                <Tag color="red" style={{ fontSize: 10, borderRadius: 6, margin: 0 }}>
                  Overdue
                </Tag>
              )}
            </div>
            <div
              style={{
                fontSize: 12,
                color: 'var(--crm-text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
                marginTop: 2,
              }}
            >
              {record.leadNumber && (
                <span
                  onClick={() => record.leadId && onSelectLead?.(record.leadId)}
                  style={{
                    color: record.leadId && onSelectLead ? 'var(--crm-brand)' : 'inherit',
                    fontWeight: 600,
                    cursor: record.leadId && onSelectLead ? 'pointer' : 'default',
                  }}
                >
                  {record.leadNumber}
                </span>
              )}
              {record.companyName && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Building2 size={11} />
                  {record.companyName}
                </span>
              )}
              {record.customerName && <span>• {record.customerName}</span>}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (t: TaskType) => {
        const info = TYPE_META[t] || { label: t, color: 'default' };
        return (
          <Tag color={info.color} style={{ borderRadius: 8 }}>
            {info.label}
          </Tag>
        );
      },
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      render: (p: Priority) => (
        <Tag color={PRIORITY_COLORS[p] || 'default'} style={{ fontWeight: 600, borderRadius: 8 }}>
          {p}
        </Tag>
      ),
    },
    {
      title: 'Due Date & Time',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (due: string, record: CRMTask) => {
        const overdue = isOverdue(record);
        return (
          <Tag
            color={overdue ? 'red' : record.status === 'completed' ? 'green' : 'default'}
            icon={
              overdue ? (
                <AlertTriangle size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              ) : (
                <CalendarClock size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              )
            }
          >
            {new Date(due).toLocaleString('en-US', {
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
      render: (st: TaskStatus) => (
        <Tag color={STATUS_COLORS[st]} style={{ textTransform: 'capitalize', borderRadius: 8 }}>
          {st}
        </Tag>
      ),
    },
    {
      title: 'Assigned Rep',
      dataIndex: 'assignedToName',
      key: 'assignedToName',
      width: 132,
      render: (name: string) => (
        <Tag
          color="blue"
          style={{
            borderRadius: 8,
            maxWidth: 118,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {name}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 132,
      align: 'center' as const,
      render: (_: any, record: CRMTask) => (
        <Space size={4}>
          <Tooltip title="View Task & Workflow">
            <Button
              type="text"
              size="small"
              icon={<Eye size={14} color="var(--crm-brand)" />}
              onClick={() => setSelectedTask(record)}
            />
          </Tooltip>
          {record.status === 'pending' && (
            <>
              <Tooltip title="Edit / Reschedule">
                <Button
                  type="text"
                  size="small"
                  icon={<Edit size={14} color="#0ea5e9" />}
                  onClick={() => {
                    setTaskToEdit(record);
                    setFormOpen(true);
                  }}
                />
              </Tooltip>
              <Tooltip title="Mark Completed">
                <Button
                  type="text"
                  size="small"
                  icon={<CheckCircle2 size={14} color="#10b981" />}
                  onClick={() => {
                    setActionNote('');
                    setActionModal({ mode: 'complete', task: record });
                  }}
                />
              </Tooltip>
              <Tooltip title="Cancel Task">
                <Button
                  type="text"
                  size="small"
                  icon={<XCircle size={14} color="#ef4444" />}
                  onClick={() => {
                    setActionNote('');
                    setActionModal({ mode: 'cancel', task: record });
                  }}
                />
              </Tooltip>
            </>
          )}
        </Space>
      ),
    },
  ];

  const drawerStepIndex =
    selectedTask?.status === 'completed'
      ? 2
      : selectedTask?.status === 'cancelled'
      ? 2
      : 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <PageHeader
        title={meta.title}
        subtitle={meta.subtitle}
        icon={CheckSquare}
        badge={<Tag color="blue">{counts.all_pending} Open Tasks</Tag>}
        breadcrumbs={[
          { label: 'WELCOME CRM' },
          { label: 'Tasks & Follow-ups' },
          { label: meta.breadcrumb },
        ]}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Button icon={<RefreshCw size={14} />} onClick={loadTasks}>
              Refresh
            </Button>
            <Button
              type="primary"
              icon={<Plus size={15} />}
              onClick={() => {
                setTaskToEdit(null);
                setFormOpen(true);
              }}
              style={{ fontWeight: 600 }}
            >
              New Task
            </Button>
          </div>
        }
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatsCard
            title="Today's Agenda"
            value={counts.today_tasks}
            subtitle="Pending follow-ups & actions today"
            icon={Clock}
            iconColor="#3b82f6"
            isActive={viewType === 'today_tasks'}
            onClick={() => handleViewSwitch('today_tasks')}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatsCard
            title="Overdue Follow-ups"
            value={counts.overdue_tasks}
            subtitle="Past due deadline & needing action"
            icon={AlertTriangle}
            iconColor="#ef4444"
            isActive={viewType === 'overdue_tasks'}
            onClick={() => handleViewSwitch('overdue_tasks')}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatsCard
            title="Scheduled Calls"
            value={counts.call_queue}
            subtitle="Outbound & discovery call queue"
            icon={PhoneCall}
            iconColor="#0ea5e9"
            isActive={viewType === 'call_queue'}
            onClick={() => handleViewSwitch('call_queue')}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatsCard
            title="Completed Tasks"
            value={counts.completed_tasks}
            subtitle="Verified completed follow-ups"
            icon={CheckCircle2}
            iconColor="#10b981"
            isActive={viewType === 'completed'}
            onClick={() => handleViewSwitch('completed')}
          />
        </Col>
      </Row>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Segmented
          value={viewType}
          onChange={(val) => handleViewSwitch(val as TaskViewType)}
          options={[
            { value: 'today_tasks', label: `Today's Agenda (${counts.today_tasks})` },
            { value: 'overdue_tasks', label: `Overdue Follow-ups (${counts.overdue_tasks})` },
            { value: 'call_queue', label: `Scheduled Calls (${counts.call_queue})` },
            { value: 'all', label: `All Open (${counts.all_pending})` },
            { value: 'completed', label: `Completed (${counts.completed_tasks})` },
          ]}
        />
      </div>

      <div className="crm-card" style={{ padding: 16 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <Input
            prefix={<Search size={14} color="var(--crm-text-muted)" />}
            placeholder="Search by task title, lead ID, company, or customer..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            allowClear
            style={{ maxWidth: 360 }}
          />
          <Space wrap>
            <Select
              value={priorityFilter}
              onChange={(val) => {
                setPriorityFilter(val);
                setPage(1);
              }}
              style={{ width: 150 }}
              options={[
                { value: 'all', label: 'All Priorities' },
                { value: 'High', label: 'High Priority' },
                { value: 'Medium', label: 'Medium Priority' },
                { value: 'Low', label: 'Low Priority' },
              ]}
            />
            {viewType !== 'call_queue' && (
              <Select
                value={typeFilter}
                onChange={(val) => {
                  setTypeFilter(val);
                  setPage(1);
                }}
                style={{ width: 170 }}
                options={[
                  { value: 'all', label: 'All Activity Types' },
                  { value: 'follow_up', label: 'Follow-up Activity' },
                  { value: 'call', label: 'Scheduled Call' },
                  { value: 'meeting', label: 'Client Meeting' },
                  { value: 'proposal', label: 'Proposal Prep' },
                  { value: 'task', label: 'General Task' },
                ]}
              />
            )}
          </Space>
        </div>

        {loading && tasks.length === 0 ? (
          <LoadingState />
        ) : tasks.length === 0 ? (
          <EmptyState
            title="No tasks found in this view"
            description="Schedule a new follow-up or task linked to an active Lead to keep your agenda moving."
            actionText="New Task"
            onAction={() => {
              setTaskToEdit(null);
              setFormOpen(true);
            }}
          />
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={tasks}
            loading={loading}
            size="middle"
            pagination={{
              current: page,
              pageSize: 20,
              total,
              onChange: (p) => setPage(p),
              showTotal: (t) => `${t} tasks`,
            }}
          />
        )}
      </div>

      <TaskFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setTaskToEdit(null);
        }}
        taskToEdit={taskToEdit}
        onSuccess={() => loadTasks()}
      />

      <Modal
        open={Boolean(actionModal)}
        title={
          actionModal?.mode === 'complete'
            ? 'Complete Task / Follow-up'
            : 'Cancel Task / Follow-up'
        }
        okText={actionModal?.mode === 'complete' ? 'Mark Completed' : 'Confirm Cancel'}
        okButtonProps={{
          danger: actionModal?.mode === 'cancel',
        }}
        confirmLoading={actionSubmitting}
        onCancel={() => {
          setActionModal(null);
          setActionNote('');
        }}
        onOk={handleConfirmAction}
      >
        <p style={{ marginBottom: 8 }}>
          <strong>{actionModal?.task.title}</strong>
        </p>
        <Input.TextArea
          rows={3}
          value={actionNote}
          onChange={(e) => setActionNote(e.target.value)}
          placeholder={
            actionModal?.mode === 'complete'
              ? 'Outcome notes / call summary (synced to Lead timeline)...'
              : 'Cancellation reason...'
          }
        />
      </Modal>

      <Drawer
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        width={520}
        title={
          selectedTask ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckSquare size={18} color="var(--crm-brand)" />
              <span>Task Details &amp; Follow-up Blueprint</span>
              <Tag color={STATUS_COLORS[selectedTask.status]} style={{ textTransform: 'capitalize' }}>
                {selectedTask.status}
              </Tag>
            </div>
          ) : null
        }
        extra={
          selectedTask &&
          selectedTask.status === 'pending' && (
            <Space>
              <Button
                size="small"
                icon={<Edit size={13} />}
                onClick={() => {
                  setTaskToEdit(selectedTask);
                  setFormOpen(true);
                }}
              >
                Reschedule
              </Button>
              <Button
                type="primary"
                size="small"
                icon={<CheckCircle2 size={13} />}
                onClick={() => {
                  setActionNote('');
                  setActionModal({ mode: 'complete', task: selectedTask });
                }}
              >
                Complete
              </Button>
            </Space>
          )
        }
      >
        {selectedTask && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Steps
              size="small"
              current={drawerStepIndex}
              status={selectedTask.status === 'cancelled' ? 'error' : 'process'}
              items={[
                { title: 'Scheduled' },
                { title: isOverdue(selectedTask) ? 'Overdue Action' : 'In Queue' },
                {
                  title:
                    selectedTask.status === 'cancelled' ? 'Cancelled' : 'Completed & Synced',
                },
              ]}
            />

            <div className="crm-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
                {selectedTask.title}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                <Tag color={TYPE_META[selectedTask.type]?.color || 'blue'}>
                  {TYPE_META[selectedTask.type]?.label || selectedTask.type}
                </Tag>
                <Tag color={PRIORITY_COLORS[selectedTask.priority]}>
                  {selectedTask.priority} Priority
                </Tag>
                <Tag icon={<UserCheck size={11} style={{ marginRight: 4 }} />} color="blue">
                  {selectedTask.assignedToName}
                </Tag>
              </div>
              <div style={{ fontSize: 13, color: 'var(--crm-text-secondary)', lineHeight: 1.5 }}>
                {selectedTask.description || 'No additional action instructions provided.'}
              </div>
              <div
                style={{
                  marginTop: 10,
                  paddingTop: 10,
                  borderTop: '1px solid var(--crm-border-subtle)',
                  fontSize: 12,
                  color: 'var(--crm-text-muted)',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>
                  Due:{' '}
                  <strong>
                    {new Date(selectedTask.dueDate).toLocaleString()}
                  </strong>
                </span>
                {selectedTask.completedAt && (
                  <span>Completed: {new Date(selectedTask.completedAt).toLocaleString()}</span>
                )}
              </div>
            </div>

            {selectedTask.leadId && (
              <div className="crm-card" style={{ padding: 14 }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'var(--crm-text-muted)',
                    textTransform: 'uppercase',
                    marginBottom: 6,
                  }}
                >
                  Linked Lead &amp; Next Follow-up Sync
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {selectedTask.leadNumber} • {selectedTask.companyName}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                      {selectedTask.customerName}
                      {selectedTask.leadPhone ? ` • ${selectedTask.leadPhone}` : ''}
                    </div>
                  </div>
                  {onSelectLead && (
                    <Button
                      size="small"
                      type="link"
                      onClick={() => {
                        const targetId = selectedTask.leadId!;
                        setSelectedTask(null);
                        onSelectLead(targetId);
                      }}
                    >
                      Open Lead 360° &rarr;
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};
