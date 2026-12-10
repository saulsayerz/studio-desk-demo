import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronRight, CircleDollarSign, Clock3, FileText, Plus, Sparkles, Users } from 'lucide-react';
import { Avatar, Badge, Button, Empty, Field, Modal, Panel, SectionHead } from '../ui.jsx';
import { TEAM_MEMBERS, teamOwners, teamSection } from '../access.js';
import { addDays, currency, daysBetween, DEMO_TODAY, designMilestones, fmtDate, paymentDue, uid } from '../model.js';
import './design.css';

const isoToday = DEMO_TODAY;
const blankContract = (project) => ({ title: '', reference: '', start: project?.start || isoToday, end: project?.due || addDays(isoToday, 60), note: '', status: 'active', attachment: '' });
const designers = TEAM_MEMBERS.design;
const blankTask = (owner = designers[0]) => ({ title: '', owner, start: isoToday, due: addDays(isoToday, 7), note: '' });

export default function Design({ state, project, update, go, focus }) {
  const [tab] = teamSection('design', focus.tab);
  const showSection = tab => go('design', { tab });
  const defaultOwner = designers.includes(state.viewer) ? state.viewer : designers[0];
  const [modal, setModal] = useState('');
  const [contractForm, setContractForm] = useState(() => blankContract(project));
  const [editing, setEditing] = useState(null);
  const [taskDraft, setTaskDraft] = useState(blankTask);
  const [taskEditing, setTaskEditing] = useState(null);
  const [meetingEditing, setMeetingEditing] = useState(null);
  const [invoiceDraft, setInvoiceDraft] = useState({ title: '', amount: '', due: addDays(isoToday, 14), status: 'pending', milestoneId: '' });
  const [invoiceEditing, setInvoiceEditing] = useState(null);
  const [minutes, setMinutes] = useState('');
  const [meetingTitle, setMeetingTitle] = useState('Weekly design review');
  const [meetingDate, setMeetingDate] = useState(isoToday);
  const [parsed, setParsed] = useState([]);
  const [importError, setImportError] = useState('');

  useEffect(() => {
    if (!focus?.id) return;
    document.getElementById(`design-${focus.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [focus?.id, tab]);

  const contracts = (state?.designContracts || []).filter((x) => x.projectId === project?.id);
  const tasks = (state?.tasks || []).filter((x) => x.projectId === project?.id && x.division === 'design');
  const invoices = (state?.invoices || []).filter((x) => x.projectId === project?.id && x.division === 'design');
  const meetings = (state?.meetings || []).filter((x) => x.projectId === project?.id).sort((a, b) => b.date.localeCompare(a.date));
  const activeContract = contracts.find((x) => x.status === 'active');
  const milestones = tasks.filter((task) => task.milestoneKey && task.contractId && task.projectId === project?.id);
  const invoiceDue = (invoice) => paymentDue(state, invoice) || invoice.due;
  const leadDays = (item) => item.reminderDays != null && Number.isFinite(Number(item.reminderDays)) ? Number(item.reminderDays) : Number(state?.preferences?.remindBefore ?? 3);
  const isOpen = item => ['todo', 'in-progress', 'pending'].includes(item.status);
  const isNearDue = item => isOpen(item) && daysBetween(isoToday, item.due) >= 0 && daysBetween(isoToday, item.due) <= leadDays(item);
  const isOverdue = item => isOpen(item) && daysBetween(isoToday, item.due) < 0;
  const urgent = [...tasks.filter((x) => isOverdue(x) || isNearDue(x)), ...invoices.filter((x) => x.status === 'pending' && (isOverdue({ ...x, due: invoiceDue(x) }) || isNearDue({ ...x, due: invoiceDue(x) })))];

  const makeTimeline = (contract = activeContract) => {
    if (!contract) return;
    const stages = designMilestones(contract);
    update((draft) => {
      const existing = draft.tasks.filter((t) => t.projectId === project.id && t.division === 'design');
      for (const stage of stages) {
        const found = existing.find(t => t.milestoneKey === stage.milestoneKey && t.contractId === contract.id)
          || existing.find(t => t.title === stage.title && !t.contractId && (t.customized || t.note?.startsWith('Suggested timeline')));
        if (found) {
          if (found.customized || found.status !== 'todo') Object.assign(found, { milestoneKey: stage.milestoneKey, contractId: contract.id });
          else Object.assign(found, stage);
        } else draft.tasks.push({ id: uid('task'), projectId: project.id, status: 'todo', division: 'design', note: '', ...stage });
      }
    }, { title: 'Timeline ready', body: 'Milestones use the contract dates and can be adjusted.', division: 'design' });
    showSection('tasks');
  };

  const openContract = (item) => { setEditing(item?.id || null); setContractForm(item ? { ...item } : blankContract(project)); setModal('contract'); };
  const saveContract = (event) => {
    event.preventDefault();
    if (!contractForm.title.trim() || !contractForm.start || !contractForm.end) return;
    const contractId = editing || uid('contract');
    update((draft) => {
      if (editing) Object.assign(draft.designContracts.find((x) => x.id === editing), contractForm);
      else draft.designContracts.push({ ...contractForm, id: contractId, projectId: project.id });
    }, { title: editing ? 'Contract updated' : 'Contract added', body: contractForm.title, division: 'design', kind: 'contract', itemId: contractId, tab: 'contracts' });
    setModal('');
  };
  const openTask = (task) => {
    setTaskEditing(task?.id || null);
    setTaskDraft(task ? { title: task.title, owner: task.owner || defaultOwner, start: task.start || task.due, due: task.due, note: task.note || '', reminderDays: task.reminderDays != null && Number.isFinite(Number(task.reminderDays)) ? Number(task.reminderDays) : Number(state?.preferences?.remindBefore ?? 3), status: task.status || 'todo', milestoneKey: task.milestoneKey, contractId: task.contractId } : { ...blankTask(defaultOwner), reminderDays: Number(state?.preferences?.remindBefore ?? 3) });
    setModal('task');
  };
  const addTask = (event) => {
    event.preventDefault(); if (!taskDraft.title.trim() || taskDraft.start > taskDraft.due) return;
    const taskId = taskEditing || uid('task');
    update((draft) => {
      const task = draft.tasks.find(x => x.id === taskEditing);
      if (task) Object.assign(task, taskDraft, { customized: true });
      else draft.tasks.push({ ...taskDraft, id: taskId, projectId: project.id, status: 'todo', division: 'design' });
    }, { title: taskEditing ? 'Task dates and details saved' : 'Task added', body: taskDraft.title, division: 'design', kind: 'task', itemId: taskId, tab: 'tasks' });
    setTaskDraft(blankTask()); setTaskEditing(null); setModal('');
  };
  const openInvoice = (invoice) => {
    setInvoiceEditing(invoice?.id || null);
    setInvoiceDraft(invoice ? { ...invoice, amount: String(invoice.amount ?? ''), milestoneId: invoice.milestoneId || '' } : { title: '', amount: '', due: addDays(isoToday, 14), status: 'pending', milestoneId: '' });
    setModal('invoice');
  };
  const addInvoice = (event) => {
    event.preventDefault(); if (!invoiceDraft.title.trim() || !invoiceDraft.amount) return;
    const invoiceId = invoiceEditing || uid('invoice');
    const record = { ...invoiceDraft, milestoneId: invoiceDraft.milestoneId || undefined, id: invoiceId, projectId: project.id, division: 'design', owner: invoiceDraft.owner || defaultOwner, amount: Number(invoiceDraft.amount) };
    update((draft) => { const existing = draft.invoices.find(x => x.id === invoiceEditing); if (existing) Object.assign(existing, record); else draft.invoices.push(record); }, { title: invoiceEditing ? 'Invoice reminder updated' : 'Invoice reminder added', body: invoiceDraft.title, division: 'design', kind: 'invoice', itemId: invoiceId, tab: 'invoices' });
    setInvoiceDraft({ title: '', amount: '', due: addDays(isoToday, 14), status: 'pending', milestoneId: '' }); setInvoiceEditing(null); setModal('');
  };
  const parseMinutes = () => {
    if (!meetingDate) return;
    const lines = minutes.split(/\n|(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    setParsed(lines.slice(0, 5).map((line, i) => {
      const owner = designers.find((p) => line.toLowerCase().includes(p.toLowerCase())) || designers[i % designers.length];
      const explicitDate = line.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
      const cleanTitle = line.replace(/\s+(?:by\s+)?\b\d{4}-\d{2}-\d{2}\b/g, '').replace(/^(action|task|follow[- ]?up)\s*:?\s*/i, '').replace(new RegExp(String.raw`^${owner}\s+(?:to\s+)?`, 'i'), '').replace(/[.!\s]+$/, '').trim();
      return { title: (cleanTitle || line).slice(0, 110), owner, due: explicitDate && explicitDate >= meetingDate ? explicitDate : addDays(meetingDate, 7), selected: true };
    }));
  };
  const importMeetingFile = async (event) => {
    const file = event.target.files?.[0]; event.target.value = ''; setImportError('');
    if (!file) return;
    if (file.size > 50 * 1024) { setImportError('Choose a .txt file under 50 KB.'); return; }
    if (!file.name.toLowerCase().endsWith('.txt') && file.type !== 'text/plain') { setImportError('Choose a plain-text .txt file.'); return; }
    try { setMinutes(await file.text()); setParsed([]); }
    catch { setImportError('Could not open this file. Paste the notes instead.'); }
  };
  const saveMeeting = () => {
    if (!meetingTitle.trim() || !meetingDate || !minutes.trim()) return;
    const selected = parsed.filter(t => t.selected && t.title && t.due && t.due >= meetingDate);
    const meetingId = meetingEditing || uid('meeting');
    update((draft) => {
      const meeting = draft.meetings.find((x) => x.id === meetingId);
      const record = { id: meetingId, projectId: project.id, title: meetingTitle, date: meetingDate, notes: minutes };
      if (meeting) Object.assign(meeting, record); else draft.meetings.push(record);
      for (const task of selected) if (!draft.tasks.some(t => t.meetingId === meetingId && t.title === task.title)) draft.tasks.push({ id: uid('task'), projectId: project.id, title: task.title, owner: task.owner, start: meetingDate, due: task.due, status: 'todo', division: 'design', note: '', meetingId });
    }, { title: 'Meeting notes saved', body: meetingTitle, division: 'design', kind: 'meeting', itemId: meetingId, tab: 'meetings' });
    setModal(''); setMinutes(''); setParsed([]); setMeetingEditing(null);
  };
  const changeTask = (id, status) => update((draft) => { const task = draft.tasks.find((x) => x.id === id); if (task) task.status = status; }, { title: 'Task updated', body: 'Progress saved.', division: 'design', kind: 'task', itemId: id, tab: 'tasks' });
  const markPaid = (id) => update((draft) => { const invoice = draft.invoices.find((x) => x.id === id); if (invoice) invoice.status = invoice.status === 'paid' ? 'pending' : 'paid'; }, { title: 'Invoice status updated', body: 'Payment reminder updated.', division: 'design' });
  const upcoming = useMemo(() => [...tasks.filter((t) => t.status !== 'done').map((x) => ({ ...x, kind: 'task' })), ...invoices.filter((x) => x.status === 'pending').map((x) => ({ ...x, due: invoiceDue(x), kind: 'invoice', sourceMilestone: milestones.find(m => m.id === x.milestoneId) }))].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4), [tasks, invoices, state, milestones]);

  return <div className="feature-stack design-page">
    {tab === 'overview' && <div className="design-actions"><Button variant="secondary" icon={FileText} onClick={() => { setParsed([]); setModal('minutes'); }}>Meeting minutes</Button><Button variant="primary" icon={Plus} onClick={() => openContract()}>New contract</Button></div>}

    {tab === 'overview' && <div className="feature-grid design-overview-grid"><Panel className="design-panel design-contract-panel"><SectionHead title="Contract & timeline" action={<button className="text-button" onClick={() => showSection('contracts')}>Contracts <ChevronRight size={14} /></button>} />{activeContract ? <><div className="design-contract-summary"><div><span className="design-overline">{activeContract.reference || 'Active agreement'}</span><h3>{activeContract.title}</h3></div><Badge tone="blue">Active</Badge></div><div className="design-date-range"><div><CalendarDays size={16} /><span><small>Start</small><b>{fmtDate(activeContract.start, { year: true })}</b></span></div><span className="design-range-line" /><div><Clock3 size={16} /><span><small>Handoff</small><b>{fmtDate(activeContract.end, { year: true })}</b></span></div></div><div className="design-timeline-caption"><strong>Milestones</strong></div><div className="design-timeline-bars">{tasks.filter(t => t.milestoneKey && t.contractId === activeContract.id).sort((a,b) => a.due.localeCompare(b.due)).map(t => <button key={t.id} type="button" onClick={() => openTask(t)} className="design-milestone"><span aria-hidden="true"/><b>{t.title}</b><small>{fmtDate(t.start)} – {fmtDate(t.due)}</small></button>)}{!tasks.some(t => t.milestoneKey && t.contractId === activeContract.id) && <p className="design-timeline-empty">No milestones yet.</p>}</div><Button variant="secondary" onClick={() => makeTimeline()}>Suggest editable timeline</Button></> : <Empty title="No active contract yet" description="Add a client agreement to set the timeline dates." icon={FileText} action={<Button variant="primary" onClick={() => openContract()}>Add a contract</Button>} />}</Panel>
      <Panel className="design-panel design-followup-panel"><SectionHead title="Upcoming dates" action={<button className="text-button" onClick={() => go('calendar')}>Calendar <ChevronRight size={14} /></button>} />{urgent.length > 0 && <div className="design-alert"><Clock3 size={16} /><b>{urgent.length} due soon or overdue</b></div>}{upcoming.length ? <div className="design-upcoming-list">{upcoming.map(item => <div className="design-upcoming" key={item.id}><span className={`design-upcoming-icon ${item.kind}`}>{item.kind === 'invoice' ? <CircleDollarSign size={17} /> : <Check size={17} />}</span><span className="design-upcoming-copy"><b>{item.title}</b><small>{item.kind === 'invoice' ? `Invoice${item.sourceMilestone ? ` · ${item.sourceMilestone.title}` : ''}` : item.owner}</small></span><time className={isOverdue(item) ? 'text-red' : ''} dateTime={item.due}>{fmtDate(item.due)}</time></div>)}</div> : <Empty title="No upcoming dates" description="Open tasks and invoice due dates will appear here." icon={Check} />}{invoices.some(x => x.status === 'pending') && <button className="text-button design-invoice-shortcut" onClick={() => showSection('invoices')}>Review invoice reminders <ChevronRight size={14} /></button>}</Panel>
</div>}

    {tab === 'contracts' && <Panel className="design-panel"><SectionHead title="Client contracts" subtitle="Keep each engagement and its working dates in one place." action={<Button variant="primary" icon={Plus} onClick={() => openContract()}>Add contract</Button>} />{contracts.length ? <div className="design-contract-list">{contracts.map((item) => <article className="design-contract-row" id={`design-${item.id}`} key={item.id}><div className="design-contract-mark">{item.status === 'complete' ? <Check size={18} /> : <FileText size={18} />}</div><div className="design-contract-info"><b>{item.title}</b><span>{item.reference || 'No reference'}{item.note ? ` · ${item.note}` : ''}</span></div><div className="design-contract-dates"><small>START — END</small><b>{fmtDate(item.start, { year: true })} – {fmtDate(item.end, { year: true })}</b></div><Badge tone={item.status === 'active' ? 'blue' : item.status === 'complete' ? 'neutral' : 'amber'}>{item.status}</Badge><button className="design-icon-button" aria-label={`Edit ${item.title}`} onClick={() => openContract(item)}>Edit</button></article>)}</div> : <Empty title="Start with an agreement" description="Add the client contract and dates. You can include a reference or an attachment name for the demo." icon={FileText} action={<Button variant="primary" onClick={() => openContract()}>Add contract</Button>} />}</Panel>}

    {tab === 'tasks' && <Panel className="design-panel"><SectionHead title="Design tasks" subtitle="Milestones and follow-ups, with owners and dates you can adjust." action={<Button variant="primary" icon={Plus} onClick={() => openTask()}>Add task</Button>} />{tasks.length ? <TableOfTasks tasks={tasks} changeTask={changeTask} openTask={openTask} isNearDue={isNearDue} isOverdue={isOverdue} reminderDefault={state?.preferences?.remindBefore ?? 3}/> : <Empty title="Your task list is ready" description="Add a task manually, or suggest a milestone plan from an active contract." icon={Check} action={<Button variant="primary" onClick={() => openTask()}>Add a task</Button>} />}</Panel>}

    {tab === 'invoices' && <Panel className="design-panel"><SectionHead title="Invoice reminders" subtitle="A simple overview of design fees and payment follow-up." action={<Button variant="primary" icon={Plus} onClick={() => openInvoice()}>Add invoice</Button>} />{invoices.length ? <div className="design-invoice-list">{invoices.map((invoice) => <div className="design-invoice-row" id={`design-${invoice.id}`} key={invoice.id}><span className="design-invoice-icon"><CircleDollarSign size={20} /></span><div className="design-invoice-title"><b>{invoice.title}</b><small>{invoice.owner || 'Design team'} · Due {fmtDate(invoiceDue(invoice), { year: true })}{invoice.milestoneId && milestones.find(m => m.id === invoice.milestoneId) ? ` · ${milestones.find(m => m.id === invoice.milestoneId).title}` : ''} · {isOverdue({ ...invoice, due: invoiceDue(invoice) }) ? 'Overdue' : isNearDue({ ...invoice, due: invoiceDue(invoice) }) ? 'Near due' : `${Number.isFinite(Number(invoice.reminderDays)) ? Number(invoice.reminderDays) : Number(state?.preferences?.remindBefore ?? 3)}d reminder`}</small></div><strong>{currency(Number(invoice.amount) || 0)}</strong><Badge tone={invoice.status === 'paid' ? 'blue' : invoice.status === 'draft' ? 'neutral' : daysBetween(isoToday, invoiceDue(invoice)) < 0 ? 'red' : 'amber'}>{invoice.status === 'pending' && daysBetween(isoToday, invoiceDue(invoice)) < 0 ? 'Overdue' : invoice.status}</Badge><Button variant="ghost" onClick={() => openInvoice(invoice)}>Edit</Button><Button variant={invoice.status === 'paid' ? 'ghost' : 'secondary'} onClick={() => markPaid(invoice.id)}>{invoice.status === 'paid' ? 'Mark pending' : 'Mark paid'}</Button></div>)}</div> : <Empty title="No invoices to track" description="Add an invoice amount and due date to keep payment follow-up visible." icon={CircleDollarSign} action={<Button variant="primary" onClick={() => openInvoice()}>Add invoice</Button>} />}</Panel>}

    {tab === 'meetings' && <Panel className="design-panel"><SectionHead title="Meeting notes & actions" subtitle="Confirmed follow-ups from your weekly client check-ins." action={<Button variant="primary" icon={Plus} onClick={() => { setParsed([]); setModal('minutes'); }}>Add meeting</Button>} />{meetings.length ? <div className="design-meeting-list">{meetings.map((meeting) => <article className="design-meeting-card" id={`design-${meeting.id}`} key={meeting.id}><div className="design-meeting-date"><b>{new Date(`${meeting.date}T12:00:00`).toLocaleDateString('en', { day: '2-digit' })}</b><small>{new Date(`${meeting.date}T12:00:00`).toLocaleDateString('en', { month: 'short' })}</small></div><div><span className="design-overline">{fmtDate(meeting.date, { year: true })}</span><h3>{meeting.title}</h3><p>{meeting.notes}</p></div><span className="design-meeting-count">{tasks.filter((x) => x.meetingId === meeting.id || x.note === `Added from meeting ${meeting.id}.`).length} tracked actions</span><button className="text-button" onClick={() => { setMeetingEditing(meeting.id); setMeetingTitle(meeting.title); setMeetingDate(meeting.date); setMinutes(meeting.notes || ''); setParsed([]); setModal('minutes'); }}>Edit notes</button></article>)}</div> : <Empty title="No meeting notes yet" description="Paste the notes from your next weekly check-in and review suggested actions before saving." icon={Users} action={<Button variant="primary" onClick={() => setModal('minutes')}>Capture minutes</Button>} />}</Panel>}

    {modal === 'contract' && <Modal title={editing ? 'Edit contract' : 'New client contract'} description="Set the agreement window. The suggested timeline stays editable." onClose={() => setModal('')}><form className="design-form" onSubmit={saveContract}><Field label="Contract name" required><input required value={contractForm.title} onChange={(e) => setContractForm({ ...contractForm, title: e.target.value })} placeholder="e.g. Brand identity & launch" /></Field><div className="form-grid"><Field label="Reference"><input value={contractForm.reference || ''} onChange={(e) => setContractForm({ ...contractForm, reference: e.target.value })} placeholder="PO or agreement no." /></Field><Field label="Status"><select value={contractForm.status} onChange={(e) => setContractForm({ ...contractForm, status: e.target.value })}><option value="active">Active</option><option value="draft">Draft</option><option value="complete">Complete</option></select></Field><Field label="Start date" required><input type="date" required value={contractForm.start} onChange={(e) => setContractForm({ ...contractForm, start: e.target.value })} /></Field><Field label="End date" required><input type="date" required min={contractForm.start} value={contractForm.end} onChange={(e) => setContractForm({ ...contractForm, end: e.target.value })} /></Field></div><Field label="Note"><input value={contractForm.note || ''} onChange={(e) => setContractForm({ ...contractForm, note: e.target.value })} placeholder="Optional project context" /></Field><Field label="Attachment name" hint="Demo only — no file upload or external storage."><input value={contractForm.attachment || ''} onChange={(e) => setContractForm({ ...contractForm, attachment: e.target.value })} placeholder="e.g. signed-agreement.pdf" /></Field><div className="form-actions"><Button variant="ghost" type="button" onClick={() => setModal('')}>Cancel</Button><Button variant="primary" type="submit">Save contract</Button></div></form></Modal>}
    {modal === 'task' && <Modal title={taskEditing ? 'Edit task or milestone' : 'Add a design task'} description="The calendar uses the due date you save here." onClose={() => setModal('')}>
      <form className="design-form" onSubmit={addTask}>
        <Field label="Task" required><input required value={taskDraft.title} onChange={e => setTaskDraft({ ...taskDraft, title: e.target.value })} placeholder="What needs doing?"/></Field>
        <Field label="Owner"><select value={taskDraft.owner} onChange={e => setTaskDraft({ ...taskDraft, owner: e.target.value })}>{teamOwners('design', tasks.find(t => t.id === taskEditing)?.owner).map(person => <option key={person}>{person}</option>)}</select></Field>
        <div className="form-grid"><Field label="Start date"><input required type="date" value={taskDraft.start} onChange={e => setTaskDraft({ ...taskDraft, start: e.target.value })}/></Field><Field label="Due date"><input required min={taskDraft.start} type="date" value={taskDraft.due} onChange={e => setTaskDraft({ ...taskDraft, due: e.target.value })}/></Field></div>
        <Field label="Remind me" hint="Days before due; uses your default if left blank."><input type="number" min="0" max="365" value={taskDraft.reminderDays ?? ''} onChange={e => setTaskDraft({ ...taskDraft, reminderDays: e.target.value === '' ? undefined : Number(e.target.value) })}/></Field>
        <Field label="Follow-up"><textarea value={taskDraft.note} onChange={e => setTaskDraft({ ...taskDraft, note: e.target.value })} rows={3} maxLength={500}/></Field>
        <div className="form-actions"><Button variant="ghost" onClick={() => setModal('')}>Cancel</Button><Button variant="primary" type="submit">{taskEditing ? 'Save task' : 'Add task'}</Button></div>
      </form>
    </Modal>}
    {modal === 'invoice' && <Modal title={invoiceEditing ? 'Edit invoice reminder' : 'Add invoice reminder'} description="Track a payment due date locally in this demo." onClose={() => setModal('')}><form className="design-form" onSubmit={addInvoice}><Field label="Invoice description" required><input required value={invoiceDraft.title} onChange={(e) => setInvoiceDraft({ ...invoiceDraft, title: e.target.value })} placeholder="e.g. Design phase 01" /></Field><div className="form-grid"><Field label="Amount (IDR)" required><input required type="number" min="0" value={invoiceDraft.amount} onChange={(e) => setInvoiceDraft({ ...invoiceDraft, amount: e.target.value })} placeholder="12500000" /></Field><Field label="Due date" required><input required type="date" value={invoiceDraft.due} onChange={(e) => setInvoiceDraft({ ...invoiceDraft, due: e.target.value })} /></Field></div><Field label="Link to milestone" hint="Optional; the milestone's current due date will be used."><select value={invoiceDraft.milestoneId || ''} onChange={e => setInvoiceDraft({ ...invoiceDraft, milestoneId: e.target.value })}><option value="">No milestone · use invoice due date</option>{milestones.map(m => <option key={m.id} value={m.id}>{m.title} · {fmtDate(m.due)}</option>)}</select></Field><Field label="Remind me" hint="Days before due; leave blank to use your default."><input type="number" min="0" max="365" value={invoiceDraft.reminderDays ?? ''} onChange={(e) => setInvoiceDraft({ ...invoiceDraft, reminderDays: e.target.value === '' ? undefined : Number(e.target.value) })} /></Field><div className="form-actions"><Button variant="ghost" type="button" onClick={() => setModal('')}>Cancel</Button><Button variant="primary" type="submit">{invoiceEditing ? 'Save changes' : 'Save reminder'}</Button></div></form></Modal>}
    {modal === 'minutes' && <Modal wide title="Turn meeting notes into next steps" description="Paste notes, review the demo suggestions, and confirm what becomes a tracked task." onClose={() => setModal('')}>
      <div className="design-form">
        <div className="form-grid"><Field label="Meeting title"><input value={meetingTitle} onChange={e => setMeetingTitle(e.target.value)}/></Field><Field label="Meeting date"><input type="date" value={meetingDate} onChange={e => setMeetingDate(e.target.value)}/></Field></div>
        <Field label="Meeting notes" hint="Demo parsing splits notes into candidate actions. Nothing is saved until you confirm."><textarea rows="5" value={minutes} onChange={e => { setMinutes(e.target.value); setParsed([]); }} placeholder={'Paste meeting notes…\nExample: Maya to share the revised moodboard by Friday.\nNico to confirm the print estimate.'}/></Field>
        <div><label className="text-button">Import .txt notes <input type="file" accept=".txt,text/plain" onChange={importMeetingFile}/></label><small>Plain text only · up to 50 KB · stays in this browser.</small>{importError && <p role="alert">{importError}</p>}</div>
        {parsed.length === 0 ? <Button variant="secondary" icon={Sparkles} disabled={!minutes.trim()} onClick={parseMinutes}>Suggest follow-up tasks</Button> : <div className="design-parse-review">
          <div className="design-parse-heading"><b>Suggested follow-ups</b><span>Review or uncheck anything that should stay a note.</span></div>
          {parsed.map((task, i) => <label className="design-parse-row" key={`${task.title}-${i}`}><input type="checkbox" checked={task.selected} onChange={e => setParsed(parsed.map((x, j) => j === i ? { ...x, selected: e.target.checked } : x))}/><span className="design-parse-title">{task.title}</span><select aria-label="Suggested task owner" value={task.owner} onChange={e => setParsed(parsed.map((x, j) => j === i ? { ...x, owner: e.target.value } : x))}>{designers.map(p => <option key={p}>{p}</option>)}</select><input aria-label="Suggested task due date" type="date" value={task.due} onChange={e => setParsed(parsed.map((x, j) => j === i ? { ...x, due: e.target.value } : x))}/></label>)}
        </div>}
        <div className="form-actions"><Button variant="ghost" onClick={() => setModal('')}>Cancel</Button><Button variant="primary" disabled={!minutes.trim()} onClick={saveMeeting}>{parsed.length ? `Save notes & ${parsed.filter(x => x.selected).length} tasks` : 'Save notes'}</Button></div>
      </div>
    </Modal>}
  </div>;
}

function TableOfTasks({ tasks, changeTask, openTask, isNearDue, isOverdue, reminderDefault }) {
  return <div className="table-wrap design-table-wrap"><table className="data-table design-table"><thead><tr><th>Task</th><th>Owner</th><th>Dates</th><th>Status</th><th>Reminder</th><th><span className="sr-only">Edit task</span></th></tr></thead><tbody>{tasks.map(task => <tr id={`design-${task.id}`} key={task.id}>
    <td><b>{task.title}</b>{task.note && <small className="design-task-note">{task.note}</small>}</td>
    <td><span className="design-owner"><Avatar name={task.owner} size="sm"/>{task.owner}</span></td><td><span>{fmtDate(task.start || task.due)} – {fmtDate(task.due, { year: true })}</span>{isOverdue(task) ? <small className="design-date-alert overdue">Delayed · overdue</small> : isNearDue(task) ? <small className="design-date-alert">Near due</small> : null}</td>
    <td><select className="design-status-select" aria-label={`Status for ${task.title}`} value={task.status} onChange={e => changeTask(task.id,e.target.value)}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></td>
    <td>{task.status !== 'done' && <span className="design-reminder-setting">{task.reminderDays != null && Number.isFinite(Number(task.reminderDays)) ? Number(task.reminderDays) : Number(reminderDefault ?? 3)}d before</span>}</td>
    <td><button className="text-button" onClick={() => openTask(task)} aria-label={`Edit ${task.title}`}>Edit</button></td>
  </tr>)}</tbody></table></div>;
}
