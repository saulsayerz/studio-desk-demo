import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, ArrowUpRight, Bell, Check, ClipboardList, FileText, PanelLeft, Plus, Search, Sparkles, X } from 'lucide-react';
import './desk.css';
import Calendar from './Calendar.jsx';
import Checklist from './Checklist.jsx';
import Overview from './Overview.jsx';
import WorkspacePages from './Sidebar.jsx';
import StudioHome from './StudioHome.jsx';
import TeamRequests from './TeamRequests.jsx';
import Design from './features/Design.jsx';
import Project from './features/Project.jsx';
import Production from './features/Production.jsx';
import { Avatar, Badge, Button, Field, FolioHead, Modal, Panel, SectionHead, cx } from './ui.jsx';
import { initialState } from './data.js';
import { applyWorkspaceUpdate, homeFor, isDemoPersona, routeFor, routeHref, STUDIO_LEAD, TEAM_MEMBERS, teamFor, teamSection, visibleRecord, visibleWorkspace, workroomRoute } from './access.js';
import { DEMO_TODAY, DIVISIONS, calendarEvents, fmtDate, getAlerts, notificationRecipients, recipientLabel, statusLabels, uid } from './model.js';

const STORAGE = 'studio-desk-demo-v1';
const routes = {
  home: { label: 'Workspaces', title: 'Workspaces' },
  overview: { label: 'Studio overview', title: 'Studio overview' },
  calendar: { label: 'Calendar', title: 'Studio calendar' },
  design: { label: 'Design', title: 'Design studio' },
  project: { label: 'Project', title: 'Project delivery' },
  production: { label: 'Production', title: 'Production workshop' },
  assistant: { label: 'AI assistant', title: 'Studio assistant' },
  checklist: { label: 'Demo checklist', title: 'Demo checklist' },
};
const kindLabels = { task: 'Task', meeting: 'Meeting minutes', invoice: 'Payment', vendor: 'Vendor schedule', delivery: 'Delivery', contract: 'Contract date', report: 'Weekly report', request: 'Team request', boq: 'Production line' };

function load() {
  const seed = initialState();
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE) || 'null');
    if (stored?.version !== seed.version) return seed;
    for (const key of Object.keys(seed)) if (Array.isArray(seed[key]) && !Array.isArray(stored[key])) stored[key] = seed[key];
    return { ...seed, ...stored, viewer: isDemoPersona(stored.viewer) ? stored.viewer : TEAM_MEMBERS.design[0], projects: stored.projects.map(p => ({ ...p, type: p.type || seed.projects.find(x => x.id === p.id)?.type })), preferences: { ...seed.preferences, ...stored.preferences } };
  } catch { return seed; }
}

function readRoute() {
  const [name, query] = location.hash.slice(1).split('?');
  const focus = Object.fromEntries(new URLSearchParams(query || ''));
  if (focus.date && (!/^\d{4}-\d{2}-\d{2}$/.test(focus.date) || !Number.isFinite(Date.parse(focus.date)))) delete focus.date;
  return { name: name || 'home', focus };
}

