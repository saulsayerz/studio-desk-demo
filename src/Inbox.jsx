import { ChevronRight } from 'lucide-react';
import { routeHref } from './access.js';
import { DeskRow } from './DeskNavigation.jsx';
import { DEMO_TODAY, DIVISIONS, fmtDate, inboxQueues } from './model.js';
import { FolioHead } from './ui.jsx';

const replyLabel = due => !due ? '' : due < DEMO_TODAY ? `Overdue · ${fmtDate(due)}` : due === DEMO_TODAY ? 'Due today' : `Reply by ${fmtDate(due)}`;

function AlertRow({ item, onOpen }) {
  return <li><button className="forma-row" type="button" onClick={() => onOpen(item)}>
    <span className="forma-row-copy"><strong>{item.title}</strong><small><span className={`text-${item.tone}`}>{item.label}</span> · {item.body}</small></span>
    <ChevronRight className="forma-chevron" size={17} aria-hidden="true"/>
  </button></li>;
}

export default function WorkInbox({ state, project, team, onOpen }) {
  const { requests: [featured, ...requests], waiting, followUps, deadlines } = inboxQueues(state, project.id, team);
  const requestHref = r => routeHref(team || r.to, { tab: 'requests', id: r.id, kind: 'request', via: 'inbox' });
  const routing = r => `${r.number} · ${DIVISIONS[r.from].name} → ${DIVISIONS[r.to].name}`;
  return <div className="inbox-page">
    <FolioHead title="Inbox" subtitle={`${project.name} · Requests and deadlines`}/>
    <section className="inbox-group" aria-labelledby="inbox-responses">
      <h2 id="inbox-responses">Needs a response</h2>
      {featured || followUps.length > 0 || waiting.length > 0 ? <ul className="inbox-rows" role="list">
        {featured && <li className="inbox-feature">
          <p className="inbox-feature-status" data-overdue={Boolean(featured.due && featured.due < DEMO_TODAY) || undefined}>{replyLabel(featured.due) || 'Waiting for a reply'}</p>
          <h3>{featured.title}</h3>
          <p className="muted">{routing(featured)}</p>
          <a className="button button-primary" href={requestHref(featured)}>Review request</a>
        </li>}
        {requests.map(r => <li key={r.id}>
          <DeskRow href={requestHref(r)} title={r.title} detail={[routing(r), replyLabel(r.due)].filter(Boolean).join(' · ')}/>
        </li>)}
        {followUps.map(item => <AlertRow key={item.id} item={item} onOpen={onOpen}/>)}
        {waiting.map(r => <li key={r.id}>
          <DeskRow href={requestHref(r)} title={r.title} detail={[r.number, `Waiting for ${DIVISIONS[r.to].name}`, replyLabel(r.due)].filter(Boolean).join(' · ')}/>
        </li>)}
      </ul> : <p className="inbox-clear muted">Nothing is waiting for a response.</p>}
    </section>
    <section className="inbox-group" aria-labelledby="inbox-deadlines">
      <h2 id="inbox-deadlines">Deadlines</h2>
      <p className="inbox-group-note muted">Overdue and due soon</p>
      {deadlines.length ? <ul className="inbox-rows" role="list">
        {deadlines.map(item => <AlertRow key={item.id} item={item} onOpen={onOpen}/>)}
      </ul> : <p className="inbox-clear muted">Nothing overdue or due soon.</p>}
    </section>
  </div>;
}
