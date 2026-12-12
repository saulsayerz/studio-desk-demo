import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';

const sections = [
  { title: 'Design', summary: 'Client agreements, stages and follow-up', rows: [
    { item: 'Contracts and dates', detail: 'Add or edit a client agreement with its start and end dates.', links: [['Design → Contracts', '#design?tab=contracts']] },
    { item: 'Automatic timeline', detail: 'Generate milestones from the contract dates, then edit the suggested stages and owners. Stage dates also appear on the calendar.', links: [['Design → Timeline', '#design'], ['Calendar', '#calendar']] },
    { item: 'Tasks and owners', detail: 'Set the task, owner, start, due date and follow-up. Use the status control to track progress.', links: [['Design → Tasks', '#design?tab=tasks']] },
    { item: 'Invoice reminders', detail: 'Use a fixed due date, or open Milestone link and reminder to follow an editable milestone. Paid invoices stop reminding.', links: [['Design → Invoices', '#design?tab=invoices']] },
    { item: 'Weekly meeting minutes / task assignment', detail: 'Paste notes or import a .txt file. Review which suggested actions become tasks, with an owner and due date. Saved tasks have a status and follow-up field.', links: [['Design → Meeting notes', '#design?tab=meetings']] },
    { item: 'Delays and overdue tasks highlighted automatically', detail: 'Open work is flagged as due soon or overdue using the demo date. Change the reminder window in settings or on the record.', links: [['Studio overview → Needs attention', '#overview'], ['Design → Tasks', '#design?tab=tasks']] },
  ] },
  { title: 'Project', summary: 'Site work, suppliers and office review', rows: [
    { item: 'Contract', detail: 'Record the vendor, agreement scope, reference and expiry date. Dates show up on the shared calendar. There is no shared contract file store.', links: [['Project → Contracts', '#project?tab=contracts']] },
    { item: 'Site and project directory', detail: 'See active sites by project type, location and handover date. Open a site to work in its records.', links: [['Project → Sites', '#project?tab=sites']] },
    { item: 'Vendor schedule', detail: 'Book work windows and track individual deliveries from the same supplier. The example reminder starts three days before an unconfirmed delivery; edit it per item.', links: [['Project → Vendor schedule', '#project?tab=vendors']] },
    { item: 'Weekly report', detail: 'Open a draft from the report list, edit or submit it for review, and approve it as the studio lead or project manager.', links: [['Project → Weekly reports', '#project?tab=reports']] },
    { item: 'Payments and conflicts', detail: 'Set deposit and balance instalments against a contract with your own amounts and dates. An instalment can wait for delivery confirmation. Overlapping bookings at one site area are flagged.', links: [['Project → Payments', '#project?tab=payments'], ['Project → Schedule conflicts', '#project?tab=vendors']] },
    { item: 'RFI and RFC requests', detail: 'Send a Request for Information or Request for Confirmation to a team or a named recipient. Track the reply on the same thread.', links: [['Project → RFI / RFC', '#project?tab=requests']] },
    { item: 'The related team receives the request and answers back', detail: 'Try a Project → Design RFC. Switch Acting as to Maya and open Team requests on Design Home. The reply appears on the same Project thread; no other Project records are shared with Design.', links: [['Design → Team requests', '#design?tab=requests'], ['Production → Team requests', '#production?tab=requests']] },
  ] },
  { title: 'Production', summary: 'Build specifications, costs and dates', rows: [
    { item: 'BOQ builder', detail: 'Add a custom line or reuse a spec. Quantity and unit cost calculate the line and BOQ totals.', links: [['Production → Bill of quantities', '#production?tab=boq']] },
    { item: 'Past-build catalogue', detail: 'Search by code, material or supplier. Save a new build and optional local photo to reuse on another project.', links: [['Production → Past builds', '#production']] },
    { item: 'Photo, cost and lead time', detail: 'Open a photo to see the saved cost, lead time, dimensions, materials, supplier and build history. The bundled photos are labelled references.', links: [['Production → Open 001 CH', '#production?item=chair-001']] },
    { item: 'Start and finish dates', detail: 'Set the production start and lead time. The estimated finish updates on the line and the calendar.', links: [['Production → Bill of quantities', '#production?tab=boq'], ['Calendar', '#calendar']] },
    { item: 'Problem flags', detail: 'Flag a BOQ line to show a pop-up and add the issue to Needs attention. Resolve the flag on the line.', links: [['Production → Bill of quantities', '#production?tab=boq']] },
    { item: 'Pick a photo and fill the BOQ from the past build', detail: 'Search 001 CH or 001-CH. Open the chair and select Add spec to BOQ. The saved spec, cost and lead time carry over.', links: [['Production → Open 001 CH', '#production?item=chair-001']] },
  ] },
  { title: 'Shared records and notifications', summary: 'What the browser demo simulates', rows: [
    { item: 'Shared database / save information once', detail: 'Change a record in a team workspace and the calendar and alerts use the same saved record. This is browser storage, not a database shared between users.', status: 'simulation', links: [['Shared calendar', '#calendar']] },
    { item: 'Automatic notifications: approvals, due dates, invoices and issues', detail: 'Submitting a report or flagging an issue shows a pop-up. Preview notification is under Calendar and tools on a team Home. Nothing is sent outside the demo.', status: 'simulation', links: [['Preview a pop-up', 'popup']] },
    { item: 'One-click staff updates and overdue escalation', detail: 'Mark an open task done to see the update pop up. The overdue preview uses the fixed demo date, not a background schedule.', status: 'simulation', links: [['Studio overview → Open tasks', '#overview']] },
    { item: 'Studio lead, project manager and team recipients', detail: 'The pop-up can show who would be notified. There are no separate inboxes or actual message delivery.', status: 'simulation', links: [['Preview recipients', 'popup']] },
    { item: 'Voice note: one calendar, usable on laptop and phone', detail: 'Switch between week and month and open the original record. Under Filters and export, Studio lead can filter all teams; team views and .ics exports show only that team’s dates and shared requests. There is no live sync.', links: [['Studio calendar', '#calendar']] },
    { item: 'Team views and real accounts', detail: 'Acting as opens the chosen role’s Home and scopes its records, search and calendar. Try Maya for Design only, or Studio lead for all three workspaces. It is a browser role preview, not real sign-in, permissions or cross-device sync.', status: 'simulation', links: [['Try Acting as', 'persona']] },
  ] },
  { title: 'AI assistant (phase 3)', summary: 'Scripted previews, not an AI integration', rows: [
    { item: 'Reads contracts', detail: 'The preview lists dates from saved contract fields. It does not read or interpret an uploaded agreement.', status: 'preview', links: [['Assistant → Contract dates', '#assistant?preview=contract']] },
    { item: 'Drafts reports', detail: 'The preview uses rules to summarize sample records. It never submits a report automatically; a person reviews and submits the draft in Project.', status: 'preview', links: [['Assistant → Draft a weekly update', '#assistant?preview=report']] },
    { item: 'Thread and activity digest', detail: 'See open RFI/RFC items, recorded decisions and recent replies. This pulls from the current project; it does not summarize WhatsApp or use a connected model.', status: 'preview', links: [['Assistant → Request digest', '#assistant?preview=requests']] },
  ] },
];

