import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronRight, CircleAlert, Plus, Send } from 'lucide-react';
import { routeHref, TEAM_MEMBERS, teamOwners, teamSection } from '../access.js';
import { Button, Field, FolioHead, Modal, OptionalFields, Sheet } from '../ui.jsx';
import { addDays, currency, daysBetween, DEMO_TODAY, fmtDate, getAlerts, paymentWaitsForDelivery, REVIEWERS, statusLabels, uid, vendorConflicts, weekStart } from '../model.js';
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
    {children}<ChevronRight className="forma-chevron" size={16} aria-hidden="true"/>
  </a>;
}

function ActionLink({ children, ...props }) {
  return <a className="button button-primary button-md project-wide-action" {...props}>{children}</a>;
}

function LogSection(props) {
  return <Sheet className="project-log-section" {...props}/>;
}

function Status({ tone, children }) {
  return <span className="project-status" data-tone={tone}>{children}</span>;
}

function RegisterRow({ href, onClick, date, title, detail, status, tone, preview, value }) {
  const id = useId();
  const hasDetail = Boolean(value || detail);
  const hasMeta = Boolean(date || status);
  const content = <>
    <span className="forma-row-copy project-register-copy">
      <strong id={id}>{title}</strong>
      {hasDetail && <small id={`${id}-detail`}>
        {value && <span className="project-register-value">{value}</span>}{value && detail && ' · '}{detail}
      </small>}
      {preview && <small className="project-register-preview">{preview}</small>}
      {hasMeta && <small className="project-register-meta" id={`${id}-meta`}>
        {date}{date && status && ' · '}{status && <Status tone={tone}>{status}</Status>}
      </small>}
    </span>
    <ChevronRight className="forma-chevron" size={18} aria-hidden="true"/>
  </>;
  const props = { className: 'forma-row project-register-row', 'aria-labelledby': id,
    'aria-describedby': [hasDetail && `${id}-detail`, hasMeta && `${id}-meta`].filter(Boolean).join(' ') || undefined };
  return <li>{href ? <a {...props} href={href}>{content}</a> : <button {...props} type="button" onClick={onClick}>{content}</button>}</li>;
}

