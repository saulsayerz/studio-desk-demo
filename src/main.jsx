import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, ChevronRight, ClipboardList, Factory, FileText, FolderOpen, House, ListChecks, Menu, PenTool, Plus, Search, Settings2, Sparkles, X } from 'lucide-react';
import './desk.css';
import Calendar from './Calendar.jsx';
import Checklist from './Checklist.jsx';
import Overview from './Overview.jsx';
import TeamRequests, { TeamRequestLink } from './TeamRequests.jsx';
import Design from './features/Design.jsx';
import Project from './features/Project.jsx';
import Production from './features/Production.jsx';
import { Avatar, Badge, Button, Empty, Field, Modal, Panel, SectionHead, Tabs, cx } from './ui.jsx';
import { initialState } from './data.js';
import { DEMO_TODAY, DIVISIONS, PEOPLE, REVIEWERS, calendarEvents, fmtDate, getAlerts, getNotifications, makeUpdate, recipientLabel, seenInInbox, statusLabels, uid } from './model.js';

const STORAGE = 'studio-desk-demo-v1';
const nav = [
  { id: 'overview', label: 'Overview', title: 'Overview', icon: House },
  { id: 'calendar', label: 'Calendar', title: 'Studio calendar', icon: CalendarDays },
  { id: 'design', label: 'Design', title: 'Design studio', icon: PenTool },
  { id: 'project', label: 'Project', title: 'Project delivery', icon: ClipboardList },
  { id: 'production', label: 'Production', title: 'Production workshop', icon: Factory },
  { id: 'assistant', label: 'AI assistant', title: 'Studio assistant', icon: Sparkles },
  { id: 'checklist', label: 'Demo checklist', title: 'Demo checklist', icon: ListChecks },
];
const routes = Object.fromEntries(nav.map(x => [x.id, x]));
const kindLabels = { task: 'Task', meeting: 'Meeting minutes', invoice: 'Payment', vendor: 'Vendor schedule', delivery: 'Delivery', contract: 'Contract date', report: 'Weekly report', request: 'Team request', boq: 'Production line' };

function load() {
  const seed = initialState();
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE) || 'null');
    if (stored?.version !== seed.version) return seed;
    for (const key of Object.keys(seed)) if (Array.isArray(seed[key]) && !Array.isArray(stored[key])) stored[key] = seed[key];
    return { ...seed, ...stored, projects: stored.projects.map(p => ({ ...p, type: p.type || seed.projects.find(x => x.id === p.id)?.type })), preferences: { ...seed.preferences, ...stored.preferences } };
  } catch { return seed; }
}

function readRoute() {
  const [name, query] = location.hash.slice(1).split('?');
  const focus = Object.fromEntries(new URLSearchParams(query || ''));
  if (focus.date && (!/^\d{4}-\d{2}-\d{2}$/.test(focus.date) || !Number.isFinite(Date.parse(focus.date)))) delete focus.date;
  return { name: Object.hasOwn(routes, name) ? name : 'overview', focus };
}

function NewTask({ project, onSave, onClose, division, owner, remindBefore }) {
  const [start, setStart] = useState(DEMO_TODAY);
  return <Modal title="New task" description={`Add work to ${project.name}. Its due date will appear on the shared calendar.`} onClose={onClose}>
    <form className="form-grid" onSubmit={e => {
      e.preventDefault(); const fd = new FormData(e.currentTarget);
      const title = fd.get('title').trim();
      if (!title) { e.currentTarget.elements.title.setCustomValidity('Enter a task title.'); e.currentTarget.elements.title.reportValidity(); return; }
      const reminder = fd.get('reminder');
      onSave({ id: uid('task'), projectId: project.id, title, division: fd.get('division'), owner: fd.get('owner'), start: fd.get('start'), due: fd.get('due'), note: fd.get('note').trim(), status: 'todo', ...(reminder !== '' && { reminderDays: Number(reminder) }) });
    }}>
      <Field label="Task" required className="span-two"><input name="title" autoFocus required placeholder="e.g. Confirm the finish sample" maxLength={100} onInput={e => e.currentTarget.setCustomValidity('')}/></Field>
      <Field label="Team" required><select name="division" defaultValue={Object.hasOwn(DIVISIONS, division) ? division : 'design'}>{Object.entries(DIVISIONS).map(([id, d]) => <option key={id} value={id}>{d.name}</option>)}</select></Field>
      <Field label="Owner" required><select name="owner" defaultValue={PEOPLE.includes(owner) ? owner : PEOPLE[0]}>{PEOPLE.map(n => <option key={n}>{n}</option>)}</select></Field>
      <Field label="Start date" required><input type="date" name="start" required value={start} onChange={e => setStart(e.target.value)}/></Field>
      <Field label="Due date" required><input type="date" name="due" min={start} defaultValue={DEMO_TODAY} required/></Field>
      <Field label="Remind before (days)" hint={`Blank uses the ${remindBefore}-day default.`}><input type="number" name="reminder" min="0" max="90" placeholder={String(remindBefore)}/></Field>
      <Field label="Follow-up or context" className="span-two"><textarea name="note" rows={3} placeholder="What needs to happen next?" maxLength={500}/></Field>
      <div className="form-actions span-two"><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" icon={Plus}>Create task</Button></div>
    </form>
  </Modal>;
}

