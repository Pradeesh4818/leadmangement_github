import { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import {
  getMockDb,
  saveMockDb,
  nextSequenceNumber,
  daysFromNow,
  currentMonthDate,
  MockDbState,
  MockUserDoc,
} from './mockCacheStore';

const STAGE_PROB_MAP: Record<string, number> = {
  Qualification: 10,
  'Needs Analysis': 25,
  'Proposal/Quote': 50,
  'Negotiation/Review': 75,
  'Closed Won': 100,
  'Closed Lost': 0,
};

const SLA_HOURS_MAP: Record<string, number> = {
  Urgent: 4,
  High: 8,
  Medium: 24,
  Low: 48,
};

const buildAxiosError = (
  config: InternalAxiosRequestConfig,
  status: number,
  message: string,
  errors?: any[]
): AxiosError => {
  const response: AxiosResponse = {
    data: { success: false, message, ...(errors ? { errors } : {}) },
    status,
    statusText: String(status),
    headers: {},
    config,
  };
  return new AxiosError(message, String(status), config, undefined, response);
};

const ok = (
  config: InternalAxiosRequestConfig,
  data: any,
  message = 'OK',
  status = 200,
  meta?: any
): AxiosResponse => ({
  data: {
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  },
  status,
  statusText: 'OK',
  headers: {},
  config,
});

const parseBody = (raw: any): any => {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return raw;
};

const getCurrentUser = (db: MockDbState, config: InternalAxiosRequestConfig): MockUserDoc | null => {
  const authHeader =
    (config.headers?.Authorization as string) ||
    (config.headers?.authorization as string) ||
    localStorage.getItem('welcome_crm_auth_token') ||
    '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  if (token.startsWith('mock-jwt-')) {
    const id = token.slice('mock-jwt-'.length);
    return db.users.find((u) => u._id === id) || null;
  }
  // Fallback if an old real token was cached from before
  return db.users[0] || null;
};

const sanitizeUser = (u: MockUserDoc) => ({
  id: u._id,
  _id: u._id,
  firstName: u.firstName,
  lastName: u.lastName,
  name: u.name,
  email: u.email,
  phone: u.phone,
  avatar: u.avatar,
  role: u.role,
  team: u.team,
});

const pushAudit = (
  db: MockDbState,
  user: MockUserDoc,
  entityType: string,
  entityId: string,
  action: string,
  note: string,
  toValue?: any
) => {
  db.counters.audit = (db.counters.audit || 0) + 1;
  db.auditLogs.unshift({
    _id: `aud-${Date.now()}-${db.counters.audit}`,
    entityType,
    entityId,
    action,
    performedBy: user._id,
    performedByName: user.name,
    toValue,
    note,
    createdAt: new Date().toISOString(),
  });
};

const pushNotification = (
  db: MockDbState,
  recipientId: string,
  category: string,
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
  title: string,
  message: string,
  actionUrl: string
) => {
  db.counters.notification = (db.counters.notification || 0) + 1;
  db.notifications.unshift({
    _id: `notif-${Date.now()}-${db.counters.notification}`,
    recipient: recipientId,
    category,
    priority,
    title,
    message,
    isRead: false,
    actionUrl,
    createdAt: new Date().toISOString(),
  });
};

const hydrateLead = (db: MockDbState, l: any) => {
  const emp = l.assignedEmployee ? db.users.find((u) => u._id === l.assignedEmployee) : null;
  const team =
    l.team && typeof l.team === 'object'
      ? l.team
      : emp?.team || { _id: 'team-ent', name: 'Enterprise Qatar Sales', code: 'ENT' };
  return {
    ...l,
    assignedEmployee: emp ? sanitizeUser(emp) : null,
    team,
  };
};

const hydrateCompany = (db: MockDbState, c: any) => {
  const mgr = c.accountManager ? db.users.find((u) => u._id === c.accountManager) : null;
  const lead = c.originLead ? db.leads.find((l) => l._id === c.originLead) : null;
  return {
    ...c,
    accountManager: mgr ? sanitizeUser(mgr) : null,
    team: mgr?.team || { _id: 'team-ent', name: 'Enterprise Qatar Sales', code: 'ENT' },
    originLead: lead
      ? {
          _id: lead._id,
          leadNumber: lead.leadNumber,
          company: lead.company,
          customerName: lead.customerName,
          expectedValue: lead.expectedValue,
          leadStatus: lead.leadStatus,
        }
      : c.originLead || null,
  };
};

const hydrateContact = (db: MockDbState, ct: any) => {
  const emp = ct.assignedEmployee ? db.users.find((u) => u._id === ct.assignedEmployee) : null;
  const comp = ct.company ? db.companies.find((c) => c._id === ct.company) : null;
  return {
    ...ct,
    assignedEmployee: emp ? sanitizeUser(emp) : null,
    company: comp ? { _id: comp._id, name: comp.name, companyNumber: comp.companyNumber } : ct.company || null,
    companyName: comp?.name || ct.companyName || '',
  };
};

const hydrateDeal = (db: MockDbState, d: any) => {
  const owner = d.owner ? db.users.find((u) => u._id === d.owner) : null;
  const comp = d.company ? db.companies.find((c) => c._id === d.company) : null;
  const cont = d.contact ? db.contacts.find((c) => c._id === d.contact) : null;
  const lead = d.lead ? db.leads.find((l) => l._id === d.lead) : null;
  return {
    ...d,
    owner: owner ? sanitizeUser(owner) : null,
    ownerName: owner?.name || d.ownerName || 'Unassigned',
    company: comp ? hydrateCompany(db, comp) : null,
    companyName: comp?.name || d.companyName || '',
    contact: cont ? hydrateContact(db, cont) : null,
    contactName: cont?.fullName || d.contactName || '',
    lead: lead
      ? {
          _id: lead._id,
          leadNumber: lead.leadNumber,
          customerName: lead.customerName,
          company: lead.company,
          expectedValue: lead.expectedValue,
        }
      : null,
  };
};

const hydrateQuotation = (db: MockDbState, q: any) => {
  const comp = q.company ? db.companies.find((c) => c._id === q.company) : null;
  const cont = q.contact ? db.contacts.find((c) => c._id === q.contact) : null;
  const deal = q.deal ? db.deals.find((d) => d._id === q.deal) : null;
  return {
    ...q,
    company: comp ? hydrateCompany(db, comp) : q.company,
    companyName: comp?.name || q.companyName || '',
    contact: cont ? hydrateContact(db, cont) : q.contact,
    contactName: cont?.fullName || q.contactName || '',
    contactEmail: cont?.email || q.contactEmail || '',
    deal: deal ? { _id: deal._id, dealNumber: deal.dealNumber, title: deal.title } : q.deal,
    dealTitle: deal?.title || q.dealTitle || '',
  };
};

const hydrateTask = (db: MockDbState, t: any) => {
  const lead = t.lead ? db.leads.find((l) => l._id === t.lead) : null;
  const assignee = t.assignedTo ? db.users.find((u) => u._id === t.assignedTo) : null;
  const creator = t.createdBy ? db.users.find((u) => u._id === t.createdBy) : null;
  const completer = t.completedBy ? db.users.find((u) => u._id === t.completedBy) : null;
  return {
    ...t,
    lead: lead
      ? {
          _id: lead._id,
          customerName: lead.customerName,
          company: lead.company,
          phone: lead.phone,
          email: lead.email,
          leadNumber: lead.leadNumber,
          leadStatus: lead.leadStatus,
          expectedValue: lead.expectedValue,
        }
      : null,
    assignedTo: assignee ? sanitizeUser(assignee) : null,
    createdBy: creator ? sanitizeUser(creator) : null,
    completedBy: completer ? sanitizeUser(completer) : null,
  };
};

const hydrateTicket = (db: MockDbState, t: any) => {
  const comp = t.company ? db.companies.find((c) => c._id === t.company) : null;
  const cont = t.contact ? db.contacts.find((c) => c._id === t.contact) : null;
  const assignee = t.assignedTo ? db.users.find((u) => u._id === t.assignedTo) : null;
  return {
    ...t,
    company: comp ? { _id: comp._id, name: comp.name, companyNumber: comp.companyNumber } : null,
    companyName: comp?.name || t.companyName,
    contact: cont ? { _id: cont._id, fullName: cont.fullName, email: cont.email } : null,
    contactName: cont?.fullName || t.contactName,
    assignedTo: assignee ? sanitizeUser(assignee) : null,
    assignedToName: assignee?.name || t.assignedToName || 'Unassigned Queue',
  };
};

const computeQuotationTotals = (rawItems: any[]) => {
  let subtotal = 0;
  let totalDiscount = 0;
  let totalTax = 0;
  const items = (rawItems || []).map((it: any, idx: number) => {
    const qty = Math.max(1, Number(it.quantity) || 1);
    const price = Math.max(0, Number(it.unitPrice) || 0);
    const discPct = Math.max(0, Math.min(100, Number(it.discountPercent) || 0));
    const taxPct = Math.max(0, Math.min(100, Number(it.taxPercent) || 0));
    const lineSubtotal = Math.round(qty * price * 100) / 100;
    const lineDiscount = Math.round(lineSubtotal * (discPct / 100) * 100) / 100;
    const lineTaxable = Math.round((lineSubtotal - lineDiscount) * 100) / 100;
    const lineTax = Math.round(lineTaxable * (taxPct / 100) * 100) / 100;
    const lineTotal = Math.round((lineTaxable + lineTax) * 100) / 100;
    subtotal += lineSubtotal;
    totalDiscount += lineDiscount;
    totalTax += lineTax;
    return {
      _id: it._id || `qi-${Date.now()}-${idx}`,
      itemDescription: it.itemDescription || 'Service / Product Line Item',
      productCode: it.productCode || '',
      quantity: qty,
      unitPrice: price,
      discountPercent: discPct,
      taxPercent: taxPct,
      lineSubtotal,
      lineDiscount,
      lineTaxable,
      lineTax,
      lineTotal,
    };
  });
  const taxableAmount = Math.round((subtotal - totalDiscount) * 100) / 100;
  const grandTotal = Math.round((taxableAmount + totalTax) * 100) / 100;
  const effectiveDiscountPercent =
    subtotal > 0 ? Number(((totalDiscount / subtotal) * 100).toFixed(2)) : 0;
  return {
    items,
    subtotal,
    totalDiscount,
    taxableAmount,
    totalTax,
    grandTotal,
    effectiveDiscountPercent,
    requiresApproval: effectiveDiscountPercent > 15,
  };
};

