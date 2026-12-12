import { ChevronRight, Inbox as InboxIcon } from 'lucide-react';
import { routeHref } from './access.js';
import { DeskRow } from './DeskNavigation.jsx';
import { DEMO_TODAY, DIVISIONS, fmtDate, getAlerts, REVIEWERS } from './model.js';
import { Empty, FolioHead } from './ui.jsx';

export default function WorkInbox({ state, project, team, onOpen }) {
  const requests = state.requests.filter(r => r.projectId === project.id && r.status === 'open')
    .sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.date.localeCompare(b.date));
  const featured = requests.find(r => !team || r.to === team);
  const alerts = getAlerts(state, project.id).filter(item => item.kind !== 'request' && (item.kind !== 'report' || REVIEWERS.includes(state.viewer)));
  const otherRequests = requests.filter(r => r !== featured);
  const requestHref = r => routeHref(team || r.to, { tab: 'requests', id: r.id, kind: 'request', via: 'inbox' });
  const routing = r => `${r.number} · ${DIVISIONS[r.from].name} → ${DIVISIONS[r.to].name}`;
  return <div className="inbox-page">
    <FolioHead title="Inbox" subtitle="Only updates that need a response"/>
    {featured && <section className="inbox-feature" aria-labelledby="inbox-feature-heading">
      <p className="inbox-feature-status">{featured.due === DEMO_TODAY ? 'Due today' : featured.due ? `Reply by ${fmtDate(featured.due)}` : 'Waiting for a reply'}</p>
      <h2 id="inbox-feature-heading">{featured.title}</h2>
      <p className="muted">{routing(featured)} · {project.name}</p>
      <a className="button button-primary" href={requestHref(featured)}>Review request</a>
    </section>}
    {(alerts.length > 0 || otherRequests.length > 0) && <section className="action-rows" aria-label="Other open items">
      {alerts.map(item => <button className="forma-row" key={item.id} type="button" onClick={() => onOpen(item)}>
        <span className="forma-row-copy"><strong>{item.title}</strong><small>{item.label} · {item.body}</small></span><ChevronRight className="forma-chevron" size={17} aria-hidden="true"/>
      </button>)}
      {otherRequests.map(r => <DeskRow key={r.id} href={requestHref(r)} title={r.title} detail={`${routing(r)}${r.due ? ` · ${fmtDate(r.due)}` : ''}`}/>)}
    </section>}
    {!featured && !alerts.length && !otherRequests.length && <Empty title="You’re caught up" description={`No records need attention for ${project.name}.`} icon={InboxIcon}/>}
  </div>;
}