function Notifications({ initialInbox, state, onClose, onOpen, onMark, onSettings }) {
  const [inbox, setInbox] = useState(initialInbox || state.viewer);
  const [filter, setFilter] = useState('unread');
  const notices = getNotifications(state, inbox);
  const seen = seenInInbox(state, inbox);
  const unread = notices.filter(n => !seen.includes(n.id));
  const shown = filter === 'unread' ? unread : notices;
  return <Modal className="notifications-drawer" title="Notifications" description="Switch inboxes to see who would receive each notice. Nothing is sent outside this demo." onClose={onClose}>
    <Field label="Inbox for"><select value={inbox} onChange={e => setInbox(e.target.value)}>
      <optgroup label="Leadership">{REVIEWERS.map(name => <option key={name} value={name}>{recipientLabel(name)}</option>)}</optgroup>
      <optgroup label="Teams">{Object.entries(DIVISIONS).map(([id, team]) => <option key={id} value={id}>{team.name} team</option>)}</optgroup>
      <optgroup label="Team members">{PEOPLE.map(name => <option key={name} value={name}>{recipientLabel(name)}</option>)}</optgroup>
    </select></Field>
    <div className="notification-toolbar"><Tabs items={[{ id: 'unread', label: 'Unread', count: unread.length }, { id: 'all', label: 'All' }]} active={filter} onChange={setFilter} label="Inbox filter"/><Button variant="ghost" size="sm" disabled={!unread.length} onClick={() => onMark(inbox, unread.map(n => n.id))}>Mark all as read</Button></div>
    {shown.length ? <div className="notification-list">{shown.map(n => <button className={cx('notice-row', !seen.includes(n.id) && 'notice-unread')} type="button" key={n.id} onClick={() => { onMark(inbox, [n.id]); onOpen(n); }}>
      <span className={`attention-icon attention-${n.tone || 'blue'}`}><Bell size={15}/></span><span className="notice-main"><span className="notice-meta">{n.escalated ? 'Overdue · Escalated to leadership' : n.label || 'Team update'} <span>·</span> {state.projects.find(p => p.id === n.projectId)?.name || 'Studio'}</span><strong>{n.title}</strong>{n.body && <span className="muted">{n.body}</span>}</span><ChevronRight size={15}/>
    </button>)}</div> : <Empty icon={Bell} title="You’re caught up" description="Updates and reminders will show up here."/>}
    <div className="notification-settings"><Button variant="ghost" icon={Settings2} onClick={onSettings}>Reminder settings</Button></div>
  </Modal>;
}

