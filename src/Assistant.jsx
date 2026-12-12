import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Sparkles } from 'lucide-react';
import { routeHref, teamFor } from './access.js';
import { DIVISIONS, fmtDate, getAlerts } from './model.js';
import { Button, FolioHead } from './ui.jsx';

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
  if (/\b(attention|overdue|due|deadlines?|conflicts?|blockers?|issues?|risks?|reminders?|delays?|tasks?|priorit(?:y|ies))\b/i.test(question)) return 'risks';
  return null;
}

function SampleReply({ turn, state, project, team, onOpen }) {
  const canOpenReports = !team || team === 'project';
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

  switch (turn.topic) {
    case 'risks': return <>
      <h2>{alerts.length === 0 ? 'No items need attention' : alerts.length === 1 ? 'One item needs attention' : `${alerts.length} items need attention`}</h2>
      {alerts.length > 5 && <p className="assistant-limit">Showing the 5 most urgent items.</p>}
      {alerts.slice(0, 5).map(a => <button type="button" className="forma-row assistant-source" key={a.id} onClick={() => onOpen(a)}>
        <span className="forma-row-copy"><strong>{a.title}</strong><small>{a.body}</small></span><ChevronRight size={17} className="forma-chevron" aria-hidden="true"/>
      </button>)}
      {nextRequest && <a className="button button-primary assistant-review" href={requestHref(nextRequest)}>Review request</a>}
    </>;
    case 'report': return <>
      <h2>{canOpenReports ? 'Sample weekly draft' : 'Sample weekly update'}</h2>
      <p>{tasks.filter(t => t.status === 'done').length} of {tasks.length} tasks complete. {requests.length} {requests.length === 1 ? 'request awaits' : 'requests await'} a reply.{canOpenReports && ` ${deliveries.length} ${deliveries.length === 1 ? 'delivery awaits' : 'deliveries await'} confirmation.`}</p>
      {alerts.length > 0 && <p>Next follow-up: {alerts[0].title}. {alerts[0].body}</p>}
      {canOpenReports && <a className="button button-secondary" href={routeHref('project', { tab: 'reports' })}>Open weekly reports</a>}
    </>;
    case 'contract': return <>
      <h2>Key dates for {project.name}</h2>
      {contracts.length ? <ul>{contracts.map(c => <li key={c.id}><strong>{c.title}</strong> — {fmtDate(c.start)} to {fmtDate(c.end, { year: true })}.</li>)}</ul>
        : <p>{team === 'production' ? 'Contracts aren’t part of the Production view. Try asking about open work or requests instead.' : 'No contract dates are visible for this project yet.'}</p>}
    </>;
    case 'requests': return <>
      <h2>Request digest</h2><p>{requests.length} waiting for a reply · {threads.length - requests.length} answered</p>
      {threads.length > 0 && <ul>{[...threads].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map(r => <li key={r.id}>
        <a className="text-button" href={requestHref(r)}>{r.number} · {r.title}</a> — {r.status === 'open' ? `Waiting on ${r.assignee || DIVISIONS[r.to]?.name}` : `${r.decision === 'confirmed' ? 'Confirmed' : r.decision === 'revision' ? 'Changes requested' : 'Answered'}: ${r.reply?.slice(0, 160) || 'See thread'}`}
      </li>)}</ul>}
    </>;
    default: return <><h2>Try an example question</h2><p>This demo only simulates replies for the topics listed above.</p></>;
  }
}

export default function Assistant({ state, project, focus, onOpen }) {
  const team = teamFor(state.viewer);
  const teamName = team && DIVISIONS[team].name;
  const exampleTurn = example => ({ topic: example.id, question: example.title, example: true });
  const [turn, setTurn] = useState(() => {
    // A checklist deep link already selects a specific example. Plain Ask AI starts blank.
    const preset = examples.find(example => example.id === focus.preview);
    return preset ? exampleTurn(preset) : null;
  });
  const [draft, setDraft] = useState('');
  const resultRef = useRef(null);

  useEffect(() => {
    if (!turn?.interactive || !resultRef.current) return;
    resultRef.current.focus({ preventScroll: true });
    resultRef.current.scrollIntoView({ block: 'start' });
  }, [turn]);

  function submit(event) {
    event.preventDefault();
    const question = draft.trim();
    if (!question) return;
    setTurn({ question, topic: topicFor(question), interactive: true });
    setDraft('');
  }

  return <div className="assistant-layout">
    <p className="assistant-label"><Sparkles size={16} aria-hidden="true"/> AI assistant preview</p>
    <FolioHead title="Ask JR" subtitle={`${project.name} · ${teamName || 'All teams'}`}/>
    <p className="assistant-explainer" id="assistant-preview-info">Ask a question or choose an example. Replies are simulated from the records you can see. No live AI is connected.</p>
    <div className="assistant-panel">
      <form className="assistant-form" onSubmit={submit}>
        <input aria-label="Ask a sample question" aria-describedby="assistant-preview-info" value={draft} onChange={event => setDraft(event.target.value)} placeholder="Ask about this project…" maxLength={160}/>
        <Button type="submit" variant="primary" icon={ArrowRight} disabled={!draft.trim()}>Ask</Button>
      </form>
      <section aria-labelledby="assistant-examples-heading">
        <h2 className="assistant-examples-title" id="assistant-examples-heading">Example questions</h2>
        <div className="assistant-choices">{examples.filter(example => example.id !== 'contract' || team !== 'production').map(example => <button type="button" key={example.id}
          onClick={() => { setDraft(''); setTurn({ ...exampleTurn(example), interactive: true }); }} aria-pressed={Boolean(turn?.example && turn.topic === example.id)}>
          <strong>{example.title}</strong><span>{example.hint}</span><ChevronRight size={16} aria-hidden="true"/>
        </button>)}</div>
      </section>
      {turn && <div className="assistant-turn">
        <p className="assistant-question">{turn.example && <small>Example question</small>}{turn.question}</p>
        <section className="assistant-response" tabIndex={-1} ref={resultRef} aria-labelledby="assistant-reply-label">
          <p className="assistant-reply-label" id="assistant-reply-label"><Sparkles size={16} aria-hidden="true"/> Simulated reply</p>
          <SampleReply turn={turn} state={state} project={project} team={team} onOpen={onOpen}/>
        </section>
      </div>}
    </div>
  </div>;
}
