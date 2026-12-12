import { useId, useState } from 'react';
import { Check, ChevronRight, CircleAlert, Plus, Send } from 'lucide-react';
import { routeHref, TEAM_MEMBERS, teamOwners, teamSection } from '../access.js';
import { Button, Field, FolioHead, Modal, OptionalFields, Sheet, cx } from '../ui.jsx';
import { addDays, currency, dateParts, daysBetween, DEMO_TODAY, fmtDate, getAlerts, paymentWaitsForDelivery, REVIEWERS, statusLabels, uid, vendorConflicts } from '../model.js';
import './project.css';

const byDate = (a, b) => (a || '').localeCompare(b || '');
const projectHref = (tab, id, kind) => routeHref('project', { tab, ...(id && { id }), ...(kind && { kind }) });
const reportStatus = report => report.status === 'draft' ? 'Draft' : report.reviewStatus === 'pending' ? 'Awaiting approval' : report.reviewStatus === 'approved' ? 'Approved' : 'Submitted';
const statusLabel = status => statusLabels[status] || status;
const recordNote = (title, kind, itemId, tab, body, extra) => ({ title, division: 'project', kind, itemId, tab, body, ...extra });

function Dates({ start, end, year = false, compact = false }) {
  const range = end && end !== start;
  const spansYears = range && start?.slice(0, 4) !== end.slice(0, 4);
  if (compact && range && start?.slice(0, 7) === end.slice(0, 7)) {
    return <><time dateTime={start} aria-label={fmtDate(start, { year })}>{Number(start.slice(-2))}</time>–<time dateTime={end}>{fmtDate(end, { year })}</time></>;
  }
  return <><time dateTime={start}>{fmtDate(start, { year: spansYears || (year && !range) })}</time>{range && <> – <time dateTime={end}>{fmtDate(end, { year: year || spansYears })}</time></>}</>;
}

function TextLink({ href, children }) {
  return <a className="project-text-link" href={href}>
    {children}<ChevronRight size={16} aria-hidden="true"/>
  </a>;
}

function LogSection({ className, ...props }) {
  return <Sheet className={cx('project-log-section', className)} {...props}/>;
}

function RegisterRow({ href, onClick, date, title, detail, status, tone, preview, value, conflict }) {
  const id = useId();
  const content = <>
    {date && <span className="project-register-date" id={`${id}-date`}>{date}</span>}
    <span className="project-register-copy">
      <strong id={id}>{title}</strong>
      {value && <span className="project-register-value">{value}</span>}
      {detail && <span className="project-register-detail">{detail}</span>}
      {preview && <span className="project-register-preview">{preview}</span>}
      {status && <span className="project-register-status" data-tone={tone} id={`${id}-status`}>{status}</span>}
    </span>
    <ChevronRight className="project-register-arrow" size={18} aria-hidden="true"/>
  </>;
  const props = { className: cx('project-register-row', conflict && 'project-conflict-row'), 'data-dated': Boolean(date),
    'aria-labelledby': id, 'aria-describedby': [date && `${id}-date`, status && `${id}-status`].filter(Boolean).join(' ') || undefined };
  return <li>{href ? <a {...props} href={href}>{content}</a> : <button {...props} type="button" onClick={onClick}>{content}</button>}</li>;
}

