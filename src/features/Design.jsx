import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronRight, Plus } from 'lucide-react';
import { Button, Field, FolioHead, Modal, OptionalFields, Sheet } from '../ui.jsx';
import { routeHref, TEAM_MEMBERS, teamOwners, teamSection } from '../access.js';
import { addDays, currency, dateParts, daysBetween, DEMO_TODAY, designMilestones, fmtDate, paymentDue, statusLabels, uid } from '../model.js';
import './design.css';

const isoToday = DEMO_TODAY;
const blankContract = (project) => ({ title: '', reference: '', start: project?.start || isoToday, end: project?.due || addDays(isoToday, 60), note: '', status: 'active', attachment: '' });
const designers = TEAM_MEMBERS.design;
const blankTask = (owner = designers[0]) => ({ title: '', owner, start: isoToday, due: addDays(isoToday, 7), note: '' });
const blankInvoice = () => ({ title: '', amount: '', due: addDays(isoToday, 14), status: 'pending', milestoneId: '' });
const meetingDefault = 'Weekly design review';
const pages = {
  contracts: { title: 'Client contracts', index: 'Agreements', kind: 'contract', add: 'Add contract', description: 'Keep the agreement and its working dates together.' },
  tasks: { title: 'Timeline & tasks', index: 'Design tasks', kind: 'task', add: 'Add task', description: 'See what’s due, who owns it and where it stands.' },
  meetings: { title: 'Meeting notes', index: 'Meeting log', kind: 'meeting', add: 'Add meeting notes', description: 'Capture decisions and turn follow-ups into tasks.' },
  invoices: { title: 'Invoice reminders', index: 'Payment schedule', kind: 'invoice', add: 'Add invoice', description: 'Track amounts, payment dates and linked milestones.' },
};
const itemFocus = (tab, id) => ({ tab, id, kind: pages[tab].kind });
const itemHref = (tab, id) => routeHref('design', itemFocus(tab, id));
const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999');
const isMilestone = task => Boolean(task.milestoneKey || task.contractId);
const statusText = status => statusLabels[status] || status || 'Not set';
const countLabel = (count, singular, plural = `${singular}s`) => `${count} ${count === 1 ? singular : plural}`;
const contractRow = item => ({
  href: itemHref('contracts', item.id), title: item.title, status: item.status,
  detail: <><DateRange start={item.start} end={item.end} year/>{item.reference && <> · {item.reference}</>}</>,
});

function suggestMeetingTasks(notes, date) {
  if (!date) return [];
  const lines = (notes || '').split(/\n|(?<=[.!?])\s+/).map(line => line.trim()).filter(Boolean);
  return lines.slice(0, 5).map((line, i) => {
    const owner = designers.find(person => line.toLowerCase().includes(person.toLowerCase())) || designers[i % designers.length];
    const explicitDate = line.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
    const title = line.replace(/\s+(?:by\s+)?\b\d{4}-\d{2}-\d{2}\b/g, '').replace(/^(action|task|follow[- ]?up)\s*:?\s*/i, '').replace(new RegExp(String.raw`^${owner}\s+(?:to\s+)?`, 'i'), '').replace(/[.!\s]+$/, '').trim();
    return { title: (title || line).slice(0, 110), owner, due: daysBetween(date, explicitDate) >= 0 ? explicitDate : addDays(date, 7), selected: true };
  });
}

function insertMeetingTasks(tasks, meeting, actions) {
  for (const { title, owner, due } of actions) {
    if (tasks.some(task => task.division === 'design' && task.projectId === meeting.projectId && task.meetingId === meeting.id && task.title === title)) continue;
    tasks.push({ id: uid('task'), projectId: meeting.projectId, title, owner, start: meeting.date, due, status: 'todo', division: 'design', note: '', meetingId: meeting.id });
  }
}