function SearchDialog({ state, onClose, onOpen }) {
  const [query, setQuery] = useState('');
  const records = useMemo(() => {
    const unique = new Map();
    for (const e of calendarEvents(state)) unique.set(e.itemId, e);
    for (const r of state.requests) unique.set(r.id, { ...r, kind: 'request', itemId: r.id, division: r.to, title: `${r.number} · ${r.title}`, tab: 'requests', description: r.detail });
    return [...unique.values()];
  }, [state]);
  const matches = query.trim() ? records.filter(r => `${r.title} ${r.description ?? ''} ${r.owner ?? ''} ${state.projects.find(p => p.id === r.projectId)?.name ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 10) : [];
  return <Modal title="Find a record" onClose={onClose}>
    <label className="search-field"><Search size={18}/><input placeholder="Search tasks, contracts, deliveries…" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search records" autoFocus/></label>
    {matches.length ? <div className="search-results">{matches.map(r => <button type="button" className="search-result" key={r.itemId} onClick={() => onOpen(r)}><span><strong>{r.title}</strong><small>{kindLabels[r.kind]} · {state.projects.find(p => p.id === r.projectId)?.name}</small></span><ArrowUpRight size={16}/></button>)}</div> : <p className="search-hint">{query.trim() ? 'No matches. Try a project or item title.' : 'Try “review”, “Laras” or “RFI”.'}</p>}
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
      {DIVISIONS[record.division] && <Badge tone={DIVISIONS[record.division].tone}>{DIVISIONS[record.division].name}</Badge>}
      {statusLabels[status] && <Badge tone={overdue ? 'red' : status === 'done' || status === 'paid' ? 'blue' : 'neutral'}>{statusLabels[status]}</Badge>}
      {record.label && <Badge tone={record.tone}>{record.label}</Badge>}
    </div>
    <dl className="record-dates"><div><dt>{task || req || record.kind === 'invoice' || record.kind === 'delivery' ? 'Due date' : hasRange ? 'Date range' : 'Date'}</dt><dd>{fmtDate(from, { year: true })}{hasRange && ` – ${fmtDate(record.end, { year: true })}`}</dd></div>{owner && <div><dt>{req ? 'Recipient' : 'Owner'}</dt><dd><Avatar name={owner} size="sm"/>{owner}</dd></div>}</dl>
    {(task?.note || req?.detail || record.description || record.body) && <p className="record-description">{task?.note || req?.detail || record.description || record.body}</p>}
    {req?.reply && <p className="record-description"><strong>{req.decision === 'confirmed' ? 'Confirmed: ' : req.decision === 'revision' ? 'Changes requested: ' : 'Reply: '}</strong>{req.reply}</p>}
    <div className="form-actions">{(record.division || req) && <Button icon={ArrowRight} onClick={() => onGo(record)}>Open workspace</Button>}{task && task.status !== 'done' && <Button variant="primary" icon={Check} onClick={() => onComplete(task)}>Mark done</Button>}</div>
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

function Settings({ state, onClose, onUpdate, onReset }) {
  const [confirm, setConfirm] = useState(false);
  return <Modal title="Demo settings" description="Changes stay in this browser. Do not enter live client records." onClose={onClose}>
    <div className="settings-stack">
      <Field label="Acting as" hint="A demo persona only; no real access controls."><select value={state.viewer} onChange={e => { const v = e.target.value; onUpdate(s => { s.viewer = v; }); }}>{[...REVIEWERS, ...PEOPLE].map(n => <option key={n} value={n}>{recipientLabel(n)}</option>)}</select></Field>
      <Field label="Default reminder window" hint="The demo uses 15 December 2026 as today. A record can override this window."><select value={state.preferences.remindBefore} onChange={e => { const v = Number(e.target.value); onUpdate(s => { s.preferences.remindBefore = v; }); }}>{[0, 1, 2, 3, 5, 7].map(n => <option key={n} value={n}>{n === 0 ? 'On the due date' : `${n} ${n === 1 ? 'day' : 'days'} before`}</option>)}</select></Field>
      <label className="checkbox-label"><input type="checkbox" checked={state.preferences.updates} onChange={e => { const v = e.target.checked; onUpdate(s => { s.preferences.updates = v; }); }}/> Notify the lead about staff updates</label>
      <label className="checkbox-label"><input type="checkbox" checked={state.preferences.invoices} onChange={e => { const v = e.target.checked; onUpdate(s => { s.preferences.invoices = v; }); }}/> Show payment and invoice reminders</label>
      <div className="reset-settings"><p className="muted small">{confirm ? 'Reset your changes in this browser and restore the sample records?' : 'Restore the original example for another walkthrough.'}</p><Button variant={confirm ? 'danger' : 'secondary'} onClick={() => confirm ? onReset() : setConfirm(true)}>{confirm ? 'Confirm reset' : 'Reset demo data'}</Button></div>
    </div>
  </Modal>;
}

function App() {
  const [state, setState] = useState(load), [route, setRoute] = useState(readRoute);
  const [mobile, setMobile] = useState(false), [dialog, setDialog] = useState(null), [toast, setToast] = useState('');
  const [record, setRecord] = useState(null), [inboxStart, setInboxStart] = useState(null);
  const timer = useRef();
  const project = state.projects.find(x => x.id === state.selectedProject) ?? state.projects[0];
  const current = routes[route.name];
  const notices = useMemo(() => getNotifications(state), [state]);
  const unread = notices.filter(n => !seenInInbox(state, state.viewer).includes(n.id)).length;
  useEffect(() => { try { localStorage.setItem(STORAGE, JSON.stringify(state)); } catch { /* demo continues in memory */ } }, [state]);
  useEffect(() => {
    const f = () => { setRoute(readRoute()); setMobile(false); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  useEffect(() => { window.scrollTo({ top: 0 }); document.title = `${current.title} · Studio Desk`; }, [route.name, current.title]);
  useEffect(() => {
    const f = e => { if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) && !dialog) { e.preventDefault(); setDialog('search'); } if (e.key === 'Escape') setMobile(false); };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [dialog]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function go(name, focus = {}) {
    if (!Object.hasOwn(routes, name)) return;
    setMobile(false); const params = new URLSearchParams(focus).toString();
    const hash = `${name}${params ? `?${params}` : ''}`;
    if (location.hash.slice(1) === hash) setRoute(readRoute());
    else location.hash = hash;
  }
  function selectProject(id, view = route.name) {
    if (!state.projects.some(p => p.id === id)) return;
    setState(s => ({ ...s, selectedProject: id }));
    go(view);
  }
  function notify(message) {
    if (!message) return; setToast(typeof message === 'string' ? message : message.title || 'Updated');
    clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 4800);
  }
  function update(recipe, notice) {
    setState(s => makeUpdate(s, recipe, notice, project?.id));
    if (notice) notify(typeof notice === 'string' ? notice : notice.title);
  }
  function mark(inbox, ids) {
    setState(s => ({ ...s, seenByInbox: { ...s.seenByInbox, [inbox]: [...new Set([...seenInInbox(s, inbox), ...ids])].slice(-500) } }));
  }
  function openNotifications(inbox = state.viewer) { setInboxStart(inbox); setDialog('notifications'); }
  function openRecord(r) { setRecord(r); setDialog('record'); }
  function openSource(r) {
    if (r.projectId && state.projects.some(p => p.id === r.projectId)) setState(s => ({ ...s, selectedProject: r.projectId }));
    setDialog(null);
    const area = r.kind === 'delivery' ? 'project' : r.division;
    const focus = { ...(r.tab && { tab: r.tab }), ...(r.itemId && { id: r.itemId }), ...(r.kind && { kind: r.kind }) };
    if (r.kind === 'task' && area !== 'design') go('calendar', { date: state.tasks.find(t => t.id === r.itemId)?.due || DEMO_TODAY });
    else go(area || 'overview', focus);
  }
  function done(t) {
    update(s => { const x = s.tasks.find(x => x.id === t.id); if (x) x.status = 'done'; }, { title: 'Task marked done', body: `${state.viewer} completed ${t.title}.`, projectId: t.projectId, division: t.division, kind: 'task', itemId: t.id, tab: 'tasks' });
    setDialog(null);
  }

  const props = { state, project, update, notify, go, focus: route.focus };
  const featureKey = `${route.name}/${project.id}/${JSON.stringify(route.focus)}`;
  function navLink(x) { const Icon = x.icon; return <button className={cx('nav-item', route.name === x.id && 'nav-active')} type="button" aria-current={route.name === x.id ? 'page' : undefined} onClick={() => go(x.id)} key={x.id}><Icon size={17}/><span>{x.label}</span>{x.id === 'assistant' && <span className="sidebar-phase">Preview</span>}</button>; }

  return <div className="app-shell">
    <a className="skip-link" href="#main-content" onClick={e => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}>Skip to content</a>
    {mobile && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobile(false)}/>}
    <aside className={cx('sidebar', mobile && 'sidebar-open')} aria-label="Studio Desk navigation">
      <div className="sidebar-top"><button className="brand" aria-label="Studio Desk overview" onClick={() => go('overview')}><img src={`${import.meta.env.BASE_URL}mark.svg`} alt=""/><span>Studio Desk</span></button><Button className="close-mobile" size="icon" variant="ghost" aria-label="Close menu" icon={X} onClick={() => setMobile(false)}/></div>
      <label className="project-picker"><FolderOpen size={17}/><select aria-label="Active project" value={project.id} onChange={e => selectProject(e.target.value)}>{state.projects.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}</select><ChevronDown size={15}/></label>
      <nav className="nav-groups"><div>{nav.slice(0, 2).map(navLink)}</div><div><p>Teams</p>{nav.slice(2, 5).map(navLink)}</div><div>{nav.slice(5).map(navLink)}</div></nav>
      <div className="sidebar-foot"><button className="viewer-button" onClick={() => { setMobile(false); setDialog('settings'); }}><Avatar name={state.viewer}/><span><strong>{state.viewer}</strong><small>Demo settings</small></span><Settings2 size={16}/></button></div>
    </aside>
    <main className="app-main" id="main-content" tabIndex={-1} data-view={route.name}>
      <header className="topbar">
        <div className="topbar-left"><Button className="open-mobile" variant="ghost" size="icon" icon={Menu} aria-label="Open menu" onClick={() => setMobile(true)}/><span className="breadcrumbs"><span>{project.name}</span><ChevronRight size={14}/><strong>{current.label}</strong></span></div>
        <div className="topbar-actions"><Button className="topbar-search" variant="ghost" icon={Search} aria-label="Search records" onClick={() => setDialog('search')}><span>Search</span></Button><div className="bell-wrap"><Button variant="ghost" size="icon" icon={Bell} aria-label={`Notifications (${unread} unread)`} onClick={() => openNotifications()}/>{unread > 0 && <span className="bell-dot" aria-hidden="true"/>}</div><Button variant="primary" icon={Plus} onClick={() => setDialog('newtask')}><span>New task</span></Button></div>
      </header>
      <div className="main-wrap">
        <div className="page-heading"><div><h1>{route.name === 'overview' ? project.name : current.title}</h1><p>{route.name === 'overview'
          ? <>{project.reference}<span> / </span>{project.location}<span> · </span>Handover {fmtDate(project.due, { year: true })}</>
          : route.name === 'checklist' ? 'Where to find each item from the diagram and voice note.' : <>{project.name}<span> · </span>{project.reference}</>}</p></div><span className="demo-label">Demo workspace</span></div>
        {route.name === 'overview' && <Overview {...props} onOpen={openRecord} onDone={done} onNotifications={() => openNotifications()}/>}
        {route.name === 'calendar' && <Calendar key={featureKey} {...props} onOpen={openRecord}/>}
        {(route.name === 'design' || route.name === 'production') && (route.focus.tab === 'requests'
          ? <TeamRequests key={featureKey} team={route.name} {...props}/>
          : route.name === 'design'
            ? <Design key={featureKey} {...props} requestLink={<TeamRequestLink team="design" {...props}/>}/>
            : <Production key={featureKey} {...props} requestLink={<TeamRequestLink team="production" {...props}/>}/>)}
        {route.name === 'project' && <Project key={featureKey} {...props} selectProject={selectProject}/>}
        {route.name === 'assistant' && <Assistant key={featureKey} {...props}/>}
        {route.name === 'checklist' && <Checklist onNotifications={openNotifications}/>}
      </div>
    </main>
    {dialog === 'newtask' && <NewTask project={project} owner={state.viewer} division={route.name} remindBefore={state.preferences.remindBefore} onClose={() => setDialog(null)} onSave={task => { update(s => { s.tasks.unshift(task); }, { title: 'Task assigned', body: `${state.viewer} assigned ${task.title} to ${task.owner}.`, division: task.division, kind: 'task', itemId: task.id, tab: 'tasks' }); setDialog(null); }} />}
    {dialog === 'search' && <SearchDialog state={state} onClose={() => setDialog(null)} onOpen={openRecord}/>}
    {dialog === 'notifications' && <Notifications state={state} initialInbox={inboxStart} onMark={mark} onClose={() => setDialog(null)} onOpen={openRecord} onSettings={() => setDialog('settings')}/>}
    {dialog === 'record' && record && <RecordDialog record={record} state={state} onClose={() => setDialog(null)} onGo={openSource} onComplete={done}/>}
    {dialog === 'settings' && <Settings state={state} onClose={() => setDialog(null)} onUpdate={update} onReset={() => { setState(initialState()); setDialog(null); go('overview'); notify('Sample workspace restored.'); }}/>}
    <div className="toast-slot" aria-live="polite">{toast && <div className="toast"><span><Check size={17}/></span>{toast}<Button variant="ghost" size="icon" icon={X} aria-label="Dismiss message" onClick={() => setToast('')}/></div>}</div>
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
