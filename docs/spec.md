# Studio Desk — product requirements

## 1. Purpose and scope

Studio Desk is intended to bring the operational work of three teams—Design, Project/site, and Production—into one straightforward workspace. It should reduce dependence on scattered messaging groups and make ownership, dates, decisions, and follow-up easy to find. Staff should be able to make an update with little friction from a phone or laptop; leadership should have visibility, including automatic notice when staff update work.

The proposed product is AI-assisted, but automation and a simple calendar-like workflow are the core. Do not make a generic, highly configurable project-management suite the experience. The current repository is a front-end demonstration of selected workflows, not implementation of the full service.

## 2. Users and operating principles

1. **Design team:** manages client design contracts, stages, tasks, meeting outcomes, and design invoices.
2. **Project/site team:** manages vendor commitments, site schedule and conflicts, reporting, payments, and questions/confirmations routed to the right team.
3. **Production team:** estimates and tracks build items and maintains reusable production knowledge.
4. **Leadership/director:** needs a consolidated view and should be notified when staff updates are made.
5. **All staff:** need one shared source of operational information rather than many untracked message threads.

Design principles: quick to understand; low-friction data entry and updates; useful on both phone and laptop; calendar-led and familiar (similar in simplicity to a calendar); notifications tied to meaningful dates and changes. “Similar to Google Calendar” is a usability reference, not a requirement for account sync.

## 3. Requirements

### 3.1 Shared workspace and cross-team operation

1. Provide distinct but connected work areas for Design, Project/site, and Production.
2. Bring projects, dates, tasks, owners, approvals, confirmations, contracts, payments, reports, and production records into one shared information space.
3. Support concise staff updates that can be made from phone or laptop.
4. Automatically notify the director/leadership when staff updates are recorded, and notify the relevant team/person for assigned work or routed requests. Delivery channel and audience rules require confirmation (see open questions).
5. Highlight approaching and overdue work so follow-up does not rely on someone finding an old conversation.
6. Keep the primary workflow simpler than a general-purpose workspace with extensive configuration.

### 3.2 Design

1. Record client contracts with start and end/deadline dates.
2. Provide a calendar/timeline across a project duration and let an authorized user define dates or durations for individual stages.
3. Track tasks with at least: description/what, owner or PIC/who, due date/when, status/progress, and follow-up/context.
4. Capture meeting minutes, including the possibility of one or two meetings per week, and turn outcomes into trackable tasks with owners and deadlines.
5. Track design invoices, due dates, payment status, and reminders.
6. Notify on configured upcoming/overdue stage, task, and invoice dates; visually call attention to delays.

### 3.3 Project/site delivery

1. Record project/vendor contracts and contract expiry dates.
2. Track procurement and delivery commitments by project, vendor/supplier, item, and deadline. One vendor may supply multiple items, each with its own deadline.
3. Show a project/site schedule and surface conflicting bookings/overlapping work.
4. For an unconfirmed delivery, support a configurable reminder; the voice-note example is a reminder **three days before** the due date. This is an example setting, not a universal fixed rule.
5. Let project staff submit weekly site/project reports for office and owner/lead visibility.
6. Track vendor/supplier payments, payment terms, due dates, paid status, and overdue follow-up. A **50% down payment / 50% balance** split is an example mentioned, not a mandatory or hardcoded payment policy. Terms must be configurable per contract/payment schedule.
7. Provide simple, templated **RFI (Request for Information)** and **RFC (Request for Confirmation)** forms. An RFI/RFC must be routable from the requester to the relevant group or person (for example, Project to Design), with a due date, status, reply/answer, and notification to the recipient.
8. Keep request context and responses with the project record rather than dispersing them in chat.

### 3.4 Production

1. Provide a BOQ/build costing form for a furniture/build item, including item identity, dimensions/size, materials, quantities, cost, supplier, project, owner, and planned start/finish dates as applicable.
2. Flag production issues and make them visible for follow-up.
3. Maintain a searchable catalogue of previously built items. Catalogue records should support photos, code, dimensions, materials, supplier, build cost, associated/past project, and production lead time/timeline.
4. Let a user save a new build/item to the catalogue and reuse an existing catalogue entry in a new BOQ/form by searching or entering its code. Reuse should avoid re-entering the full specification or recalculating from scratch, while allowing project-specific changes where needed.
5. Example code “001 CH” is illustrative only; it must not be treated as a reserved or required code format.

### 3.5 Shared data and notifications

1. The intended full system has a shared database so the three teams and leadership see the same current records.
2. Notifications should cover configured due/overdue work, invoices/payments, delivery confirmations, requests needing replies, and production issues.
3. Notifications should be directed to the responsible person/team and leadership as appropriate; precise escalation and delivery rules remain open.
4. Notification settings should be configurable rather than assuming every example timing applies to every record.

### 3.6 AI (future phase)