export default function Design({ state, project, update, go, focus = {} }) {
  const [tab] = teamSection('design', focus.tab);
  const page = pages[tab];
  const reading = Boolean(page && focus.id);
  const importVersion = useRef(0);
  const editorOpener = useRef(null);
  const pageRef = useRef(null);
  const defaultOwner = designers.includes(state.viewer) ? state.viewer : designers[0];
  const [modal, setModal] = useState('');
  const [contractForm, setContractForm] = useState(() => blankContract(project));
  const [editing, setEditing] = useState(null);
  const [taskDraft, setTaskDraft] = useState(blankTask);
  const [taskEditing, setTaskEditing] = useState(null);
  const [meetingEditing, setMeetingEditing] = useState(null);
  const [invoiceDraft, setInvoiceDraft] = useState(blankInvoice);
  const [invoiceEditing, setInvoiceEditing] = useState(null);
  const [minutes, setMinutes] = useState('');
  const [meetingTitle, setMeetingTitle] = useState(meetingDefault);
  const [meetingDate, setMeetingDate] = useState(isoToday);
  const [parsed, setParsed] = useState([]);
  const [importError, setImportError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const inProject = row => row.projectId === project?.id;
  const inDesign = row => inProject(row) && row.division === 'design';
  const contracts = (state.designContracts || []).filter(inProject);
  const tasks = (state.tasks || []).filter(inDesign).sort(byDue);
  const invoices = (state.invoices || []).filter(inDesign);
  const meetings = (state.meetings || []).filter(inProject).sort((a, b) => b.date.localeCompare(a.date));
  const records = { contracts, tasks, invoices, meetings };
  const record = reading ? records[tab].find(item => item.id === focus.id) : null;
  const activeContract = contracts.find((x) => x.status === 'active');
  const milestones = tasks.filter(task => task.milestoneKey);
  const linkedMilestone = milestones.find(task => task.id === invoiceDraft.milestoneId);
  const stagesFor = contract => tasks.filter(task => task.contractId === contract.id);
  const actionsFor = meeting => tasks.filter(task => task.meetingId === meeting.id || task.note === `Added from meeting ${meeting.id}.`);
  const invoiceDue = invoice => paymentDue({ tasks }, invoice);
  const leadDays = (item) => item.reminderDays != null && Number.isFinite(Number(item.reminderDays)) ? Number(item.reminderDays) : Number(state?.preferences?.remindBefore ?? 3);
  const dueStatus = (item, due = item.due) => {
    if (!['todo', 'in-progress', 'pending'].includes(item.status)) return '';
    const days = daysBetween(isoToday, due);
    if (days < 0) return 'Overdue';
    if (days === 0) return 'Due today';
    return days <= leadDays(item) ? 'Due soon' : '';
  };
  const reminderText = item => leadDays(item) === 0 ? 'On the due date' : `${leadDays(item)} ${leadDays(item) === 1 ? 'day' : 'days'} before due`;

  const openEditor = name => {
    editorOpener.current = document.activeElement;
    setModal(name);
  };
  const closeModal = () => {
    importVersion.current += 1;
    setModal('');
    const opener = editorOpener.current;
    editorOpener.current = null;
    if (opener && opener !== document.body) requestAnimationFrame(() => {
      if (opener.isConnected && !document.querySelector('dialog[open]')) opener.focus({ preventScroll: true });
    });
  };
  const openSaved = (tab, id) => {
    closeModal();
    if (focus.id !== id || focus.tab !== tab) go('design', itemFocus(tab, id));
  };

  const makeTimeline = (contract = activeContract) => {
    if (!contract) return;
    const stages = designMilestones(contract);
    if (!stages.length) return;
    update((draft) => {
      const existing = draft.tasks.filter(inDesign);
      for (const stage of stages) {
        const found = existing.find(t => t.milestoneKey === stage.milestoneKey && t.contractId === contract.id)
          || existing.find(t => t.title === stage.title && !t.contractId && (t.customized || t.note?.startsWith('Suggested timeline')));
        if (found) {
          if (found.customized || found.status !== 'todo') Object.assign(found, { milestoneKey: stage.milestoneKey, contractId: contract.id });
          else Object.assign(found, stage);
        } else draft.tasks.push({ id: uid('task'), projectId: project.id, status: 'todo', division: 'design', note: '', ...stage });
      }
    }, { title: 'Timeline ready', body: 'Milestones use the contract dates and can be adjusted.', division: 'design' });
    go('design', { tab: 'tasks' });
  };

  const openContract = item => {
    setEditing(item?.id || null);
    setContractForm(item ? { ...item } : blankContract(project));
    openEditor('contract');
  };
  const saveContract = (event) => {
    event.preventDefault();
    if (!contractForm.title.trim() || !contractForm.start || !contractForm.end || contractForm.end < contractForm.start) return;
    const contractId = editing || uid('contract');
    update((draft) => {
      if (editing) {
        const contract = draft.designContracts.find(x => x.id === editing && inProject(x));
        if (contract) Object.assign(contract, contractForm);
      } else draft.designContracts.push({ ...contractForm, id: contractId, projectId: project.id });
    }, { title: editing ? 'Contract updated' : 'Contract added', body: contractForm.title, division: 'design', kind: 'contract', itemId: contractId, tab: 'contracts' });
    openSaved('contracts', contractId);
  };
  const openTask = (task) => {
    setTaskEditing(task?.id || null);
    setTaskDraft(task ? { title: task.title, owner: task.owner || defaultOwner, start: task.start || task.due, due: task.due, note: task.note || '', reminderDays: task.reminderDays != null && Number.isFinite(Number(task.reminderDays)) ? Number(task.reminderDays) : Number(state?.preferences?.remindBefore ?? 3), status: task.status || 'todo', milestoneKey: task.milestoneKey, contractId: task.contractId } : { ...blankTask(defaultOwner), reminderDays: Number(state?.preferences?.remindBefore ?? 3) });
    openEditor('task');
  };
  const addTask = (event) => {
    event.preventDefault();
    if (!taskDraft.title.trim() || !taskDraft.start || !taskDraft.due || taskDraft.start > taskDraft.due) return;
    const taskId = taskEditing || uid('task');
    update((draft) => {
      if (taskEditing) {
        const task = draft.tasks.find(x => x.id === taskEditing && inDesign(x));
        if (task) Object.assign(task, taskDraft, { customized: true });
      } else draft.tasks.push({ ...taskDraft, id: taskId, projectId: project.id, status: 'todo', division: 'design' });
    }, { title: taskEditing ? 'Task dates and details saved' : 'Task added', body: taskDraft.title, division: 'design', kind: 'task', itemId: taskId, tab: 'tasks' });
    openSaved('tasks', taskId);
  };
  const openInvoice = (invoice) => {
    setInvoiceEditing(invoice?.id || null);
    setInvoiceDraft(invoice ? { ...invoice, amount: String(invoice.amount ?? ''), milestoneId: invoice.milestoneId || '' } : blankInvoice());
    openEditor('invoice');
  };
  const addInvoice = (event) => {
    event.preventDefault(); if (!invoiceDraft.title.trim() || !invoiceDraft.amount) return;
    const invoiceId = invoiceEditing || uid('invoice');
    const values = { ...invoiceDraft, milestoneId: invoiceDraft.milestoneId || undefined, id: invoiceId, projectId: project.id, division: 'design', owner: invoiceDraft.owner || defaultOwner, amount: Number(invoiceDraft.amount) };
    update((draft) => {
      if (invoiceEditing) {
        const existing = draft.invoices.find(x => x.id === invoiceEditing && inDesign(x));
        if (existing) Object.assign(existing, values);
      } else draft.invoices.push(values);
    }, { title: invoiceEditing ? 'Invoice reminder updated' : 'Invoice reminder added', body: invoiceDraft.title, division: 'design', kind: 'invoice', itemId: invoiceId, tab: 'invoices' });
    openSaved('invoices', invoiceId);
  };
  const openMeeting = meeting => {
    importVersion.current += 1;
    setMeetingEditing(meeting?.id || null);
    setMeetingTitle(meeting?.title || meetingDefault);
    setMeetingDate(meeting?.date || isoToday);
    setMinutes(meeting?.notes || '');
    setParsed([]);
    setImportError('');
    openEditor('minutes');
  };
  const parseMinutes = () => setParsed(suggestMeetingTasks(minutes, meetingDate));
  const importMeetingFile = async (event) => {
    const file = event.target.files?.[0]; event.target.value = ''; setImportError('');
    if (!file) return;
    const version = ++importVersion.current;
    if (file.size > 50 * 1024) { setImportError('Choose a .txt file under 50 KB.'); return; }
    if (!file.name.toLowerCase().endsWith('.txt') && file.type !== 'text/plain') { setImportError('Choose a plain-text .txt file.'); return; }
    try {
      const text = await file.text();
      if (version === importVersion.current) { setMinutes(text); setParsed([]); }
    } catch {
      if (version === importVersion.current) setImportError('Could not open this file. Paste the notes instead.');
    }
  };
  const selectedActions = parsed.filter(t => t.selected && t.title && daysBetween(meetingDate, t.due) >= 0
    && !tasks.some(task => task.meetingId === meetingEditing && task.title === t.title));
  const selectedCount = new Set(selectedActions.map(t => t.title)).size;
  const saveMeeting = event => {
    event.preventDefault();
    if (!meetingTitle.trim() || !meetingDate || !minutes.trim()) return;
    const meetingId = meetingEditing || uid('meeting');
    update((draft) => {
      const meeting = draft.meetings.find(x => x.id === meetingId && inProject(x));
      const values = { id: meetingId, projectId: project.id, title: meetingTitle, date: meetingDate, notes: minutes };
      if (meeting) Object.assign(meeting, values); else if (meetingEditing) return; else draft.meetings.push(values);
      insertMeetingTasks(draft.tasks, values, selectedActions);
    }, { title: selectedCount ? 'Tasks assigned' : 'Meeting notes saved', body: meetingTitle, division: 'design', kind: 'meeting', itemId: meetingId, tab: 'meetings' });
    openSaved('meetings', meetingId);
  };
  const assignMeetingTasks = (meeting, actions) => {
    const ready = actions.filter(task => task.selected && designers.includes(task.owner) && daysBetween(meeting.date, task.due) >= 0);
    if (!ready.length || !inProject(meeting)) return;
    update(draft => {
      const current = draft.meetings.find(item => item.id === meeting.id && inProject(item));
      if (current) insertMeetingTasks(draft.tasks, current, ready);
    }, { title: 'Meeting tasks assigned', body: meeting.title, division: 'design', kind: 'meeting', itemId: meeting.id, tab: 'meetings', presentation: 'confirmation' });
    setConfirmation({ title: 'Tasks assigned', subtitle: `${countLabel(ready.length, 'follow-up')} added to the Design timeline.` });
  };
  const remind = task => {
    if (!inDesign(task) || !dueStatus(task) || !designers.includes(task.owner)) return;
    update(() => {}, {
      title: `Deadline reminder: ${task.title}`, body: `Due ${fmtDate(task.due, { year: true })} · ${task.owner}`,
      label: 'Reminder', division: 'design', kind: 'task', itemId: task.id, tab: 'tasks', recipient: task.owner, presentation: 'confirmation',
    });
    setConfirmation({ title: 'Reminder sent', subtitle: `Recorded for ${task.owner} in this demo. No external message was sent.` });
  };
  const closeConfirmation = () => {
    setConfirmation(null);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      pageRef.current?.focus({ preventScroll: true });
    });
  };
  const changeTask = (id, status) => update(draft => {
    const task = draft.tasks.find(x => x.id === id && inDesign(x));
    if (task) task.status = status;
  }, { title: 'Task updated', body: 'Progress saved.', division: 'design', kind: 'task', itemId: id, tab: 'tasks' });
  const markPaid = id => update(draft => {
    const invoice = draft.invoices.find(x => x.id === id && inDesign(x));
    if (invoice) invoice.status = invoice.status === 'paid' ? 'pending' : 'paid';
  }, { title: 'Invoice status updated', body: 'Payment reminder updated.', division: 'design', kind: 'invoice', itemId: id, tab: 'invoices' });

  const taskRows = items => items.map(task => ({
    href: itemHref('tasks', task.id), title: task.title,
    detail: <><TaskDates task={task}/> · {task.owner || 'Unassigned'}<DueNote value={dueStatus(task)}/></>,
    status: task.status,
  }));
  const invoiceRows = items => items.map(item => ({
    href: itemHref('invoices', item.id), title: item.title, status: item.status,
    detail: <>Due <DateLabel date={invoiceDue(item)} year/><DueNote value={dueStatus(item, invoiceDue(item))}/></>,
    value: currency(item.amount),
  }));

  const shownContract = tab === 'overview' ? activeContract : tab === 'contracts' ? record : null;
  let content;
  if (confirmation) {
    content = <DesignConfirmation {...confirmation} onDone={closeConfirmation}/>;
  } else if (shownContract) {
    const contract = shownContract;
    const stages = stagesFor(contract);
    const suggested = contract.status === 'active' ? designMilestones(contract) : [];
    const current = contract.id === activeContract?.id;
    // The current contract view also surfaces the selected project's unlinked Design work.
    const datedTasks = tasks.filter(task => task.contractId === contract.id || (current && !task.contractId));
    const taskIds = new Set(datedTasks.map(task => task.id));
    const deadline = datedTasks.find(task => dueStatus(task));
    const timeline = [
      ...datedTasks.filter(item => item.id !== deadline?.id).map(item => ({
        due: item.due, href: itemHref('tasks', item.id), title: item.title,
        detail: <><TaskDates task={item}/> · {item.status === 'done' ? 'Complete' : item.owner || 'Unassigned'}<DueNote value={dueStatus(item)}/></>,
      })),
      ...invoices.filter(item => item.milestoneId ? taskIds.has(item.milestoneId) : current).map(item => ({
        due: invoiceDue(item), href: itemHref('invoices', item.id), title: <>{item.title} · {currency(item.amount)}</>,
        detail: <><DateLabel date={invoiceDue(item)}/> · {item.status === 'pending' && state.preferences?.invoices !== false ? 'Automatic reminder' : statusText(item.status)}<DueNote value={dueStatus(item, invoiceDue(item))}/></>,
      })),
    ].sort(byDue);
    content = <Sheet as="article" className="design-reader design-contract" aria-labelledby="page-title" id={reading ? `design-${contract.id}` : undefined}>
      <FolioHead title={project.name} subtitle={<>Design contract · <DateRange start={contract.start} end={contract.end} year compact/></>}/>
      {deadline && <DeadlineSpotlight task={deadline} status={dueStatus(deadline)} onRemind={remind}/>}
      <Sheet title="Contract timeline" className="design-contract-timeline">
        {timeline.length ? <Register entries={timeline}/>
          : <EmptyRow title="No timeline entries yet" description="Add milestones to see the working dates here."/>}
        {suggested.length > 0 && <div className="design-section-action">
          <Button variant={stages.length ? 'ghost' : 'primary'} onClick={() => makeTimeline(contract)}>Suggest editable timeline</Button>
        </div>}
      </Sheet>
      {suggested.length > 0 && !stages.length && <OptionalFields label="Preview suggested stages" className="design-extra">
        <Register ordered entries={suggested.map(stage => ({
          id: stage.milestoneKey, title: stage.title, detail: <><DateRange start={stage.start} end={stage.due}/> · {stage.owner}</>,
        }))}/>
      </OptionalFields>}
      <OptionalFields label="Agreement details" className="design-extra">
        <Facts values={[
          ['Agreement', reading ? contract.title : <ValueLink href={itemHref('contracts', contract.id)}>{contract.title}</ValueLink>],
          ['Status', <Status value={contract.status}/>], ['Reference', contract.reference], ['Attachment name', contract.attachment],
        ]}/>
        <Prose title="Agreement note" text={contract.note}/>
        <Button variant="ghost" onClick={() => openContract(contract)}>Edit contract</Button>
      </OptionalFields>
    </Sheet>;
  } else if (tab === 'overview') {
    const upcoming = [
      ...tasks.filter(item => item.due && item.status !== 'done').map(item => ({ ...item, tab: 'tasks' })),
      ...invoices.filter(item => item.status === 'pending' && invoiceDue(item)).map(item => ({ ...item, due: invoiceDue(item), tab: 'invoices' })),
    ].sort(byDue).slice(0, 3);
    content = <>
      <FolioHead title="Agreement & timeline" subtitle="Plan milestones and follow-ups from the client agreement."
        action={<Button variant="primary" icon={Plus} onClick={() => openContract()}>Add contract</Button>}/>
      <Sheet title="Current agreement">
        <EmptyRow title="No active agreement" description="Add a client contract to set the working dates."/>
      </Sheet>
      {upcoming.length > 0 && <Sheet className="design-section" title="Upcoming dates">
        <Register entries={upcoming.map(item => ({
          href: itemHref(item.tab, item.id), title: item.title,
          detail: <>{item.tab === 'invoices' ? 'Invoice reminder' : item.owner || 'Unassigned'} · Due <DateLabel date={item.due}/><DueNote value={dueStatus(item)}/></>,
        }))}/>
      </Sheet>}
    </>;
  } else if (record && tab === 'meetings') {
    content = <Sheet as="article" className="design-reader design-flow" aria-labelledby="page-title" id={`design-${record.id}`}>
      <FolioHead title="Meeting notes" subtitle={<>{project.name} / {record.title}</>}/>
      <MeetingReview meeting={record} tracked={actionsFor(record)} taskRows={taskRows} onAssign={assignMeetingTasks} onEdit={() => openMeeting(record)}/>
    </Sheet>;
  } else if (reading) {
    let subtitle, action, details;
    if (record && tab === 'tasks') {
      const contract = contracts.find(item => item.id === record.contractId);
      const meeting = meetings.find(item => item.id === record.meetingId || record.note === `Added from meeting ${item.id}.`);
      subtitle = isMilestone(record) ? 'Timeline milestone' : 'Design task';
      action = <Button variant="primary" onClick={() => openTask(record)}>{isMilestone(record) ? 'Edit milestone' : 'Edit task'}</Button>;
      details = <>
        <Facts values={[
          ['Owner', record.owner || 'Unassigned'],
          ['Start date', <DateLabel date={record.start || record.due} year/>],
          ['Due date', <><DateLabel date={record.due} year/><DueNote value={dueStatus(record)}/></>],
          ['Status', <Status value={record.status} aria-live="polite"/>],
          ['Reminder', record.status !== 'done' && reminderText(record)],
          ['Agreement', contract && <ValueLink href={itemHref('contracts', contract.id)}>{contract.title}</ValueLink>],
          ['Meeting', meeting && <ValueLink href={itemHref('meetings', meeting.id)}>{meeting.title}</ValueLink>],
        ]}/>
        <OptionalFields className="design-record-actions" label="Change status">
          <Field label="Status"><select aria-label={`Status for ${record.title}`} value={record.status} onChange={event => changeTask(record.id, event.target.value)}>
            <option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option>
          </select></Field>
        </OptionalFields>
        <Prose title="Follow-up" text={record.note}/>
      </>;
    } else if (record && tab === 'invoices') {
      const milestone = milestones.find(item => item.id === record.milestoneId);
      const paid = record.status === 'paid';
      const paymentAction = variant => <Button variant={variant} onClick={() => markPaid(record.id)}>{paid ? 'Mark pending' : 'Mark paid'}</Button>;
      const editAction = variant => <Button variant={variant} onClick={() => openInvoice(record)}>Edit invoice reminder</Button>;
      subtitle = 'Invoice reminder';
      action = paid ? editAction('primary') : paymentAction('primary');
      details = <>
        <Facts values={[
          ['Amount', currency(record.amount)],
          ['Due date', <><DateLabel date={invoiceDue(record)} year/><DueNote value={dueStatus(record, invoiceDue(record))}/></>],
          ['Status', <Status value={record.status} aria-live="polite"/>],
          ['Owner', record.owner || 'Design team'], ['Reminder', !paid && reminderText(record)],
          ['Milestone', milestone && <ValueLink href={itemHref('tasks', milestone.id)}>{milestone.title}</ValueLink>],
        ]}/>
        <OptionalFields className="design-record-actions" label="Invoice actions">
          {paid ? paymentAction('secondary') : editAction('secondary')}
        </OptionalFields>
        <Prose title="Invoice note" text={record.note}/>
      </>;
    }
    content = <Sheet as="article" className="design-reader" aria-labelledby="page-title" id={record ? `design-${record.id}` : undefined}>
      <FolioHead title={record?.title || 'Record unavailable'} subtitle={subtitle} action={action}/>
      {record ? details : <p className="design-empty">This record isn’t available in the selected project.</p>}
    </Sheet>;
  } else if (page) {
    const add = { contracts: openContract, tasks: openTask, invoices: openInvoice, meetings: openMeeting }[tab];
    const [emptyTitle, emptyHelp] = {
      contracts: ['No client contracts yet', 'Add the client agreement and its working dates.'],
      tasks: ['No design tasks yet', 'Add a follow-up, or suggest stages from the agreement.'],
      meetings: ['No meeting notes yet', 'Add the first client check-in or design review for this project.'],
      invoices: ['No invoice reminders yet', 'Add an amount and a due date to track a payment.'],
    }[tab];
    const taskGroups = tab === 'tasks' ? [
      ['Milestones', tasks.filter(task => task.status !== 'done' && isMilestone(task))],
      ['Follow-ups', tasks.filter(task => task.status !== 'done' && !isMilestone(task))],
      ['Completed', tasks.filter(task => task.status === 'done')],
    ] : [];
    content = <>
      <FolioHead title={page.title} subtitle={page.description} action={<Button variant="primary" icon={Plus} onClick={() => add()}>{page.add}</Button>}/>
      {!records[tab].length ? <Sheet title={page.index}><EmptyRow title={emptyTitle} description={emptyHelp}/></Sheet>
        : tab === 'meetings' ? <MeetingLog meetings={meetings} actionsFor={actionsFor}/>
        : tab === 'tasks' ? <div className="design-task-groups">{taskGroups.map(([title, items]) => items.length > 0 && <Sheet title={title} meta={countLabel(items.length, 'task')} key={title}>
          <Register entries={taskRows(items)}/>
        </Sheet>)}</div>
        : <Sheet title={page.index} meta={countLabel(records[tab].length, tab === 'contracts' ? 'agreement' : 'invoice')}>
          <Register entries={tab === 'contracts' ? contracts.map(contractRow) : invoiceRows(invoices)}/>
        </Sheet>}
    </>;
  }

  return <div className="design-page" data-section={tab} ref={pageRef} tabIndex={-1}>
    {content}

    {modal === 'contract' && <Modal className="design-editor" title={editing ? 'Edit contract' : 'New client contract'}
      description="Milestone dates stay as saved until you update the timeline." onClose={closeModal}>
      <form className="design-form" onSubmit={saveContract}>
        <Field label="Contract name" required><input autoFocus required value={contractForm.title} onChange={e => setContractForm({ ...contractForm, title: e.target.value })}/></Field>
        <div className="form-grid">
          <Field label="Start date" required><input type="date" required value={contractForm.start} onChange={e => setContractForm({ ...contractForm, start: e.target.value })}/></Field>
          <Field label="End date" required><input type="date" required min={contractForm.start} value={contractForm.end} onChange={e => setContractForm({ ...contractForm, end: e.target.value })}/></Field>
        </div>
        <OptionalFields label="Reference, status, note and attachment">
          <div className="form-grid">
            <Field label="Reference"><input value={contractForm.reference || ''} onChange={e => setContractForm({ ...contractForm, reference: e.target.value })} placeholder="PO or agreement number"/></Field>
            <Field label="Status"><select value={contractForm.status} onChange={e => setContractForm({ ...contractForm, status: e.target.value })}>
              <option value="active">Active</option><option value="draft">Draft</option><option value="complete">Complete</option>
            </select></Field>
          </div>
          <Field label="Note"><textarea rows={3} value={contractForm.note || ''} onChange={e => setContractForm({ ...contractForm, note: e.target.value })}/></Field>
          <Field label="Attachment name" hint="Demo only — no upload or external storage."><input value={contractForm.attachment || ''} onChange={e => setContractForm({ ...contractForm, attachment: e.target.value })} placeholder="e.g. signed-agreement.pdf"/></Field>
        </OptionalFields>
        <EditorActions close={closeModal} save="Save contract"/>
      </form>
    </Modal>}
    {modal === 'task' && <Modal className="design-editor" title={taskEditing ? (isMilestone(taskDraft) ? 'Edit milestone' : 'Edit task') : 'Add a design task'}
      description="Dates also update the calendar and linked invoices." onClose={closeModal}>
      <form className="design-form" onSubmit={addTask}>
        <Field label="Task" required><input autoFocus required value={taskDraft.title} onChange={e => setTaskDraft({ ...taskDraft, title: e.target.value })} placeholder="What needs doing?"/></Field>
        <Field label="Owner"><select value={taskDraft.owner} onChange={e => setTaskDraft({ ...taskDraft, owner: e.target.value })}>{teamOwners('design', tasks.find(t => t.id === taskEditing)?.owner).map(person => <option key={person}>{person}</option>)}</select></Field>
        <div className="form-grid">
          <Field label="Start date" required><input required type="date" value={taskDraft.start} onChange={e => setTaskDraft({ ...taskDraft, start: e.target.value })}/></Field>
          <Field label="Due date" required><input required min={taskDraft.start} type="date" value={taskDraft.due} onChange={e => setTaskDraft({ ...taskDraft, due: e.target.value })}/></Field>
        </div>
        <OptionalFields label="Follow-up and reminder">
          <Field label="Follow-up"><textarea value={taskDraft.note} onChange={e => setTaskDraft({ ...taskDraft, note: e.target.value })} rows={3} maxLength={500}/></Field>
          <Field label="Remind me" hint="Days before due; uses your default if left blank."><input type="number" min="0" max="365" value={taskDraft.reminderDays ?? ''} onChange={e => setTaskDraft({ ...taskDraft, reminderDays: e.target.value === '' ? undefined : Number(e.target.value) })}/></Field>
        </OptionalFields>
        <EditorActions close={closeModal} save={taskEditing ? 'Save task' : 'Add task'}/>
      </form>
    </Modal>}
    {modal === 'invoice' && <Modal className="design-editor" title={invoiceEditing ? 'Edit invoice reminder' : 'Add invoice reminder'}
      description="Track a due date without sending or paying an invoice." onClose={closeModal}>
      <form className="design-form" onSubmit={addInvoice}>
        <Field label="Invoice description" required><input autoFocus required value={invoiceDraft.title} onChange={e => setInvoiceDraft({ ...invoiceDraft, title: e.target.value })}/></Field>
        <div className="form-grid">
          <Field label="Amount (IDR)" required><input required type="number" min="0" value={invoiceDraft.amount} onChange={e => setInvoiceDraft({ ...invoiceDraft, amount: e.target.value })}/></Field>
          <Field label="Due date" required hint={linkedMilestone ? 'Used only if you remove the milestone link.' : undefined}>
            <input required type="date" value={invoiceDraft.due} onChange={e => setInvoiceDraft({ ...invoiceDraft, due: e.target.value })}/>
          </Field>
        </div>
        {linkedMilestone && <p className="design-meta">Follows {linkedMilestone.title} · due <DateLabel date={linkedMilestone.due} year/>.</p>}
        <OptionalFields label="Milestone link and reminder">
          <Field label="Link to milestone" hint="Use the milestone’s current due date.">
            <select value={invoiceDraft.milestoneId || ''} onChange={e => setInvoiceDraft({ ...invoiceDraft, milestoneId: e.target.value })}>
              <option value="">No milestone · use invoice due date</option>
              {milestones.map(item => <option key={item.id} value={item.id}>{item.title} · {fmtDate(item.due)}</option>)}
            </select>
          </Field>
          <Field label="Remind me" hint="Days before due; leave blank to use your default."><input type="number" min="0" max="365" value={invoiceDraft.reminderDays ?? ''} onChange={e => setInvoiceDraft({ ...invoiceDraft, reminderDays: e.target.value === '' ? undefined : Number(e.target.value) })}/></Field>
        </OptionalFields>
        <EditorActions close={closeModal} save="Save reminder"/>
      </form>
    </Modal>}
    {modal === 'minutes' && <Modal className="design-editor" title={meetingEditing ? 'Edit meeting notes' : 'Add meeting notes'}
      description="Save notes as written, or turn follow-ups into tasks." onClose={closeModal}>
      <form className="design-form" onSubmit={saveMeeting}>
        <div className="form-grid">
          <Field label="Meeting title" required><input required value={meetingTitle} onChange={e => setMeetingTitle(e.target.value)}/></Field>
          <Field label="Meeting date" required><input type="date" required value={meetingDate} onChange={e => { setMeetingDate(e.target.value); setParsed([]); }}/></Field>
        </div>
        <Field label="Meeting notes" required><textarea autoFocus rows={5} required value={minutes} onChange={e => {
          importVersion.current += 1; setMinutes(e.target.value); setParsed([]);
        }} placeholder="Write or paste the notes…"/></Field>
        <OptionalFields label="Import notes or suggest follow-up tasks">
          <Field label="Plain-text file" hint="Up to 50 KB · stays in this browser."><input type="file" accept=".txt,text/plain" onChange={importMeetingFile}/></Field>
          {importError && <p className="design-late" role="alert">{importError}</p>}
          <Button className="design-suggest" variant="secondary" disabled={!minutes.trim() || !meetingDate}
            aria-expanded={parsed.length > 0} aria-controls="design-suggested-actions" onClick={parsed.length ? () => setParsed([]) : parseMinutes}>
            {parsed.length ? 'Clear suggested tasks' : 'Suggest follow-up tasks'}
          </Button>
          <div className="design-review" id="design-suggested-actions" hidden={!parsed.length}>
            <p>Uncheck anything that should stay a note.</p>
            <ul role="list">{parsed.map((task, i) => {
              const change = values => setParsed(all => all.map((x, j) => j === i ? { ...x, ...values } : x));
              return <li key={`${task.title}-${i}`}>
                <label className="design-check"><input type="checkbox" checked={task.selected} onChange={e => change({ selected: e.target.checked })}/><span>{task.title}</span></label>
                <div className="form-grid">
                  <Field label="Owner"><select aria-label={`Suggested owner for ${task.title}`} value={task.owner} disabled={!task.selected} onChange={e => change({ owner: e.target.value })}>{designers.map(person => <option key={person}>{person}</option>)}</select></Field>
                  <Field label="Due date"><input aria-label={`Suggested due date for ${task.title}`} type="date" min={meetingDate} required={task.selected} value={task.due} disabled={!task.selected} onChange={e => change({ due: e.target.value })}/></Field>
                </div>
              </li>;
            })}</ul>
          </div>
        </OptionalFields>
        <EditorActions close={closeModal} disabled={!minutes.trim() || !meetingTitle.trim() || !meetingDate}
          save={selectedCount ? `Save notes & ${selectedCount} ${selectedCount === 1 ? 'task' : 'tasks'}` : 'Save notes'}/>
      </form>
    </Modal>}
  </div>;
}

