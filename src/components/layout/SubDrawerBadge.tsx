import React, { useEffect } from 'react';
import { useLeadCountsStore } from '../../store/leadCountsStore';
import { useTicketCountsStore } from '../../store/ticketCountsStore';
import { useTaskCountsStore } from '../../store/taskCountsStore';
import { LeadViewCounts, TaskViewCounts, TicketViewCounts } from '../../types/crm';

interface SubDrawerBadgeProps {
  activeModule: string;
  subViewId: string;
  fallbackCount?: number;
}

export const SubDrawerBadge: React.FC<SubDrawerBadgeProps> = ({
  activeModule,
  subViewId,
  fallbackCount,
}) => {
  const leadCounts = useLeadCountsStore((s) => s.counts);
  const fetchLeadCounts = useLeadCountsStore((s) => s.fetchCounts);

  const ticketCounts = useTicketCountsStore((s) => s.counts);
  const fetchTicketCounts = useTicketCountsStore((s) => s.fetchCounts);

  const taskCounts = useTaskCountsStore((s) => s.counts);
  const fetchTaskCounts = useTaskCountsStore((s) => s.fetchCounts);

  useEffect(() => {
    if (activeModule === 'leads' && leadCounts === null) {
      fetchLeadCounts();
    } else if (activeModule === 'tickets' && ticketCounts === null) {
      fetchTicketCounts();
    } else if (activeModule === 'tasks' && taskCounts === null) {
      fetchTaskCounts();
    }
  }, [
    activeModule,
    leadCounts,
    fetchLeadCounts,
    ticketCounts,
    fetchTicketCounts,
    taskCounts,
    fetchTaskCounts,
  ]);

  const badgeCount =
    activeModule === 'leads' && leadCounts
      ? leadCounts[subViewId as keyof LeadViewCounts]
      : activeModule === 'tickets' && ticketCounts
      ? ticketCounts[subViewId as keyof TicketViewCounts]
      : activeModule === 'tasks' && taskCounts
      ? taskCounts[subViewId as keyof TaskViewCounts]
      : fallbackCount;

  if (typeof badgeCount !== 'number') {
    return null;
  }

  return <span className="crm-subdrawer-badge">{badgeCount}</span>;
};
