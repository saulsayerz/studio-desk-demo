import { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronRight, CircleDollarSign, Clock3, FileText, Plus, Sparkles, Users } from 'lucide-react';
import { Avatar, Badge, Button, Empty, Field, Modal, Panel, SectionHead, Tabs } from '../ui.jsx';
import { addDays, currency, daysBetween, DEMO_TODAY, fmtDate, PEOPLE, uid } from '../model.js';
import './design.css';

const isoToday = DEMO_TODAY;
const blankContract = (project) => ({ title: '', reference: '', start: project?.start || isoToday, end: project?.due || addDays(isoToday, 60), note: '', status: 'active', attachment: '' });
const blankTask = () => ({ title: '', owner: PEOPLE[0], start: isoToday, due: addDays(isoToday, 7), note: '' });

export default function Design({ state, project, update, notify, go, focus }) {
  const [tab, setTab] = useState(focus?.tab || 'overview');
  const [modal, setModal] = useState('');
  const [contractForm, setContractForm] = useState(() => blankContract(project));
  const [editing, setEditing] = useState(null);
  const [taskDraft, setTaskDraft] = useState(blankTask);
  const [taskEditing, setTaskEditing] = useState(null);
  const [invoiceDraft, setInvoiceDraft] = useState({ title: '', amount: '', due: addDays(isoToday, 14), status: 'pending' });
  const [minutes, setMinutes] = useState('');
  const [meetingTitle, setMeetingTitle] = useState('Weekly design review');
  const [meetingDate, setMeetingDate] = useState(isoToday);
  const [parsed, setParsed] = useState([]);

  const contracts = (state?.designContracts || []).filter((x) => x.projectId === project?.id);
  const tasks = (state?.tasks || []).filter((x) => x.projectId === project?.id && x.division === 'design');
  const invoices = (state?.invoices || []).filter((x) => x.projectId === project?.id && x.division === 'design');
  const meetings = (state?.meetings || []).filter((x) => x.projectId === project?.id).sort((a, b) => b.date.localeCompare(a.date));
  const activeContract = contracts.find((x) => x.status === 'active');
  const openTasks = tasks.filter((x) => x.status !== 'done');
  const dueSoon = (item) => item.status !== 'done' && item.due && daysBetween(isoToday, item.due) >= 0 && daysBetween(isoToday, item.due) <= 7;
  const urgent = [...tasks.filter(dueSoon), ...invoices.filter((x) => x.status === 'pending' && daysBetween(isoToday, x.due) <= 7)];

  const makeTimeline = () => {
    if (!activeContract) return;
    const duration = Math.max(1, daysBetween(activeContract.start, activeContract.end));
    const stages = [
      ['Kick-off & brief', 0, PEOPLE[0]], ['Concept directions', .18, PEOPLE[1]], ['Design development', .42, PEOPLE[2]],
      ['Client review', .66, PEOPLE[0]], ['Final artwork & handoff', .88, PEOPLE[3]],
    ];
    update((draft) => {
      const existing = draft.tasks.filter((t) => t.projectId === project.id && t.division === 'design');
      for (const [title, ratio, owner] of stages) {
        const start = addDays(activeContract.start, Math.round(duration * ratio));
        const due = addDays(activeContract.start, Math.round(duration * Math.min(1, ratio + .12)));
        const found = existing.find((t) => t.title === title);
        if (found && !found.customized) Object.assign(found, { start, due, owner });
        if (!found) draft.tasks.push({ id: uid('task'), projectId: project.id, title, owner, start, due, status: 'todo', division: 'design', note: 'Suggested timeline — adjust dates and owner as needed.', reminderDays: 2 });
      }
    }, { title: 'Timeline suggested', body: 'Five editable milestones were added from the contract dates.', division: 'design' });
    setTab('tasks');
  };

  const openContract = (item) => { setEditing(item?.id || null); setContractForm(item ? { ...item } : blankContract(project)); setModal('contract'); };
  const saveContract = (event) => {
    event.preventDefault();
    if (!contractForm.title.trim() || !contractForm.start || !contractForm.end) return;
    update((draft) => {
      if (editing) Object.assign(draft.designContracts.find((x) => x.id === editing), contractForm);
      else draft.designContracts.push({ ...contractForm, id: uid('contract'), projectId: project.id });
    }, { title: editing ? 'Contract updated' : 'Contract added', body: contractForm.title, division: 'design' });
    setModal('');
  };
  const openTask = (task) => {
    setTaskEditing(task?.id || null);
    setTaskDraft(task ? { title: task.title, owner: task.owner, start: task.start || task.due, due: task.due, note: task.note || '' } : blankTask());
    setModal('task');
  };
  const addTask = (event) => {
    event.preventDefault(); if (!taskDraft.title.trim() || taskDraft.start > taskDraft.due) return;
    update((draft) => {
      const task = draft.tasks.find(x => x.id === taskEditing);
      if (task) Object.assign(task, taskDraft, { customized: true });
      else draft.tasks.push({ ...taskDraft, id: uid('task'), projectId: project.id, status: 'todo', division: 'design' });
    }, { title: taskEditing ? 'Task dates and details saved' : 'Task added', body: taskDraft.title, division: 'design' });
    setTaskDraft(blankTask()); setTaskEditing(null); setModal('');
  };
  const addInvoice = (event) => {
    event.preventDefault(); if (!invoiceDraft.title.trim() || !invoiceDraft.amount) return;
    update((draft) => draft.invoices.push({ ...invoiceDraft, id: uid('invoice'), projectId: project.id, division: 'design', owner: PEOPLE[0], amount: Number(invoiceDraft.amount) }), { title: 'Invoice reminder added', body: invoiceDraft.title, division: 'design' });
    setInvoiceDraft({ title: '', amount: '', due: addDays(isoToday, 14), status: 'pending' }); setModal('');
  };
  const parseMinutes = () => {
    const lines = minutes.split(/\n|(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    setParsed(lines.slice(0, 5).map((line, i) => {
      const owner = PEOPLE.find((p) => line.toLowerCase().includes(p.toLowerCase())) || PEOPLE[i % PEOPLE.length];
      return { title: line.replace(/^(action|task|follow[- ]?up)\s*:?\s*/i, '').slice(0, 110), owner, due: addDays(meetingDate, 7), selected: true };
    }));
  };
  const saveMeeting = () => {
    const selected = parsed.filter((x) => x.selected);
    const meetingId = uid('meeting');
    update((draft) => {
      draft.meetings.push({ id: meetingId, projectId: project.id, title: meetingTitle, date: meetingDate, notes: minutes });
      for (const task of selected) draft.tasks.push({ id: uid('task'), projectId: project.id, title: task.title, owner: task.owner, start: meetingDate, due: task.due, status: 'todo', division: 'design', note: `Added from meeting ${meetingId}.`, reminderDays: 2 });
    }, { title: 'Meeting saved', body: `${selected.length} follow-up task${selected.length === 1 ? '' : 's'} added to Design tasks.`, division: 'design' });
    setModal(''); setMinutes(''); setParsed([]);
  };
  const changeTask = (id, status) => update((draft) => { const task = draft.tasks.find((x) => x.id === id); if (task) task.status = status; }, { title: 'Task updated', body: 'Progress saved.', division: 'design' });
  const markPaid = (id) => update((draft) => { const invoice = draft.invoices.find((x) => x.id === id); if (invoice) invoice.status = invoice.status === 'paid' ? 'pending' : 'paid'; }, { title: 'Invoice status updated', body: 'Payment reminder updated.', division: 'design' });
  const upcoming = useMemo(() => [...tasks.filter((t) => t.status !== 'done').map((x) => ({ ...x, kind: 'task' })), ...invoices.filter((x) => x.status === 'pending').map((x) => ({ ...x, kind: 'invoice' }))].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4), [tasks, invoices]);

  return <div className="feature-stack design-page">
    <header className="design-hero"><div className="design-hero-copy"><span className="design-eyebrow"><span className="design-dot" /> DESIGN STUDIO</span><h1>Make room for<br /><em>good ideas.</em></h1><p>Contracts, creative milestones, and client follow-through — all in one calm workspace.</p></div><div className="design-hero-aside"><span className="design-kicker">CURRENT PROJECT</span><strong>{project?.name || 'Untitled project'}</strong><span>{project?.client || 'Client'} · {project?.location || '—'}</span><button className="design-link" onClick={() => go?.('calendar')}>Open shared calendar <ChevronRight size={15} /></button></div><span className="design-hero-art" aria-hidden="true">✳</span></header>
    <div className="design-topline"><div><span className="design-overline">WORKSPACE / DESIGN</span><h2>{project?.name || 'Design overview'}</h2></div><div className="design-actions"><Button variant="secondary" icon={FileText} onClick={() => { setParsed([]); setModal('minutes'); }}>Meeting minutes</Button><Button variant="primary" icon={Plus} onClick={() => openContract()}>New contract</Button></div></div>
    <div className="metrics-row design-metrics"><div className="design-metric"><span>ACTIVE CONTRACTS</span><b>{contracts.filter((x) => x.status === 'active').length.toString().padStart(2, '0')}</b><small>{contracts.length} total in this project</small></div><div className="design-metric"><span>OPEN TASKS</span><b>{openTasks.length.toString().padStart(2, '0')}</b><small>{tasks.filter((x) => x.status === 'done').length} completed</small></div><div className="design-metric"><span>UPCOMING DATES</span><b>{urgent.length.toString().padStart(2, '0')}</b><small>Due in the next 7 days</small></div><div className="design-metric"><span>INVOICES TO TRACK</span><b>{invoices.filter((x) => x.status === 'pending').length.toString().padStart(2, '0')}</b><small>Payment reminders</small></div></div>
    <Tabs items={[{ id: 'overview', label: 'Overview' }, { id: 'contracts', label: 'Contracts', count: contracts.length }, { id: 'tasks', label: 'Tasks', count: tasks.length }, { id: 'invoices', label: 'Invoices', count: invoices.length }, { id: 'meetings', label: 'Meeting notes', count: meetings.length }]} active={tab} onChange={setTab} />

    {tab === 'overview' && <div className="feature-grid design-overview-grid"><Panel className="design-panel design-contract-panel"><SectionHead title="Contract & timeline" subtitle="A date-led view of the work ahead." action={<button className="text-button" onClick={() => openContract(activeContract)}>Manage <ChevronRight size={14} /></button>} />{activeContract ? <><div className="design-contract-summary"><div><span className="design-overline">{activeContract.reference || 'ACTIVE AGREEMENT'}</span><h3>{activeContract.title}</h3></div><Badge tone="green">Active</Badge></div><div className="design-date-range"><div><CalendarDays size={16} /><span><small>STARTS</small><b>{fmtDate(activeContract.start, { year: true })}</b></span></div><span className="design-range-line" /><div><Clock3 size={16} /><span><small>HANDOFF</small><b>{fmtDate(activeContract.end, { year: true })}</b></span></div></div><div className="design-timeline-caption"><span>Suggested milestone plan</span><span>{Math.max(1, daysBetween(activeContract.start, activeContract.end))} days</span></div><div className="design-timeline-bars">{tasks.slice(0, 5).map((t, i) => <button key={t.id} title={`${t.title} · ${fmtDate(t.due)}`} onClick={() => setTab('tasks')} className={`design-milestone milestone-${i}`}><span /><b>{t.title}</b><small>{fmtDate(t.due)}</small></button>)}{!tasks.length && <div className="design-timeline-empty">Add a contract, then generate a suggested timeline.</div>}</div><Button variant="secondary" icon={Sparkles} onClick={makeTimeline} disabled={!activeContract}>Suggest editable timeline</Button></> : <Empty title="No active contract yet" description="Add a client agreement to anchor dates and build a suggested timeline." icon={FileText} action={<Button variant="primary" onClick={() => openContract()}>Add a contract</Button>} />}</Panel>
      <Panel className="design-panel design-followup-panel"><SectionHead title="Next up" subtitle="A gentle heads-up on what needs attention." action={<button className="text-button" onClick={() => go?.('calendar')}>Calendar <ChevronRight size={14} /></button>} />{urgent.length > 0 && <div className="design-alert"><Clock3 size={16} /><span><b>{urgent.length} date{urgent.length > 1 ? 's' : ''} approaching</b><small>Review these before they become overdue.</small></span></div>}{upcoming.length ? <div className="design-upcoming-list">{upcoming.map((item) => <div className="design-upcoming" key={item.id}><span className={`design-upcoming-icon ${item.kind}`}>{item.kind === 'invoice' ? <CircleDollarSign size={17} /> : <Check size={17} />}</span><span className="design-upcoming-copy"><b>{item.title}</b><small>{item.kind === 'invoice' ? 'Invoice reminder' : item.owner}</small></span><time>{fmtDate(item.due)}</time></div>)}</div> : <Empty title="Clear skies" description="No upcoming tasks or invoice reminders." icon={Check} />}{invoices.filter((x) => x.status === 'pending').length > 0 && <button className="design-invoice-shortcut" onClick={() => setTab('invoices')}>Review invoice reminders <ChevronRight size={14} /></button>}</Panel>
      <Panel className="design-panel design-meeting-callout"><div className="design-callout-icon"><Users size={20} /></div><div><span className="design-overline">KEEP EVERYONE IN THE LOOP</span><h3>Turn the weekly chat into clear next steps.</h3><p>Paste meeting notes, review suggested owners and dates, then add confirmed actions to the same task list.</p></div><Button variant="secondary" icon={Plus} onClick={() => { setParsed([]); setModal('minutes'); }}>Capture minutes</Button></Panel></div>}

    {tab === 'contracts' && <Panel className="design-panel"><SectionHead title="Client contracts" subtitle="Keep each engagement and its working dates in one place." action={<Button variant="primary" icon={Plus} onClick={() => openContract()}>Add contract</Button>} />{contracts.length ? <div className="design-contract-list">{contracts.map((item) => <article className="design-contract-row" key={item.id}><div className="design-contract-mark">{item.status === 'complete' ? <Check size={18} /> : <FileText size={18} />}</div><div className="design-contract-info"><b>{item.title}</b><span>{item.reference || 'No reference'}{item.note ? ` · ${item.note}` : ''}</span></div><div className="design-contract-dates"><small>START — END</small><b>{fmtDate(item.start, { year: true })} – {fmtDate(item.end, { year: true })}</b></div><Badge tone={item.status === 'active' ? 'green' : item.status === 'complete' ? 'neutral' : 'amber'}>{item.status}</Badge><button className="design-icon-button" aria-label={`Edit ${item.title}`} onClick={() => openContract(item)}>Edit</button></article>)}</div> : <Empty title="Start with an agreement" description="Add the client contract and dates. You can include a reference or an attachment name for the demo." icon={FileText} action={<Button variant="primary" onClick={() => openContract()}>Add contract</Button>} />}</Panel>}

    {tab === 'tasks' && <Panel className="design-panel"><SectionHead title="Design tasks" subtitle="Milestones and follow-ups, with owners and dates you can adjust." action={<Button variant="primary" icon={Plus} onClick={() => openTask()}>Add task</Button>} />{tasks.length ? <TableOfTasks tasks={tasks} changeTask={changeTask} openTask={openTask} dueSoon={dueSoon}/> : <Empty title="Your task list is ready" description="Add a task manually, or suggest a milestone plan from an active contract." icon={Check} action={<Button variant="primary" onClick={() => openTask()}>Add a task</Button>} />}</Panel>}

    {tab === 'invoices' && <Panel className="design-panel"><SectionHead title="Invoice reminders" subtitle="A simple overview of design fees and payment follow-up." action={<Button variant="primary" icon={Plus} onClick={() => setModal('invoice')}>Add invoice</Button>} />{invoices.length ? <div className="design-invoice-list">{invoices.map((invoice) => <div className="design-invoice-row" key={invoice.id}><span className="design-invoice-icon"><CircleDollarSign size={20} /></span><div className="design-invoice-title"><b>{invoice.title}</b><small>{invoice.owner || 'Design team'} · Due {fmtDate(invoice.due, { year: true })}</small></div><strong>{currency(Number(invoice.amount) || 0)}</strong><Badge tone={invoice.status === 'paid' ? 'green' : invoice.status === 'draft' ? 'neutral' : daysBetween(isoToday, invoice.due) < 0 ? 'red' : 'amber'}>{invoice.status === 'pending' && daysBetween(isoToday, invoice.due) < 0 ? 'Overdue' : invoice.status}</Badge><Button variant={invoice.status === 'paid' ? 'ghost' : 'secondary'} onClick={() => markPaid(invoice.id)}>{invoice.status === 'paid' ? 'Mark pending' : 'Mark paid'}</Button></div>)}</div> : <Empty title="No invoices to track" description="Add an invoice amount and due date to keep payment follow-up visible." icon={CircleDollarSign} action={<Button variant="primary" onClick={() => setModal('invoice')}>Add invoice</Button>} />}</Panel>}

    {tab === 'meetings' && <Panel className="design-panel"><SectionHead title="Meeting notes & actions" subtitle="Confirmed follow-ups from your weekly client check-ins." action={<Button variant="primary" icon={Plus} onClick={() => { setParsed([]); setModal('minutes'); }}>Add meeting</Button>} />{meetings.length ? <div className="design-meeting-list">{meetings.map((meeting) => <article className="design-meeting-card" key={meeting.id}><div className="design-meeting-date"><b>{new Date(`${meeting.date}T12:00:00`).toLocaleDateString('en', { day: '2-digit' })}</b><small>{new Date(`${meeting.date}T12:00:00`).toLocaleDateString('en', { month: 'short' })}</small></div><div><span className="design-overline">{fmtDate(meeting.date, { year: true })}</span><h3>{meeting.title}</h3><p>{meeting.notes}</p></div><span className="design-meeting-count">{tasks.filter((x) => x.note === `Added from meeting ${meeting.id}.`).length} tracked actions</span></article>)}</div> : <Empty title="No meeting notes yet" description="Paste the notes from your next weekly check-in and review suggested actions before saving." icon={Users} action={<Button variant="primary" onClick={() => setModal('minutes')}>Capture minutes</Button>} />}</Panel>}

    {modal === 'contract' && <Modal title={editing ? 'Edit contract' : 'New client contract'} description="Set the agreement window. The suggested timeline stays editable." onClose={() => setModal('')}><form className="design-form" onSubmit={saveContract}><Field label="Contract name" required><input required value={contractForm.title} onChange={(e) => setContractForm({ ...contractForm, title: e.target.value })} placeholder="e.g. Brand identity & launch" /></Field><div className="form-grid"><Field label="Reference"><input value={contractForm.reference || ''} onChange={(e) => setContractForm({ ...contractForm, reference: e.target.value })} placeholder="PO or agreement no." /></Field><Field label="Status"><select value={contractForm.status} onChange={(e) => setContractForm({ ...contractForm, status: e.target.value })}><option value="active">Active</option><option value="draft">Draft</option><option value="complete">Complete</option></select></Field><Field label="Start date" required><input type="date" required value={contractForm.start} onChange={(e) => setContractForm({ ...contractForm, start: e.target.value })} /></Field><Field label="End date" required><input type="date" required min={contractForm.start} value={contractForm.end} onChange={(e) => setContractForm({ ...contractForm, end: e.target.value })} /></Field></div><Field label="Note"><input value={contractForm.note || ''} onChange={(e) => setContractForm({ ...contractForm, note: e.target.value })} placeholder="Optional project context" /></Field><Field label="Attachment name" hint="Demo only — no file upload or external storage."><input value={contractForm.attachment || ''} onChange={(e) => setContractForm({ ...contractForm, attachment: e.target.value })} placeholder="e.g. signed-agreement.pdf" /></Field><div className="form-actions"><Button variant="ghost" type="button" onClick={() => setModal('')}>Cancel</Button><Button variant="primary" type="submit">Save contract</Button></div></form></Modal>}
    {modal === 'task' && <Modal title={taskEditing ? 'Edit task or milestone' : 'Add a design task'} description="The shared calendar uses the due date you save here." onClose={() => setModal('')}><form className="design-form" onSubmit={addTask}><Field label="Task" required><input required value={taskDraft.title} onChange={(e) => setTaskDraft({ ...taskDraft, title: e.target.value })} placeholder="What needs doing?" /></Field><Field label="Owner"><select value={taskDraft.owner} onChange={(e) => setTaskDraft({ ...taskDraft, owner: e.target.value })}>{PEOPLE.map((person) => <option key={person}>{person}</option>)}</select></Field><div className="form-grid"><Field label="Start date"><input required type="date" value={taskDraft.start} onChange={(e) => setTaskDraft({ ...taskDraft, start: e.target.value })} /></Field><Field label="Due date"><input required min={taskDraft.start} type="date" value={taskDraft.due} onChange={(e) => setTaskDraft({ ...taskDraft, due: e.target.value })} /></Field></div><Field label="Follow-up"><textarea value={taskDraft.note} onChange={(e) => setTaskDraft({ ...taskDraft, note: e.target.value })} rows={3} maxLength={500}/></Field><div className="form-actions"><Button variant="ghost" type="button" onClick={() => setModal('')}>Cancel</Button><Button variant="primary" type="submit">{taskEditing ? 'Save task' : 'Add task'}</Button></div></form></Modal>}
    {modal === 'invoice' && <Modal title="Add invoice reminder" description="Track a payment due date locally in this demo." onClose={() => setModal('')}><form className="design-form" onSubmit={addInvoice}><Field label="Invoice description" required><input required value={invoiceDraft.title} onChange={(e) => setInvoiceDraft({ ...invoiceDraft, title: e.target.value })} placeholder="e.g. Design phase 01" /></Field><div className="form-grid"><Field label="Amount (IDR)" required><input required type="number" min="0" value={invoiceDraft.amount} onChange={(e) => setInvoiceDraft({ ...invoiceDraft, amount: e.target.value })} placeholder="12500000" /></Field><Field label="Due date" required><input required type="date" value={invoiceDraft.due} onChange={(e) => setInvoiceDraft({ ...invoiceDraft, due: e.target.value })} /></Field></div><div className="form-actions"><Button variant="ghost" type="button" onClick={() => setModal('')}>Cancel</Button><Button variant="primary" type="submit">Save reminder</Button></div></form></Modal>}
    {modal === 'minutes' && <Modal wide title="Turn meeting notes into next steps" description="Paste notes, review the demo suggestions, and confirm what becomes a tracked task." onClose={() => setModal('')}><div className="design-form"><div className="form-grid"><Field label="Meeting title"><input value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)} /></Field><Field label="Meeting date"><input type="date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} /></Field></div><Field label="Meeting notes" hint="Demo parsing splits notes into candidate actions. Nothing is saved until you confirm."><textarea rows="5" value={minutes} onChange={(e) => { setMinutes(e.target.value); setParsed([]); }} placeholder={'Paste meeting notes…\nExample: Maya to share the revised moodboard by Friday.\nNico to confirm the print estimate.'} /></Field>{parsed.length === 0 ? <Button variant="secondary" icon={Sparkles} disabled={!minutes.trim()} onClick={parseMinutes}>Suggest follow-up tasks</Button> : <div className="design-parse-review"><div className="design-parse-heading"><b>Suggested follow-ups</b><span>Review or uncheck anything that should stay a note.</span></div>{parsed.map((task, i) => <label className="design-parse-row" key={`${task.title}-${i}`}><input type="checkbox" checked={task.selected} onChange={(e) => setParsed(parsed.map((x, j) => j === i ? { ...x, selected: e.target.checked } : x))} /><span className="design-parse-title">{task.title}</span><select aria-label="Suggested task owner" value={task.owner} onChange={(e) => setParsed(parsed.map((x, j) => j === i ? { ...x, owner: e.target.value } : x))}>{PEOPLE.map((p) => <option key={p}>{p}</option>)}</select><input aria-label="Suggested task due date" type="date" value={task.due} onChange={(e) => setParsed(parsed.map((x, j) => j === i ? { ...x, due: e.target.value } : x))} /></label>)}</div>}<div className="form-actions"><Button variant="ghost" onClick={() => setModal('')}>Cancel</Button><Button variant="primary" disabled={!minutes.trim()} onClick={saveMeeting}>Save notes & {parsed.filter((x) => x.selected).length} tasks</Button></div></div></Modal>}
  </div>;
}

function TableOfTasks({ tasks, changeTask, openTask, dueSoon }) {
  return <div className="table-wrap design-table-wrap"><table className="data-table design-table"><thead><tr><th>Task</th><th>Owner</th><th>Due date</th><th>Status</th><th>Reminder</th><th><span className="sr-only">Edit task</span></th></tr></thead><tbody>{tasks.map(task => <tr key={task.id}>
    <td><b>{task.title}</b>{task.note && <small className="design-task-note">{task.note}</small>}</td>
    <td><span className="design-owner"><Avatar name={task.owner} size="sm"/>{task.owner}</span></td><td>{fmtDate(task.due, { year: true })}</td>
    <td><select className="design-status-select" aria-label={`Status for ${task.title}`} value={task.status} onChange={e => changeTask(task.id,e.target.value)}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></td>
    <td>{task.status !== 'done' && (task.due < isoToday ? <Badge tone="red">Overdue</Badge> : dueSoon(task) && <Badge tone="amber">Due soon</Badge>)}</td>
    <td><button className="text-button" onClick={() => openTask(task)} aria-label={`Edit ${task.title}`}>Edit</button></td>
  </tr>)}</tbody></table></div>;
}
