import React, { useState, useEffect } from 'react';
import { Modal, Input, List, Tag } from 'antd';
import { Search, Target, Building2, Briefcase } from 'lucide-react';
import { AppBackground } from './AppBackground';
import { ZohoRail } from './ZohoRail';
import { ZohoSubDrawer } from './ZohoSubDrawer';
import { Topbar } from './Topbar';
import { UtilityDock } from './UtilityDock';
import { DashboardPage } from '../../pages/Dashboard/DashboardPage';
import { LeadListPage } from '../../pages/Leads/LeadListPage';
import { LeadDetailsPage } from '../../pages/Leads/LeadDetailsPage';
import { CompanyListPage } from '../../pages/Companies/CompanyListPage';
import { CompanyDetailsPage } from '../../pages/Companies/CompanyDetailsPage';
import { ContactListPage } from '../../pages/Contacts/ContactListPage';
import { DealListPage } from '../../pages/Deals/DealListPage';
import { DealKanbanPage } from '../../pages/Deals/DealKanbanPage';
import { DealDetailsPage } from '../../pages/Deals/DealDetailsPage';
import { QuotationListPage } from '../../pages/Quotations/QuotationListPage';
import { QuotationDetailsPage } from '../../pages/Quotations/QuotationDetailsPage';
import { NotificationCenterPage } from '../../pages/Notifications/NotificationCenterPage';
import { EmailSettingsPage } from '../../pages/Settings/EmailSettingsPage';
import { EmailTemplatesPage } from '../../pages/Settings/EmailTemplatesPage';
import { AnalyticsPage } from '../../pages/Analytics/AnalyticsPage';
import { TicketListPage } from '../../pages/Tickets/TicketListPage';
import { TaskListPage } from '../../pages/Tasks/TaskListPage';
import { SalesforceWorkspace } from '../workspace/SalesforceWorkspace';
import { ThemeCustomizerDrawer } from '../theme/ThemeCustomizerDrawer';
import { LeadFormModal } from '../leads/LeadFormModal';
import { LeadAssignmentModal } from '../leads/LeadAssignmentModal';
import { useThemeStore } from '../../store/themeStore';
import { useLeadCountsStore } from '../../store/leadCountsStore';
import { Lead } from '../../types/crm';
import { leadService } from '../../services/leadService';
import { companyService } from '../../services/companyService';
import { dealService } from '../../services/dealService';