function DateLabel({ date, year, weekday }) {
  return date ? <time dateTime={date}>{weekday ? dateParts(date, { weekday: 'short', day: 'numeric', month: 'short' }) : fmtDate(date, { year })}</time> : '—';
}

function DateRange({ start, end, year, compact }) {
  if (!start || !end || start === end) return <DateLabel date={end || start} year={year}/>;
  return <><DateLabel date={start} year={year && (!compact || start.slice(0, 4) !== end.slice(0, 4))}/> – <DateLabel date={end} year={year}/></>;
}

function TaskDates({ task }) {
  return isMilestone(task) && task.start && task.start !== task.due
    ? <DateRange start={task.start} end={task.due} year={task.start.slice(0, 4) !== task.due?.slice(0, 4)}/>
    : <>Due <DateLabel date={task.due}/></>;
}

function DueNote({ value }) {
  return value ? <> · <span className={value === 'Overdue' ? 'design-late' : 'design-due'}>{value}</span></> : null;
}

function DeadlineSpotlight({ task, status, onRemind }) {
  const titleId = useId();
  const daysLate = daysBetween(task.due, isoToday);
  const canRemind = designers.includes(task.owner);
  const href = itemHref('tasks', task.id);
  return <section className="design-spotlight" data-overdue={daysLate > 0 || undefined} aria-labelledby={titleId}>
    <p className="design-spotlight-status">{daysLate > 0 ? `${countLabel(daysLate, 'day')} overdue` : status}</p>
    <h2 id={titleId}><a href={href}>{task.title}</a></h2>
    <p className="design-meta">{task.owner || 'Unassigned'} · Due <DateLabel date={task.due}/></p>
    {canRemind ? <Button className="design-cta" variant="primary" title="Record an in-app demo reminder" onClick={() => onRemind(task)}>Send {task.owner} a reminder</Button>
      : <a href={href} className="button button-primary design-cta">Open task</a>}
  </section>;
}