1. A later phase may provide an AI assistant that can read project contracts and draft reports/summaries from available project information.
2. AI output must be presented as a draft for human review, not silently treated as approved contractual or project truth.
3. The current demo may show a scripted preview from saved fields. It must not imply that it interprets contract documents, uses a connected AI, or sends generated reports automatically.

## 4. Acceptance criteria for the proposed product

1. A user can identify the three teams and locate their relevant work without configuring a generic workspace.
2. A project can show contract dates, a project timeline/stages, and current tasks with owner, due date, and progress.
3. Meeting notes can be associated with follow-up tasks and their owners/deadlines.
4. A user can see invoice/payment due dates and statuses; the system can notify according to the record's configured reminder rules.
5. A vendor record can relate to multiple separately dated supply items; an unconfirmed delivery can trigger a reminder at its configured lead time (including a 3-day example).
6. A project schedule can identify overlapping bookings that conflict at the same site/location.
7. Project staff can submit a weekly report and authorized recipients can view it.
8. An RFI and an RFC can be sent to a relevant recipient/team, tracked to a reply/confirmation, and surfaced to that recipient.
9. Production staff can enter and flag a build item and retrieve/reuse a saved catalogue item by code or search.
10. A staff update appears in the shared activity/record history and leadership receives the agreed notification.
11. Common actions work comfortably on laptop and phone, with clear status and date cues.
12. Any AI-generated summary/report remains clearly marked as a draft and requires a human decision before publication.

These acceptance criteria describe the intended system, not a claim that the prototype passes them end-to-end.

## 5. Demo versus future delivery

### Demonstrated in this repository

- Mobile-first React/Vite UI with Design, Project, Production, and persistent Forma-style bottom navigation. Each team’s Home links to its work pages; Schedule, Inbox and the scripted Ask AI preview use the same scoped source records.
- Seeded example projects and records; local browser interactions/state persistence.
- In-app date/attention indicators and activity presentation, plus schedule-conflict logic for sample vendor bookings.
- Sample contracts, tasks, meeting notes, invoice/payment records, weekly reports, RFI/RFC records, BOQ/build items, and catalogue concepts.
- Downloadable `.ics` calendar export.

### Not delivered by this repository

- A server, shared database, synchronization across users/devices, real user roles, authentication, or enforced access control. Acting as is a browser-only role preview for the sample data.
- Real email, push, or external notifications; director/team notification delivery; background scheduled jobs.
- Actual integration with WhatsApp, Google Calendar accounts, vendor systems, or other external services. `.ics` export is not automatic account sync.
- A production costing/BOQ engine or shared document/photo storage.
- A connected AI/LLM assistant or interpretation of contract documents. The demo drafts reports from stored values using rules.

The [hosted demo checklist](https://saulsayerz.github.io/studio-desk-demo/#checklist) shows which interactions can be tried in a browser and what remains simulated.

Demo content is illustrative. Do not use the sample records as real client, supplier, staff, contract, or financial data.

## 6. Traceability to source examples

The timestamp references below point to the private timestamped transcription; they are included as traceability to examples, not as client-identifying evidence.

| Requirement area | Voice-note examples |
| --- | --- |
| Simplicity, automation, mobile/laptop use, leadership visibility | 00:45–01:39 |
| Design contracts, calendar, stages, approaching/overdue alerts | 01:46–03:00 |
| Tasks, owners, meeting minutes, invoices/reminders | 03:00–04:06 |
| Project/site vendor contracts, multiple supply items, delivery reminder | 04:07–05:45 |
| Centralizing communication and shared information | 05:45–07:09 |
| Vendor payment terms example; RFI/RFC routing | 07:11–08:41 |
| Production costing and reusable catalogue | 08:43–11:09 |
| Summary: calendar, automation, catalogue | 11:13–11:32 |

## 7. Open questions

1. Which roles can create, edit, approve, or close each record? What should leadership see versus each team?
2. Which notification channels are required (in-app, email, push, messaging), and who receives each class of update? What is the escalation policy?
3. Are calendar dates entered manually, derived from stages, or both? Should calendar integration be export-only, one-way sync, or two-way sync?
4. What reminder defaults and overrides apply to contracts, milestones, invoices, vendor deliveries, reports, and RFI/RFC responses?
5. How should vendor contracts and their multiple item/deadline commitments be modeled, including renewal/expiry behavior?
6. What approval states and audit/history requirements apply to contracts, payment records, RFC confirmations, and changes to dates/costs?
7. Which currencies, tax rules, payment milestones, and evidence/receipt fields are needed? The 50/50 example is not a confirmed policy.
8. What exact BOQ fields, cost formulas, units, supplier references, photos, catalogue permissions, and revision/version behavior are needed?
9. What data sources may a future AI assistant read? What privacy, retention, access-control, citation, and human-review safeguards are required?
10. What languages and localization conventions should the interface support?
11. What are the agreed deployment owner, hosting environment, backup/retention approach, and production-readiness criteria?
