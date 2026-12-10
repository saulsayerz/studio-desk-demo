import { ArrowRight, Check, ChevronRight } from 'lucide-react';
import { WeekPreview } from './Calendar.jsx';
import { Avatar, Empty } from './ui.jsx';
import { DEMO_TODAY, DIVISIONS, calendarEvents, fmtDate, getAlerts } from './model.js';

const teamLinks = [
  { id: 'design', caption: 'Contracts and tasks' },
  { id: 'project', caption: 'Site schedule and requests' },
  { id: 'production', caption: 'Builds and quantities' },
];

export default function Overview({ state, project, go, onOpen, onDone, onPreviewNotification }) {
  const tasks = state.tasks.filter(t => t.projectId === project.id && t.status !== 'done').sort((a, b) => a.due.localeCompare(b.due));
  const alerts = getAlerts(state, project.id);
  const events = calendarEvents(state, project.id);
  const activity = state.activity.filter(a => a.projectId === project.id).slice(0, 3);
  const priorities = [];
  for (const item of alerts) {
    if (!priorities.some(visible => visible.kind === item.kind)) priorities.push(item);
    if (priorities.length === 3) break;
  }

  return <div className="project-desk">
    <div className="desk-work">
      <WeekPreview key={project.id} events={events} onOpen={onOpen} onCalendar={date => go('calendar', { date })} />
      <section className="desk-task-section" aria-labelledby="open-task-heading">
        <div className="desk-section-head"><h2 id="open-task-heading"> Open tasks <span className="plain-count">{tasks.length}</span></h2><button className="text-button" onClick={() => go('design', { tab: 'tasks' })}>Design tasks <ArrowRight size={14}/></button></div>
        {tasks.length ? <ul className="desk-task-list">{tasks.slice(0, 5).map(t => <li key={t.id} className="desk-task-row">
          <button type="button" className="task-check" aria-label={`Mark ${t.title} done`} title="Mark done" onClick={() => onDone(t)}><Check size={13}/></button>
          <button type="button" className="desk-task-title" onClick={() => onOpen({ ...t, itemId: t.id, kind: 'task', date: t.due, tab: 'tasks' })}>{t.title}<small>{DIVISIONS[t.division].name}</small></button>
          <span className="desk-task-owner"><Avatar name={t.owner} size="sm"/>{t.owner}</span>
          <time className={t.due < DEMO_TODAY ? 'text-red' : ''} dateTime={t.due}>{fmtDate(t.due)}</time>
        </li>)}</ul> : <Empty title="No open tasks" description="New tasks will show up here."/>}
      </section>
    </div>
    <aside className="desk-context" aria-label="Project updates">
      <section aria-labelledby="attention-heading">
        <div className="desk-section-head"><h2 id="attention-heading">Needs attention</h2><span className="plain-count">{alerts.length}</span></div>
        {priorities.length ? <ul className="desk-attention">{priorities.map(item => <li key={item.id}>
          <button className="desk-issue" type="button" onClick={() => onOpen(item)}>
            <span className={`issue-mark issue-mark-${item.tone}`} aria-hidden="true"/>
            <span className="desk-issue-copy"><span className="issue-caption">{DIVISIONS[item.division]?.name} · <span className={`text-${item.tone}`}>{item.label}</span></span><strong>{item.title}</strong><small>{item.body}</small></span>
            <ChevronRight size={15} className="row-chevron" aria-hidden="true"/>
          </button>
        </li>)}</ul> : <p className="context-empty">Nothing needs your attention right now.</p>}
        <button className="text-button context-link" onClick={onPreviewNotification}>Preview notification <ArrowRight size={14}/></button>
      </section>
      {activity.length > 0 && <section aria-labelledby="recent-heading">
        <div className="desk-section-head"><h2 id="recent-heading">Recent activity</h2></div>
        <ul className="desk-activity">{activity.map(a => <li key={a.id}><button type="button" onClick={() => onOpen(a)}><time dateTime={a.date}>{fmtDate(a.date)}</time><strong>{a.title}</strong>{a.body && <small>{a.body}</small>}</button></li>)}</ul>
      </section>}
      <section aria-labelledby="team-links-heading" className="desk-team-section">
        <div className="desk-section-head"><h2 id="team-links-heading">Team workspaces</h2></div>
        <ul className="desk-team-links">{teamLinks.map(({ id, caption }) => <li key={id}><button className={`team-${id}`} onClick={() => go(id)}><span className="team-dot"/><span><strong>{DIVISIONS[id].name}</strong><small>{caption}</small></span><ChevronRight size={15} /></button></li>)}</ul>
      </section>
    </aside>
  </div>;
}