function Facts({ items }) {
  return <dl className="project-facts">{items.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

function RecordFrame({ title, subtitle, children }) {
  return <article className="project-record" aria-labelledby="page-title">
    <FolioHead title={title} subtitle={subtitle}/>
    {children}
  </article>;
}

function EmptyLine({ children }) {
  return <p className="project-empty-line">{children}</p>;
}

function deliveryStatus(delivery) {
  if (delivery.status !== 'pending') return { status: statusLabel(delivery.status), tone: 'positive' };
  const days = daysBetween(DEMO_TODAY, delivery.due);
  if (days < 0) return { status: 'Overdue · not confirmed', tone: 'red' };
  if (days === 0) return { status: 'Due today · not confirmed', tone: 'amber' };
  if (days <= (delivery.reminderDays ?? 3)) return { status: `Due in ${days} ${days === 1 ? 'day' : 'days'} · not confirmed`, tone: 'amber' };
  return { status: 'Not confirmed' };
}

function paymentStatus(state, invoice) {
  if (invoice.status === 'paid') return { status: 'Paid', tone: 'positive' };
  if (paymentWaitsForDelivery(state, invoice)) return { status: 'Waiting for delivery confirmation', waiting: true };
  const days = daysBetween(DEMO_TODAY, invoice.due);
  if (days < 0) return { status: `${Math.abs(days)} ${days === -1 ? 'day' : 'days'} overdue`, tone: 'red' };
  if (days === 0) return { status: 'Due today', tone: 'amber' };
  if (days <= (invoice.reminderDays ?? state.preferences?.remindBefore ?? 3)) return { status: `Due in ${days} ${days === 1 ? 'day' : 'days'}`, tone: 'amber' };
  return { status: 'Pending' };
}

const overlapEnd = ({ a, b }) => a.end < b.end ? a.end : b.end;
function ConflictRow({ conflict }) {
  const { a, b, date, location } = conflict;
  return <RegisterRow href={projectHref('vendors', b.id, 'vendor')}
    date={<Dates start={date} end={overlapEnd(conflict)} compact/>} title={`${location} booking conflict`}
    detail={`${a.vendor} overlaps ${b.vendor}`} status="Review overlap" tone="amber"/>;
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
    preview={report.summary} status={reportStatus(report)} tone={canApprove && report.reviewStatus === 'pending' ? 'amber' : report.reviewStatus === 'approved' ? 'positive' : undefined}/>;
}

function SiteDaybook({ state, project, schedule, conflicts, latestReport, requests, contracts, invoices }) {
  const through = addDays(DEMO_TODAY, 6);
  const nearTerm = schedule.filter(({ record, date, end }) => end >= DEMO_TODAY && date <= through && !['done', 'delivered'].includes(record.status));
  const upcomingConflicts = conflicts.filter(conflict => conflict.date <= through && overlapEnd(conflict) >= DEMO_TODAY);
  const delivery = schedule.find(item => item.kind === 'delivery' && item.record.status === 'pending')?.record;
  const days = daysBetween(DEMO_TODAY, delivery?.due);
  const deliveryLabel = days < 0 ? 'Delivery overdue' : days === 0 ? 'Delivery today' : Number.isFinite(days) ? `Delivery in ${days} ${days === 1 ? 'day' : 'days'}` : 'Supplier delivery';
  const contract = [...contracts].filter(item => item.status === 'active').sort((a, b) => byDate(a.end, b.end))[0];
  const nextPayment = [...invoices].filter(item => item.status === 'pending').sort((a, b) => byDate(a.due, b.due))[0];
  const lastPayment = [...invoices].filter(item => item.status === 'paid').sort((a, b) => byDate(b.due, a.due))[0];
  const sitePayments = [lastPayment, nextPayment].filter(Boolean);
  const alerts = getAlerts(state, project.id).filter(alert => alert.division === 'project'
    && ['delivery', 'invoice', 'contract', 'request'].includes(alert.kind) && alert.itemId !== delivery?.id);
  const incoming = requests.filter(request => request.to === 'project' && request.status === 'open').length;
  const waiting = requests.filter(request => request.from === 'project' && request.status === 'open').length;
  const requestsHint = useId();

  return <div className="project-site">
    <FolioHead title={`${project.name} site`} subtitle={[project.location, contract?.end && `Contract ends ${fmtDate(contract.end)}`].filter(Boolean).join(' · ')}/>
    {delivery && <section className="project-delivery-highlight">
      <p className="project-delivery-label"><Status tone={days < 0 ? 'red' : 'positive'}>{deliveryLabel}</Status></p>
      <h2>{delivery.title}</h2>
      <p className="muted"><Dates start={delivery.due}/>{delivery.vendor && ` · ${delivery.vendor}`}</p>
      <ActionLink href={projectHref('vendors', delivery.id, 'delivery')}>Review delivery</ActionLink>
    </section>}
    <ul className="project-register project-site-register">
      {sitePayments.map(invoice => {
        const waits = paymentWaitsForDelivery(state, invoice) && invoice.status !== 'paid';
        return <RegisterRow key={invoice.id} href={projectHref('payments', invoice.id, 'invoice')}
          title={`${invoice.title} · ${waits ? 'On receipt' : statusLabel(invoice.status)}`}
          value={currency(invoice.amount)} detail={waits ? 'Verify delivery first' : `${invoice.status === 'paid' ? '' : 'Due '}${fmtDate(invoice.due)}`}/>;
      })}
      <RegisterRow href={projectHref('reports', latestReport?.id)} title="Weekly site report"
        detail={latestReport ? `Week of ${fmtDate(weekStart(latestReport.date))} · ${reportStatus(latestReport)}` : 'Create a draft from the site records'}/>
    </ul>
    <div className="project-site-contact">
      <ActionLink href={projectHref('requests')} aria-describedby={requestsHint}>Ask the site team</ActionLink>
      <span className="sr-only" id={requestsHint}>RFI / RFC: {incoming} needing our reply · {waiting} waiting on another team</span>
    </div>
    <details className="project-more project-site-more">
      <summary><span>Schedule and follow-ups{upcomingConflicts.length > 0 && <small>{upcomingConflicts.length} {upcomingConflicts.length === 1 ? 'booking conflict' : 'booking conflicts'}</small>}</span><ChevronDown className="forma-chevron" size={16} aria-hidden="true"/></summary>
      <div className="project-site-log">
        {(upcomingConflicts.length > 0 || alerts.length > 0) && <LogSection title="Needs attention">
          <ul className="project-register">
            {upcomingConflicts.map(conflict => <ConflictRow key={`${conflict.a.id}-${conflict.b.id}`} conflict={conflict}/>)}
            {alerts.map(alert => <RegisterRow key={alert.id} href={projectHref(alert.tab, alert.itemId, alert.kind)} date={<Dates start={alert.date}/>}
              title={alert.title} detail={alert.body} status={alert.label} tone={alert.tone}/>)}
          </ul>
        </LogSection>}
        <LogSection title="Next 7 days" meta={<Dates start={DEMO_TODAY} end={through} compact/>} action={<TextLink href={projectHref('vendors')}>Vendor schedule</TextLink>}>
          {nearTerm.length ? <ScheduleRows items={nearTerm}/> : <EmptyLine>No work windows or deliveries booked in the next seven days.</EmptyLine>}
        </LogSection>
        <nav className="project-site-links" aria-label="More site records">
          <TextLink href={projectHref('contracts')}>Contracts</TextLink>
          <TextLink href={projectHref('payments')}>Payments</TextLink>
          <TextLink href={projectHref('reports')}>Weekly reports</TextLink>
        </nav>
      </div>
    </details>
  </div>;
}

function SchedulePage({ items, conflicts, focus, openEditor, confirmDelivery }) {
  const [filter, setFilter] = useState('all');
  const filterId = useId();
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
        ['Status', <Status tone={tone}>{status}</Status>], ['Location', record.location], ['Owner', record.owner],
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
  return <>
    <FolioHead title="Vendor schedule" subtitle="Work windows and supplier deliveries."
      action={<><Button variant={filter === 'vendor' ? 'secondary' : 'primary'} icon={Plus} onClick={() => openEditor('delivery')}>Add delivery</Button>
        <Button variant={filter === 'vendor' ? 'primary' : 'secondary'} icon={Plus} onClick={() => openEditor('vendor')}>Add work window</Button></>}/>
    <div className="project-filter">
      <label htmlFor={filterId}>Show</label>
      <select id={filterId} value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="all">All entries</option><option value="vendor">Work windows</option><option value="delivery">Deliveries</option>
      </select>
    </div>
    {filter !== 'delivery' && conflicts.length > 0 && <LogSection title="Schedule conflicts">
      <ul className="project-register">{conflicts.map(conflict => <ConflictRow key={`${conflict.a.id}-${conflict.b.id}`} conflict={conflict}/>)}</ul>
    </LogSection>}
    {shown.length ? <ScheduleRows items={shown}/> : <EmptyLine>No {filter === 'vendor' ? 'work windows' : filter === 'delivery' ? 'deliveries' : 'schedule entries'} for this site.</EmptyLine>}
  </>;
}

const reportFields = [
  ['completed', 'Completed', 'What got done on site?'],
  ['blockers', 'Blocked by', 'What needs a decision or follow-up?'],
  ['nextWeek', 'Next week', 'What’s planned next?'],
];

function ReportDraft({ report, project, onSave }) {
  // Older browser records have a single summary. Keep it editable without requiring a migration.
  const sections = report.sections || { completed: report.summary };
  return <div className="project-report-flow">
    <FolioHead title="Weekly report" subtitle={`${project.name} / Week of ${fmtDate(weekStart(report.date))}`}/>
    <form className="project-draft-form" onInput={event => event.currentTarget.elements.completed.setCustomValidity('')} onSubmit={event => {
      const fields = readFields(event);
      const sections = Object.fromEntries(reportFields.map(([key]) => [key, fields[key].trim()]));
      const summary = [sections.completed, sections.blockers && `Blocked by: ${sections.blockers}`, sections.nextWeek && `Next week: ${sections.nextWeek}`].filter(Boolean).join('\n\n');
      if (!summary) {
        const input = event.currentTarget.elements.completed;
        input.setCustomValidity('Add an update before saving or submitting.');
        input.reportValidity();
        return;
      }
      onSave({ title: fields.title.trim() || report.title, progress: Number(fields.progress), summary, sections }, event.nativeEvent.submitter?.value === 'submit');
    }}>
      {reportFields.map(([key, label, placeholder]) => <Field key={key} label={label}>
        <textarea name={key} rows={2} defaultValue={sections[key] || ''} placeholder={placeholder}/>
      </Field>)}
      <div className="project-draft-settings">
        <OptionalFields label="Report title and progress">
          <Field label="Report title" required><input name="title" required defaultValue={report.title}/></Field>
          <Field label="Progress (%)" required><input name="progress" type="number" min="0" max="100" required defaultValue={report.progress ?? 0}/></Field>
        </OptionalFields>
        <Button variant="ghost" type="submit" value="save">Save draft</Button>
      </div>
      <Button variant="primary" className="project-wide-action project-submit-report" type="submit" value="submit">Submit report</Button>
    </form>
  </div>;
}

function ReportSubmitted() {
  const confirmation = useRef(null);
  useEffect(() => {
    confirmation.current?.focus();
    window.scrollTo({ top: 0 });
  }, []);
  return <section className="project-report-flow project-report-confirmation" ref={confirmation} tabIndex={-1} aria-labelledby="page-title">
    <FolioHead title="Report submitted" subtitle="The Studio lead and Project manager can now review your update."/>
    <span className="project-report-check" aria-hidden="true"><Check size={32}/></span>
    <ActionLink href={projectHref('reports')}>Done</ActionLink>
  </section>;
}

function ReportsPage({ project, reports, focus, canApprove, newReport, saveReport, approveReport }) {
  const [justSubmitted, setJustSubmitted] = useState(false);
  if (focus.id) {
    const report = reports.find(item => item.id === focus.id);
    if (!report) return <RecordFrame title="Report unavailable" subtitle="This report isn't listed for the active site."/>;
    if (report.status === 'draft') return <ReportDraft report={report} project={project} onSave={(fields, submit) => {
      saveReport(report, fields, submit);
      if (submit) setJustSubmitted(true);
    }}/>;
    const pending = report.reviewStatus === 'pending';
    if (pending && justSubmitted) return <ReportSubmitted/>;
    return <RecordFrame title={report.title} subtitle={fmtDate(report.date, { year: true })}>
      {report.sections ? <div className="project-report-body">
        {reportFields.map(([key, label]) => report.sections[key] && <section key={key}>
          <h2>{label}</h2><p className="project-report-text">{report.sections[key]}</p>
        </section>)}
      </div> : <p className="project-report-text">{report.summary}</p>}
      <Facts items={[
        ['Status', <Status tone={report.reviewStatus === 'approved' ? 'positive' : undefined}>{reportStatus(report)}</Status>], ['Progress', `${report.progress}%`],
        ['Submitted by', report.submittedBy], ['Approved by', report.reviewedBy],
      ]}/>
      {pending && <p className="project-help">Awaiting review by the Studio lead or Project manager.</p>}
      {pending && canApprove && <div className="project-actions"><Button variant="primary" className="project-wide-action" icon={Check} onClick={() => approveReport(report)}>Approve report</Button></div>}
    </RecordFrame>;
  }

  const groups = [
    [canApprove ? 'Needs your approval' : 'Awaiting approval', reports.filter(report => report.status !== 'draft' && report.reviewStatus === 'pending')],
    ['Drafts', reports.filter(report => report.status === 'draft')],
    ['Report history', reports.filter(report => report.status !== 'draft' && report.reviewStatus !== 'pending')],
  ];
  return <>
    <FolioHead title="Weekly reports" subtitle="Site updates, drafts and approvals."
      action={<Button variant="primary" icon={Plus} onClick={newReport}>Create draft</Button>}/>
    {groups.map(([title, rows]) => rows.length > 0 && <LogSection key={title} title={title}>
      <ul className="project-register">{rows.map(report => <ReportRow key={report.id} report={report} canApprove={canApprove}/>)}</ul>
    </LogSection>)}
    {!reports.length && <EmptyLine>No reports yet. Create a draft from this site’s records.</EmptyLine>}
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
    <FolioHead title="Contracts" subtitle="Supplier agreements, ordered by expiry date."
      action={<Button variant="primary" icon={Plus} onClick={() => openEditor('contract')}>Add contract</Button>}/>
    {contracts.length ? <ul className="project-register">{[...contracts].sort((a, b) => byDate(a.end, b.end)).map(contract =>
      <RegisterRow key={contract.id} href={projectHref('contracts', contract.id, 'contract')} date={<>Expires <Dates start={contract.end} year/></>}
        title={contract.title} detail={[contract.vendor, contract.reference].filter(Boolean).join(' · ')} status={statusLabel(contract.status)}/>
    )}</ul> : <EmptyLine>No contracts recorded for this site.</EmptyLine>}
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
        ['Status', <Status tone={tone}>{status}</Status>], ['Supplier', invoice.vendor || invoice.owner],
        ['Contract', contract && <TextLink href={projectHref('contracts', contract.id, 'contract')}>{contract.title}</TextLink>],
        ['Related delivery', delivery && <TextLink href={projectHref('vendors', delivery.id, 'delivery')}>{delivery.title}</TextLink>],
      ]}/>
      {waiting && <p className="project-help">Payment reminders are paused until the linked delivery is confirmed.</p>}
      {invoice.note && <p className="project-record-note">{invoice.note}</p>}
      <div className="project-actions"><Button variant={paid ? 'secondary' : 'primary'} onClick={() => togglePaid(invoice)}>{paid ? 'Mark pending' : 'Mark paid'}</Button></div>
      <OptionalFields className="project-payment-settings" label="Reminder settings">
        <form className="project-reminder-form" onSubmit={event => {
          event.preventDefault();
          saveReminder(invoice, new FormData(event.currentTarget).get('days'));
        }}>
          <Field label="Remind before (days)" hint={`Blank uses the ${defaultDays}-day default. Enter 0 to start on the due date.`}>
            <input name="days" type="number" min="0" defaultValue={invoice.reminderDays ?? ''} placeholder={String(defaultDays)}/>
          </Field>
          <Button type="submit">Save reminder</Button>
        </form>
      </OptionalFields>
    </RecordFrame>;
  }
  const sorted = [...invoices].sort((a, b) => Number(a.status === 'paid') - Number(b.status === 'paid') || byDate(a.due, b.due));
  return <>
    <FolioHead title="Payments" subtitle="Supplier instalments and their due dates."
      action={contracts.length > 0 && <Button variant="primary" icon={Plus} onClick={() => openEditor('payment')}>Add instalment</Button>}/>
    {!contracts.length && <TextLink href={projectHref('contracts')}>Add a contract before creating an instalment</TextLink>}
    {sorted.length ? <ul className="project-register">{sorted.map(invoice =>
      <RegisterRow key={invoice.id} href={projectHref('payments', invoice.id, 'invoice')} date={<>{invoice.status !== 'paid' && 'Due '}<Dates start={invoice.due} year/></>}
        title={invoice.title} value={currency(invoice.amount)} detail={invoice.vendor || invoice.owner} {...paymentStatus(state, invoice)}/>
    )}</ul> : <EmptyLine>No instalments recorded for this site.</EmptyLine>}
  </>;
}