export const AppShell: React.FC = () => {
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Lead modal state
  const [leadFormOpen, setLeadFormOpen] = useState(false);
  const [leadToEdit, setLeadToEdit] = useState<Lead | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [leadListReloadKey, setLeadListReloadKey] = useState(0);
  const [newReportTrigger, setNewReportTrigger] = useState(0);
  const [newDealTrigger, setNewDealTrigger] = useState(0);
  const [newCompanyTrigger, setNewCompanyTrigger] = useState(0);
  const [newTicketTrigger, setNewTicketTrigger] = useState(0);
  const [newTaskTrigger, setNewTaskTrigger] = useState(0);
  const resetSelectionVersion = useLeadCountsStore((s) => s.resetSelectionVersion);

  useEffect(() => {
    if (resetSelectionVersion > 0) {
      setSelectedLeadId(null);
      setSelectedDealId(null);
      setSelectedCompanyId(null);
      setSelectedQuotationId(null);
    }
  }, [resetSelectionVersion]);

  // Quick Assignment state
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignTargetLead, setAssignTargetLead] = useState<Lead | null>(null);

  // Company / Customer state
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);

  // Deal / Opportunity state
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);

  // Quotation state
  const [selectedQuotationId, setSelectedQuotationId] = useState<string | null>(null);

  const activeModule = useThemeStore((s) => s.activeModule);
  const setActiveModule = useThemeStore((s) => s.setActiveModule);
  const activeSubView = useThemeStore((s) => s.activeSubView);
  const setActiveSubView = useThemeStore((s) => s.setActiveSubView);

  // Dynamic search query across Leads, Companies & Deals (supports Lead ID & Company Name)
  useEffect(() => {
    if (!quickSearchOpen) return;
    const timer = setTimeout(() => {
      Promise.all([
        leadService.getLeads({ search: searchTerm }).catch(() => []),
        companyService.getCompanies({ search: searchTerm, limit: 15 }).catch(() => ({ companies: [] })),
        dealService.getDeals({ search: searchTerm, limit: 15 }).catch(() => ({ deals: [] })),
      ]).then(([leads, compRes, dealRes]) => {
        const leadItems = leads.slice(0, 8).map((l) => ({
          id: l.leadNumber,
          dbId: l.id,
          title: l.company,
          subtitle: `${l.customerName} • QAR ${l.expectedValue?.toLocaleString()} • ${l.leadStatus}`,
          type: 'Lead',
          icon: Target,
        }));
        const companyItems = (compRes.companies || []).slice(0, 6).map((c) => ({
          id: c.originLeadNumber ? `${c.companyNumber} (${c.originLeadNumber})` : c.companyNumber,
          dbId: c.id,
          title: c.name,
          subtitle: `${c.tier || 'SMB'} • ${c.industry || 'Account'} • ${c.city || 'Doha'}`,
          type: 'Company',
          icon: Building2,
        }));
        const dealItems = (dealRes.deals || []).slice(0, 6).map((d) => ({
          id: d.leadNumber ? `${d.dealNumber} (${d.leadNumber})` : d.dealNumber,
          dbId: d.id,
          title: `${d.title}${d.companyName ? ` — ${d.companyName}` : ''}`,
          subtitle: `QAR ${d.amount?.toLocaleString()} • ${d.stage}`,
          type: 'Deal',
          icon: Briefcase,
        }));
        setSearchResults([...leadItems, ...companyItems, ...dealItems]);
      });
    }, 200);

    return () => clearTimeout(timer);
  }, [searchTerm, quickSearchOpen]);

  const handleOpenLeadDetails = (leadId: string) => {
    setActiveModule('leads');
    setSelectedLeadId(leadId);
  };

  const handleNavigateToLeads = (filterType?: 'all' | 'my' | 'unassigned') => {
    setActiveModule('leads');
    setSelectedLeadId(null);
    if (filterType === 'my') {
      setActiveSubView('my_leads');
    } else if (filterType === 'unassigned') {
      setActiveSubView('unassigned');
    } else {
      setActiveSubView('all_leads');
    }
  };

  const handleOpenNewLead = () => {
    setLeadToEdit(null);
    setLeadFormOpen(true);
  };

  const handleOpenEditLead = (lead: Lead) => {
    setLeadToEdit(lead);
    setLeadFormOpen(true);
  };

  const handleNavigateDeepLink = (actionUrl?: string) => {
    if (!actionUrl) return;
    const clean = actionUrl.trim();
    const leadMatch = clean.match(/^\/leads\/([^/?#]+)/);
    if (leadMatch) {
      setSelectedLeadId(leadMatch[1]);
      setActiveModule('leads');
      return;
    }
    const quoteMatch = clean.match(/^\/quotations\/([^/?#]+)/);
    if (quoteMatch) {
      setSelectedQuotationId(quoteMatch[1]);
      setActiveModule('quotes');
      return;
    }
    const dealMatch = clean.match(/^\/deals\/([^/?#]+)/);
    if (dealMatch) {
      setSelectedDealId(dealMatch[1]);
      setActiveModule('deals');
      return;
    }
    const companyMatch = clean.match(/^\/companies\/([^/?#]+)/);
    if (companyMatch) {
      setSelectedCompanyId(companyMatch[1]);
      setActiveModule('customers');
      return;
    }
    if (clean.startsWith('/tasks')) {
      setActiveModule('tasks');
      return;
    }
    if (clean.startsWith('/notifications')) {
      setActiveModule('notifications');
      return;
    }
    if (clean.startsWith('/settings/templates')) {
      setActiveModule('settings');
      setActiveSubView('email_templates');
      return;
    }
    if (clean.startsWith('/settings')) {
      setActiveModule('settings');
      setActiveSubView('email_settings');
    }
  };

  return (
    <div className="crm-app-shell">
      {/* Background Image & Contrast Tint Engine */}
      <AppBackground />

      {/* Main Structural Container */}
      <div className="crm-layout-container">
        {/* Zoho-Inspired 64px Module Rail */}
        <ZohoRail onOpenCustomizer={() => setCustomizerOpen(true)} />

        {/* Zoho-Inspired Expandable Sub-Navigation */}
        <ZohoSubDrawer
          onNewRecord={() => {
            if (activeModule === 'analytics') {
              setNewReportTrigger((v) => v + 1);
            } else if (activeModule === 'deals') {
              setSelectedDealId(null);
              setNewDealTrigger((v) => v + 1);
            } else if (activeModule === 'customers') {
              setSelectedCompanyId(null);
              setActiveSubView('active_customers');
              setNewCompanyTrigger((v) => v + 1);
            } else if (activeModule === 'tickets') {
              setNewTicketTrigger((v) => v + 1);
            } else if (activeModule === 'tasks') {
              setNewTaskTrigger((v) => v + 1);
            } else {
              handleOpenNewLead();
            }
          }}
        />

        {/* Main Content Viewport */}
        <div className="crm-main-viewport">
          {/* Top Bar with Omnisearch, Quick Create & Density controls */}
          <Topbar
            onOpenCustomizer={() => setCustomizerOpen(true)}
            onOpenQuickSearch={() => setQuickSearchOpen(true)}
            onQuickCreate={(type) => {
              if (type === 'lead') handleOpenNewLead();
              else if (type === 'deal') setActiveModule('deals');
              else if (type === 'customer') setActiveModule('customers');
              else if (type === 'quote') setActiveModule('quotes');
              else if (type === 'task') {
                setActiveModule('tasks');
                setActiveSubView('today_tasks');
                setNewTaskTrigger((v) => v + 1);
              }
            }}
            onNavigateDeepLink={handleNavigateDeepLink}
            onOpenNotificationCenter={() => {
              setActiveModule('notifications');
              setActiveSubView('all_notifications');
            }}
          />

          {/* Main Content Area */}
          <main className="crm-workspace-scrollable">
            {activeModule === 'dashboard' ? (
              <DashboardPage
                activeView={
                  activeSubView === 'sales_kpis' || activeSubView === 'activity_stream'
                    ? activeSubView
                    : 'overview'
                }
                onViewChange={(view) => setActiveSubView(view)}
                onNavigateToLeads={handleNavigateToLeads}
                onSelectLead={handleOpenLeadDetails}
                onSelectDeal={(dealId) => {
                  setActiveModule('deals');
                  setSelectedDealId(dealId);
                }}
              />
            ) : activeModule === 'leads' ? (
              selectedLeadId ? (
                <LeadDetailsPage
                  leadId={selectedLeadId}
                  onBack={() => setSelectedLeadId(null)}
                  onEditLead={handleOpenEditLead}
                />
              ) : (
                <LeadListPage
                  key={leadListReloadKey}
                  initialViewType={
                    activeSubView === 'my_leads'
                      ? 'my_open'
                      : activeSubView === 'hot_leads'
                      ? 'hot'
                      : activeSubView === 'unassigned'
                      ? 'unassigned'
                      : activeSubView === 'converted_month'
                      ? 'converted_month'
                      : 'all'
                  }
                  onViewTypeChange={(viewType) => {
                    const viewToSubView: Record<string, string> = {
                      all: 'all_leads',
                      my: 'my_leads',
                      my_open: 'my_leads',
                      hot: 'hot_leads',
                      unassigned: 'unassigned',
                      converted_month: 'converted_month',
                    };
                    const mapped = viewToSubView[viewType];
                    if (mapped && mapped !== activeSubView) {
                      setActiveSubView(mapped);
                    }
                  }}
                  onSelectLead={handleOpenLeadDetails}
                  onAddNewLead={handleOpenNewLead}
                  onEditLead={handleOpenEditLead}
                />
              )
            ) : activeModule === 'deals' ? (
              selectedDealId ? (
                <DealDetailsPage
                  dealId={selectedDealId}
                  onBack={() => setSelectedDealId(null)}
                  onSelectCompany={(compId) => {
                    setSelectedCompanyId(compId);
                    setActiveModule('customers');
                  }}
                  onSelectLead={(leadId) => {
                    setSelectedLeadId(leadId);
                    setActiveModule('leads');
                  }}
                  onSelectQuotation={(quoteId) => {
                    setSelectedQuotationId(quoteId);
                    setActiveModule('quotes');
                  }}
                />
              ) : activeSubView === 'all_deals' || activeSubView === 'won_deals' || activeSubView === 'closing_this_month' ? (
                <DealListPage
                  initialViewMode={activeSubView}
                  onViewModeChange={(mode) => setActiveSubView(mode)}
                  newDealTrigger={newDealTrigger}
                  onSelectDeal={(dealId) => setSelectedDealId(dealId)}
                  onSwitchToKanban={() => setActiveSubView('pipeline_board')}
                  onSelectCompany={(compId) => {
                    setSelectedCompanyId(compId);
                    setActiveModule('customers');
                  }}
                />
              ) : (
                <DealKanbanPage
                  newDealTrigger={newDealTrigger}
                  onSelectDeal={(dealId) => setSelectedDealId(dealId)}
                  onSwitchToTable={() => setActiveSubView('all_deals')}
                  onSelectCompany={(compId) => {
                    setSelectedCompanyId(compId);
                    setActiveModule('customers');
                  }}
                />
              )
            ) : activeModule === 'customers' ? (
              selectedCompanyId ? (
                <CompanyDetailsPage
                  companyId={selectedCompanyId}
                  onBack={() => setSelectedCompanyId(null)}
                  onSelectDeal={(dealId) => {
                    setSelectedDealId(dealId);
                    setActiveModule('deals');
                  }}
                />
              ) : activeSubView === 'all_contacts' ? (
                <ContactListPage
                  onSelectCompany={(compId) => setSelectedCompanyId(compId)}
                  onNavigateToCompanies={() => setActiveSubView('active_customers')}
                />
              ) : (
                <CompanyListPage
                  newCompanyTrigger={newCompanyTrigger}
                  onSelectCompany={(compId) => setSelectedCompanyId(compId)}
                  onNavigateToContacts={() => setActiveSubView('all_contacts')}
                />
              )
            ) : activeModule === 'quotes' ? (
              selectedQuotationId ? (
                <QuotationDetailsPage
                  quotationId={selectedQuotationId}
                  onBack={() => setSelectedQuotationId(null)}
                  onSelectCompany={(compId) => {
                    setSelectedCompanyId(compId);
                    setActiveModule('customers');
                  }}
                  onSelectDeal={(dealId) => {
                    setSelectedDealId(dealId);
                    setActiveModule('deals');
                  }}
                />
              ) : (
                <QuotationListPage
                  initialStatusFilter={
                    activeSubView === 'pending_approval'
                      ? 'Pending Approval'
                      : activeSubView === 'approved_quotes'
                      ? 'Approved'
                      : activeSubView === 'sent_quotes'
                      ? 'Sent'
                      : activeSubView === 'accepted_quotes'
                      ? 'Accepted'
                      : 'all'
                  }
                  onSelectQuotation={(id) => setSelectedQuotationId(id)}
                  onSelectCompany={(compId) => {
                    setSelectedCompanyId(compId);
                    setActiveModule('customers');
                  }}
                  onSelectDeal={(dealId) => {
                    setSelectedDealId(dealId);
                    setActiveModule('deals');
                  }}
                />
              )
            ) : activeModule === 'notifications' ? (
              <NotificationCenterPage
                onNavigateDeepLink={handleNavigateDeepLink}
                initialReadFilter={activeSubView === 'unread_notifications' ? 'unread' : 'all'}
              />
            ) : activeModule === 'tickets' ? (
              <TicketListPage
                initialViewType={
                  activeSubView === 'escalated' || activeSubView === 'resolved'
                    ? activeSubView
                    : 'open_tickets'
                }
                onViewTypeChange={(view) => setActiveSubView(view)}
                newTicketTrigger={newTicketTrigger}
                onSelectCompany={(compId) => {
                  setSelectedCompanyId(compId);
                  setActiveModule('customers');
                }}
              />
            ) : activeModule === 'tasks' ? (
              <TaskListPage
                initialViewType={
                  activeSubView === 'overdue_tasks' || activeSubView === 'call_queue'
                    ? activeSubView
                    : 'today_tasks'
                }
                onViewTypeChange={(view) => {
                  if (view === 'today_tasks' || view === 'overdue_tasks' || view === 'call_queue') {
                    setActiveSubView(view);
                  }
                }}
                newTaskTrigger={newTaskTrigger}
                onSelectLead={handleOpenLeadDetails}
              />
            ) : activeModule === 'analytics' ? (
              <AnalyticsPage
                activeView={
                  activeSubView === 'revenue_forecast' || activeSubView === 'sales_rep_ranking'
                    ? activeSubView
                    : 'lead_conversion'
                }
                onViewChange={(view) => setActiveSubView(view)}
                newReportTrigger={newReportTrigger}
                onSelectDeal={(dealId) => {
                  setActiveModule('deals');
                  setSelectedDealId(dealId);
                }}
              />
            ) : activeModule === 'settings' ? (
              activeSubView === 'email_templates' ? (
                <EmailTemplatesPage
                  onBackToSettings={() => setActiveSubView('email_settings')}
                />
              ) : (
                <EmailSettingsPage
                  onOpenTemplates={() => setActiveSubView('email_templates')}
                />
              )
            ) : (
              <SalesforceWorkspace />
            )}
          </main>

          {/* Salesforce-Inspired Bottom Console Utility Dock */}
          <UtilityDock />
        </div>
      </div>

      {/* Theme Customizer Drawer */}
      <ThemeCustomizerDrawer
        open={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
      />

      {/* Add / Edit Lead Modal */}
      <LeadFormModal
        open={leadFormOpen}
        onClose={() => setLeadFormOpen(false)}
        leadToEdit={leadToEdit}
        onSuccess={(savedLead, shouldAssign) => {
          setLeadListReloadKey((k) => k + 1);
          useLeadCountsStore.getState().fetchCounts();
          if (shouldAssign) {
            setAssignTargetLead(savedLead);
            setAssignModalOpen(true);
          }
        }}
      />

      {/* Quick Assignment Modal */}
      {assignTargetLead && (
        <LeadAssignmentModal
          open={assignModalOpen}
          onClose={() => {
            setAssignModalOpen(false);
            setAssignTargetLead(null);
          }}
          leads={[assignTargetLead]}
          onSuccess={() => {
            setLeadListReloadKey((k) => k + 1);
            useLeadCountsStore.getState().fetchCounts();
          }}
        />
      )}

      {/* Global Quick Search Modal (Ctrl + K) */}
      <Modal
        open={quickSearchOpen}
        onCancel={() => setQuickSearchOpen(false)}
        footer={null}
        closable={false}
        width={560}
        style={{ top: 80 }}
      >
        <div style={{ padding: '8px 0 12px 0' }}>
          <Input
            autoFocus
            size="large"
            placeholder="Search leads, clients, deals, quotes by name, ID or phone..."
            prefix={<Search size={18} color="var(--crm-text-muted)" />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            allowClear
          />
        </div>

        <List
          itemLayout="horizontal"
          dataSource={searchResults}
          renderItem={(item) => {
            const Icon = item.icon;
            return (
              <List.Item
                style={{
                  cursor: 'pointer',
                  padding: '10px 12px',
                  borderRadius: 'var(--crm-radius)',
                  transition: 'background 140ms ease',
                }}
                onClick={() => {
                  setQuickSearchOpen(false);
                  if (item.type === 'Company') {
                    setSelectedCompanyId(item.dbId);
                    setActiveModule('customers');
                  } else if (item.type === 'Deal') {
                    setSelectedDealId(item.dbId);
                    setActiveModule('deals');
                  } else {
                    handleOpenLeadDetails(item.dbId);
                  }
                }}
              >
                <List.Item.Meta
                  avatar={
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 6,
                        background: 'var(--crm-surface-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--crm-brand)',
                      }}
                    >
                      <Icon size={16} />
                    </div>
                  }
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 600 }}>{item.title}</span>
                      <Tag color="blue" style={{ fontSize: 10, margin: 0 }}>
                        {item.type}
                      </Tag>
                    </div>
                  }
                  description={
                    <span style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}>
                      {item.id} • {item.subtitle}
                    </span>
                  }
                />
              </List.Item>
            );
          }}
        />
      </Modal>
    </div>
  );
};