const createMinimalPdfBlob = (q: any): Blob => {
  const esc = (s: string) => String(s || '').replace(/[()\\]/g, '\\$&');
  const lines = [
    `WELCOME CRM — COMMERCIAL QUOTATION`,
    `Quotation: ${q.quotationNumber} (v${q.version}) | Status: ${q.status}`,
    `Title: ${q.title}`,
    `Client: ${q.companyName || 'Corporate Account'}`,
    `Currency: ${q.currency || 'QAR'} | Grand Total: ${(q.grandTotal || 0).toLocaleString()}`,
    `Valid Until: ${String(q.validUntil || '').slice(0, 10)}`,
    `Generated in Local Standalone UI Cache Mode`,
  ];
  const textOps = lines
    .map((ln, idx) => `BT /F1 11 Tf 48 ${750 - idx * 22} Td (${esc(ln)}) Tj ET`)
    .join('\n');
  const streamLen = textOps.length;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${streamLen} >> stream
${textOps}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000000 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
0
%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
};

const syncLeadFollowUpFromTasks = (db: MockDbState, leadId: string) => {
  const pendingFollowUps = db.tasks
    .filter((t) => t.lead === leadId && t.status === 'pending' && t.type === 'follow_up')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  const lead = db.leads.find((l) => l._id === leadId);
  if (lead) {
    lead.nextFollowUpDate = pendingFollowUps[0]?.dueDate || null;
  }
};