function Facts({ items }) {
  return <dl className="project-facts">{items.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

function RecordFrame({ title, subtitle, children }) {
  return <Sheet as="article" className="project-record sheet-pad" aria-labelledby="page-title">
    <FolioHead title={title} subtitle={subtitle}/>
    {children}
  </Sheet>;
}

function EmptyLine({ children }) {
  return <p className="project-empty-line">{children}</p>;
}

function deliveryStatus(delivery) {
  if (delivery.status !== 'pending') return { status: statusLabel(delivery.status) };
  const days = daysBetween(DEMO_TODAY, delivery.due);
  if (days < 0) return { status: 'Overdue · not confirmed', tone: 'red' };
  if (days === 0) return { status: 'Due today · not confirmed', tone: 'amber' };
  if (days <= (delivery.reminderDays ?? 3)) return { status: `Confirm delivery · due in ${days}d`, tone: 'amber' };
  return { status: 'Not confirmed' };
}

function paymentStatus(state, invoice) {
  if (invoice.status === 'paid') return { status: 'Paid' };
  if (paymentWaitsForDelivery(state, invoice)) return { status: 'Waiting for delivery confirmation', waiting: true };
  const days = daysBetween(DEMO_TODAY, invoice.due);
  if (days < 0) return { status: `${Math.abs(days)}d overdue`, tone: 'red' };
  if (days === 0) return { status: 'Due today', tone: 'amber' };
  if (days <= (invoice.reminderDays ?? state.preferences?.remindBefore ?? 3)) return { status: `Due in ${days}d`, tone: 'amber' };
  return { status: 'Pending' };
}

const overlapEnd = ({ a, b }) => a.end < b.end ? a.end : b.end;
function ConflictRow({ conflict }) {
  const { a, b, date, location } = conflict;
  return <RegisterRow href={projectHref('vendors', b.id, 'vendor')}
    date={<Dates start={date} end={overlapEnd(conflict)} compact/>} title={`${location} booking conflict`}
    detail={`${a.vendor} overlaps ${b.vendor}`} status="Review overlap" tone="amber" conflict/>;
}

function scheduleItems(vendors, deliveries) {
  return [
    ...vendors.map(record => ({ kind: 'vendor', record, date: record.start, end: record.end })),
    ...deliveries.map(record => ({ kind: 'delivery', record, date: record.due, end: record.due })),
  ].sort((a, b) => byDate(a.date, b.date) || a.record.title.localeCompare(b.record.title));
}

function ScheduleRows({ items }) {
  return <ul className="project-register">{items.map(({ kind, record, date, end }) =>
    <RegisterRow key={`${kind}-${record.id}`} href={projectHref('vendors', record.id, kind)} date={<Dates start={date} end={end} compact/>}
      title={record.title} detail={[kind === 'delivery' && 'Supplier delivery', record.vendor, kind === 'delivery' ? record.owner : record.location].filter(Boolean).join(' · ')}
      {...(kind === 'delivery' ? deliveryStatus(record) : { status: record.status === 'done' ? 'Work window · Done' : 'Work window' })}/>
  )}</ul>;
}

function ReportRow({ report, canApprove }) {
  return <RegisterRow href={projectHref('reports', report.id)} date={<Dates start={report.date} year/>} title={report.title}
    detail={[`${report.progress}% progress`, report.reviewedBy && `Approved by ${report.reviewedBy}`].filter(Boolean).join(' · ')}
    preview={report.summary} status={reportStatus(report)} tone={canApprove && report.reviewStatus === 'pending' ? 'amber' : report.reviewStatus === 'approved' ? 'blue' : undefined}/>;
}

function SiteDaybook({ state, project, schedule, conflicts, latestReport, requests, canApprove }) {
  const through = addDays(DEMO_TODAY, 6);
  const nearTerm = schedule.filter(({ record, date, end }) => end >= DEMO_TODAY && date <= through && !['done', 'delivered'].includes(record.status));
  const upcomingConflicts = conflicts.filter(conflict => conflict.date <= through && overlapEnd(conflict) >= DEMO_TODAY);
  const alerts = getAlerts(state, project.id).filter(alert => alert.division === 'project' && ['delivery', 'invoice', 'contract', 'request'].includes(alert.kind));
  const toRow = alert => <RegisterRow key={alert.id} href={projectHref(alert.tab, alert.itemId, alert.kind)} date={<Dates start={alert.date}/>}
    title={alert.title} detail={alert.body} status={alert.label} tone={alert.tone}/>;
  const followUps = [
    ...alerts.filter(alert => alert.urgent === 0).map(toRow),
    ...upcomingConflicts.map(conflict => <ConflictRow key={`${conflict.a.id}-${conflict.b.id}`} conflict={conflict}/>),
    ...alerts.filter(alert => alert.urgent !== 0 && alert.kind === 'delivery').map(toRow),
    ...alerts.filter(alert => alert.urgent !== 0 && alert.kind !== 'delivery').map(toRow),
  ];
  const incoming = requests.filter(request => request.to === 'project' && request.status === 'open').length;
  const waiting = requests.filter(request => request.from === 'project' && request.status === 'open').length;

  return <>
    <FolioHead title="Site delivery" subtitle={[`${dateParts(DEMO_TODAY, { weekday: 'short' })} ${fmtDate(DEMO_TODAY, { year: true })}`, project.location].filter(Boolean).join(' · ')}/>
    {followUps.length > 0 && <LogSection title="Needs attention" className="project-attention" meta={`${followUps.length} ${followUps.length === 1 ? 'follow-up' : 'follow-ups'}`}>
      <ul className="project-register">{followUps.slice(0, 2)}</ul>
      {followUps.length > 2 && <details className="project-disclosure"><summary>Show {followUps.length - 2} more follow-ups</summary><ul className="project-register">{followUps.slice(2)}</ul></details>}
    </LogSection>}
    <LogSection title="Next 7 days" meta={<Dates start={DEMO_TODAY} end={through} compact/>} action={<TextLink href={projectHref('vendors')}>Vendor schedule</TextLink>}>
      {nearTerm.length ? <ScheduleRows items={nearTerm}/> : <EmptyLine>No work windows or deliveries booked in the next seven days.</EmptyLine>}
    </LogSection>
    <div className="project-daybook-bottom">
      <LogSection title="Latest report" action={<TextLink href={projectHref('reports')}>Weekly reports</TextLink>}>
        {latestReport ? <ul className="project-register"><ReportRow report={latestReport} canApprove={canApprove}/></ul> : <EmptyLine>No weekly report yet. Create a draft from the site records in Weekly reports.</EmptyLine>}
      </LogSection>
      <LogSection title="Team requests">
        <ul className="project-register"><RegisterRow href={projectHref('requests')} title="RFI / RFC" detail={`${incoming} needing our reply · ${waiting} waiting on another team`}/></ul>
      </LogSection>
    </div>
  </>;
}

function SchedulePage({ items, conflicts, focus, openEditor, confirmDelivery }) {
  const [filter, setFilter] = useState('all');
  if (focus.id) {
    const item = items.find(item => item.record.id === focus.id && (!focus.kind || item.kind === focus.kind));
    if (!item) return <RecordFrame title="Schedule entry unavailable" subtitle="This entry isn't listed for the active site."/>;
    const { kind, record, date, end } = item;
    const delivery = kind === 'delivery';
    const relevantConflicts = conflicts.filter(({ a, b }) => a.id === record.id || b.id === record.id);
    const { status, tone } = delivery ? deliveryStatus(record) : { status: statusLabel(record.status) };
    const canConfirm = delivery && record.status === 'pending';
    return <RecordFrame title={record.title} subtitle={delivery ? 'Supplier delivery' : relevantConflicts.length ? 'Work window · Schedule conflict' : 'Work window'}>
      <Facts items={[
        ['Supplier', record.vendor], [delivery ? 'Delivery due' : 'Work dates', <Dates start={date} end={end} year/>],
        ['Status', <span className="project-register-status" data-tone={tone}>{status}</span>], ['Location', record.location], ['Owner', record.owner],
        ['Reminder', delivery && (record.reminderDays === 0 ? 'On the due date if not confirmed' : `${record.reminderDays ?? 3} days before if not confirmed`)],
      ]}/>
      {record.note && <p className="project-record-note">{record.note}</p>}
      <div className="project-actions">
        {canConfirm && <Button variant="primary" icon={Check} onClick={() => confirmDelivery(record)}>Confirm delivery</Button>}
        <Button variant={canConfirm ? 'secondary' : 'primary'} onClick={() => openEditor(kind, record)}>{delivery ? 'Edit delivery' : 'Edit work window'}</Button>
      </div>
      {relevantConflicts.length > 0 && <LogSection title="Overlapping bookings">
        <ul className="project-register">{relevantConflicts.map(conflict => {
          const other = conflict.a.id === record.id ? conflict.b : conflict.a;
          return <RegisterRow key={other.id} href={projectHref('vendors', other.id, 'vendor')}
            date={<Dates start={conflict.date} end={overlapEnd(conflict)} compact/>} title={other.title}
            detail={`${other.vendor} · ${conflict.location}`} status="Review other booking" tone="amber"/>;
        })}</ul>
      </LogSection>}
    </RecordFrame>;
  }

  const shown = items.filter(item => filter === 'all' || item.kind === filter);
  const addingWindow = filter === 'vendor';
  return <>
    <FolioHead title="Vendor schedule" subtitle="Book site work and confirm individual supplier deliveries."
      action={<Button variant="primary" icon={Plus} onClick={() => openEditor(addingWindow ? 'vendor' : 'delivery')}>{addingWindow ? 'Add work window' : 'Add delivery'}</Button>}/>
    {filter !== 'delivery' && conflicts.length > 0 && <LogSection title="Schedule conflicts" className="project-attention">
      <ul className="project-register">{conflicts.map(conflict => <ConflictRow key={`${conflict.a.id}-${conflict.b.id}`} conflict={conflict}/>)}</ul>
    </LogSection>}
    <LogSection title={filter === 'vendor' ? 'Work windows' : filter === 'delivery' ? 'Supplier deliveries' : 'Schedule entries'} action={<div className="project-register-toolbar">
      <label className="project-filter"><span>Show</span><select value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="all">All entries</option><option value="vendor">Work windows</option><option value="delivery">Deliveries</option>
      </select></label>
      {filter === 'all' && <Button variant="ghost" icon={Plus} onClick={() => openEditor('vendor')}>Add work window</Button>}
    </div>}>
      {shown.length ? <ScheduleRows items={shown}/> : <EmptyLine>No entries in this view.</EmptyLine>}
    </LogSection>
  </>;
}

function ReportsPage({ reports, focus, canApprove, newReport, submitReport, approveReport, editReport }) {
  if (focus.id) {
    const report = reports.find(item => item.id === focus.id);
    if (!report) return <RecordFrame title="Report unavailable" subtitle="This report isn't listed for the active site."/>;
    const draft = report.status === 'draft';
    const pending = !draft && report.reviewStatus === 'pending';
    return <RecordFrame title={report.title} subtitle={fmtDate(report.date, { year: true })}>
      <Facts items={[
        ['Status', reportStatus(report)], ['Progress', `${report.progress}%`],
        ['Submitted by', report.submittedBy], ['Approved by', report.reviewedBy],
      ]}/>
      <div className="project-report-text"><p>{report.summary}</p></div>
      {(draft || pending) && <p className="project-review-note">{draft ? 'Submit this draft for review by the Studio lead or Project manager.' : 'Awaiting review by the Studio lead or Project manager.'}</p>}
      {draft && <div className="project-actions">
        <Button variant="primary" icon={Send} onClick={() => submitReport(report)}>Submit report</Button>
        <Button variant="ghost" onClick={() => editReport(report)}>Edit draft</Button>
      </div>}
      {pending && canApprove && <div className="project-actions"><Button variant="primary" icon={Check} onClick={() => approveReport(report)}>Approve report</Button></div>}
    </RecordFrame>;
  }

  const groups = [
    [canApprove ? 'Needs your approval' : 'Awaiting approval', reports.filter(report => report.status !== 'draft' && report.reviewStatus === 'pending')],
    ['Drafts', reports.filter(report => report.status === 'draft')],
    ['Report history', reports.filter(report => report.status !== 'draft' && report.reviewStatus !== 'pending')],
  ];
  return <>
    <FolioHead title="Weekly reports" subtitle="Site updates and their review status."
      action={<Button variant="primary" icon={Plus} onClick={newReport}>Create draft</Button>}/>
    {groups.map(([title, rows]) => rows.length > 0 && <LogSection key={title} title={title}>
      <ul className="project-register">{rows.map(report => <ReportRow key={report.id} report={report} canApprove={canApprove}/>)}</ul>
    </LogSection>)}
    {!reports.length && <LogSection title="Site updates"><EmptyLine>No reports yet. Create a draft from this site’s records.</EmptyLine></LogSection>}
  </>;
}

function ContractsPage({ contracts, focus, openEditor }) {
  if (focus.id) {
    const contract = contracts.find(item => item.id === focus.id);
    if (!contract) return <RecordFrame title="Contract unavailable" subtitle="This contract isn't listed for the active site."/>;
    return <RecordFrame title={contract.title} subtitle="Project contract">
      <Facts items={[
        ['Supplier', contract.vendor], ['Reference', contract.reference], ['Status', statusLabel(contract.status)],
        ['Starts', <Dates start={contract.start} year/>], ['Expires', <Dates start={contract.end} year/>],
      ]}/>
      {contract.note && <p className="project-record-note">{contract.note}</p>}
      <div className="project-actions"><Button variant="primary" onClick={() => openEditor('contract', contract)}>Edit contract</Button></div>
    </RecordFrame>;
  }
  return <>
    <FolioHead title="Project contracts" subtitle="Supplier agreements, references, and expiry dates."
      action={<Button variant="primary" icon={Plus} onClick={() => openEditor('contract')}>Add contract</Button>}/>
    <LogSection title="Agreements by expiry">{contracts.length ? <ul className="project-register">{[...contracts].sort((a, b) => byDate(a.end, b.end)).map(contract =>
      <RegisterRow key={contract.id} href={projectHref('contracts', contract.id, 'contract')} date={<Dates start={contract.end} year/>}
        title={contract.title} detail={[contract.vendor, contract.reference].filter(Boolean).join(' · ')} status={statusLabel(contract.status)}/>
    )}</ul> : <EmptyLine>No contracts recorded for this site.</EmptyLine>}</LogSection>
  </>;
}

function PaymentsPage({ state, invoices, contracts, deliveries, focus, openEditor, togglePaid, saveReminder }) {
  if (focus.id) {
    const invoice = invoices.find(item => item.id === focus.id);
    if (!invoice) return <RecordFrame title="Payment unavailable" subtitle="This payment isn't listed for the active site."/>;
    const { status, tone, waiting } = paymentStatus(state, invoice);
    const paid = invoice.status === 'paid';
    const contract = contracts.find(item => item.id === invoice.contractId);
    const delivery = deliveries.find(item => item.id === invoice.deliveryId);
    const defaultDays = state.preferences?.remindBefore ?? 3;
    return <RecordFrame title={invoice.title} subtitle="Supplier instalment">
      <Facts items={[
        ['Amount', currency(invoice.amount)], ['Due date', <Dates start={invoice.due} year/>],
        ['Status', <span className="project-register-status" data-tone={tone}>{status}</span>], ['Supplier', invoice.vendor || invoice.owner],
        ['Contract', contract && <TextLink href={projectHref('contracts', contract.id, 'contract')}>{contract.title}</TextLink>],
        ['Related delivery', delivery && <TextLink href={projectHref('vendors', delivery.id, 'delivery')}>{delivery.title}</TextLink>],
      ]}/>
      {waiting && <p className="project-review-note">Payment reminders are paused until the linked delivery is confirmed.</p>}
      {invoice.note && <p className="project-record-note">{invoice.note}</p>}
      <div className="project-actions"><Button variant={paid ? 'secondary' : 'primary'} onClick={() => togglePaid(invoice)}>{paid ? 'Mark pending' : 'Mark paid'}</Button></div>
      <details className="project-disclosure project-payment-settings"><summary>Reminder settings</summary>
        <form className="project-reminder-form" onSubmit={event => {
          event.preventDefault();
          saveReminder(invoice, new FormData(event.currentTarget).get('days'));
        }}>
          <Field label="Remind before (days)" hint={`Blank uses the ${defaultDays}-day default. Enter 0 to start on the due date.`}>
            <input name="days" type="number" min="0" defaultValue={invoice.reminderDays ?? ''} placeholder={String(defaultDays)}/>
          </Field>
          <Button type="submit">Save reminder</Button>
        </form>
      </details>
    </RecordFrame>;
  }
  const sorted = [...invoices].sort((a, b) => Number(a.status === 'paid') - Number(b.status === 'paid') || byDate(a.due, b.due));
  return <>
    <FolioHead title="Project payments" subtitle="Supplier instalments, due dates, and delivery-linked reminders."
      action={contracts.length > 0 && <Button variant="primary" icon={Plus} onClick={() => openEditor('payment')}>Add instalment</Button>}/>
    {!contracts.length && <TextLink href={projectHref('contracts')}>Add a contract before creating an instalment</TextLink>}
    <LogSection title="Instalments">{sorted.length ? <ul className="project-register">{sorted.map(invoice =>
      <RegisterRow key={invoice.id} href={projectHref('payments', invoice.id, 'invoice')} date={<Dates start={invoice.due} year/>}
        title={invoice.title} value={currency(invoice.amount)} detail={invoice.vendor || invoice.owner} {...paymentStatus(state, invoice)}/>
    )}</ul> : <EmptyLine>No instalments recorded for this site.</EmptyLine>}</LogSection>
  </>;
}

function SitesPage({ sites, current, selectProject }) {
  return <>
    <FolioHead title="Sites" subtitle="Open a site to see its schedule, reports, and records."/>
    <LogSection title="Site directory"><ul className="project-register">{sites.map(site =>
      <RegisterRow key={site.id} title={site.name} detail={[site.location, site.type || site.projectType || 'Interior project', site.client].filter(Boolean).join(' · ')}
        status={<>{site.id === current && 'Current site · '}Target handover <Dates start={site.targetHandover || site.handover || site.due} year/></>}
        onClick={() => selectProject(site.id, 'project')}/>
    )}</ul></LogSection>
  </>;
}

function readFields(event) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

function FormActions({ onClose, label }) {
  return <div className="project-actions project-form-actions"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary">{label}</Button></div>;
}

function TermsForm({ kind, record, project, vendors, onSave, onClose }) {
  const contract = kind === 'contract';
  const [location, setLocation] = useState(record?.location || project.location || '');
  const [start, setStart] = useState(record?.start || DEMO_TODAY);
  const [end, setEnd] = useState(record?.end || addDays(DEMO_TODAY, 30));
  const place = location.trim().toLowerCase();
  const overlaps = !contract && place && start && end && start <= end && vendors.some(v =>
    v.id !== record?.id && v.status !== 'done' && v.location?.trim().toLowerCase() === place && v.start <= end && v.end >= start);
  return <form className="project-form" onSubmit={event => {
    const fields = readFields(event);
    const title = fields.title.trim();
    const vendor = fields.vendor.trim();
    if (!title || (!contract && !vendor) || start > end) return;
    onSave({ title, vendor, start, end, note: fields.note, ...(contract ? { reference: fields.reference } : { location: location.trim() }) });
  }}>
    <Field label={contract ? 'Contract / scope title' : 'Work item'} required><input name="title" autoFocus required defaultValue={record?.title || ''}/></Field>
    <Field label={contract ? 'Supplier (optional)' : 'Vendor / supplier'} required={!contract}><input name="vendor" required={!contract} defaultValue={record?.vendor || ''}/></Field>
    {!contract && <Field label="Location"><input value={location} onChange={event => setLocation(event.target.value)}/></Field>}
    <div className="project-form-dates">
      <Field label="Start date" required><input type="date" required value={start} onChange={event => setStart(event.target.value)}/></Field>
      <Field label={contract ? 'Contract expiry' : 'Work window end'} required><input type="date" required min={start} value={end} onChange={event => setEnd(event.target.value)}/></Field>
    </div>
    {overlaps && <p className="project-overlap-warning" role="status"><CircleAlert size={18} aria-hidden="true"/><span><strong>Dates overlap another vendor booking.</strong> Check access at this location before saving.</span></p>}
    <OptionalFields label={contract ? 'Reference and note' : 'Add a note'}>
      {contract && <Field label="Contract reference"><input name="reference" defaultValue={record?.reference || ''}/></Field>}
      <Field label="Note"><textarea name="note" rows="3" defaultValue={record?.note || ''}/></Field>
    </OptionalFields>
    <FormActions onClose={onClose} label={contract ? 'Save contract' : 'Save work window'}/>
  </form>;
}

function DeliveryForm({ record, viewer, vendors, onSave, onClose }) {
  const owner = TEAM_MEMBERS.project.includes(viewer) ? viewer : 'Dimas';
  return <form className="project-form" onSubmit={event => {
    const { title, vendor, reminderDays, ...fields } = readFields(event);
    if (!title.trim() || !vendor.trim()) return;
    onSave({ ...fields, title: title.trim(), vendor: vendor.trim(), reminderDays: Number(reminderDays || 3) });
  }}>
    <Field label="Delivery item" required><input name="title" autoFocus required defaultValue={record?.title || ''} placeholder="e.g. Kitchen worktop slabs"/></Field>
    <Field label="Supplier" required><input name="vendor" required defaultValue={record?.vendor || vendors[0]?.vendor || ''}/></Field>
    <div className="project-form-dates">
      <Field label="Delivery due" required><input name="due" type="date" required defaultValue={record?.due || addDays(DEMO_TODAY, 7)}/></Field>
      <Field label="Owner"><select name="owner" defaultValue={record?.owner || owner}>{teamOwners('project', record?.owner).map(person => <option key={person}>{person}</option>)}</select></Field>
    </div>
    <OptionalFields label="Note and reminder">
      <Field label="Reminder days before" hint="For unconfirmed items. Enter 0 for the due date."><input name="reminderDays" type="number" min="0" defaultValue={record?.reminderDays ?? 3}/></Field>
      <Field label="Note"><textarea name="note" rows="3" defaultValue={record?.note || ''}/></Field>
    </OptionalFields>
    <FormActions onClose={onClose} label="Save delivery"/>
  </form>;
}

function PaymentForm({ contracts, deliveries, onSave, onClose }) {
  return <form className="project-form" onSubmit={event => {
    const fields = readFields(event);
    const contract = contracts.find(item => item.id === fields.contractId);
    if (!contract || !fields.title.trim()) return;
    onSave({ title: `${contract.title} · ${fields.title.trim()}`, amount: Number(fields.amount), due: fields.due, status: 'pending',
      contractId: contract.id, deliveryId: fields.deliveryId || undefined, vendor: contract.vendor, owner: contract.vendor, note: 'Vendor contract instalment' });
  }}>
    <Field label="Instalment name" required><input name="title" autoFocus required placeholder="Deposit, progress payment, balance…"/></Field>
    <Field label="Vendor contract" required><select name="contractId" required defaultValue={contracts[0]?.id || ''}>
      <option value="">Choose a supplier contract</option>{contracts.map(item => <option key={item.id} value={item.id}>{item.title}{item.vendor && ` · ${item.vendor}`}</option>)}
    </select></Field>
    <div className="project-form-dates">
      <Field label="Amount (IDR)" required><input name="amount" type="number" min="0" required/></Field>
      <Field label="Due date" required><input name="due" type="date" required defaultValue={addDays(DEMO_TODAY, 14)}/></Field>
    </div>
    <OptionalFields label="Link a delivery">
      <Field label="Related delivery" hint="Reminders pause until the delivery is confirmed."><select name="deliveryId" defaultValue="">
        <option value="">No linked delivery</option>{deliveries.map(item => <option key={item.id} value={item.id}>{item.title} · {item.vendor} · {fmtDate(item.due)}</option>)}
      </select></Field>
    </OptionalFields>
    <FormActions onClose={onClose} label="Add instalment"/>
  </form>;
}

function ReportForm({ record, onSave, onClose }) {
  return <form className="project-form" onSubmit={event => {
    const { title, progress, summary } = readFields(event);
    if (!title.trim() || !summary.trim()) return;
    onSave({ title: title.trim(), progress: Number(progress), summary });
  }}>
    <Field label="Report title" required><input name="title" autoFocus required defaultValue={record.title}/></Field>
    <Field label="Progress (%)" required><input name="progress" type="number" min="0" max="100" required defaultValue={record.progress}/></Field>
    <Field label="Weekly summary" required><textarea name="summary" rows="6" required defaultValue={record.summary}/></Field>
    <FormActions onClose={onClose} label="Save draft"/>
  </form>;
}

const editorInfo = {
  vendor: { noun: 'work window', collection: 'vendors', tab: 'vendors', status: 'scheduled' },
  delivery: { noun: 'delivery', collection: 'deliveries', tab: 'vendors', status: 'pending' },
  contract: { noun: 'contract', collection: 'projectContracts', tab: 'contracts', status: 'active' },
  payment: { noun: 'contract instalment', collection: 'invoices', tab: 'payments', status: 'pending' },
  report: { noun: 'weekly report draft', collection: 'reports', tab: 'reports', status: 'draft' },
};

export default function Project({ state, project, update, notify, go, focus = {}, selectProject }) {
  const [tab] = teamSection('project', focus.tab);
  const [editor, setEditor] = useState(null);
  const openEditor = (kind, record) => setEditor({ kind, record });
  const closeEditor = () => setEditor(null);
  const inSite = item => item.projectId === project.id;
  const contracts = state.projectContracts.filter(inSite);
  const vendors = state.vendors.filter(inSite);
  const deliveries = state.deliveries.filter(inSite);
  const reports = state.reports.filter(inSite).sort((a, b) => byDate(b.date, a.date));
  const invoices = state.invoices.filter(item => inSite(item) && item.division === 'project');
  const requests = state.requests.filter(item => inSite(item) && (item.from === 'project' || item.to === 'project'));
  const canApprove = REVIEWERS.includes(state.viewer);
  const conflicts = vendorConflicts(vendors, project.id);

  function findRecord(draft, collection, id) {
    return draft[collection].find(item => item.id === id && inSite(item));
  }

  function saveEditor(fields) {
    const { kind, record } = editor;
    const { collection, tab: nextTab, status, noun } = editorInfo[kind];
    const id = record?.id || uid(kind === 'payment' ? 'invoice' : kind);
    const itemKind = kind === 'payment' ? 'invoice' : kind;
    const title = record ? (kind === 'report' ? 'Weekly report draft updated' : `${noun[0].toUpperCase()}${noun.slice(1)} updated`) : `${noun[0].toUpperCase()}${noun.slice(1)} added`;
    update(draft => {
      if (record) {
        const current = findRecord(draft, collection, id);
        if (current && (kind !== 'report' || current.status === 'draft')) Object.assign(current, fields);
      } else {
        draft[collection].unshift({ id, projectId: project.id, status, ...fields, ...(kind === 'payment' && { division: 'project' }) });
      }
    }, recordNote(title, itemKind, id, nextTab, fields.title));
    closeEditor();
    if (!record) go('project', { tab: nextTab, id, kind: itemKind });
  }

  function newReport() {
    const id = uid('report');
    const tasks = state.tasks.filter(task => inSite(task) && task.division === 'project');
    const done = tasks.filter(task => task.status === 'done').length;
    const open = requests.filter(request => request.status === 'open').length;
    update(draft => {
      draft.reports.unshift({ id, projectId: project.id, title: `Weekly site report · ${fmtDate(DEMO_TODAY)}`, date: DEMO_TODAY,
        progress: tasks.length ? Math.round(done / tasks.length * 100) : 0,
        summary: `${done} of ${tasks.length} tasks complete. ${vendors.length} vendor slots tracked; ${open} requests awaiting a reply.`, status: 'draft' });
    }, recordNote('Weekly report draft created', 'report', id, 'reports', 'Drafted from the project records.'));
    go('project', { tab: 'reports', id });
  }

  function submitReport(report) {
    if (report.status !== 'draft') return;
    update(draft => {
      const current = findRecord(draft, 'reports', report.id);
      if (current?.status === 'draft') Object.assign(current, { status: 'published', reviewStatus: 'pending', submittedAt: DEMO_TODAY, submittedBy: state.viewer });
    }, recordNote('Weekly report submitted', 'report', report.id, 'reports', report.title, { label: 'Approval needed', recipients: REVIEWERS }));
  }

  function approveReport(report) {
    if (!canApprove || report.reviewStatus !== 'pending') return;
    update(draft => {
      const current = findRecord(draft, 'reports', report.id);
      if (current?.status === 'published' && current.reviewStatus === 'pending') Object.assign(current, { reviewStatus: 'approved', reviewedBy: state.viewer });
    }, recordNote('Weekly report approved', 'report', report.id, 'reports', report.title));
  }

  function confirmDelivery(delivery) {
    update(draft => {
      const current = findRecord(draft, 'deliveries', delivery.id);
      if (current?.status === 'pending') current.status = 'confirmed';
    }, recordNote('Delivery confirmed', 'delivery', delivery.id, 'vendors', `${delivery.title} · ${delivery.vendor}`));
  }

  function togglePaid(invoice) {
    const status = invoice.status === 'paid' ? 'pending' : 'paid';
    update(draft => {
      const current = findRecord(draft, 'invoices', invoice.id);
      if (current?.division === 'project') current.status = status;
    }, recordNote(`Payment marked ${status}`, 'invoice', invoice.id, 'payments', invoice.title));
  }

  function saveReminder(invoice, value) {
    update(draft => {
      const current = findRecord(draft, 'invoices', invoice.id);
      if (current?.division !== 'project') return;
      if (value === '') delete current.reminderDays;
      else current.reminderDays = Number(value);
    }, null);
    notify?.('Reminder setting saved');
  }

  const schedule = scheduleItems(vendors, deliveries);
  const editorProps = editor && { record: editor.record, onSave: saveEditor, onClose: closeEditor };
  return <div className="project-folio">
    {tab === 'overview' && <SiteDaybook state={state} project={project} schedule={schedule} conflicts={conflicts}
      latestReport={reports[0]} requests={requests} canApprove={canApprove}/>}
    {tab === 'vendors' && <SchedulePage items={schedule} conflicts={conflicts} focus={focus} openEditor={openEditor} confirmDelivery={confirmDelivery}/>}
    {tab === 'reports' && <ReportsPage reports={reports} focus={focus} canApprove={canApprove} newReport={newReport}
      submitReport={submitReport} approveReport={approveReport} editReport={record => openEditor('report', record)}/>}
    {tab === 'contracts' && <ContractsPage contracts={contracts} focus={focus} openEditor={openEditor}/>}
    {tab === 'payments' && <PaymentsPage state={state} invoices={invoices} contracts={contracts} deliveries={deliveries} focus={focus}
      openEditor={openEditor} togglePaid={togglePaid} saveReminder={saveReminder}/>}
    {tab === 'sites' && <SitesPage sites={state.projects} current={project.id} selectProject={selectProject}/>}
    {editor && <Modal className="project-editor" title={`${editor.record ? 'Edit' : 'Add'} ${editorInfo[editor.kind].noun}`} onClose={closeEditor}>
      {(editor.kind === 'contract' || editor.kind === 'vendor') && <TermsForm kind={editor.kind} project={project} vendors={vendors} {...editorProps}/>}
      {editor.kind === 'delivery' && <DeliveryForm viewer={state.viewer} vendors={vendors} {...editorProps}/>}
      {editor.kind === 'payment' && <PaymentForm contracts={contracts} deliveries={deliveries} {...editorProps}/>}
      {editor.kind === 'report' && <ReportForm {...editorProps}/>}
    </Modal>}
  </div>;
}
