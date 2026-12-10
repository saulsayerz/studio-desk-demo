import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, MessageSquare, Plus, Send } from 'lucide-react';
import { Badge, Button, Empty, Field, Modal, Panel, SectionHead } from './ui.jsx';
import { DEMO_TODAY, DIVISIONS, PEOPLE, REVIEWERS, fmtDate, recipientLabel, uid } from './model.js';

const label = team => DIVISIONS[team]?.name || 'Studio';

export function TeamRequestLink({ state, project, team, go }) {
  const count = state.requests.filter(r => r.projectId === project.id && r.to === team && r.status === 'open').length;
  return <Button variant="secondary" className="team-request-link" icon={MessageSquare} onClick={() => go(team, { tab: 'requests' })}>
    Team requests{count > 0 && <span className="tab-count" aria-label={`${count} waiting for a reply`}>{count}</span>}
  </Button>;
}

export default function TeamRequests({ state, project, update, team, go, focus }) {
  const [reply, setReply] = useState({});
  const [compose, setCompose] = useState(false);
  const rows = state.requests.filter(r => r.projectId === project.id && (r.from === team || r.to === team)).sort((a,b) => Number(b.id === focus.id) - Number(a.id === focus.id));
  function send(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const title = fields.title.trim(), detail = fields.detail.trim();
    if (!title || !detail) return;
    const id = uid('request'), number = `${fields.type}-${String(Date.now()).slice(-5)}`;
    update(draft => { draft.requests.unshift({ id, number, projectId: project.id, type: fields.type, from: team, requestedBy: state.viewer, to: fields.to, assignee: fields.assignee, title, detail, status: 'open', reply: '', date: DEMO_TODAY, due: fields.due }); }, { title: `${fields.type} routed to ${label(fields.to)}`, body: `${title}${fields.assignee ? ` · ${fields.assignee}` : ''}`, division: fields.to, kind: 'request', itemId: id, tab: 'requests' });
    setCompose(false);
  }
  function answer(e, row) {
    e.preventDefault();
    const text = reply[row.id]?.trim(); if (!text) return;
    const decision = row.type === 'RFC' ? new FormData(e.currentTarget).get('decision') : '';
    update(draft => { const r = draft.requests.find(x => x.id === row.id); if (r) Object.assign(r, { status: 'answered', decision, reply: text, answeredBy: state.viewer }); }, { title: `${row.number} answered`, body: `Response sent back to ${label(row.from)}.`, division: row.from, kind: 'request', itemId: row.id, tab: 'requests' });
    setReply(r => ({ ...r, [row.id]: '' }));
  }
  return <div className="feature-stack">
    <div><Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => go(team)}>Back to {label(team)}</Button></div>
    <Panel><SectionHead title={`${label(team)} team requests`} subtitle="RFI and RFC threads shared by the sending and receiving teams." action={<Button variant="primary" icon={Plus} onClick={() => setCompose(true)}>New request</Button>}/>
      {rows.length ? <div className="team-request-grid">{rows.map(r => <article key={r.id} className={`team-request-card${r.id === focus.id ? ' request-selected' : ''}`}>
        <div className="request-card-top"><Badge tone={r.type === 'RFI' ? 'blue' : 'purple'}>{r.number}</Badge><Badge tone={r.status === 'answered' && r.decision !== 'revision' ? 'blue' : 'amber'}>{r.status === 'answered' ? r.decision === 'confirmed' ? 'Confirmed' : r.decision === 'revision' ? 'Changes requested' : 'Answered' : 'Waiting for reply'}</Badge></div>
        <h3>{r.title}</h3><p className="request-route">{label(r.from)} <ArrowRight size={13}/> {label(r.to)}{r.assignee && ` · ${recipientLabel(r.assignee)}`}{r.due && ` · Due ${fmtDate(r.due)}`}</p><p className="request-detail">{r.detail}</p>
        {r.status === 'answered' ? <div className="shared-reply"><Check size={15}/><div><strong>Response from {label(r.to)}{r.answeredBy && ` · ${r.answeredBy}`}</strong><p>{r.reply}</p></div></div> : r.to === team ? <form className="team-reply-form" onSubmit={e => answer(e,r)}>
          {r.type === 'RFC' && <Field label="Outcome"><select name="decision" defaultValue="confirmed"><option value="confirmed">Confirm</option><option value="revision">Request changes</option></select></Field>}
          <textarea aria-label={`Reply to ${r.number}`} placeholder="Write a reply…" value={reply[r.id] || ''} onChange={e => setReply(all => ({ ...all, [r.id]: e.target.value }))} maxLength={700}/><Button type="submit" icon={Send} disabled={!reply[r.id]?.trim()}>Send reply</Button>
        </form> : <p className="muted small">Waiting on {label(r.to)}. Their reply will appear here.</p>}
      </article>)}</div> : <Empty title="No requests for this team" description="New inquiries and confirmations will show up here, along with their replies." icon={MessageSquare}/>}
    </Panel>
    {compose && <Modal title="New team request" description="Route an RFI (information) or RFC (confirmation) without a separate chat thread." onClose={() => setCompose(false)}><form className="form-grid" onSubmit={send}>
      <Field label="Request type"><select name="type"><option value="RFI">RFI · Information</option><option value="RFC">RFC · Confirmation</option></select></Field>
      <Field label="Send to"><select name="to" defaultValue="project">{Object.keys(DIVISIONS).filter(d => d !== team).map(d => <option value={d} key={d}>{label(d)}</option>)}</select></Field>
      <Field label="Recipient"><select name="assignee"><option value="">Anyone on the team</option>{[...REVIEWERS, ...PEOPLE].map(n => <option key={n} value={n}>{recipientLabel(n)}</option>)}</select></Field>
      <Field label="Reply due"><input type="date" name="due" min={DEMO_TODAY}/></Field>
      <Field label="Subject" required className="span-two"><input autoFocus name="title" required maxLength={110}/></Field>
      <Field label="Details" required className="span-two"><textarea name="detail" required rows={4} maxLength={700}/></Field>
      <div className="form-actions span-two"><Button onClick={() => setCompose(false)}>Cancel</Button><Button type="submit" variant="primary" icon={Send}>Send request</Button></div>
    </form></Modal>}
  </div>;
}