const statusLabels = { ready: 'Works in demo', simulation: 'Local simulation', preview: 'Phase 3 preview' };

export default function Checklist({ onPreviewNotification, onPersona }) {
  const actions = { popup: onPreviewNotification, persona: onPersona };
  return <div className="coverage">
    <p className="coverage-intro">The diagram and voice-note requirements, checked against the demo. Studio lead chooses one of three workspaces. Each team’s <strong>Home</strong> has a box for every page, a project picker and folded <strong>Calendar and tools</strong>. Changes stay in this browser.</p>
    {sections.map(({ title, summary, rows }, i) => <section className="coverage-section" key={title} aria-labelledby={`coverage-${i}`}>
      <header><h2 id={`coverage-${i}`}>{title}</h2><p>{summary}</p></header>
      <ul>{rows.map(({ item, detail, status = 'ready', links }) => <li className="coverage-row" key={item}>
        <div className="coverage-copy"><h3>{item}</h3><p>{detail}</p></div>
        <div className="coverage-links">{links.map(([text, href]) => actions[href]
          ? <button type="button" key={text} className="text-button" onClick={actions[href]}>{text}<ArrowRight size={13} aria-hidden="true"/></button>
          : <a key={text} href={href}>{text}<ArrowRight size={13} aria-hidden="true"/></a>)}</div>
        <span className={`coverage-status coverage-${status}`}>{status === 'ready' && <Check size={13} aria-hidden="true"/>}{statusLabels[status]}</span>
      </li>)}</ul>
    </section>)}
    <section className="coverage-references" aria-labelledby="design-references">
      <h2 id="design-references">Design references</h2>
      <ul>
        <li><a href="https://programa.design/features/schedules-for-interior-designers">Programa <ArrowUpRight size={12} aria-hidden="true"/></a> for the spec library and project schedule.</li>
        <li><a href="https://basecamp.com/features">Basecamp <ArrowUpRight size={12} aria-hidden="true"/></a> for the project calendar and straightforward to-dos.</li>
        <li><a href="https://buildertrend.com/help-article/client-updates-overview/">Buildertrend <ArrowUpRight size={12} aria-hidden="true"/></a> for the weekly update and review flow.</li>
        <li><a href="https://framacph.com/collections/furniture">FRAMA <ArrowUpRight size={12} aria-hidden="true"/></a> for the photo-led furniture index.</li>
      </ul>
    </section>
  </div>;
}