function MeetingReview({ meeting, tracked, taskRows, onAssign, onEdit }) {
  const [edits, setEdits] = useState(null);
  const draft = edits?.notes === meeting.notes && edits?.date === meeting.date ? edits.values : {};
  const seen = new Set();
  const suggested = tracked.length ? [] : suggestMeetingTasks(meeting.notes, meeting.date);
  const pending = suggested.flatMap((task, i) => {
    if (seen.has(task.title)) return [];
    seen.add(task.title);
    return [{ ...task, ...draft[i], i }];
  });
  const chosen = pending.filter(task => task.selected);
  return <>
    <blockquote className="design-meeting-quote">
      <p>“{meeting.notes}”</p>
      <footer className="design-meta"><DateLabel date={meeting.date} year/></footer>
    </blockquote>
    <form className="design-meeting-review" onSubmit={event => { event.preventDefault(); onAssign(meeting, chosen); }}>
      {pending.length > 0 && <Sheet title={`Review ${countLabel(pending.length, 'suggested task')}`} className="design-review-group">
        <ul className="design-suggestion-list" role="list">{pending.map(task => {
          const change = values => setEdits({ notes: meeting.notes, date: meeting.date, values: { ...draft, [task.i]: { ...draft[task.i], ...values } } });
          return <li key={`${task.i}-${task.title}`}>
            <OptionalFields className="design-suggestion" label={<span className="design-row-copy">
              <strong className="design-row-title">{task.title}</strong>
              <span className="design-meta">{task.selected ? <>{task.owner} · <DateLabel date={task.due} weekday/></> : 'Not selected'}</span>
            </span>}>
              <label className="design-check"><input type="checkbox" checked={task.selected} onChange={event => change({ selected: event.target.checked })}/> Include this task</label>
              <div className="form-grid">
                <Field label="Owner"><select value={task.owner} disabled={!task.selected} onChange={event => change({ owner: event.target.value })}>{designers.map(person => <option key={person}>{person}</option>)}</select></Field>
                <Field label="Due date"><input type="date" min={meeting.date} required={task.selected} value={task.due} disabled={!task.selected} onChange={event => change({ due: event.target.value })}/></Field>
              </div>
            </OptionalFields>
          </li>;
        })}</ul>
      </Sheet>}
      {tracked.length > 0 && <Sheet title="Tracked actions" className="design-review-group"><Register entries={taskRows(tracked)}/></Sheet>}
      {!pending.length && !tracked.length && <p className="design-empty design-review-group">No tasks were added from these notes.</p>}
      <div className="design-flow-actions">
        <Button variant={pending.length ? 'ghost' : 'primary'} className={pending.length ? undefined : 'design-cta'} onClick={onEdit}>Edit notes</Button>
        {pending.length > 0 && <Button className="design-cta" variant="primary" type="submit" disabled={!chosen.length}>
          {chosen.length ? `Assign ${countLabel(chosen.length, 'task')}` : 'Assign tasks'}
        </Button>}
      </div>
    </form>
  </>;
}

