export const DEMO_TODAY = '2026-12-15';
export const PEOPLE = ['Maya', 'Nico', 'Rae', 'Dimas', 'Alya', 'Nadia'];
export const REVIEWERS = ['Studio lead', 'Project manager'];
export const recipientLabel = name => ({ 'Studio lead': 'Studio lead · Founder', Maya: 'Maya · Design director', Dimas: 'Dimas · Site lead' }[name] || name);
const personTeam = { Maya: 'design', Nico: 'design', Rae: 'design', Dimas: 'project', Alya: 'production', Nadia: 'design' };
export const DIVISIONS = {
  design: { name: 'Design', tone: 'purple', color: '#785f89' },
  project: { name: 'Project', tone: 'blue', color: '#4c73a3' },
  production: { name: 'Production', tone: 'amber', color: '#9d6e4a' },
};
const DAY = 86400000;
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && Number.isFinite(Date.parse(value));
export const dateKey = date => date.toISOString().slice(0, 10);
export const daysBetween = (a, b) => validDate(a) && validDate(b) ? Math.round((Date.parse(b) - Date.parse(a)) / DAY) : Number.NaN;
export const addDays = (iso, n) => validDate(iso) && Number.isFinite(Number(n)) ? dateKey(new Date(Date.parse(iso) + Number(n) * DAY)) : '';
export const weekStart = iso => addDays(iso, -((new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7));
export const monthStart = iso => `${iso.slice(0, 7)}-01`;
export function shiftMonth(iso, step) {
  const date = new Date(`${monthStart(iso)}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + step);
  return dateKey(date);
}
export function fmtDate(iso, options = {}) {
  if (!validDate(iso)) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', ...(options?.year ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(iso));
}
export function dateParts(iso, opts) {
  return validDate(iso) ? new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(new Date(iso)) : '—';
}
export const currency = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(n) || 0);
export const uid = (prefix = 'item') => `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

export function designMilestones(contract) {
  const days = daysBetween(contract.start, contract.end);
  if (!(days >= 0)) return [];
  return [
    ['Kick-off & brief', 0, .08, 'Maya'], ['Concept directions', .16, .30, 'Nico'],
    ['Design development', .38, .56, 'Rae'], ['Client review', .64, .76, 'Maya'], ['Final artwork & handoff', .88, 1, 'Dimas'],
  ].map(([title, from, to, owner]) => ({ title, milestoneKey: title, contractId: contract.id, owner,
    start: addDays(contract.start, Math.round(days * from)), due: addDays(contract.start, Math.round(days * to)) }));
}

export function vendorConflicts(vendors, projectId) {
  const rows = (vendors ?? []).filter(x => x.projectId === projectId && x.status !== 'done' && validDate(x.start) && validDate(x.end));
  const result = [];
  const key = x => x?.trim().toLowerCase() || '';
  rows.forEach((a, i) => rows.slice(i + 1).forEach(b => {
    if (key(a.location) && key(a.location) === key(b.location) && a.start <= b.end && b.start <= a.end) {
      result.push({ a, b, date: a.start > b.start ? a.start : b.start, location: a.location });
    }
  }));
  return result;
}

export const statusLabels = { todo: 'To do', 'in-progress': 'In progress', done: 'Done', draft: 'Draft', active: 'Active', complete: 'Complete', pending: 'Pending', paid: 'Paid', scheduled: 'Scheduled', published: 'Published', open: 'Open', answered: 'Answered', planned: 'Planned', confirmed: 'Confirmed', delivered: 'Delivered' };

export function paymentDue(state, invoice) {
  const stage = invoice.milestoneId && state.tasks.find(t => t.id === invoice.milestoneId && t.projectId === invoice.projectId && t.milestoneKey);
  return stage?.due || invoice.due;
}

export function paymentWaitsForDelivery(state, invoice) {
  const delivery = invoice.deliveryId && state.deliveries?.find(d => d.id === invoice.deliveryId && d.projectId === invoice.projectId);
  return Boolean(delivery && !['confirmed', 'delivered'].includes(delivery.status));
}

export function calendarEvents(state, projectId = '') {
  const events = [];
  const add = (r, date, kind, division, { key = kind, title = r.title, description = r.note || '', status = r.status, tab, end } = {}) => {
    if (!validDate(date) || (projectId && projectId !== r.projectId)) return;
    events.push({ id: `${key}-${r.id}`, itemId: r.id, projectId: r.projectId, date, end: end && validDate(end) ? end : date, title, description, division, kind, status, tab, owner: r.owner || r.vendor });
  };
  for (const r of state.tasks) {
    const stage = r.division === 'design' && (r.milestoneKey || r.contractId);
    add(r, stage && r.start ? r.start : r.due, 'task', r.division, { tab: 'tasks', end: stage ? r.due : undefined });
  }
  for (const r of state.meetings) add(r, r.date, 'meeting', 'design', { description: r.notes, tab: 'meetings' });
  for (const r of state.invoices) add(r, paymentDue(state, r), 'invoice', r.division, { tab: r.division === 'design' ? 'invoices' : 'payments', description: paymentWaitsForDelivery(state, r) ? 'Waiting for delivery confirmation.' : r.note });
  for (const r of state.vendors) add(r, r.start, 'vendor', 'project', { description: `${r.vendor} · ${r.location}`, end: r.end, tab: 'vendors' });
  for (const r of state.deliveries ?? []) add(r, r.due, 'delivery', 'project', { title: `Delivery: ${r.title}`, description: [r.vendor, r.note].filter(Boolean).join(' · '), tab: 'vendors' });
  for (const r of state.reports) add(r, r.date, 'report', 'project', { description: r.summary, tab: 'reports', title: r.status === 'draft' ? `Draft: ${r.title}` : r.title });
  for (const r of state.requests) add(r, r.due, 'request', r.to, { title: `${r.type}: ${r.title}`, description: r.detail, tab: 'requests' });
  for (const r of state.boq) {
    add(r, r.start, 'boq', 'production', { key: 'build', title: `Start: ${r.title}`, end: r.end, tab: 'boq' });
  }
  for (const [division, rows] of [['design', state.designContracts], ['project', state.projectContracts]]) {
    for (const r of rows) {
      if (r.status === 'draft') continue;
      add(r, r.start, 'contract', division, { key: 'contract-start', title: `${r.title} starts`, tab: 'contracts' });
      add(r, r.end, 'contract', division, { key: 'contract-end', title: `${r.title} due`, tab: 'contracts' });
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

export const eventsOn = (events, iso) => events.filter(e => e.date <= iso && iso <= e.end).sort((a, b) =>
  Number(b.date === b.end) - Number(a.date === a.end) || Number(b.date === iso || b.end === iso) - Number(a.date === iso || a.end === iso) || a.title.localeCompare(b.title));

// A booking gets one bar across its dates, with overlapping bookings on different rows.
export function layoutWeekRanges(events, first) {
  const last = addDays(first, 6);
  const ends = [];
  return events.filter(e => e.date < e.end && e.date <= last && e.end >= first)
    .sort((a, b) => a.date.localeCompare(b.date) || b.end.localeCompare(a.end) || a.title.localeCompare(b.title))
    .map(event => {
      const from = Math.max(0, daysBetween(first, event.date));
      const through = Math.min(6, daysBetween(first, event.end));
      let lane = ends.findIndex(end => end < from);
      if (lane < 0) lane = ends.length;
      ends[lane] = through;
      return { event, column: from + 1, width: through - from + 1, row: lane + 1 };
    });
}

export function getAlerts(state, projectId = '', today = DEMO_TODAY) {
  const alerts = [];
  const allowed = r => !projectId || projectId === r.projectId;
  const p = state.preferences ?? {};
  const notify = (r, fields) => alerts.push({ projectId: r.projectId, ...fields });
  const dueAlert = (r, date, division, kind, tab, noun) => {
    const days = daysBetween(today, date);
    const window = Number(r.reminderDays ?? p.remindBefore ?? 3);
    if (!allowed(r) || !Number.isFinite(days) || days > (Number.isFinite(window) ? window : 3)) return;
    const tag = days < 0 ? 'Overdue' : days === 0 ? 'Due today' : 'Due soon';
    notify(r, { id: `${kind}-due-${r.id}-${date}${days < 0 ? '-overdue' : ''}`, kind, itemId: r.id, division, tab, date, tone: days < 0 ? 'red' : 'amber', label: tag, escalated: days < 0, title: r.title, recipient: r.recipient || r.owner, body: `${noun} ${days < 0 ? `was due ${fmtDate(date)}` : `is due ${fmtDate(date)}`}${r.owner ? ` · ${r.owner}` : ''}.`, urgent: days < 0 ? 0 : days === 0 ? 1 : 2 });
  };
  for (const t of state.tasks) if (t.status !== 'done') dueAlert(t, t.due, t.division, 'task', 'tasks', t.milestoneKey || t.contractId ? 'Milestone' : 'Task');
  if (p.invoices !== false) for (const i of state.invoices) if (i.status === 'pending' && !paymentWaitsForDelivery(state, i)) dueAlert(i, paymentDue(state, i), i.division, 'invoice', i.division === 'design' ? 'invoices' : 'payments', 'Payment');
  for (const d of state.deliveries ?? []) if (d.status === 'pending') dueAlert({ ...d, title: `Confirm delivery: ${d.title}`, owner: d.owner || d.vendor, recipient: d.owner }, d.due, 'project', 'delivery', 'vendors', 'Unconfirmed delivery');
  for (const [division, contracts] of [['design', state.designContracts], ['project', state.projectContracts]]) {
    for (const c of contracts) if (c.status === 'active') dueAlert(c, c.end, division, 'contract', 'contracts', 'Contract end');
  }
  for (const r of state.requests) if (allowed(r) && r.status === 'open' && r.due) {
    dueAlert({ ...r, title: `${r.type}: ${r.title}`, owner: r.assignee }, r.due, r.to, 'request', 'requests', 'Response');
  }
  for (const r of state.reports) if (allowed(r) && r.status === 'published' && r.reviewStatus === 'pending') {
    notify(r, { id: `approval-${r.id}`, title: r.title, body: 'The site team submitted this report for review.', date: r.submittedAt || r.date, kind: 'report', itemId: r.id, tab: 'reports', division: 'project', label: 'Approval needed', tone: 'blue', recipients: REVIEWERS, urgent: 1 });
  }
  for (const b of state.boq) if (allowed(b) && b.status !== 'done') {
    if (b.problem) notify(b, { id: `issue-${b.id}-${b.problem}`, title: b.title, body: b.problem, date: b.end, kind: 'boq', itemId: b.id, tab: 'boq', division: 'production', recipient: b.owner, label: 'Issue flagged', tone: 'red', urgent: 1 });
    else dueAlert(b, b.end, 'production', 'boq', 'boq', 'Build finish');
  }
  for (const project of state.projects.filter(allowedProject => !projectId || allowedProject.id === projectId)) {
    for (const { a, b, location, date } of vendorConflicts(state.vendors, project.id)) {
      notify(a, { id: `conflict-${a.id}-${b.id}-${date}`, title: `${location} booking conflict`, body: `${a.vendor} and ${b.vendor} overlap from ${fmtDate(date)}.`, date, kind: 'vendor', itemId: b.id, tab: 'vendors', division: 'project', label: 'Schedule conflict', tone: 'amber', urgent: 1 });
    }
  }
  return alerts.sort((a, b) => a.urgent - b.urgent || (a.date || '').localeCompare(b.date || '') || a.title.localeCompare(b.title));
}

export function makeUpdate(state, recipe, notice, projectId) {
  const draft = structuredClone(state);
  recipe(draft);
  if (notice) {
    const normalized = typeof notice === 'string' ? { title: notice } : notice;
    const key = String(normalized.division ?? '').toLowerCase();
    const division = Object.hasOwn(DIVISIONS, key) ? key : 'project';
    const item = normalized.kind === 'task' ? draft.tasks.find(t => t.id === normalized.itemId)
      : normalized.kind === 'request' ? draft.requests.find(r => r.id === normalized.itemId) : null;
    const recipient = normalized.recipient || (normalized.kind === 'task' ? item?.owner : item?.status === 'open' ? item.assignee : item?.requestedBy);
    draft.activity = [{ id: uid('update'), label: 'Team update', tone: 'blue', body: '', date: DEMO_TODAY, actor: state.viewer, projectId, ...normalized, recipient, division }, ...draft.activity].slice(0, 45);
  }
  return draft;
}

// These are filtered views of the same local records, not real accounts or access controls.
export function getNotifications(state, inbox = state.viewer, today = DEMO_TODAY) {
  const matches = (notice, reminder) => {
    if (notice.recipients) return notice.recipients.includes(inbox);
    if (notice.recipient?.toLowerCase() === inbox.toLowerCase()) return true;
    if (inbox === REVIEWERS[0]) return reminder || state.preferences.updates !== false;
    if (inbox === REVIEWERS[1]) return notice.division === 'project' || notice.escalated || (reminder && notice.kind === 'boq');
    if (Object.hasOwn(DIVISIONS, inbox)) return notice.division === inbox;
    const knownRecipient = [...PEOPLE, ...REVIEWERS].some(name => name.toLowerCase() === notice.recipient?.toLowerCase());
    return !knownRecipient && personTeam[inbox] === notice.division;
  };
  return [...getAlerts(state, '', today).filter(n => matches(n, true)), ...state.activity.filter(n => matches(n, false))];
}

export const seenInInbox = (state, inbox) => state.seenByInbox?.[inbox] ?? (inbox === REVIEWERS[0] ? state.seen : []) ?? [];

export function buildIcs(events) {
  const clean = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Studio Desk//Demo Calendar//EN', 'CALSCALE:GREGORIAN'];
  for (const e of events) lines.push('BEGIN:VEVENT', `UID:${clean(e.id)}@studio-desk.demo`, 'DTSTAMP:20261215T090000Z', `DTSTART;VALUE=DATE:${e.date.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${addDays(e.end, 1).replaceAll('-', '')}`, `SUMMARY:${clean(e.title)}`, `DESCRIPTION:${clean(e.description)}`, 'END:VEVENT');
  return [...lines, 'END:VCALENDAR', ''].join('\r\n');
}
