import { AlertCircle, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, ClipboardList, Factory, GitBranch, PenTool, Radio, Sparkles } from 'lucide-react';
import { WeekPreview } from './Calendar.jsx';
import { Avatar, Badge, Button, Empty, Panel, SectionHead, TableWrap } from './ui.jsx';
import { DEMO_TODAY, DIVISIONS, calendarEvents, fmtDate, getAlerts, statusLabels } from './model.js';

export function PlanMotif() {
  return <svg className="plan-motif" viewBox="0 0 410 180" fill="none" aria-hidden="true">
    <defs><pattern id="plan-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#abc0ac" strokeWidth=".65"/></pattern><linearGradient id="plan-fade"><stop stopColor="#1f5239" stopOpacity="0.0"/><stop offset=".75" stopColor="#1f5239" stopOpacity=".52"/></linearGradient></defs>
    <rect width="410" height="180" fill="url(#plan-grid)" opacity=".48"/>
    <g stroke="url(#plan-fade)" strokeWidth="1.4"><path d="M21 150 181 9l187 17 26 26v102L274 175 21 150Z M33 142 184 20l181 16 17 17v90l-109 20-240-21Z M46 135 190 32l170 14 12 14v69l-102 23-224-17Z M59 128 195 44l161 12 5 13v50l-94 24-208-15Z M72 121 201 56l150 11v42L266 132 72 121Z M85 114 207 68l135 10v23l-78 20-179-7Z M98 107 213 80l119 9v3l-71 19-163-4Z"/><path d="M175 1v177M363 1v177M0 34h410M0 140h410" strokeDasharray="2 4"/></g>
    <circle cx="364" cy="36" r="4" fill="#37714f"/><circle cx="273" cy="163" r="3" fill="#619371"/><path d="M37 142h-19m9-9v18m354-97h18m-9-9v18" stroke="#66947a" strokeWidth="1"/>
  </svg>;
}

const lanes = [
  { id: 'design', icon: PenTool, step: '01', tag: 'DESIGN STUDIO', subtitle: 'Contracts, stages & action items', unit: 'open tasks' },
  { id: 'project', icon: ClipboardList, step: '02', tag: 'SITE DELIVERY', subtitle: 'Vendors, reports & requests', unit: 'open requests' },
  { id: 'production', icon: Factory, step: '03', tag: 'WORKSHOP', subtitle: 'Catalogue, BOQ & build schedule', unit: 'BOQ lines' },
];

export default function Overview({ state, project, go, onOpen, onNotifications }) {
  const scoped = key => state[key].filter(x => x.projectId === project.id);
  const tasks = scoped('tasks'), alerts = getAlerts(state, project.id), events = calendarEvents(state, project.id);
  const counts = { design: tasks.filter(t => t.division === 'design' && t.status !== 'done').length, project: scoped('requests').filter(r => r.status === 'open').length, production: scoped('boq').length };
  const priority = [];
  for (const x of alerts) if (!priority.some(y => x.kind === y.kind) && priority.length < 3) priority.push(x);
  if (priority.length < 3) priority.push(...alerts.filter(x => !priority.includes(x)).slice(0, 3 - priority.length));
  const openTasks = tasks.filter(t => t.status !== 'done').sort((a, b) => a.due.localeCompare(b.due));
  return <div className="feature-stack overview-stack">
    <section className="studio-banner" aria-label="Active project">
      <PlanMotif/>
      <div className="banner-copy"><div className="banner-micro"><span className="live-dot"/> SHARED PROJECT <span className="micro-separator"/> {project.reference}</div><h2>{project.name}</h2><p>{project.location} <span>·</span> Handover {fmtDate(project.due, { year: true })}</p></div>
      <Button className="banner-button" variant="secondary" icon={CalendarDays} onClick={() => go('calendar')}>Open calendar <ArrowUpRight size={14}/></Button>
    </section>
    <div className="lane-grid">
      {lanes.map(({ id, icon: Icon, step, tag, subtitle, unit }) => <button type="button" className={`lane-card team-${id}`} key={id} onClick={() => go(id)}>
        <div className="lane-top"><span className="lane-icon"><Icon size={20}/></span><span className="lane-index">{step} <span>/</span> {tag}</span><ArrowUpRight size={17} className="lane-arrow"/></div>
        <span className="lane-title">{DIVISIONS[id].name}</span><span className="lane-note">{subtitle}</span><span className="lane-stat"><strong>{counts[id]}</strong> {unit}</span>
      </button>)}
    </div>
    <div className="overview-main-grid">
      <WeekPreview key={project.id} events={events} onOpen={onOpen} onCalendar={date => go('calendar', { date })}/>
      <Panel className="attention-panel">
        <SectionHead title="Needs attention" subtitle="Flagged automatically" action={<Badge tone={alerts.length ? 'amber' : 'green'}>{alerts.length} open</Badge>}/>
        {priority.length ? <div className="attention-list">{priority.map(item => <button className="attention-row" type="button" key={item.id} onClick={() => onOpen(item)}>
          <span className={`attention-icon attention-${item.tone}`}><AlertCircle size={17}/></span><span className="attention-text"><span className={`action-kicker text-${item.tone}`}>{item.label} <span>·</span> {DIVISIONS[item.division]?.name}</span><strong>{item.title}</strong><small>{item.body}</small></span><ArrowRight size={14} className="attention-arrow"/>
        </button>)}</div> : <Empty title="Nothing urgent" description="Due dates and issues will appear here."/>}
        <div className="attention-foot"><Button variant="ghost" size="sm" onClick={onNotifications}>View all notifications <ArrowRight size={14}/></Button></div>
      </Panel>
    </div>
    <Panel className="handoff-panel">
      <SectionHead title="Coming up" subtitle="Tasks and handoffs from the same shared project" action={<Button size="sm" variant="ghost" icon={ArrowDownRight} onClick={() => go('design', { tab: 'tasks' })}>Open tasks</Button>}/>
      {openTasks.length ? <TableWrap><table className="data-table"><thead><tr><th>Task</th><th>Team</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody>{openTasks.slice(0, 5).map(t => <tr key={t.id}><td><button className="text-button" onClick={() => onOpen({ ...t, itemId: t.id, kind: 'task', date: t.due, tab: 'tasks' })}>{t.title}</button></td><td><Badge tone={DIVISIONS[t.division].tone}>{DIVISIONS[t.division].name}</Badge></td><td><span className="person-line"><Avatar name={t.owner} size="sm"/>{t.owner}</span></td><td className={t.due < DEMO_TODAY ? 'text-red' : ''}>{fmtDate(t.due)}</td><td>{statusLabels[t.status]}</td></tr>)}</tbody></table></TableWrap> : <Empty title="No open tasks" description="Add a task or start from meeting notes."/>}
    </Panel>
    <div className="overview-footer"><span><Radio size={14}/> Shared records across Design, Project and Production</span><button className="text-button" onClick={() => go('assistant')}><Sparkles size={14}/> Phase 3 assistant preview <ArrowUpRight size={13}/></button></div>
  </div>;
}