function DesignConfirmation({ title, subtitle, onDone }) {
  const heading = useRef(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, []);
  return <section className="design-flow design-confirmation" aria-labelledby="page-title">
    <header className="folio-head"><div><h1 ref={heading} id="page-title" tabIndex={-1}>{title}</h1><p>{subtitle}</p></div></header>
    <div className="design-confirmation-center" aria-hidden="true"><span><Check size={27}/></span></div>
    <div className="design-flow-actions"><Button className="design-cta" variant="primary" onClick={onDone}>Done</Button></div>
  </section>;
}

function MeetingLog({ meetings, actionsFor }) {
  const months = new Map();
  for (const note of meetings) {
    const month = note.date.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(note);
  }
  return <Sheet title="Meeting log" meta={countLabel(meetings.length, 'note')}>
    {[...months].map(([month, records]) => <div className="design-journal-period" key={month}>
      {months.size > 1 && <h3 className="design-journal-month">{dateParts(records[0].date, { month: 'long', year: 'numeric' })}</h3>}
      <Register entries={records.map(note => {
        const actions = actionsFor(note);
        const next = actions.find(item => item.status !== 'done' && item.due);
        return {
          href: itemHref('meetings', note.id), title: note.title, excerpt: note.notes,
          detail: <><DateLabel date={note.date} year/> · {actions.length ? countLabel(actions.length, 'tracked action') : 'No linked tasks'}{next && <> · Next due <DateLabel date={next.due}/></>}</>,
        };
      })}/>
    </div>)}
  </Sheet>;
}