export const mockApiAdapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
  // Subtle realistic tick so loading states behave smoothly
  await new Promise((r) => setTimeout(r, 15));

  const rawUrl = (config.url || '').replace(/^\/api\/v1/, '');
  const [pathOnly, rawQuery] = rawUrl.split('?');
  const path = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  const method = (config.method || 'GET').toUpperCase();

  const urlSearch = new URLSearchParams(rawQuery || '');
  const params: Record<string, any> = { ...(config.params || {}) };
  urlSearch.forEach((v, k) => {
    if (params[k] === undefined) params[k] = v;
  });
  const body = parseBody(config.data);

  const db = getMockDb();

  // ---------------- AUTH ----------------
  if (path === '/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.isActive);
    if (!user || user.password !== password) {
      throw buildAxiosError(config, 401, 'Invalid email or password');
    }
    const token = `mock-jwt-${user._id}`;
    return ok(config, { token, user: sanitizeUser(user) }, 'Signed in via Mock Auth');
  }

  if (path === '/auth/logout' && method === 'POST') {
    return ok(config, {}, 'Logged out');
  }

  const currentUser = getCurrentUser(db, config);
  if (!currentUser) {
    throw buildAxiosError(config, 401, 'Authentication required');
  }

  if (path === '/auth/me' && method === 'GET') {
    return ok(config, { user: sanitizeUser(currentUser) });
  }

  const roleName = currentUser.role.name.toUpperCase();
  const isSalesRep = roleName === 'SALES_EMPLOYEE';

  // ---------------- USERS ----------------
  if (path === '/users' && method === 'GET') {
    return ok(config, { users: db.users.map(sanitizeUser) });
  }

  // ---------------- LEADS ----------------
  const leadScope = (list: any[]) =>
    list.filter((l) => {
      if (l.isActive === false) return false;
      if (!isSalesRep) return true;
      return l.assignedEmployee === currentUser._id || l.createdBy === currentUser._id || !l.assignedEmployee;
    });

  if (path === '/leads/counts' && method === 'GET') {
    const active = leadScope(db.leads);
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return ok(config, {
      counts: {
        all_leads: active.length,
        my_leads: active.filter((l) => l.assignedEmployee === currentUser._id && !['Won', 'Lost'].includes(l.leadStatus)).length,
        hot_leads: active.filter((l) => l.priority === 'High' && !['Won', 'Lost'].includes(l.leadStatus)).length,
        unassigned: active.filter((l) => !l.assignedEmployee).length,
        converted_month: active.filter(
          (l) => l.leadStatus === 'Won' && String(l.createdDate || '').startsWith(ym)
        ).length,
      },
    });
  }

  if (path === '/leads' && method === 'GET') {
    let list = leadScope(db.leads);
    if (params.viewType === 'my' || params.viewType === 'my_open') {
      list = list.filter((l) => l.assignedEmployee === currentUser._id && !['Won', 'Lost'].includes(l.leadStatus));
    } else if (params.viewType === 'hot') {
      list = list.filter((l) => l.priority === 'High' && !['Won', 'Lost'].includes(l.leadStatus));
    } else if (params.viewType === 'unassigned') {
      list = list.filter((l) => !l.assignedEmployee);
    } else if (params.viewType === 'converted_month') {
      list = list.filter((l) => l.leadStatus === 'Won');
    }
    if (params.status) {
      const sts = String(params.status).split(',');
      list = list.filter((l) => sts.includes(l.leadStatus));
    }
    if (params.source) {
      const srcs = String(params.source).split(',');
      list = list.filter((l) => srcs.includes(l.leadSource));
    }
    if (params.priority) {
      const prs = String(params.priority).split(',');
      list = list.filter((l) => prs.includes(l.priority));
    }
    if (params.employeeId) {
      list = list.filter((l) => l.assignedEmployee === params.employeeId);
    }
    if (params.search) {
      const q = String(params.search).trim().toLowerCase();
      list = list.filter((l) =>
        [l.leadNumber, l.customerName, l.company, l.email, l.phone, l.productService]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q))
      );
    }
    list.sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime());
    return ok(config, { leads: list.map((l) => hydrateLead(db, l)), total: list.length });
  }

  if (path === '/leads' && method === 'POST') {
    const newId = `lead-${Date.now()}`;
    const leadNumber = nextSequenceNumber(db, 'lead', 'LEAD');
    const newLead = {
      _id: newId,
      leadNumber,
      firstName: body.firstName?.trim() || '',
      lastName: body.lastName?.trim() || '',
      customerName: `${body.firstName || ''} ${body.lastName || ''}`.trim(),
      email: body.email || '',
      phone: body.phone || '',
      company: body.company?.trim() || '',
      leadSource: body.leadSource || 'Website Inbound',
      leadStatus: body.leadStatus || 'New',
      pipelineStage: body.pipelineStage || 'Prospecting',
      priority: body.priority || 'Medium',
      productService: body.productService || 'TallyPrime Gold Server (10 Users)',
      requirement: body.requirement || '',
      expectedValue: Number(body.expectedValue) || 0,
      currency: body.currency || 'QAR',
      assignedEmployee: body.assignedEmployee || null,
      team: currentUser.team._id,
      createdDate: new Date().toISOString(),
      nextFollowUpDate: body.nextFollowUpDate || null,
      description: body.description || '',
      countryCode: body.countryCode || 'QA',
      city: body.city || 'Doha',
      isActive: true,
      createdBy: currentUser._id,
      assignmentHistory: [],
    };
    db.leads.unshift(newLead);
    pushAudit(db, currentUser, 'Lead', newId, 'created', `Created inbound lead ${leadNumber} for ${newLead.company}`, {
      leadNumber,
      companyName: newLead.company,
    });
    saveMockDb(db);
    return ok(config, { lead: hydrateLead(db, newLead) }, 'Lead created', 201);
  }

  if (path === '/leads/bulk-assign' && method === 'PATCH') {
    const ids: string[] = body.leadIds || [];
    const emp = db.users.find((u) => u._id === body.employeeId);
    if (!emp) throw buildAxiosError(config, 404, 'Employee not found');
    const updated: any[] = [];
    ids.forEach((lid) => {
      const l = db.leads.find((x) => x._id === lid);
      if (l) {
        l.assignedEmployee = emp._id;
        l.assignmentHistory = l.assignmentHistory || [];
        l.assignmentHistory.unshift({
          _id: `ah-${Date.now()}-${Math.random()}`,
          assignedByName: currentUser.name,
          assignedToName: emp.name,
          teamName: emp.team.name,
          timestamp: new Date().toISOString(),
          note: 'Bulk assigned',
        });
        updated.push(hydrateLead(db, l));
      }
    });
    saveMockDb(db);
    return ok(config, { leads: updated });
  }

  const leadSubMatch = path.match(/^\/leads\/([^/]+)\/(assign|status|stage|activities|convert)$/);
  if (leadSubMatch) {
    const [, leadId, sub] = leadSubMatch;
    const lead = db.leads.find((l) => l._id === leadId && l.isActive !== false);
    if (!lead) throw buildAxiosError(config, 404, 'Lead not found');

    if (sub === 'assign' && method === 'PATCH') {
      const emp = db.users.find((u) => u._id === body.employeeId);
      if (!emp) throw buildAxiosError(config, 404, 'Employee not found');
      lead.assignedEmployee = emp._id;
      lead.assignmentHistory = lead.assignmentHistory || [];
      lead.assignmentHistory.unshift({
        _id: `ah-${Date.now()}`,
        assignedByName: currentUser.name,
        assignedToName: emp.name,
        teamName: emp.team.name,
        timestamp: new Date().toISOString(),
        note: body.note || '',
      });
      pushNotification(
        db,
        emp._id,
        'LEAD_ASSIGNED',
        'MEDIUM',
        `Lead Assigned: ${lead.leadNumber}`,
        `${lead.company} assigned to you by ${currentUser.name}`,
        `/leads/${lead._id}`
      );
      pushAudit(db, currentUser, 'Lead', lead._id, 'updated', `Assigned ${lead.leadNumber} to ${emp.name}`, {
        leadNumber: lead.leadNumber,
      });
      saveMockDb(db);
      return ok(config, { lead: hydrateLead(db, lead) });
    }

    if (sub === 'status' && method === 'PATCH') {
      lead.leadStatus = body.status;
      pushAudit(db, currentUser, 'Lead', lead._id, 'status_changed', `${lead.leadNumber} status -> ${body.status}`, {
        leadNumber: lead.leadNumber,
      });
      saveMockDb(db);
      return ok(config, { lead: hydrateLead(db, lead) });
    }

    if (sub === 'stage' && method === 'PATCH') {
      lead.pipelineStage = body.stage;
      if (body.stage === 'Closed Won') lead.leadStatus = 'Won';
      else if (body.stage === 'Closed Lost') lead.leadStatus = 'Lost';
      pushAudit(db, currentUser, 'Lead', lead._id, 'stage_changed', `${lead.leadNumber} stage -> ${body.stage}`, {
        leadNumber: lead.leadNumber,
      });
      saveMockDb(db);
      return ok(config, { lead: hydrateLead(db, lead) });
    }

    if (sub === 'activities' && method === 'GET') {
      let acts = db.activities.filter((a) => a.lead === leadId);
      if (params.type && params.type !== 'all') {
        acts = acts.filter((a) => a.type === params.type);
      }
      acts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      return ok(config, { activities: acts });
    }

    if (sub === 'activities' && method === 'POST') {
      const act = {
        _id: `act-${Date.now()}`,
        lead: leadId,
        type: body.type || 'note',
        title: body.title || 'Logged Activity',
        description: body.description || '',
        author: currentUser._id,
        authorName: currentUser.name,
        authorRole: currentUser.role.displayName,
        timestamp: new Date().toISOString(),
        metadata: body.metadata || {},
      };
      db.activities.unshift(act);
      if (['call', 'email', 'meeting', 'whatsapp'].includes(act.type)) {
        lead.lastContactedDate = new Date().toISOString();
      }
      pushAudit(db, currentUser, 'Lead', lead._id, 'updated', `Logged ${act.type} on ${lead.leadNumber}`, {
        leadNumber: lead.leadNumber,
      });
      saveMockDb(db);
      return ok(config, { activity: act }, 'Activity added', 201);
    }

    if (sub === 'convert' && method === 'POST') {
      if (lead.leadStatus === 'Won' && db.companies.some((c) => c.originLead === lead._id)) {
        throw buildAxiosError(config, 400, 'Lead is already converted into a Customer Account');
      }
      let comp = db.companies.find(
        (c) => c.isActive !== false && c.name.trim().toLowerCase() === (lead.company || '').trim().toLowerCase()
      );
      if (!comp) {
        comp = {
          _id: `comp-${Date.now()}`,
          companyNumber: nextSequenceNumber(db, 'company', 'ACC'),
          name: lead.company,
          industry: body.industry || 'Trading & Distribution',
          tier: body.tier || 'Mid-Market',
          phone: lead.phone,
          email: lead.email,
          city: lead.city || 'Doha',
          country: 'Qatar',
          accountManager: lead.assignedEmployee || currentUser._id,
          team: currentUser.team._id,
          originLead: lead._id,
          isActive: true,
          createdAt: new Date().toISOString(),
        };
        db.companies.unshift(comp);
      }
      const contact = {
        _id: `cont-${Date.now()}`,
        contactNumber: nextSequenceNumber(db, 'contact', 'CON'),
        firstName: lead.firstName,
        lastName: lead.lastName || '',
        fullName: lead.customerName,
        email: lead.email,
        phone: lead.phone,
        jobTitle: body.jobTitle || 'Key Decision Maker',
        company: comp._id,
        companyName: comp.name,
        isPrimaryContact: true,
        assignedEmployee: lead.assignedEmployee || currentUser._id,
        originLead: lead._id,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      db.contacts.unshift(contact);
      lead.leadStatus = 'Won';
      lead.pipelineStage = 'Closed Won';
      pushAudit(
        db,
        currentUser,
        'Lead',
        lead._id,
        'status_changed',
        `Converted ${lead.leadNumber} into ${comp.companyNumber} & ${contact.contactNumber}`,
        { leadNumber: lead.leadNumber, companyName: comp.name }
      );
      saveMockDb(db);
      return ok(
        config,
        {
          lead: hydrateLead(db, lead),
          company: hydrateCompany(db, comp),
          contact: hydrateContact(db, contact),
        },
        'Lead converted',
        201
      );
    }
  }

  const leadIdMatch = path.match(/^\/leads\/([^/]+)$/);
  if (leadIdMatch) {
    const lid = leadIdMatch[1];
    const lead = db.leads.find((l) => l._id === lid && l.isActive !== false);
    if (!lead) throw buildAxiosError(config, 404, 'Lead not found');
    if (method === 'GET') return ok(config, { lead: hydrateLead(db, lead) });
    if (method === 'PUT') {
      Object.assign(lead, {
        ...body,
        customerName:
          body.firstName || body.lastName
            ? `${body.firstName ?? lead.firstName} ${body.lastName ?? lead.lastName}`.trim()
            : lead.customerName,
        assignedEmployee: body.assignedEmployeeId !== undefined ? body.assignedEmployeeId : lead.assignedEmployee,
      });
      pushAudit(db, currentUser, 'Lead', lead._id, 'updated', `Updated lead ${lead.leadNumber}`, {
        leadNumber: lead.leadNumber,
      });
      saveMockDb(db);
      return ok(config, { lead: hydrateLead(db, lead) });
    }
    if (method === 'DELETE') {
      if (isSalesRep) throw buildAxiosError(config, 403, 'Forbidden: Sales reps cannot delete leads');
      lead.isActive = false;
      saveMockDb(db);
      return ok(config, {}, 'Lead archived');
    }
  }

  // ---------------- TASKS ----------------
  const scopedTasks = () =>
    db.tasks.filter((t) => {
      if (!isSalesRep) return true;
      return t.assignedTo === currentUser._id || t.createdBy === currentUser._id;
    });

  if (path === '/tasks/counts' && method === 'GET') {
    const list = scopedTasks();
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    return ok(config, {
      counts: {
        today_tasks: list.filter((t) => {
          const d = new Date(t.dueDate).getTime();
          return t.status === 'pending' && d >= startOfDay.getTime() && d <= endOfDay.getTime();
        }).length,
        overdue_tasks: list.filter((t) => t.status === 'pending' && new Date(t.dueDate).getTime() < now.getTime())
          .length,
        call_queue: list.filter((t) => t.status === 'pending' && t.type === 'call').length,
        completed_tasks: list.filter((t) => t.status === 'completed').length,
        all_pending: list.filter((t) => t.status === 'pending').length,
      },
    });
  }

  if (path === '/tasks' && method === 'GET') {
    let list = scopedTasks();
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    if (params.leadId) list = list.filter((t) => t.lead === params.leadId);
    if (params.viewType === 'today_tasks' || params.today === 'true' || params.today === true) {
      list = list.filter((t) => {
        const d = new Date(t.dueDate).getTime();
        return t.status === 'pending' && d >= startOfDay.getTime() && d <= endOfDay.getTime();
      });
    } else if (params.viewType === 'overdue_tasks' || params.overdue === 'true' || params.overdue === true) {
      list = list.filter((t) => t.status === 'pending' && new Date(t.dueDate).getTime() < now.getTime());
    } else if (params.viewType === 'call_queue') {
      list = list.filter((t) => t.status === 'pending' && t.type === 'call');
    } else if (params.viewType === 'completed') {
      list = list.filter((t) => t.status === 'completed');
    } else if (params.viewType === 'my') {
      list = list.filter((t) => t.assignedTo === currentUser._id);
    }

    if (params.status && params.status !== 'all') list = list.filter((t) => t.status === params.status);
    if (params.priority && params.priority !== 'all') list = list.filter((t) => t.priority === params.priority);
    if (params.type && params.type !== 'all') list = list.filter((t) => t.type === params.type);
    if (params.search) {
      const q = String(params.search).trim().toLowerCase();
      list = list.filter((t) => {
        const l = db.leads.find((x) => x._id === t.lead);
        return [t.title, t.description, l?.leadNumber, l?.company, l?.customerName]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q));
      });
    }

    list.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    const page = Math.max(1, Number(params.page || 1));
    const limit = Math.max(1, Number(params.limit || 20));
    const sliced = list.slice((page - 1) * limit, page * limit);
    return ok(
      config,
      { tasks: sliced.map((t) => hydrateTask(db, t)) },
      'Tasks retrieved',
      200,
      { page, limit, total: list.length, totalPages: Math.max(1, Math.ceil(list.length / limit)) }
    );
  }

  if (path === '/tasks' && method === 'POST') {
    const leadId = body.lead || body.leadId;
    const lead = db.leads.find((l) => l._id === leadId);
    if (!lead) throw buildAxiosError(config, 404, 'Associated Lead not found');
    const newTask = {
      _id: `task-${Date.now()}`,
      lead: lead._id,
      title: String(body.title || '').trim(),
      description: body.description?.trim() || '',
      dueDate: new Date(body.dueDate).toISOString(),
      priority: body.priority || 'Medium',
      type: body.type || 'follow_up',
      status: 'pending',
      isCompleted: false,
      isCancelled: false,
      assignedTo: body.assignedTo || lead.assignedEmployee || currentUser._id,
      createdBy: currentUser._id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.tasks.unshift(newTask);
    if (newTask.type === 'follow_up') {
      syncLeadFollowUpFromTasks(db, lead._id);
    }
    pushAudit(db, currentUser, 'Task', newTask._id, 'created', `Scheduled task "${newTask.title}" for ${lead.leadNumber}`, {
      leadNumber: lead.leadNumber,
      title: newTask.title,
    });
    saveMockDb(db);
    return ok(config, { task: hydrateTask(db, newTask) }, 'Task created', 201);
  }

  const taskSubMatch = path.match(/^\/tasks\/([^/]+)\/(complete|cancel)$/);
  if (taskSubMatch) {
    const [, tid, action] = taskSubMatch;
    const task = db.tasks.find((t) => t._id === tid);
    if (!task) throw buildAxiosError(config, 404, 'Task not found');
    if (action === 'complete') {
      task.status = 'completed';
      task.isCompleted = true;
      task.completedAt = new Date().toISOString();
      task.completedBy = currentUser._id;
    } else {
      task.status = 'cancelled';
      task.isCancelled = true;
      task.cancelledAt = new Date().toISOString();
      task.cancelReason = body.reason || 'Cancelled by user';
    }
    task.updatedAt = new Date().toISOString();
    syncLeadFollowUpFromTasks(db, task.lead);
    pushAudit(db, currentUser, 'Task', task._id, 'updated', `Task "${task.title}" ${task.status}`);
    saveMockDb(db);
    return ok(config, { task: hydrateTask(db, task) });
  }

  const taskIdMatch = path.match(/^\/tasks\/([^/]+)$/);
  if (taskIdMatch) {
    const task = db.tasks.find((t) => t._id === taskIdMatch[1]);
    if (!task) throw buildAxiosError(config, 404, 'Task not found');
    if (method === 'GET') return ok(config, { task: hydrateTask(db, task) });
    if (method === 'PUT') {
      if (body.title) task.title = body.title.trim();
      if (body.description !== undefined) task.description = body.description;
      if (body.priority) task.priority = body.priority;
      if (body.type) task.type = body.type;
      if (body.assignedTo !== undefined) task.assignedTo = body.assignedTo;
      if (body.dueDate) task.dueDate = new Date(body.dueDate).toISOString();
      task.updatedAt = new Date().toISOString();
      syncLeadFollowUpFromTasks(db, task.lead);
      pushAudit(db, currentUser, 'Task', task._id, 'updated', `Rescheduled/updated "${task.title}"`);
      saveMockDb(db);
      return ok(config, { task: hydrateTask(db, task) });
    }
  }

  // ---------------- COMPANIES ----------------
  if (path === '/companies' && method === 'GET') {
    let list = db.companies.filter((c) => c.isActive !== false);
    if (params.tier && params.tier !== 'all') list = list.filter((c) => c.tier === params.tier);
    if (params.industry && params.industry !== 'all') list = list.filter((c) => c.industry === params.industry);
    if (params.search) {
      const q = String(params.search).trim().toLowerCase();
      list = list.filter((c) => {
        const l = c.originLead ? db.leads.find((x) => x._id === c.originLead) : null;
        return [c.name, c.companyNumber, c.crNumber, c.city, c.email, l?.leadNumber, l?.customerName]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q));
      });
    }
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return ok(config, { companies: list.map((c) => hydrateCompany(db, c)), total: list.length });
  }

  if (path === '/companies' && method === 'POST') {
    const dup = db.companies.find(
      (c) => c.isActive !== false && c.name.trim().toLowerCase() === String(body.name || '').trim().toLowerCase()
    );
    if (dup) {
      throw buildAxiosError(config, 409, `A company named '${dup.name}' already exists (${dup.companyNumber}).`);
    }
    const comp = {
      _id: `comp-${Date.now()}`,
      companyNumber: nextSequenceNumber(db, 'company', 'ACC'),
      name: String(body.name || '').trim(),
      industry: body.industry || 'Trading & Distribution',
      crNumber: body.crNumber || '',
      tier: body.tier || 'SMB',
      phone: body.phone || '',
      email: body.email || '',
      website: body.website || '',
      city: body.city || 'Doha',
      country: body.country || 'Qatar',
      address: body.address || '',
      accountManager: body.accountManager || currentUser._id,
      team: currentUser.team._id,
      description: body.description || '',
      originLead: body.originLead || undefined,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.companies.unshift(comp);
    pushAudit(
      db,
      currentUser,
      'Company',
      comp._id,
      'created',
      `Created corporate account '${comp.name}' (${comp.companyNumber})`,
      { companyNumber: comp.companyNumber, companyName: comp.name }
    );
    saveMockDb(db);
    return ok(config, { company: hydrateCompany(db, comp) }, 'Company created', 201);
  }

  const companyContactsMatch = path.match(/^\/companies\/([^/]+)\/contacts$/);
  if (companyContactsMatch && method === 'GET') {
    const contacts = db.contacts.filter(
      (ct) => ct.isActive !== false && ct.company === companyContactsMatch[1]
    );
    return ok(config, { contacts: contacts.map((ct) => hydrateContact(db, ct)) });
  }

  const companyIdMatch = path.match(/^\/companies\/([^/]+)$/);
  if (companyIdMatch) {
    const comp = db.companies.find((c) => c._id === companyIdMatch[1] && c.isActive !== false);
    if (!comp) throw buildAxiosError(config, 404, 'Company not found');
    if (method === 'GET') return ok(config, { company: hydrateCompany(db, comp) });
    if (method === 'PUT') {
      Object.assign(comp, body);
      saveMockDb(db);
      return ok(config, { company: hydrateCompany(db, comp) });
    }
    if (method === 'DELETE') {
      if (isSalesRep) throw buildAxiosError(config, 403, 'Forbidden');
      comp.isActive = false;
      saveMockDb(db);
      return ok(config, {}, 'Company deleted');
    }
  }

  // ---------------- CONTACTS ----------------
  if (path === '/contacts' && method === 'GET') {
    let list = db.contacts.filter((ct) => ct.isActive !== false);
    if (params.company) list = list.filter((ct) => ct.company === params.company);
    if (params.search) {
      const q = String(params.search).trim().toLowerCase();
      list = list.filter((ct) =>
        [ct.fullName, ct.contactNumber, ct.email, ct.phone, ct.jobTitle, ct.companyName]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q))
      );
    }
    return ok(config, { contacts: list.map((ct) => hydrateContact(db, ct)), total: list.length });
  }

  if (path === '/contacts' && method === 'POST') {
    const comp = body.company ? db.companies.find((c) => c._id === body.company) : null;
    const cont = {
      _id: `cont-${Date.now()}`,
      contactNumber: nextSequenceNumber(db, 'contact', 'CON'),
      firstName: body.firstName || '',
      lastName: body.lastName || '',
      fullName: `${body.firstName || ''} ${body.lastName || ''}`.trim(),
      email: body.email || '',
      phone: body.phone || '',
      mobile: body.mobile || '',
      jobTitle: body.jobTitle || 'Contact',
      department: body.department || '',
      company: comp?._id || null,
      companyName: comp?.name || '',
      isPrimaryContact: Boolean(body.isPrimaryContact),
      assignedEmployee: body.assignedEmployee || currentUser._id,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.contacts.unshift(cont);
    saveMockDb(db);
    return ok(config, { contact: hydrateContact(db, cont) }, 'Contact created', 201);
  }

  const contactIdMatch = path.match(/^\/contacts\/([^/]+)$/);
  if (contactIdMatch) {
    const cont = db.contacts.find((c) => c._id === contactIdMatch[1] && c.isActive !== false);
    if (!cont) throw buildAxiosError(config, 404, 'Contact not found');
    if (method === 'GET') return ok(config, { contact: hydrateContact(db, cont) });
    if (method === 'PUT') {
      Object.assign(cont, body);
      cont.fullName = `${cont.firstName} ${cont.lastName}`.trim();
      saveMockDb(db);
      return ok(config, { contact: hydrateContact(db, cont) });
    }
    if (method === 'DELETE') {
      if (isSalesRep) throw buildAxiosError(config, 403, 'Forbidden');
      cont.isActive = false;
      saveMockDb(db);
      return ok(config, {}, 'Contact deleted');
    }
  }

  // ---------------- DEALS ----------------
  const scopedDeals = () =>
    db.deals.filter((d) => {
      if (d.isActive === false) return false;
      if (!isSalesRep) return true;
      return d.owner === currentUser._id || d.createdBy === currentUser._id;
    });

  if (path === '/deals/kanban' && method === 'GET') {
    let list = scopedDeals();
    if (params.dealType && params.dealType !== 'all') list = list.filter((d) => d.dealType === params.dealType);
    const stagesList = [
      'Qualification',
      'Needs Analysis',
      'Proposal/Quote',
      'Negotiation/Review',
      'Closed Won',
      'Closed Lost',
    ];
    const stages = stagesList.map((st) => {
      const dealsInStage = list.filter((d) => d.stage === st).map((d) => hydrateDeal(db, d));
      return {
        stage: st,
        count: dealsInStage.length,
        totalAmount: dealsInStage.reduce((s, d) => s + (d.amount || 0), 0),
        totalWeightedAmount: dealsInStage.reduce((s, d) => s + (d.weightedAmount || 0), 0),
        deals: dealsInStage,
      };
    });
    const wonDeals = list.filter((d) => d.stage === 'Closed Won');
    const lostDeals = list.filter((d) => d.stage === 'Closed Lost');
    const totalPipelineValue = list.reduce((s, d) => s + (d.amount || 0), 0);
    const totalWeightedValue = list.reduce((s, d) => s + (d.weightedAmount || 0), 0);
    const wonValue = wonDeals.reduce((s, d) => s + (d.amount || 0), 0);
    const closedTotal = wonDeals.length + lostDeals.length;
    return ok(config, {
      stages,
      metrics: {
        totalDeals: list.length,
        totalPipelineValue,
        totalWeightedValue,
        averageDealSize: list.length ? Math.round(totalPipelineValue / list.length) : 0,
        winRate: closedTotal ? Math.round((wonDeals.length / closedTotal) * 100) : 0,
        wonCount: wonDeals.length,
        wonValue,
        lostCount: lostDeals.length,
      },
    });
  }

  if (path === '/deals' && method === 'GET') {
    let list = scopedDeals();
    if (params.stage && params.stage !== 'all') list = list.filter((d) => d.stage === params.stage);
    if (params.priority && params.priority !== 'all') list = list.filter((d) => d.priority === params.priority);
    if (params.dealType && params.dealType !== 'all') list = list.filter((d) => d.dealType === params.dealType);
    if (params.company) list = list.filter((d) => d.company === params.company);
    if (params.closingMonth) {
      list = list.filter((d) => String(d.expectedCloseDate || '').slice(0, 7) === params.closingMonth);
    }
    if (params.search) {
      const q = String(params.search).trim().toLowerCase();
      list = list.filter((d) => {
        const l = d.lead ? db.leads.find((x) => x._id === d.lead) : null;
        return [d.title, d.dealNumber, d.companyName, d.contactName, d.ownerName, l?.leadNumber, l?.company]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q));
      });
    }
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const totalValue = list.reduce((s, d) => s + (d.amount || 0), 0);
    const totalWeightedValue = list.reduce((s, d) => s + (d.weightedAmount || 0), 0);
    const avgProb = list.length ? Math.round(list.reduce((s, d) => s + (d.probability || 0), 0) / list.length) : 0;
    return ok(config, {
      deals: list.map((d) => hydrateDeal(db, d)),
      total: list.length,
      summary: { totalValue, totalWeightedValue, averageProbability: avgProb },
    });
  }

  if (path === '/deals' && method === 'POST') {
    const stage = body.stage || 'Qualification';
    const prob = body.probability !== undefined ? Number(body.probability) : STAGE_PROB_MAP[stage] ?? 10;
    const amt = Number(body.amount) || 0;
    const comp = body.company ? db.companies.find((c) => c._id === body.company) : null;
    const cont = body.contact ? db.contacts.find((c) => c._id === body.contact) : null;
    const owner = db.users.find((u) => u._id === (body.owner || currentUser._id)) || currentUser;
    const newDeal = {
      _id: `deal-${Date.now()}`,
      dealNumber: nextSequenceNumber(db, 'deal', 'DEAL'),
      title: String(body.title || '').trim(),
      amount: amt,
      currency: body.currency || 'QAR',
      stage,
      probability: prob,
      weightedAmount: Math.round(amt * (prob / 100)),
      expectedCloseDate: body.expectedCloseDate || currentMonthDate(28),
      priority: body.priority || 'Medium',
      dealType: body.dealType || 'New Business',
      company: comp?._id || undefined,
      companyName: comp?.name || '',
      contact: cont?._id || undefined,
      contactName: cont?.fullName || '',
      lead: body.lead || undefined,
      owner: owner._id,
      ownerName: owner.name,
      team: currentUser.team._id,
      description: body.description || '',
      stageHistory: [
        {
          _id: `sh-${Date.now()}`,
          toStage: stage,
          changedByName: currentUser.name,
          timestamp: new Date().toISOString(),
          note: 'Deal created in pipeline',
          durationDays: 0,
        },
      ],
      isActive: true,
      createdBy: currentUser._id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.deals.unshift(newDeal);
    pushAudit(
      db,
      currentUser,
      'Deal',
      newDeal._id,
      'created',
      `Created new deal '${newDeal.title}' (${newDeal.dealNumber}) valued at QAR ${amt.toLocaleString()}`,
      { dealNumber: newDeal.dealNumber, companyName: newDeal.companyName }
    );
    saveMockDb(db);
    return ok(config, { deal: hydrateDeal(db, newDeal) }, 'Deal created', 201);
  }

  const dealSubMatch = path.match(/^\/deals\/([^/]+)\/(stage|close)$/);
  if (dealSubMatch) {
    const [, did, action] = dealSubMatch;
    const deal = db.deals.find((d) => d._id === did && d.isActive !== false);
    if (!deal) throw buildAxiosError(config, 404, 'Deal not found');
    const targetStage = action === 'close' ? (body.outcome === 'won' ? 'Closed Won' : 'Closed Lost') : body.stage;
    const isCurrentlyClosed = deal.stage === 'Closed Won' || deal.stage === 'Closed Lost';
    if (isCurrentlyClosed && targetStage !== 'Closed Won' && targetStage !== 'Closed Lost' && isSalesRep) {
      throw buildAxiosError(config, 403, 'Only Administrators or Managers can reopen closed deals');
    }
    const prob =
      action === 'close'
        ? body.outcome === 'won'
          ? 100
          : 0
        : body.probability !== undefined
        ? Number(body.probability)
        : STAGE_PROB_MAP[targetStage] ?? deal.probability;
    deal.stageHistory = deal.stageHistory || [];
    deal.stageHistory.push({
      _id: `sh-${Date.now()}`,
      fromStage: deal.stage,
      toStage: targetStage,
      changedByName: currentUser.name,
      timestamp: new Date().toISOString(),
      note: body.note || `Moved to ${targetStage}`,
      durationDays: 1,
    });
    deal.stage = targetStage;
    deal.probability = prob;
    deal.weightedAmount = Math.round((deal.amount || 0) * (prob / 100));
    if (action === 'close') {
      deal.actualCloseDate = new Date().toISOString();
      if (body.outcome === 'won') deal.wonReason = body.wonReason || body.note;
      else {
        deal.lostReason = body.lostReason;
        deal.lostReasonDescription = body.lostReasonDescription || body.note;
      }
    }
    deal.updatedAt = new Date().toISOString();
    pushAudit(db, currentUser, 'Deal', deal._id, 'stage_changed', `${deal.dealNumber} moved to ${targetStage}`, {
      dealNumber: deal.dealNumber,
      companyName: deal.companyName,
    });
    saveMockDb(db);
    return ok(config, { deal: hydrateDeal(db, deal) });
  }

  const dealIdMatch = path.match(/^\/deals\/([^/]+)$/);
  if (dealIdMatch) {
    const deal = db.deals.find((d) => d._id === dealIdMatch[1] && d.isActive !== false);
    if (!deal) throw buildAxiosError(config, 404, 'Deal not found');
    if (method === 'GET') return ok(config, { deal: hydrateDeal(db, deal) });
    if (method === 'PUT') {
      Object.assign(deal, body);
      deal.weightedAmount = Math.round((Number(deal.amount) || 0) * ((Number(deal.probability) || 0) / 100));
      deal.updatedAt = new Date().toISOString();
      saveMockDb(db);
      return ok(config, { deal: hydrateDeal(db, deal) });
    }
    if (method === 'DELETE') {
      if (isSalesRep) throw buildAxiosError(config, 403, 'Forbidden');
      deal.isActive = false;
      saveMockDb(db);
      return ok(config, {}, 'Deal deleted');
    }
  }

  // ---------------- QUOTATIONS ----------------
  if (path === '/quotations' && method === 'GET') {
    let list = db.quotations.filter((q) => q.isActive !== false && q.isCurrentVersion !== false);
    if (params.status && params.status !== 'all') list = list.filter((q) => q.status === params.status);
    if (params.company) list = list.filter((q) => q.company === params.company);
    if (params.deal) list = list.filter((q) => q.deal === params.deal);
    if (params.search) {
      const q = String(params.search).trim().toLowerCase();
      list = list.filter((item) =>
        [item.quotationNumber, item.title, item.companyName, item.contactName]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q))
      );
    }
    return ok(config, {
      quotations: list.map((q) => hydrateQuotation(db, q)),
      total: list.length,
      summary: {
        totalCount: list.length,
        totalValue: list.reduce((s, q) => s + (q.grandTotal || 0), 0),
        pendingApprovalCount: list.filter((q) => q.status === 'Pending Approval').length,
        acceptedCount: list.filter((q) => q.status === 'Accepted').length,
        draftCount: list.filter((q) => q.status === 'Draft').length,
      },
    });
  }

  if (path === '/quotations' && method === 'POST') {
    const totals = computeQuotationTotals(body.items || []);
    const comp = db.companies.find((c) => c._id === body.company);
    const status = totals.requiresApproval ? 'Pending Approval' : body.status || 'Approved';
    const newQuote = {
      _id: `quo-${Date.now()}`,
      quotationNumber: nextSequenceNumber(db, 'quotation', 'QUO'),
      version: 1,
      isCurrentVersion: true,
      title: body.title || 'Commercial Proposal',
      company: body.company,
      companyName: comp?.name || '',
      deal: body.deal || undefined,
      contact: body.contact || undefined,
      validUntil: body.validUntil || daysFromNow(30),
      issueDate: new Date().toISOString(),
      currency: body.currency || 'QAR',
      ...totals,
      status,
      termsAndConditions: body.termsAndConditions || '',
      notes: body.notes || '',
      statusHistory: [
        {
          _id: `qsh-${Date.now()}`,
          toStatus: status,
          changedByName: currentUser.name,
          timestamp: new Date().toISOString(),
          note: totals.requiresApproval ? 'Discount >15% routed for approval' : 'Auto-approved',
        },
      ],
      isActive: true,
      createdBy: currentUser._id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.quotations.unshift(newQuote);
    if (totals.requiresApproval) {
      pushNotification(
        db,
        'usr-admin-1',
        'QUOTATION_APPROVAL',
        'HIGH',
        `Discount Approval Required: ${newQuote.quotationNumber}`,
        `${newQuote.companyName} has ${totals.effectiveDiscountPercent}% discount`,
        `/quotations/${newQuote._id}`
      );
    }
    pushAudit(db, currentUser, 'Quotation', newQuote._id, 'created', `Created ${newQuote.quotationNumber}`, {
      quotationNumber: newQuote.quotationNumber,
      companyName: newQuote.companyName,
    });
    saveMockDb(db);
    return ok(config, hydrateQuotation(db, newQuote), 'Quotation created', 201);
  }

  const quoPdfMatch = path.match(/^\/quotations\/([^/]+)\/pdf$/);
  if (quoPdfMatch && method === 'GET') {
    const q = db.quotations.find((x) => x._id === quoPdfMatch[1]);
    if (!q) throw buildAxiosError(config, 404, 'Quotation not found');
    const blob = createMinimalPdfBlob(hydrateQuotation(db, q));
    return { data: blob, status: 200, statusText: 'OK', headers: { 'content-type': 'application/pdf' }, config };
  }

  const quoSubMatch = path.match(/^\/quotations\/([^/]+)\/(status|approve|revise|send-email|email-logs)$/);
  if (quoSubMatch) {
    const [, qid, sub] = quoSubMatch;
    const q = db.quotations.find((x) => x._id === qid && x.isActive !== false);
    if (!q) throw buildAxiosError(config, 404, 'Quotation not found');

    if (sub === 'status' && method === 'PATCH') {
      q.statusHistory.push({
        _id: `qsh-${Date.now()}`,
        fromStatus: q.status,
        toStatus: body.status,
        changedByName: currentUser.name,
        timestamp: new Date().toISOString(),
        note: body.note,
      });
      q.status = body.status;
      if (body.status === 'Rejected') q.rejectionReason = body.rejectionReason;
      saveMockDb(db);
      return ok(config, hydrateQuotation(db, q));
    }

    if (sub === 'approve' && method === 'PATCH') {
      if (isSalesRep) throw buildAxiosError(config, 403, 'Only Managers/Admins can approve discount thresholds');
      q.status = body.decision === 'approved' ? 'Approved' : 'Rejected';
      q.approvedByName = currentUser.name;
      q.approvedAt = new Date().toISOString();
      q.approvalRemarks = body.remarks;
      q.statusHistory.push({
        _id: `qsh-${Date.now()}`,
        fromStatus: 'Pending Approval',
        toStatus: q.status,
        changedByName: currentUser.name,
        timestamp: new Date().toISOString(),
        note: body.remarks,
      });
      saveMockDb(db);
      return ok(config, hydrateQuotation(db, q));
    }

    if (sub === 'revise' && method === 'POST') {
      q.isCurrentVersion = false;
      const totals = body.items ? computeQuotationTotals(body.items) : computeQuotationTotals(q.items);
      const rev = {
        ...q,
        _id: `quo-${Date.now()}`,
        version: (q.version || 1) + 1,
        isCurrentVersion: true,
        parentQuotationId: q.parentQuotationId || q._id,
        title: body.title || q.title,
        validUntil: body.validUntil || q.validUntil,
        ...totals,
        status: totals.requiresApproval ? 'Pending Approval' : 'Approved',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.quotations.unshift(rev);
      saveMockDb(db);
      return ok(config, hydrateQuotation(db, rev), 'Revision created', 201);
    }

    if (sub === 'send-email' && method === 'POST') {
      const log = {
        _id: `elog-${Date.now()}`,
        referenceModel: 'Quotation',
        referenceId: q._id,
        quotationNumber: q.quotationNumber,
        recipientEmail: body.to,
        subject: body.subject || `Commercial Proposal ${q.quotationNumber}`,
        status: 'SENT',
        provider: db.emailSettings.provider || 'SMTP',
        providerMessageId: `mock-msg-${Date.now()}`,
        attempts: 1,
        maxAttempts: 3,
        hasAttachment: true,
        attachmentFileName: `${q.quotationNumber}_v${q.version || 1}.pdf`,
        dispatchedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.emailLogs.unshift(log);
      q.status = 'Sent';
      q.sentAt = new Date().toISOString();
      q.sentToEmail = body.to;
      saveMockDb(db);
      return ok(config, { quotation: hydrateQuotation(db, q), emailLog: log, deduplicated: false });
    }

    if (sub === 'email-logs' && method === 'GET') {
      const logs = db.emailLogs.filter((l) => l.referenceId === q._id);
      return ok(config, { logs, total: logs.length });
    }
  }

  const quoIdMatch = path.match(/^\/quotations\/([^/]+)$/);
  if (quoIdMatch) {
    const q = db.quotations.find((x) => x._id === quoIdMatch[1] && x.isActive !== false);
    if (!q) throw buildAxiosError(config, 404, 'Quotation not found');
    if (method === 'GET') {
      const versions = db.quotations
        .filter((v) => v.quotationNumber === q.quotationNumber)
        .map((v) => hydrateQuotation(db, v));
      return ok(config, { quotation: hydrateQuotation(db, q), versions });
    }
    if (method === 'PUT') {
      if (body.items) Object.assign(q, computeQuotationTotals(body.items));
      if (body.title) q.title = body.title;
      if (body.validUntil) q.validUntil = body.validUntil;
      if (body.termsAndConditions !== undefined) q.termsAndConditions = body.termsAndConditions;
      if (body.notes !== undefined) q.notes = body.notes;
      q.updatedAt = new Date().toISOString();
      saveMockDb(db);
      return ok(config, hydrateQuotation(db, q));
    }
    if (method === 'DELETE') {
      if (isSalesRep) throw buildAxiosError(config, 403, 'Forbidden');
      q.isActive = false;
      saveMockDb(db);
      return ok(config, {});
    }
  }

  // ---------------- TICKETS ----------------
  const scopedTickets = () =>
    db.tickets.filter((t) => {
      if (t.isActive === false) return false;
      if (!isSalesRep) return true;
      return t.assignedTo === currentUser._id || t.createdBy === currentUser._id || !t.assignedTo;
    });

  if (path === '/tickets/counts' && method === 'GET') {
    const list = scopedTickets();
    return ok(config, {
      counts: {
        open_tickets: list.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length,
        escalated: list.filter(
          (t) =>
            !['Resolved', 'Closed'].includes(t.status) &&
            (['Urgent', 'High'].includes(t.priority) || new Date(t.slaDueAt).getTime() < Date.now())
        ).length,
        resolved: list.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length,
      },
    });
  }

  if (path === '/tickets' && method === 'GET') {
    let list = scopedTickets();
    const summary = {
      open_tickets: list.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length,
      escalated: list.filter(
        (t) =>
          !['Resolved', 'Closed'].includes(t.status) &&
          (['Urgent', 'High'].includes(t.priority) || new Date(t.slaDueAt).getTime() < Date.now())
      ).length,
      resolved: list.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length,
      slaBreachedCount: list.filter(
        (t) => !['Resolved', 'Closed'].includes(t.status) && new Date(t.slaDueAt).getTime() < Date.now()
      ).length,
    };
    if (params.viewType === 'open_tickets') {
      list = list.filter((t) => !['Resolved', 'Closed'].includes(t.status));
    } else if (params.viewType === 'escalated') {
      list = list.filter(
        (t) =>
          !['Resolved', 'Closed'].includes(t.status) &&
          (['Urgent', 'High'].includes(t.priority) || new Date(t.slaDueAt).getTime() < Date.now())
      );
    } else if (params.viewType === 'resolved') {
      list = list.filter((t) => ['Resolved', 'Closed'].includes(t.status));
    }
    if (params.priority && params.priority !== 'all') list = list.filter((t) => t.priority === params.priority);
    if (params.category && params.category !== 'all') list = list.filter((t) => t.category === params.category);
    if (params.search) {
      const q = String(params.search).trim().toLowerCase();
      list = list.filter((t) =>
        [t.ticketNumber, t.subject, t.companyName, t.requesterEmail]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q))
      );
    }
    return ok(config, { tickets: list.map((t) => hydrateTicket(db, t)), total: list.length, summary });
  }

  if (path === '/tickets' && method === 'POST') {
    const pri = body.priority || 'Medium';
    const slaHrs = SLA_HOURS_MAP[pri] || 24;
    const comp = body.company ? db.companies.find((c) => c._id === body.company) : null;
    const tkt = {
      _id: `tkt-${Date.now()}`,
      ticketNumber: nextSequenceNumber(db, 'ticket', 'TKT'),
      subject: String(body.subject || '').trim(),
      description: body.description || '',
      category: body.category || 'Technical',
      priority: pri,
      status: body.status || 'Open',
      company: comp?._id || undefined,
      companyName: comp?.name || '',
      requesterEmail: body.requesterEmail || '',
      assignedTo: body.assignedTo || null,
      slaDueAt: new Date(Date.now() + slaHrs * 3600000).toISOString(),
      comments: [],
      isActive: true,
      createdBy: currentUser._id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.tickets.unshift(tkt);
    pushAudit(db, currentUser, 'Ticket', tkt._id, 'created', `Opened ${tkt.ticketNumber}: ${tkt.subject}`, {
      ticketNumber: tkt.ticketNumber,
      companyName: tkt.companyName,
    });
    saveMockDb(db);
    return ok(config, { ticket: hydrateTicket(db, tkt) }, 'Ticket created', 201);
  }

  const tktSubMatch = path.match(/^\/tickets\/([^/]+)\/(status|comments)$/);
  if (tktSubMatch) {
    const [, tid, sub] = tktSubMatch;
    const t = db.tickets.find((x) => x._id === tid && x.isActive !== false);
    if (!t) throw buildAxiosError(config, 404, 'Ticket not found');
    if (sub === 'status' && method === 'PATCH') {
      t.status = body.status;
      if (['Resolved', 'Closed'].includes(body.status)) t.resolvedAt = new Date().toISOString();
      t.updatedAt = new Date().toISOString();
      saveMockDb(db);
      return ok(config, { ticket: hydrateTicket(db, t) });
    }
    if (sub === 'comments' && method === 'POST') {
      t.comments = t.comments || [];
      t.comments.push({
        _id: `tc-${Date.now()}`,
        author: currentUser._id,
        authorName: currentUser.name,
        authorRole: currentUser.role.displayName,
        body: body.body,
        isInternal: Boolean(body.isInternal),
        createdAt: new Date().toISOString(),
      });
      t.updatedAt = new Date().toISOString();
      saveMockDb(db);
      return ok(config, { ticket: hydrateTicket(db, t) });
    }
  }

  const tktIdMatch = path.match(/^\/tickets\/([^/]+)$/);
  if (tktIdMatch) {
    const t = db.tickets.find((x) => x._id === tktIdMatch[1] && x.isActive !== false);
    if (!t) throw buildAxiosError(config, 404, 'Ticket not found');
    if (method === 'GET') return ok(config, { ticket: hydrateTicket(db, t) });
    if (method === 'PUT') {
      Object.assign(t, body);
      t.updatedAt = new Date().toISOString();
      saveMockDb(db);
      return ok(config, { ticket: hydrateTicket(db, t) });
    }
    if (method === 'DELETE') {
      if (isSalesRep) throw buildAxiosError(config, 403, 'Forbidden');
      t.isActive = false;
      saveMockDb(db);
      return ok(config, {});
    }
  }

  // ---------------- NOTIFICATIONS ----------------
  if (path === '/notifications/unread-count' && method === 'GET') {
    const unreadCount = db.notifications.filter((n) => !n.isRead).length;
    return ok(config, { unreadCount });
  }

  if (path === '/notifications' && method === 'GET') {
    let list = [...db.notifications];
    if (params.isRead === 'false' || params.isRead === false) list = list.filter((n) => !n.isRead);
    if (params.isRead === 'true' || params.isRead === true) list = list.filter((n) => n.isRead);
    if (params.category) list = list.filter((n) => n.category === params.category);
    if (params.priority) list = list.filter((n) => n.priority === params.priority);
    return ok(
      config,
      { notifications: list, unreadCount: db.notifications.filter((n) => !n.isRead).length },
      'OK',
      200,
      { page: 1, limit: 50, total: list.length, totalPages: 1 }
    );
  }

  if (path === '/notifications/mark-all-read' && method === 'POST') {
    let count = 0;
    db.notifications.forEach((n) => {
      if (!n.isRead) {
        n.isRead = true;
        n.readAt = new Date().toISOString();
        count++;
      }
    });
    saveMockDb(db);
    return ok(config, { modifiedCount: count });
  }

  const notifReadMatch = path.match(/^\/notifications\/([^/]+)\/read$/);
  if (notifReadMatch && method === 'PATCH') {
    const n = db.notifications.find((x) => x._id === notifReadMatch[1]);
    if (n) {
      n.isRead = true;
      n.readAt = new Date().toISOString();
      saveMockDb(db);
    }
    return ok(config, { notification: n });
  }

  const notifDelMatch = path.match(/^\/notifications\/([^/]+)$/);
  if (notifDelMatch && method === 'DELETE') {
    db.notifications = db.notifications.filter((x) => x._id !== notifDelMatch[1]);
    saveMockDb(db);
    return ok(config, {});
  }

  // ---------------- EMAIL SETTINGS / TEMPLATES / LOGS ----------------
  if (path === '/email/settings' && method === 'GET') {
    return ok(config, { settings: db.emailSettings });
  }
  if (path === '/email/settings' && method === 'PUT') {
    if (isSalesRep) throw buildAxiosError(config, 403, 'Forbidden');
    Object.assign(db.emailSettings, body);
    saveMockDb(db);
    return ok(config, { settings: db.emailSettings });
  }
  if (path === '/email/settings/verify' && method === 'POST') {
    db.emailSettings.lastVerifiedAt = new Date().toISOString();
    db.emailSettings.lastVerificationStatus = 'verified';
    saveMockDb(db);
    return ok(config, {
      verification: {
        success: true,
        provider: db.emailSettings.provider || 'SMTP',
        message: 'Verified cleanly against Mock Email Gateway (Offline Cache Mode)',
      },
    });
  }
  if (path === '/email/settings/test' && method === 'POST') {
    const emailLog = {
      _id: `elog-${Date.now()}`,
      referenceModel: 'Test',
      recipientEmail: body.to,
      subject: 'WELCOME CRM Gateway Connectivity Verification',
      status: 'SENT',
      provider: db.emailSettings.provider || 'SMTP',
      providerMessageId: `mock-test-${Date.now()}`,
      attempts: 1,
      maxAttempts: 3,
      hasAttachment: false,
      dispatchedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.emailLogs.unshift(emailLog);
    saveMockDb(db);
    return ok(config, { emailLog });
  }
  if (path === '/email/templates' && method === 'GET') {
    return ok(config, { templates: db.emailTemplates });
  }
  if (path === '/email/templates' && method === 'POST') {
    const tpl = { _id: `tpl-${Date.now()}`, ...body, updatedAt: new Date().toISOString() };
    db.emailTemplates.unshift(tpl);
    saveMockDb(db);
    return ok(config, { template: tpl }, 'Template created', 201);
  }
  const tplIdMatch = path.match(/^\/email\/templates\/([^/]+)$/);
  if (tplIdMatch && method === 'PUT') {
    const tpl = db.emailTemplates.find((x) => x._id === tplIdMatch[1]);
    if (tpl) {
      Object.assign(tpl, body, { updatedAt: new Date().toISOString() });
      saveMockDb(db);
    }
    return ok(config, { template: tpl });
  }
  if (path === '/email/logs' && method === 'GET') {
    return ok(config, { logs: db.emailLogs }, 'OK', 200, {
      page: 1,
      limit: 50,
      total: db.emailLogs.length,
      totalPages: 1,
    });
  }
  const elogRetryMatch = path.match(/^\/email\/logs\/([^/]+)\/retry$/);
  if (elogRetryMatch && method === 'POST') {
    const log = db.emailLogs.find((x) => x._id === elogRetryMatch[1]);
    if (log) {
      log.status = 'SENT';
      log.attempts = (log.attempts || 1) + 1;
      log.dispatchedAt = new Date().toISOString();
      saveMockDb(db);
    }
    return ok(config, { emailLog: log });
  }

  // ---------------- DASHBOARD OVERVIEW & ANALYTICS ----------------
  if (path === '/dashboard/overview' && method === 'GET') {
    const leads = leadScope(db.leads);
    const totalLeads = leads.length;
    const wonDealsCount = leads.filter((l) => l.leadStatus === 'Won').length;
    const kpis = {
      totalLeads,
      newLeads: leads.filter((l) => l.leadStatus === 'New').length,
      myLeads: leads.filter((l) => l.assignedEmployee === currentUser._id).length,
      unassignedLeads: leads.filter((l) => !l.assignedEmployee).length,
      qualifiedLeads: leads.filter((l) => ['In Discussion', 'Proposal Sent', 'Negotiation'].includes(l.leadStatus)).length,
      wonDeals: wonDealsCount,
      lostLeads: leads.filter((l) => l.leadStatus === 'Lost').length,
      conversionRate: totalLeads > 0 ? Number(((wonDealsCount / totalLeads) * 100).toFixed(1)) : 0,
      totalPipelineValue: leads.reduce((s, l) => s + (l.expectedValue || 0), 0),
      wonPipelineValue: leads.filter((l) => l.leadStatus === 'Won').reduce((s, l) => s + (l.expectedValue || 0), 0),
    };

    const statusColors: Record<string, string> = {
      New: '#1890ff',
      Contacted: '#13c2c2',
      'In Discussion': '#722ed1',
      'Proposal Sent': '#fa8c16',
      Negotiation: '#faad14',
      Won: '#52c41a',
      Lost: '#ff4d4f',
    };
    const statusMap = new Map<string, number>();
    leads.forEach((l) => statusMap.set(l.leadStatus, (statusMap.get(l.leadStatus) || 0) + 1));
    const leadsByStatus = Array.from(statusMap.entries()).map(([name, value]) => ({
      name,
      value,
      color: statusColors[name] || '#6366f1',
    }));

    const sourceColors: Record<string, string> = {
      'Website Inbound': '#1677ff',
      Referral: '#52c41a',
      'WhatsApp Business': '#25D366',
      'Exhibition / Event': '#722ed1',
      'Cold Outreach': '#fa8c16',
      Partner: '#eb2f96',
      'Google Search': '#13c2c2',
    };
    const sourceMap = new Map<string, number>();
    leads.forEach((l) => sourceMap.set(l.leadSource, (sourceMap.get(l.leadSource) || 0) + 1));
    const leadsBySource = Array.from(sourceMap.entries()).map(([name, value]) => ({
      name,
      value,
      color: sourceColors[name] || '#3b82f6',
    }));

    const curMonthLabel = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    const monthlyPerformance = [
      { month: curMonthLabel, leads: totalLeads, target: Math.max(12, totalLeads + 3), won: wonDealsCount },
    ];

    const todayStr = new Date().toISOString().split('T')[0];
    const todayFollowUps = leads
      .filter((l) => l.nextFollowUpDate && String(l.nextFollowUpDate).startsWith(todayStr))
      .slice(0, 6)
      .map((l) => hydrateLead(db, l));

    const nowMs = Date.now();
    const tList = scopedTasks();
    const overdueTasks = tList
      .filter((t) => t.status === 'pending' && new Date(t.dueDate).getTime() < nowMs)
      .map((t) => {
        const l = db.leads.find((x) => x._id === t.lead);
        const u = db.users.find((x) => x._id === t.assignedTo);
        return {
          id: t._id,
          title: t.title,
          leadName: l?.customerName || 'N/A',
          company: l?.company || 'N/A',
          dueDate: new Date(t.dueDate).toLocaleDateString(),
          priority: t.priority,
          assignedTo: u?.name || 'Unassigned',
        };
      });

    const upcomingActivities = tList
      .filter((t) => t.status === 'pending' && new Date(t.dueDate).getTime() >= nowMs)
      .slice(0, 5)
      .map((t) => {
        const l = db.leads.find((x) => x._id === t.lead);
        const u = db.users.find((x) => x._id === t.assignedTo);
        return {
          id: t._id,
          type: (t.type === 'call' ? 'call' : 'meeting') as 'call' | 'meeting' | 'email',
          title: t.title,
          leadName: l?.customerName || 'N/A',
          time: new Date(t.dueDate).toLocaleString(),
          participant: u?.name || 'Sales Rep',
        };
      });

    const activityFeedItems = (db.activities || []).map((a: any) => {
      const l = db.leads.find((x) => x._id === a.lead);
      return {
        id: `act-${a._id}`,
        source: 'activity' as const,
        category: a.type || 'note',
        entityType: 'Lead',
        entityId: l?._id,
        entityLabel: l?.leadNumber,
        companyName: l?.company,
        customerName: l?.customerName,
        title: a.title,
        description: a.description || '',
        actorName: a.authorName || 'CRM User',
        timestamp: a.timestamp || new Date().toISOString(),
      };
    });

    const auditFeedItems = (db.auditLogs || []).map((log: any) => ({
      id: `aud-${log._id}`,
      source: 'audit' as const,
      category: log.action || 'updated',
      entityType: log.entityType || 'System',
      entityId: log.entityId,
      entityLabel:
        log.toValue?.leadNumber ||
        log.toValue?.dealNumber ||
        log.toValue?.quotationNumber ||
        log.toValue?.companyNumber ||
        log.toValue?.ticketNumber,
      companyName: log.toValue?.companyName,
      title: `${log.entityType} ${String(log.action || 'updated').replace(/_/g, ' ')}`,
      description: log.note || '',
      actorName: log.performedByName || 'System',
      timestamp: log.createdAt || new Date().toISOString(),
    }));

    const realtimeFeed = [...activityFeedItems, ...auditFeedItems]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 30);

    return ok(config, {
      kpis,
      leadsByStatus,
      leadsBySource,
      monthlyPerformance,
      recentLeads: leads.slice(0, 5).map((l) => hydrateLead(db, l)),
      todayFollowUps,
      overdueTasks,
      upcomingActivities,
      realtimeFeed,
    });
  }

  if (path === '/dashboard/analytics' && method === 'GET') {
    const leads = leadScope(db.leads);
    const deals = scopedDeals();
    const quotes = db.quotations.filter((q) => q.isActive !== false && q.isCurrentVersion !== false);

    const openLeads = leads.filter((l) => !['Won', 'Lost'].includes(l.leadStatus)).length;
    const convertedLeads = leads.filter((l) => l.leadStatus === 'Won').length;
    const lostLeads = leads.filter((l) => l.leadStatus === 'Lost').length;
    const totalExpectedValue = leads.reduce((s, l) => s + (l.expectedValue || 0), 0);

    const bySourceMap = new Map<string, any>();
    leads.forEach((l) => {
      const cur = bySourceMap.get(l.leadSource) || {
        source: l.leadSource,
        total: 0,
        won: 0,
        open: 0,
        totalValue: 0,
      };
      cur.total++;
      if (l.leadStatus === 'Won') cur.won++;
      else if (l.leadStatus !== 'Lost') cur.open++;
      cur.totalValue += l.expectedValue || 0;
      bySourceMap.set(l.leadSource, cur);
    });

    const curMonthLabel = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    const leadVelocity = {
      summary: {
        totalLeads: leads.length,
        openLeads,
        convertedLeads,
        lostLeads,
        conversionRate: leads.length ? Number(((convertedLeads / leads.length) * 100).toFixed(1)) : 0,
        totalExpectedValue,
        avgExpectedValue: leads.length ? Math.round(totalExpectedValue / leads.length) : 0,
      },
      monthlyTrend: [{ month: curMonthLabel, leads: leads.length, target: Math.max(12, leads.length + 3), won: convertedLeads }],
      bySource: Array.from(bySourceMap.values()).map((s) => ({
        ...s,
        conversionRate: s.total ? Number(((s.won / s.total) * 100).toFixed(1)) : 0,
      })),
      byStatus: [],
      byStage: [],
    };

    const openDeals = deals.filter((d) => !['Closed Won', 'Closed Lost'].includes(d.stage));
    const wonDeals = deals.filter((d) => d.stage === 'Closed Won');
    const lostDeals = deals.filter((d) => d.stage === 'Closed Lost');
    const acceptedQuotes = quotes.filter((q) => q.status === 'Accepted');

    const byStage = ['Qualification', 'Needs Analysis', 'Proposal/Quote', 'Negotiation/Review', 'Closed Won'].map((st) => {
      const ds = deals.filter((d) => d.stage === st);
      return {
        stage: st,
        count: ds.length,
        amount: ds.reduce((s, d) => s + (d.amount || 0), 0),
        weightedAmount: ds.reduce((s, d) => s + (d.weightedAmount || 0), 0),
        color: '#3b82f6',
      };
    });

    const revenueForecast = {
      summary: {
        openPipelineAmount: openDeals.reduce((s, d) => s + (d.amount || 0), 0),
        weightedForecastAmount: openDeals.reduce((s, d) => s + (d.weightedAmount || 0), 0),
        closedWonAmount: wonDeals.reduce((s, d) => s + (d.amount || 0), 0),
        closedLostAmount: lostDeals.reduce((s, d) => s + (d.amount || 0), 0),
        acceptedQuotesAmount: acceptedQuotes.reduce((s, q) => s + (q.grandTotal || 0), 0),
        acceptedQuotesCount: acceptedQuotes.length,
        openDealsCount: openDeals.length,
        wonDealsCount: wonDeals.length,
        winRate:
          wonDeals.length + lostDeals.length > 0
            ? Number(((wonDeals.length / (wonDeals.length + lostDeals.length)) * 100).toFixed(1))
            : 0,
      },
      byStage,
      monthlyForecast: [
        {
          month: curMonthLabel,
          closedWon: wonDeals.reduce((s, d) => s + (d.amount || 0), 0),
          weightedOpen: openDeals.reduce((s, d) => s + (d.weightedAmount || 0), 0),
          totalPipeline: openDeals.reduce((s, d) => s + (d.amount || 0), 0),
        },
      ],
      upcomingDeals: openDeals.slice(0, 8).map((d) => {
        const h = hydrateDeal(db, d);
        return {
          id: h._id,
          dealNumber: h.dealNumber,
          title: h.title,
          companyName: h.companyName,
          stage: h.stage,
          probability: h.probability,
          amount: h.amount,
          weightedAmount: h.weightedAmount,
          expectedCloseDate: String(h.expectedCloseDate || '').slice(0, 10),
          ownerName: h.ownerName,
        };
      }),
    };

    const teamLeaderboard = db.users.map((u) => {
      const uLeads = leads.filter((l) => l.assignedEmployee === u._id);
      const uWonLeads = uLeads.filter((l) => l.leadStatus === 'Won').length;
      const uDeals = deals.filter((d) => d.owner === u._id);
      const uOpenDeals = uDeals.filter((d) => !['Closed Won', 'Closed Lost'].includes(d.stage));
      const uWonDeals = uDeals.filter((d) => d.stage === 'Closed Won');
      const uQuotes = acceptedQuotes.filter((q) => q.createdBy === u._id);
      return {
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role.displayName,
        team: u.team.name,
        assignedLeads: uLeads.length,
        wonLeads: uWonLeads,
        openDeals: uOpenDeals.length,
        wonDeals: uWonDeals.length,
        closedWonRevenue: uWonDeals.reduce((s, d) => s + (d.amount || 0), 0),
        weightedPipeline: uOpenDeals.reduce((s, d) => s + (d.weightedAmount || 0), 0),
        acceptedQuotes: uQuotes.length,
        acceptedQuotesValue: uQuotes.reduce((s, q) => s + (q.grandTotal || 0), 0),
        winRate: uLeads.length ? Number(((uWonLeads / uLeads.length) * 100).toFixed(1)) : 0,
      };
    });

    return ok(config, { leadVelocity, revenueForecast, teamLeaderboard });
  }

  throw buildAxiosError(config, 404, `Mock endpoint not implemented: ${method} ${path}`);
};
