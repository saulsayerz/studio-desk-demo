import { useState } from 'react';
import { ArrowRight, Check, ChevronRight, ClipboardList, FileText, Sparkles } from 'lucide-react';
import { routeHref, teamFor } from './access.js';
import { DIVISIONS, fmtDate, getAlerts } from './model.js';
import { Button, FolioHead, OptionalFields, Panel, SectionHead } from './ui.jsx';

const examples = [
  { id: 'risks', title: 'What needs attention?', hint: 'Deadlines, conflicts and issues' },
  { id: 'report', title: 'Draft a weekly update', hint: 'Summarize the work you can see' },
  { id: 'contract', title: 'Which contract dates matter?', hint: 'Find dates in saved contract fields' },
  { id: 'requests', title: 'Summarize requests and replies', hint: 'See what’s waiting and what teams decided' },
];

function topicFor(question) {
  if (/\b(rfi|rfc|requests?|replies|reply|threads?)\b/i.test(question)) return 'requests';
  if (/\b(contracts?|agreements?|start date|end date)\b/i.test(question)) return 'contract';
  if (/\b(reports?|summary|draft|weekly update)\b/i.test(question)) return 'report';
  return 'risks';
}

export default function Assistant({ state, project, focus, onOpen }) {
  const team = teamFor(state.viewer);
  const teamName = team && DIVISIONS[team].name;
  const canOpenReports = !team || team === 'project';
  const initial = examples.find(example => example.id === focus.preview) || examples[0];
  const riskQuestion = `What needs attention ${teamName ? `in ${teamName}` : `on ${project.name}`}?`;
  const [turn, setTurn] = useState({ topic: initial.id, question: initial.id === 'risks' ? riskQuestion : initial.title, example: true });
  const [draft, setDraft] = useState('');
  // App passes the same role-scoped records used by Schedule and Inbox.
  const alerts = getAlerts(state, project.id);
  const onProject = r => r.projectId === project.id;
  const tasks = state.tasks.filter(onProject);
  const contracts = [...state.designContracts, ...state.projectContracts].filter(onProject);
  const threads = state.requests.filter(onProject);
  const requests = threads.filter(r => r.status === 'open');
  const nextRequest = requests.find(r => r.due);
  const deliveries = state.deliveries.filter(d => onProject(d) && d.status === 'pending');
  const requestHref = r => routeHref(team || r.to, { tab: 'requests', id: r.id, kind: 'request' });

  function submit(event) {
    event.preventDefault();
    const question = draft.trim();
    if (!question) return;
    setTurn({ question, topic: topicFor(question) });
    setDraft('');
  }

  return <div className="assistant-layout">
    <p className="assistant-label"><Sparkles size={16} aria-hidden="true"/> AI assistant preview</p>
    <FolioHead title="Ask JR" subtitle={`${project.name} · ${teamName || 'All teams'}`}/>
    <p className="assistant-explainer">Try sample replies based on the records you can see. No live AI is connected in this demo.</p>
    <div className="assistant-panel">
      <form className="assistant-form" onSubmit={submit}>
        <input aria-label="Ask a sample question" value={draft} onChange={event => setDraft(event.target.value)} placeholder="What needs attention?" maxLength={160}/>
        <Button type="submit" variant="primary" icon={ArrowRight} disabled={!draft.trim()}>Try it</Button>
      </form>
      <OptionalFields label="Example questions">
        <div className="assistant-choices">{examples.filter(example => example.id !== 'contract' || team !== 'production').map(example => <button type="button" key={example.id}
          onClick={() => setTurn({ question: example.title, topic: example.id, example: true })} aria-pressed={turn.topic === example.id}>
          <strong>{example.title}</strong><span>{example.hint}</span><ChevronRight size={16} aria-hidden="true"/>
        </button>)}</div>
      </OptionalFields>
      <div className="assistant-turn" aria-live="polite">
        <p className="assistant-question">{turn.example && <small>Example question</small>}{turn.question}</p>
        <section className="assistant-response" aria-label="Sample response">
          {turn.topic === 'risks' && <>
            <h2><Sparkles size={18} aria-hidden="true"/>{alerts.length === 0 ? 'No items need attention' : alerts.length === 1 ? 'One item needs attention' : `${alerts.length} items need attention`}</h2>
            {alerts.slice(0, 5).map(a => <button type="button" className="forma-row assistant-source" key={a.id} onClick={() => onOpen(a)}>
              <span className="forma-row-copy"><strong>{a.title}</strong><small>{a.body}</small></span><ChevronRight size={17} className="forma-chevron" aria-hidden="true"/>
            </button>)}
            {nextRequest && <a className="button button-primary assistant-review" href={requestHref(nextRequest)}>Review request</a>}
          </>}
          {turn.topic === 'report' && <>
            <h2>{canOpenReports ? 'Sample weekly draft' : 'Sample weekly update'}</h2>
            <p>{tasks.filter(t => t.status === 'done').length} of {tasks.length} tasks complete. {requests.length} {requests.length === 1 ? 'request awaits' : 'requests await'} a reply.{canOpenReports && ` ${deliveries.length} ${deliveries.length === 1 ? 'delivery awaits' : 'deliveries await'} confirmation.`}</p>
            {alerts.length > 0 && <p>Next follow-up: {alerts[0].title}. {alerts[0].body}</p>}
            {canOpenReports && <a className="button button-secondary" href={routeHref('project', { tab: 'reports' })}>Open weekly reports</a>}
          </>}
          {turn.topic === 'contract' && <>
            <h2>Key dates for {project.name}</h2>
            {contracts.length ? <ul>{contracts.map(c => <li key={c.id}><strong>{c.title}</strong> — {fmtDate(c.start)} to {fmtDate(c.end, { year: true })}.</li>)}</ul>
              : <p>{team === 'production' ? 'Contracts aren’t part of the Production view. Try asking about open work or requests instead.' : 'No contract dates are visible for this project yet.'}</p>}
          </>}
          {turn.topic === 'requests' && <>
            <h2>Request digest</h2><p>{requests.length} waiting for a reply · {threads.length - requests.length} answered</p>
            {threads.length > 0 && <ul>{[...threads].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map(r => <li key={r.id}>
              <a className="text-button" href={requestHref(r)}>{r.number} · {r.title}</a> — {r.status === 'open' ? `Waiting on ${r.assignee || DIVISIONS[r.to]?.name}` : `${r.decision === 'confirmed' ? 'Confirmed' : r.decision === 'revision' ? 'Changes requested' : 'Answered'}: ${r.reply?.slice(0, 160) || 'See thread'}`}
            </li>)}</ul>}
          </>}
        </section>
      </div>
    </div>
    <Panel className="phase-panel"><SectionHead title="What’s planned" eyebrow="Phase 3"/><ul className="phase-items">
      <li><FileText size={18}/><span><strong>Read contracts</strong><small>Extract key dates and terms for a person to verify.</small></span></li>
      <li><ClipboardList size={18}/><span><strong>Draft reports</strong><small>Summarize updates, blockers and next steps from saved records.</small></span></li>
      <li><Check size={18}/><span><strong>Review before changes</strong><small>No calendar changes, payments or messages are sent automatically by this preview.</small></span></li>
    </ul></Panel>
  </div>;
}