function NewTask({ project, onSave, onClose, division, team, viewer, remindBefore }) {
  const [assignment, setAssignment] = useState(team || (Object.hasOwn(DIVISIONS, division) ? division : 'design'));
  const [start, setStart] = useState(DEMO_TODAY);
  const owners = TEAM_MEMBERS[assignment];
  return <Modal title="New task" description={`Add work to ${project.name}. Its due date will appear on the ${team ? 'team' : 'studio'} calendar.`} onClose={onClose}>
    <form className="form-grid" onSubmit={e => {
      e.preventDefault(); const fd = new FormData(e.currentTarget);
      const title = fd.get('title').trim();
      if (!title) { e.currentTarget.elements.title.setCustomValidity('Enter a task title.'); e.currentTarget.elements.title.reportValidity(); return; }
      const reminder = fd.get('reminder');
      if (!owners.includes(fd.get('owner'))) return;
      onSave({ id: uid('task'), projectId: project.id, title, division: assignment, owner: fd.get('owner'), start: fd.get('start'), due: fd.get('due'), note: fd.get('note').trim(), status: 'todo', ...(reminder !== '' && { reminderDays: Number(reminder) }) });
    }}>
      <Field label="Task" required className="span-two"><input name="title" autoFocus required placeholder="e.g. Confirm the finish sample" maxLength={100} onInput={e => e.currentTarget.setCustomValidity('')}/></Field>
      <Field label="Team" required><select name="division" value={assignment} disabled={Boolean(team)} onChange={e => setAssignment(e.target.value)}>{(team ? [team] : Object.keys(DIVISIONS)).map(id => <option key={id} value={id}>{DIVISIONS[id].name}</option>)}</select></Field>
      <Field label="Owner" required><select key={assignment} name="owner" defaultValue={owners.includes(viewer) ? viewer : owners[0]}>{owners.map(n => <option key={n}>{n}</option>)}</select></Field>
      <Field label="Start date" required><input type="date" name="start" required value={start} onChange={e => setStart(e.target.value)}/></Field>
      <Field label="Due date" required><input type="date" name="due" min={start} defaultValue={DEMO_TODAY} required/></Field>
      <Field label="Remind before (days)" hint={`Blank uses the ${remindBefore}-day default.`}><input type="number" name="reminder" min="0" max="90" placeholder={String(remindBefore)}/></Field>
      <Field label="Follow-up or context" className="span-two"><textarea name="note" rows={3} placeholder="What needs to happen next?" maxLength={500}/></Field>
      <div className="form-actions span-two"><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" icon={Plus}>Create task</Button></div>
    </form>
  </Modal>;
}

function Popup({ notice, onDismiss }) {
  return <div className="toast-slot" role="status" aria-atomic="true">{notice && <div className={cx('toast', notice.simulated && 'toast-notification', notice.simulated && `toast-${notice.tone || 'blue'}`)}>
    <span className="toast-icon" aria-hidden="true">{notice.simulated ? <Bell size={17}/> : <Check size={17}/>}</span>
    <div className="toast-copy">
      {notice.simulated && <p className="toast-label">Simulated notification{notice.label && ` · ${notice.label}`}</p>}
      <strong>{notice.title}</strong>
      {notice.body && <p>{notice.body}</p>}
      {notice.audience?.length > 0 && <p className="toast-recipient">Would notify: {notice.audience.join(', ')}</p>}
    </div>
    <Button variant="ghost" size="icon" icon={X} aria-label={notice.simulated ? 'Dismiss notification' : 'Dismiss message'} onClick={onDismiss}/>
  </div>}</div>;
}

const simulatedPopup = notice => ({ ...notice, simulated: true, audience: notificationRecipients(notice) });

