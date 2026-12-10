export const DEMO_TODAY = '2026-12-15';
export const PEOPLE = ['Maya', 'Nico', 'Rae', 'Dimas', 'Alya', 'Nadia'];
export const DIVISIONS = {
  design: { name: 'Design', tone: 'green', color: '#407d60' },
  project: { name: 'Project', tone: 'blue', color: '#5879a3' },
  production: { name: 'Production', tone: 'amber', color: '#ab6b3a' },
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

export function calendarEvents(state, projectId = '') {
  const events = [];
  const add = (r, date, kind, division, { key = kind, title = r.title, description = r.note || '', status = r.status, tab, end } = {}) => {
    if (!validDate(date) || (projectId && projectId !== r.projectId)) return;
    events.push({ id: `${key}-${r.id}`, itemId: r.id, projectId: r.projectId, date, end: end && validDate(end) ? end : date, title, description, division, kind, status, tab, owner: r.owner || r.vendor });
  };
  for (const r of state.tasks) add(r, r.due, 'task', r.division, { tab: 'tasks' });
  for (const r of state.meetings) add(r, r.date, 'meeting', 'design', { description: r.notes, tab: 'meetings' });
  for (const r of state.invoices) add(r, r.due, 'invoice', r.division, { tab: r.division === 'design' ? 'invoices' : 'payments' });
  for (const r of state.vendors) add(r, r.start, 'vendor', 'project', { description: `${r.vendor} · ${r.location}`, end: r.end, tab: 'vendors' });
  for (const r of state.deliveries ?? []) add(r, r.due, 'delivery', 'project', { title: `Delivery: ${r.title}`, description: [r.vendor, r.note].filter(Boolean).join(' · '), tab: 'vendors' });
  for (const r of state.reports) add(r, r.date, 'report', 'project', { description: r.summary, tab: 'reports' });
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

export function getAlerts(state, projectId = '', today = DEMO_TODAY) {
  const alerts = [];
  const allowed = r => !projectId || projectId === r.projectId;
  const p = state.preferences ?? {};
  const notify = (r, fields) => alerts.push({ projectId: r.projectId, ...fields });
  const dueAlert = (r, date, division, kind, tab, noun) => {
    const days = daysBetween(today, date);
    if (!allowed(r) || !Number.isFinite(days) || days > (r.reminderDays ?? p.remindBefore ?? 3)) return;
    const tag = days < 0 ? 'Overdue' : days === 0 ? 'Due today' : 'Due soon';
    notify(r, { id: `${kind}-due-${r.id}-${date}`, kind, itemId: r.id, division, tab, date, tone: days < 0 ? 'red' : 'amber', label: tag, title: r.title, body: `${noun} ${days < 0 ? `was due ${fmtDate(date)}` : `is due ${fmtDate(date)}`}${r.owner ? ` · ${r.owner}` : ''}.`, urgent: days < 0 ? 0 : days === 0 ? 1 : 2 });
  };
  for (const t of state.tasks) if (t.status !== 'done') dueAlert(t, t.due, t.division, 'task', 'tasks', 'Task');
  if (p.invoices !== false) for (const i of state.invoices) if (i.status === 'pending') dueAlert(i, i.due, i.division, 'invoice', i.division === 'design' ? 'invoices' : 'payments', 'Payment');
  for (const d of state.deliveries ?? []) if (d.status === 'pending') dueAlert({ ...d, title: `Confirm delivery: ${d.title}`, owner: d.vendor }, d.due, 'project', 'delivery', 'vendors', 'Unconfirmed delivery');
  for (const [division, contracts] of [['design', state.designContracts], ['project', state.projectContracts]]) {
    for (const c of contracts) if (c.status === 'active') dueAlert(c, c.end, division, 'contract', 'contracts', 'Contract end');
  }
  for (const r of state.requests) if (allowed(r) && r.status === 'open' && r.due) {
    dueAlert({ ...r, title: `${r.type}: ${r.title}` }, r.due, r.to, 'request', 'requests', 'Response');
  }
  for (const b of state.boq) if (allowed(b) && b.problem && b.status !== 'done') {
    notify(b, { id: `issue-${b.id}-${b.problem}`, title: b.title, body: b.problem, date: b.end, kind: 'boq', itemId: b.id, tab: 'boq', division: 'production', label: 'Issue flagged', tone: 'red', urgent: 1 });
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
  if (notice && draft.preferences.updates) {
    const normalized = typeof notice === 'string' ? { title: notice } : notice;
    const key = String(normalized.division ?? '').toLowerCase();
    const division = Object.hasOwn(DIVISIONS, key) ? key : 'project';
    draft.activity = [{ id: uid('update'), label: 'Team update', tone: 'blue', body: '', date: DEMO_TODAY, projectId, ...normalized, division }, ...draft.activity].slice(0, 45);
  }
  return draft;
}

export function buildIcs(events) {
  const clean = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Studio Desk//Demo Calendar//EN', 'CALSCALE:GREGORIAN'];
  for (const e of events) lines.push('BEGIN:VEVENT', `UID:${clean(e.id)}@studio-desk.demo`, 'DTSTAMP:20261215T090000Z', `DTSTART;VALUE=DATE:${e.date.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${addDays(e.end, 1).replaceAll('-', '')}`, `SUMMARY:${clean(e.title)}`, `DESCRIPTION:${clean(e.description)}`, 'END:VEVENT');
  return [...lines, 'END:VCALENDAR', ''].join('\r\n');
}