function Register({ entries, ordered = false }) {
  const List = ordered ? 'ol' : 'ul';
  return <List className="design-register" role="list">{entries.map((entry, index) => (
    <RegisterRow key={entry.href || entry.id} entry={entry} step={ordered ? index + 1 : null}/>
  ))}</List>;
}

function RegisterRow({ entry: { href, title, detail, excerpt, status, value }, step }) {
  const titleId = useId();
  const detailId = `${titleId}-detail`;
  const trailingId = `${titleId}-trailing`;
  const trailing = Boolean(value || status);
  const Row = href ? 'a' : 'div';
  return <li>
    <Row href={href} className={href ? 'forma-row design-row' : 'design-row'} aria-labelledby={href ? titleId : undefined}
      aria-describedby={href ? (trailing ? `${detailId} ${trailingId}` : detailId) : undefined}>
      {step && <span className="design-step" aria-hidden="true">{step}.</span>}
      <span className="design-row-body">
        <span className="design-row-copy">
          <strong className="design-row-title" id={titleId}>{title}</strong>
          <span className="design-meta" id={detailId}>{detail}</span>
          {excerpt && <span className="design-meta design-excerpt">{excerpt}</span>}
        </span>
        {trailing && <span className="design-row-trailing" id={trailingId}>
          {value && <strong className="design-row-amount">{value}</strong>}
          {status && <Status value={status}/>}
        </span>}
      </span>
      {href && <ChevronRight className="forma-chevron" size={18} aria-hidden="true"/>}
    </Row>
  </li>;
}

function Status({ value, ...props }) {
  const highlighted = ['active', 'in-progress', 'done', 'complete', 'paid'].includes(value);
  return <span className="design-status" data-highlighted={highlighted || undefined} {...props}>{statusText(value)}</span>;
}

function EmptyRow({ title, description }) {
  return <div className="design-empty">
    <h3 className="design-row-title">{title}</h3>
    <p className="design-meta">{description}</p>
  </div>;
}

function Facts({ values }) {
  return <dl className="design-facts">{values.filter(([, value]) => value != null && value !== '' && value !== false).map(([label, value]) =>
    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}

function ValueLink({ href, children }) {
  return <a className="design-value-link" href={href}><span>{children}</span><ChevronRight className="forma-chevron" size={16} aria-hidden="true"/></a>;
}

function Prose({ title, text }) {
  return text ? <section className="design-section"><h2>{title}</h2><p className="design-prose">{text}</p></section> : null;
}

function EditorActions({ close, save, disabled }) {
  return <div className="form-actions design-submit"><Button variant="ghost" onClick={close}>Cancel</Button>
    <Button variant="primary" className="design-cta" type="submit" disabled={disabled}>{save}</Button></div>;
}