function SearchDialog({ state, onClose, onOpen }) {
  const [query, setQuery] = useState('');
  const records = useMemo(() => {
    const unique = new Map();
    for (const e of calendarEvents(state)) unique.set(`${e.kind}:${e.itemId}`, e);
    for (const r of state.requests) unique.set(`request:${r.id}`, { ...r, kind: 'request', itemId: r.id, division: r.to, title: `${r.number} · ${r.title}`, tab: 'requests', description: r.detail });
    return [...unique.values()];
  }, [state]);
  const matches = query.trim() ? records.filter(r => `${r.title} ${r.description ?? ''} ${r.owner ?? ''} ${state.projects.find(p => p.id === r.projectId)?.name ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 10) : [];
  return <Modal title="Find a record" onClose={onClose}>
    <label className="search-field"><Search size={18}/><input placeholder="Search tasks, contracts, deliveries…" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search records" autoFocus/></label>
    {matches.length ? <div className="search-results">{matches.map(r => <button type="button" className="search-result" key={`${r.kind}:${r.itemId}`} onClick={() => onOpen(r)}><span><strong>{r.title}</strong><small>{kindLabels[r.kind]} · {state.projects.find(p => p.id === r.projectId)?.name}</small></span><ArrowUpRight size={16}/></button>)}</div> : <p className="search-hint">{query.trim() ? 'No matches. Try a project or item title.' : 'Try “review”, “Laras” or “RFI”.'}</p>}
  </Modal>;
}

function RecordDialog({ record, state, onClose, onGo, onComplete }) {
  const task = record.kind === 'task' && state.tasks.find(t => t.id === record.itemId);
  const req = record.kind === 'request' && state.requests.find(r => r.id === record.itemId);
  const targetProject = state.projects.find(p => p.id === record.projectId);
  const status = task?.status || req?.status || record.status;
  const overdue = task && task.status !== 'done' && task.due < DEMO_TODAY;
  const owner = task?.owner || req?.assignee || record.owner || record.recipient;
  const from = task?.due || req?.due || record.date;
  const hasRange = record.end > record.date && !task && !req;
  return <Modal title={task?.title || req?.title || record.title} description={`${kindLabels[record.kind] || record.label || 'Studio update'}${targetProject ? ` · ${targetProject.name}` : ''}`} onClose={onClose}>
    <div className="record-meta">
      {req ? <Badge tone="blue">{DIVISIONS[req.from]?.name} → {DIVISIONS[req.to]?.name}</Badge> : DIVISIONS[record.division] && <Badge tone={DIVISIONS[record.division].tone}>{DIVISIONS[record.division].name}</Badge>}
      {statusLabels[status] && <Badge tone={overdue ? 'red' : status === 'done' || status === 'paid' ? 'blue' : 'neutral'}>{statusLabels[status]}</Badge>}
      {record.label && <Badge tone={record.tone}>{record.label}</Badge>}
    </div>
    <dl className="record-dates"><div><dt>{task || req || record.kind === 'invoice' || record.kind === 'delivery' ? 'Due date' : hasRange ? 'Date range' : 'Date'}</dt><dd>{fmtDate(from, { year: true })}{hasRange && ` – ${fmtDate(record.end, { year: true })}`}</dd></div>{owner && <div><dt>{req ? 'Recipient' : 'Owner'}</dt><dd><Avatar name={owner} size="sm"/>{owner}</dd></div>}</dl>
    {(task?.note || req?.detail || record.description || record.body) && <p className="record-description">{task?.note || req?.detail || record.description || record.body}</p>}
    {req?.reply && <p className="record-description"><strong>{req.decision === 'confirmed' ? 'Confirmed: ' : req.decision === 'revision' ? 'Changes requested: ' : 'Reply: '}</strong>{req.reply}</p>}
    <div className="form-actions">{(record.division || req) && <Button icon={ArrowRight} onClick={() => onGo(record)}>{req ? 'Open request thread' : 'Open workspace'}</Button>}{task && task.status !== 'done' && <Button variant="primary" icon={Check} onClick={() => onComplete(task)}>Mark done</Button>}</div>
  </Modal>;
}

const assistants = [
  { id: 'risks', title: 'What needs attention?', hint: 'Summarize deadlines, conflicts and issues' },
  { id: 'report', title: 'Draft a weekly update', hint: 'Use tasks, requests and delivery records' },
  { id: 'contract', title: 'Which contract dates matter?', hint: 'Pull dates from stored contract fields' },
  { id: 'requests', title: 'Summarize requests and replies', hint: 'See what’s waiting and what teams decided' },
];

function Assistant({ state, project, go, focus }) {
  const [turn, setTurn] = useState(() => assistants.some(a => a.id === focus.preview) ? focus.preview : '');
  const [draft, setDraft] = useState('');
  const alerts = getAlerts(state, project.id);
  const tasks = state.tasks.filter(t => t.projectId === project.id);
  const contracts = [...state.designContracts, ...state.projectContracts].filter(c => c.projectId === project.id);
  const threads = state.requests.filter(r => r.projectId === project.id);
  const requests = threads.filter(r => r.status === 'open');
  const deliveries = state.deliveries.filter(d => d.projectId === project.id && d.status === 'pending');
  function submit(e) {
    e.preventDefault(); const q = draft.trim().toLowerCase(); if (!q) return;
    setTurn(/rfi|rfc|request|repl|thread/.test(q) ? 'requests' : /contract|agreement|start/.test(q) ? 'contract' : /report|summary|draft|week/.test(q) ? 'report' : 'risks');
  }
  return <div className="assistant-layout">
    <Panel className="assistant-panel"><div className="assistant-title"><span className="assistant-icon"><Sparkles size={23}/></span><div><Badge tone="purple">Phase 3 preview</Badge><h2>Ask about {project.name}</h2><p className="muted">Scripted examples use the sample workspace records. No AI service is connected.</p></div></div>
      <div className="assistant-choices">{assistants.map(p => <button type="button" key={p.id} onClick={() => { setDraft(p.title); setTurn(p.id); }} aria-pressed={turn === p.id}><strong>{p.title}</strong><span>{p.hint}</span><ArrowUpRight size={15}/></button>)}</div>
      {turn && <div className="assistant-response" aria-live="polite"><p className="overline"><Sparkles size={14}/> Sample response</p>
        {turn === 'risks' && <><h3>{alerts.length ? `${alerts.length} items need attention` : 'No items need attention'}</h3><ul>{alerts.slice(0, 5).map(a => <li key={a.id}><strong>{a.title}</strong> — {a.body}</li>)}</ul></>}
        {turn === 'report' && <><h3>{project.name} · Weekly draft</h3><p>{tasks.filter(t => t.status === 'done').length} of {tasks.length} tasks complete. {requests.length} requests await a reply and {deliveries.length} deliveries await confirmation.</p>{alerts.length > 0 && <p>Next follow-up: {alerts[0].title}. {alerts[0].body}</p>}<Button size="sm" variant="secondary" onClick={() => go('project', { tab: 'reports' })}>Open weekly reports</Button></>}
        {turn === 'contract' && <><h3>Key dates for {project.name}</h3>{contracts.length ? <ul>{contracts.map(c => <li key={c.id}><strong>{c.title}</strong> — {fmtDate(c.start)} to {fmtDate(c.end, { year: true })}.</li>)}</ul> : <p>No contract dates saved yet.</p>}</>}
        {turn === 'requests' && <><h3>Request digest</h3><p>{requests.length} waiting for a reply · {threads.length - requests.length} answered</p>{threads.length > 0 && <ul>{[...threads].sort((a,b) => b.date.localeCompare(a.date)).slice(0, 4).map(r => <li key={r.id}>
          <button type="button" className="text-button" onClick={() => go(r.to, { tab: 'requests', id: r.id, kind: 'request' })}>{r.number} · {r.title}</button> — {r.status === 'open' ? `Waiting on ${r.assignee || DIVISIONS[r.to]?.name}` : `${r.decision === 'confirmed' ? 'Confirmed' : r.decision === 'revision' ? 'Changes requested' : 'Answered'}: ${r.reply?.slice(0, 160) || 'See thread'}`}
        </li>)}</ul>}</>}
      </div>}
      <form className="assistant-form" onSubmit={submit}><input aria-label="Ask a sample question" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Try: What is due this week?" maxLength={160}/><Button type="submit" variant="primary" icon={ArrowRight} disabled={!draft.trim()}>Preview</Button></form>
    </Panel>
    <Panel className="phase-panel"><SectionHead title="What’s planned" eyebrow="Phase 3"/><ul className="phase-items"><li><FileText size={18}/><span><strong>Read contracts</strong><small>Extract key dates and terms for a person to verify.</small></span></li><li><ClipboardList size={18}/><span><strong>Draft reports</strong><small>Summarize updates, blockers and next steps from shared records.</small></span></li><li><Check size={18}/><span><strong>Review before changes</strong><small>No calendar changes, payments or messages are sent automatically by this preview.</small></span></li></ul></Panel>
  </div>;
}

function Settings({ state, onClose, onPersona, onUpdate, onReset }) {
  const [confirm, setConfirm] = useState(false);
  return <Modal title="Demo settings" description="Changes stay in this browser. Do not enter live client records." onClose={onClose}>
    <div className="settings-stack">
      <Field label="Acting as" hint="Switch what you can see in this browser demo. This is not a real sign-in or permission system."><select value={state.viewer} onChange={e => onPersona(e.target.value)}>
        <optgroup label="Studio-wide"><option value={STUDIO_LEAD}>{recipientLabel(STUDIO_LEAD)}</option></optgroup>
        {Object.entries(TEAM_MEMBERS).map(([id, names]) => <optgroup key={id} label={`${DIVISIONS[id].name} team`}>{names.map(n => <option key={n} value={n}>{recipientLabel(n)}</option>)}</optgroup>)}
      </select></Field>
      {state.viewer === STUDIO_LEAD && <>
        <Field label="Default reminder window" hint="The demo uses 15 December 2026 as today. A record can override this window."><select value={state.preferences.remindBefore} onChange={e => { const v = Number(e.target.value); onUpdate(s => { s.preferences.remindBefore = v; }); }}>{[0, 1, 2, 3, 5, 7].map(n => <option key={n} value={n}>{n === 0 ? 'On the due date' : `${n} ${n === 1 ? 'day' : 'days'} before`}</option>)}</select></Field>
        <label className="checkbox-label"><input type="checkbox" checked={state.preferences.invoices} onChange={e => { const v = e.target.checked; onUpdate(s => { s.preferences.invoices = v; }); }}/> Show payment and invoice reminders</label>
        <div className="reset-settings"><p className="muted small">{confirm ? 'Reset your changes in this browser and restore the sample records?' : 'Restore the original example for another walkthrough.'}</p><Button variant={confirm ? 'danger' : 'secondary'} onClick={() => confirm ? onReset() : setConfirm(true)}>{confirm ? 'Confirm reset' : 'Reset demo data'}</Button></div>
      </>}
    </div>
  </Modal>;
}

function App() {
  const [state, setState] = useState(load), [requestedRoute, setRequestedRoute] = useState(readRoute);
  const [dialog, setDialog] = useState(null), [toast, setToast] = useState(null);
  const [record, setRecord] = useState(null);
  const timer = useRef();
  const pagesButton = useRef();
  const fromPages = useRef(false);
  const team = teamFor(state.viewer);
  const view = useMemo(() => visibleWorkspace(state), [state]);
  const route = useMemo(() => routeFor(state.viewer, requestedRoute), [state.viewer, requestedRoute]);
  const href = routeHref(route.name, route.focus);
  const lastHref = useRef(href);
  const atHome = route.name === 'home';
  const latest = state.activity[0];
  const lastPopup = useRef(latest?.id);
  const project = view.projects.find(x => x.id === view.selectedProject) ?? view.projects[0];
  const current = routes[route.name];
  const division = DIVISIONS[route.name];
  const section = teamSection(route.name, route.focus.tab);
  const subpage = section?.[0] !== teamSection(route.name)?.[0] ? section[1] : '';
  const pageTitle = route.name === 'calendar' && team ? `${DIVISIONS[team].name} calendar` : current.title;
  const home = workroomRoute(homeFor(view.viewer));
  const atTeamHome = team && route.name === team && section?.[0] === (home.focus.tab || 'overview') && !route.focus.id;
  const reader = Boolean(division && route.focus.id && (route.focus.tab === 'requests'
    || route.name === 'project' && ['vendors', 'contracts', 'reports', 'payments'].includes(route.focus.tab)
    || route.name === 'design' && ['contracts', 'tasks', 'invoices', 'meetings'].includes(route.focus.tab)));
  const back = reader ? { name: route.name, focus: { tab: route.focus.tab } } : home;
  const backLabel = reader ? `Back to ${route.focus.tab === 'requests' ? 'requests' : section[1].toLowerCase()}` : team ? `${DIVISIONS[team].name} home` : 'Workspaces';
  const showPopup = useCallback(notice => {
    clearTimeout(timer.current);
    setToast(notice);
    timer.current = setTimeout(() => setToast(null), notice.simulated ? 8000 : 4800);
  }, []);
  useEffect(() => {
    if (latest?.id === lastPopup.current) return;
    lastPopup.current = latest?.id;
    // Show only actions just taken in this session, not old activity on refresh or reset.
    if (latest?.id?.startsWith('update-') && latest.actor === view.viewer && visibleRecord(view, latest)) showPopup(simulatedPopup(latest));
  }, [latest, view, showPopup]);
  useEffect(() => { try { localStorage.setItem(STORAGE, JSON.stringify(state)); } catch { /* demo continues in memory */ } }, [state]);
  useEffect(() => {
    const f = () => {
      setRequestedRoute(readRoute());
      setDialog(null);
      setRecord(null);
      fromPages.current = false;
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    if (route === requestedRoute) return;
    window.history.replaceState(window.history.state, '', routeHref(route.name, route.focus));
    setRequestedRoute(route);
  }, [route, requestedRoute]);
  useEffect(() => {
    if (!route.focus.id || reader) window.scrollTo({ top: 0 });
    document.title = `${subpage ? `${subpage} · ` : ''}${pageTitle} · Studio Desk`;
    if (atHome) { clearTimeout(timer.current); setToast(null); }
    if (lastHref.current === href) return;
    lastHref.current = href;
    const frame = requestAnimationFrame(() => {
      if (!document.querySelector('dialog[open]')) document.getElementById('main-content')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [atHome, href, reader, route.focus.id, pageTitle, subpage, project.id]);
  useEffect(() => {
    const f = e => {
      if (!atHome && e.key === 'k' && (e.metaKey || e.ctrlKey) && !document.querySelector('dialog[open]')) { e.preventDefault(); setDialog('search'); }
    };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [atHome]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function go(name, focus = {}) {
    const next = routeFor(state.viewer, { name, focus });
    setDialog(null);
    setRecord(null);
    fromPages.current = false;
    const hash = routeHref(next.name, next.focus);
    if (location.hash !== hash) location.hash = hash;
    setRequestedRoute(next);
  }
  function selectProject(id, name) {
    if (!state.projects.some(p => p.id === id)) return;
    setState(s => ({ ...s, selectedProject: id }));
    if (dialog === 'pages') closeDialog();
    go(name || route.name, !name && route.focus.tab ? { tab: route.focus.tab } : {});
  }
  function notify(title) { if (title) showPopup({ title }); }
  function dismissPopup() { clearTimeout(timer.current); setToast(null); }
  function closeDialog() {
    const restore = dialog === 'pages' || fromPages.current;
    fromPages.current = false;
    setDialog(null); setRecord(null);
    if (restore) requestAnimationFrame(() => pagesButton.current?.focus({ preventScroll: true }));
  }
  function drawerNavigate(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (e.currentTarget.hash === location.hash) closeDialog();
    else { setDialog(null); fromPages.current = false; }
  }
  function drawerTool(tool) { fromPages.current = true; setDialog(tool); }
  function openSettings() { setDialog('settings'); }
  function switchPersona(viewer) {
    if (!isDemoPersona(viewer) || viewer === state.viewer) return;
    closeDialog(); dismissPopup();
    const next = routeFor(viewer, route);
    if (next !== route) {
      window.history.replaceState(window.history.state, '', routeHref(next.name, next.focus));
      setRequestedRoute(next);
    }
    setState(s => ({ ...s, viewer }));
  }
  function update(recipe, notice) {
    setState(s => s.viewer === state.viewer ? applyWorkspaceUpdate(s, recipe, notice, project.id) : s);
  }
  function previewNotification() {
    const notice = getAlerts(view, project.id)[0] || { title: 'No reminders due', body: `There’s nothing to follow up on for ${project.name}${team ? ` in ${DIVISIONS[team].name}` : ''}.` };
    showPopup(simulatedPopup(notice));
  }
  function openRecord(r) { if (visibleRecord(view, r)) { setRecord(r); setDialog('record'); } }
  function openSource(r) {
    if (!visibleRecord(view, r)) return;
    if (r.projectId && view.projects.some(p => p.id === r.projectId)) setState(s => ({ ...s, selectedProject: r.projectId }));
    closeDialog();
    const request = r.kind === 'request' && view.requests.find(x => x.id === r.itemId);
    const area = request ? team || request.to : r.kind === 'delivery' ? 'project' : r.division;
    const focus = { ...(r.tab && { tab: r.tab }), ...(r.itemId && { id: r.itemId }), ...(r.kind && { kind: r.kind }) };
    if (r.kind === 'task' && area !== 'design') go('calendar', { date: view.tasks.find(t => t.id === r.itemId)?.due || DEMO_TODAY });
    else if (area) go(area, focus);
    else go(home.name, home.focus);
  }
  function done(t) {
    if (!view.tasks.some(x => x.id === t.id)) return;
    update(s => { const x = s.tasks.find(x => x.id === t.id); if (x) x.status = 'done'; }, { title: 'Task marked done', body: `${state.viewer} completed ${t.title}.`, projectId: t.projectId, division: t.division, kind: 'task', itemId: t.id, tab: 'tasks' });
    closeDialog();
  }

  const props = { state: view, project, update, notify, go, focus: route.focus };
  const featureKey = `${state.viewer}/${project.id}/${href}`;

  return <div className={cx('app-shell', atHome && 'app-shell-home')}>
    <a className="skip-link" href="#main-content" onClick={e => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}>Skip to content</a>
    {!atHome && <header className="room-masthead"><div className="room-masthead-inner">
      {atTeamHome ? <div className="studio-wordmark"><img src={`${import.meta.env.BASE_URL}mark.svg`} alt=""/><span>Studio Desk</span></div>
        : <a className="room-return" href={routeHref(back.name, back.focus)}><ArrowLeft size={17} aria-hidden="true"/><span>{backLabel}</span></a>}
      <Button ref={pagesButton} className="pages-trigger" icon={PanelLeft} aria-haspopup="dialog" aria-expanded={dialog === 'pages'} onClick={() => { dismissPopup(); setDialog('pages'); }}>Pages</Button>
    </div></header>}
    <main className={cx('app-main', !atHome && 'work-surface', route.name === 'calendar' && 'work-surface-wide')} id="main-content" tabIndex={-1} aria-labelledby="page-title" data-view={route.name}>
      {atHome ? <StudioHome project={project} viewer={view.viewer} onSettings={openSettings}/> : <>
        {route.name !== 'checklist' && <p className="room-context">
          {division && <><span>{division.name}</span><i aria-hidden="true"/></>}<span>{project.name}</span>
          {route.name === 'overview' && <><i aria-hidden="true"/><span>Handover {fmtDate(project.due, { year: true })}</span></>}
        </p>}
        {!division && <FolioHead title={pageTitle} action={route.name === 'calendar' && <Button variant="primary" icon={Plus} onClick={() => setDialog('newtask')}>New task</Button>}/>}
        {route.name === 'overview' && <Overview {...props} onOpen={openRecord} onDone={done} onPreviewNotification={previewNotification}/>}
        {route.name === 'calendar' && <Calendar key={featureKey} {...props} team={team} onOpen={openRecord}/>}
        {division && (route.focus.tab === 'requests' ? <TeamRequests key={featureKey} team={route.name} {...props}/>
          : route.name === 'design' ? <Design key={featureKey} {...props}/>
          : route.name === 'project' ? <Project key={featureKey} {...props} selectProject={selectProject}/>
          : <Production key={featureKey} {...props}/>)}
        {route.name === 'assistant' && <Assistant key={featureKey} {...props}/>}
        {route.name === 'checklist' && <Checklist onPreviewNotification={previewNotification} onPersona={openSettings}/>}
      </>}
    </main>
    {dialog === 'pages' && !atHome && <WorkspacePages state={view} project={project} team={team} route={route} onClose={closeDialog} onNavigate={drawerNavigate}
      onProject={selectProject} onTool={drawerTool} onPreview={() => { closeDialog(); previewNotification(); }}/>}
    {dialog === 'newtask' && <NewTask project={project} viewer={view.viewer} division={route.name} team={team} remindBefore={view.preferences.remindBefore} onClose={closeDialog} onSave={task => { update(s => { s.tasks.unshift(task); }, { title: 'Task assigned', body: `${view.viewer} assigned ${task.title} to ${task.owner}.`, division: task.division, kind: 'task', itemId: task.id, tab: 'tasks' }); closeDialog(); }} />}
    {dialog === 'search' && <SearchDialog state={view} onClose={closeDialog} onOpen={openRecord}/>}
    {dialog === 'record' && record && visibleRecord(view, record) && <RecordDialog record={record} state={view} onClose={closeDialog} onGo={openSource} onComplete={done}/>}
    {dialog === 'settings' && <Settings state={view} onClose={closeDialog} onPersona={switchPersona} onUpdate={update} onReset={() => { if (team) return; setState(initialState()); closeDialog(); go('overview'); notify('Sample workspace restored.'); }}/>}
    <Popup notice={toast} onDismiss={dismissPopup}/>
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
