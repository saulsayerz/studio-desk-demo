import { useState } from 'react';
import { ArrowRight, MessageSquare, Plus } from 'lucide-react';
import { Button, Empty, Field, FolioHead, Modal, OptionalFields, Sheet } from './ui.jsx';
import { STUDIO_LEAD, TEAM_MEMBERS, requestSharedWith, routeHref } from './access.js';
import { DEMO_TODAY, DIVISIONS, fmtDate, recipientLabel, uid } from './model.js';

const label = team => DIVISIONS[team]?.name || 'Studio';
const requestFocus = id => ({ tab: 'requests', ...(id && { id, kind: 'request' }) });
const requestStatus = r => r.status !== 'answered' ? `Waiting for ${label(r.to)}` : r.decision === 'confirmed' ? 'Confirmed' : r.decision === 'revision' ? 'Changes requested' : 'Answered';

export default function TeamRequests({ state, project, update, team, focus, go }) {
  const [reply, setReply] = useState('');
  const [compose, setCompose] = useState(false);
  const destinations = Object.keys(DIVISIONS).filter(d => d !== team);
  const [destination, setDestination] = useState(destinations.includes('project') ? 'project' : destinations[0]);
  const rows = state.requests.filter(r => r.projectId === project.id && requestSharedWith(r, team))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const title = team === 'project' ? 'RFI / RFC' : 'Team requests';
  const selected = focus.id && rows.find(r => r.id === focus.id);
  const grouped = [
    ['Needs our reply', rows.filter(r => r.status === 'open' && r.to === team)],
    ['Waiting on another team', rows.filter(r => r.status === 'open' && r.from === team)],
    ['Answered', rows.filter(r => r.status === 'answered')],
  ];

  function send(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const subject = fields.title.trim(), detail = fields.detail.trim();
    if (!subject || !detail || !destinations.includes(fields.to)) return;
    const id = uid('request'), number = `${fields.type}-${String(Date.now()).slice(-5)}`;
    update(draft => { draft.requests.unshift({ id, number, projectId: project.id, type: fields.type, from: team, requestedBy: state.viewer, to: fields.to, assignee: fields.assignee, title: subject, detail, status: 'open', reply: '', date: DEMO_TODAY, due: fields.due }); }, { title: `${fields.type} routed to ${label(fields.to)}`, body: `${subject}${fields.assignee ? ` · ${fields.assignee}` : ''}`, division: fields.to, kind: 'request', itemId: id, tab: 'requests' });
    go(team, requestFocus(id));
  }

  function answer(e) {
    e.preventDefault();
    const text = reply.trim();
    if (!text || selected?.to !== team || selected.status !== 'open') return;
    const decision = selected.type === 'RFC' ? new FormData(e.currentTarget).get('decision') : '';
    update(draft => { const r = draft.requests.find(x => x.id === selected.id); if (r) Object.assign(r, { status: 'answered', decision, reply: text, answeredBy: state.viewer }); }, { title: `${selected.number} answered`, body: `Reply saved for ${label(selected.from)}.`, division: selected.from, kind: 'request', itemId: selected.id, tab: 'requests' });
    setReply('');
  }

  if (focus.id) return <Sheet as="article" className="request-reader sheet-pad" aria-labelledby="page-title">
    {!selected ? <FolioHead title="Request unavailable" subtitle="Choose a request shared with this team on the active project."/> : <>
      <p className="request-number">{selected.number}</p>
      <FolioHead title={selected.title} subtitle={`${label(selected.from)} → ${label(selected.to)}`}/>
      <dl className="request-facts">
        <div><dt>Status</dt><dd>{requestStatus(selected)}</dd></div>
        {selected.assignee && <div><dt>For</dt><dd>{recipientLabel(selected.assignee)}</dd></div>}
        {selected.due && <div><dt>Reply by</dt><dd>{fmtDate(selected.due, { year: true })}</dd></div>}
      </dl>
      <section className="request-message" aria-labelledby="request-original"><h2 id="request-original">Request</h2><p>{selected.detail}</p></section>
      {selected.status === 'answered' ? <section className="request-message" aria-labelledby="request-response">
        <h2 id="request-response">Response</h2><p className="request-byline">{label(selected.to)}{selected.answeredBy && ` · ${recipientLabel(selected.answeredBy)}`}</p><p>{selected.reply}</p>
      </section> : selected.to === team ? <form className="request-composer" onSubmit={answer}>
        <h2>Reply</h2>
        {selected.type === 'RFC' && <Field label="Outcome"><select name="decision" defaultValue="confirmed"><option value="confirmed">Confirm</option><option value="revision">Request changes</option></select></Field>}
        <Field label="Reply text"><textarea placeholder="Write a reply…" value={reply} onChange={e => setReply(e.target.value)} rows={4} maxLength={700}/></Field>
        <Button type="submit" variant="primary" disabled={!reply.trim()}>Send reply</Button>
      </form> : <div className="request-waiting"><p>The reply will appear here when {label(selected.to)} responds.</p>
        {state.viewer === STUDIO_LEAD && <a className="folio-back" href={routeHref(selected.to, requestFocus(selected.id))}>Open in {label(selected.to)} <ArrowRight size={16} aria-hidden="true"/></a>}
      </div>}
    </>}
  </Sheet>;

  return <div className="request-register">
    <FolioHead title={title} subtitle="Questions and confirmations shared between teams." action={<Button variant="primary" icon={Plus} onClick={() => setCompose(true)}>New request</Button>}/>
    {rows.length ? grouped.filter(([, list]) => list.length > 0).map(([heading, list]) => <Sheet className="request-batch" key={heading} title={heading} meta={`${list.length} ${list.length === 1 ? 'thread' : 'threads'}`}>
      <ul className="request-rows">{list.map(r => <li key={r.id}>
        <a href={routeHref(team, requestFocus(r.id))}>
          <span className="request-row-copy"><small>{r.number} · {label(r.from)} → {label(r.to)}</small><strong>{r.title}</strong>
            <span className="request-excerpt">{r.status === 'answered' ? r.reply || r.detail : r.detail}</span>
            <span className="request-row-meta">{r.status === 'answered' ? requestStatus(r) : r.due ? `Reply by ${fmtDate(r.due)}` : 'No reply date'}{r.assignee && ` · ${recipientLabel(r.assignee)}`}</span>
          </span>
          <ArrowRight size={19} aria-hidden="true"/>
        </a>
      </li>)}</ul>
    </Sheet>) : <Sheet title="Shared requests"><Empty title="No requests for this team" description="New questions and replies will appear here." icon={MessageSquare}/></Sheet>}
    {compose && <Modal title="New team request" description="Ask another team for information or for a decision." onClose={() => setCompose(false)}>
      <form className="form-grid" onSubmit={send}>
        <Field label="Subject" required className="span-two"><input autoFocus name="title" required maxLength={110} placeholder="e.g. Confirm the oak finish"/></Field>
        <Field label="Send to"><select name="to" value={destination} onChange={e => setDestination(e.target.value)}>{destinations.map(d => <option value={d} key={d}>{label(d)}</option>)}</select></Field>
        <Field label="Request type"><select name="type"><option value="RFI">RFI · Information</option><option value="RFC">RFC · Confirmation</option></select></Field>
        <Field label="Details" required className="span-two"><textarea name="detail" required rows={4} maxLength={700}/></Field>
        <OptionalFields label="Recipient and reply date" className="span-two">
          <div className="form-grid">
            <Field label="Recipient"><select name="assignee" key={destination}><option value="">Anyone on the team</option>{TEAM_MEMBERS[destination].map(n => <option key={n} value={n}>{recipientLabel(n)}</option>)}</select></Field>
            <Field label="Reply due"><input type="date" name="due" min={DEMO_TODAY}/></Field>
          </div>
        </OptionalFields>
        <div className="form-actions span-two"><Button onClick={() => setCompose(false)}>Cancel</Button><Button type="submit" variant="primary">Send request</Button></div>
      </form>
    </Modal>}
  </div>;
}