function SitesPage({ sites, current, selectProject }) {
  return <>
    <FolioHead title="Sites" subtitle="Choose a site to see its schedule and records."/>
    <ul className="project-register">{sites.map(site =>
      <RegisterRow key={site.id} title={site.name} detail={[site.location, site.type || site.projectType || 'Interior project', site.client].filter(Boolean).join(' · ')}
        date={<>Target handover <Dates start={site.targetHandover || site.handover || site.due} year/></>}
        status={site.id === current && 'Current site'} tone="positive"
        onClick={() => selectProject(site.id, 'project')}/>
    )}</ul>
  </>;
}

function readFields(event) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

function FormActions({ onClose, label }) {
  return <div className="form-actions"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary">{label}</Button></div>;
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
    {deliveries.length > 0 && <OptionalFields label="Link a delivery">
      <Field label="Related delivery" hint="Reminders pause until the delivery is confirmed."><select name="deliveryId" defaultValue="">
        <option value="">No linked delivery</option>{deliveries.map(item => <option key={item.id} value={item.id}>{item.title} · {item.vendor} · {fmtDate(item.due)}</option>)}
      </select></Field>
    </OptionalFields>}
    <FormActions onClose={onClose} label="Add instalment"/>
  </form>;
}

const editorInfo = {
  vendor: { noun: 'work window', collection: 'vendors', tab: 'vendors', status: 'scheduled' },
  delivery: { noun: 'delivery', collection: 'deliveries', tab: 'vendors', status: 'pending' },
  contract: { noun: 'contract', collection: 'projectContracts', tab: 'contracts', status: 'active' },
  payment: { noun: 'contract instalment', collection: 'invoices', tab: 'payments', status: 'pending' },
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
    const title = `${noun[0].toUpperCase()}${noun.slice(1)} ${record ? 'updated' : 'added'}`;
    update(draft => {
      if (record) {
        const current = findRecord(draft, collection, id);
        if (current) Object.assign(current, fields);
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

  function saveReport(report, fields, submit) {
    if (report.status !== 'draft') return;
    update(draft => {
      const current = findRecord(draft, 'reports', report.id);
      if (current?.status !== 'draft') return;
      Object.assign(current, fields);
      if (submit) Object.assign(current, { status: 'published', reviewStatus: 'pending', submittedAt: DEMO_TODAY, submittedBy: state.viewer });
    }, submit
      ? recordNote('Weekly report submitted', 'report', report.id, 'reports', fields.title, { label: 'Approval needed', recipients: REVIEWERS })
      : recordNote('Weekly report draft updated', 'report', report.id, 'reports', fields.title));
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
      latestReport={reports[0]} requests={requests} contracts={contracts} invoices={invoices}/>}
    {tab === 'vendors' && <SchedulePage items={schedule} conflicts={conflicts} focus={focus} openEditor={openEditor} confirmDelivery={confirmDelivery}/>}
    {tab === 'reports' && <ReportsPage project={project} reports={reports} focus={focus} canApprove={canApprove}
      newReport={newReport} saveReport={saveReport} approveReport={approveReport}/>}
    {tab === 'contracts' && <ContractsPage contracts={contracts} focus={focus} openEditor={openEditor}/>}
    {tab === 'payments' && <PaymentsPage state={state} invoices={invoices} contracts={contracts} deliveries={deliveries} focus={focus}
      openEditor={openEditor} togglePaid={togglePaid} saveReminder={saveReminder}/>}
    {tab === 'sites' && <SitesPage sites={state.projects} current={project.id} selectProject={selectProject}/>}
    {editor && <Modal className="project-editor" title={`${editor.record ? 'Edit' : 'Add'} ${editorInfo[editor.kind].noun}`} onClose={closeEditor}>
      {(editor.kind === 'contract' || editor.kind === 'vendor') && <TermsForm kind={editor.kind} project={project} vendors={vendors} {...editorProps}/>}
      {editor.kind === 'delivery' && <DeliveryForm viewer={state.viewer} vendors={vendors} {...editorProps}/>}
      {editor.kind === 'payment' && <PaymentForm contracts={contracts} deliveries={deliveries} {...editorProps}/>}
    </Modal>}
  </div>;
}
