# Studio Desk — demo guide

## TL;DR

Studio Desk is a simple shared workspace concept for three connected teams: **Design**, **Project** (site delivery), and **Production**. The product idea is to replace scattered chat threads and disconnected trackers with a low-friction, phone- and laptop-friendly place for project calendars, responsibilities, updates, approvals, deadlines, and production knowledge. A lead should be able to see what needs attention, while staff can make a quick update and the relevant people are made aware.

This repository demonstrates the workflow and visual direction—not the complete AI-based system. It is a React/Vite front-end with seeded examples and browser-local persistence. Calendar alerts and activity are simulated in the application; they are not sent to anyone. There is no backend/shared database, authentication/user management, real-time network, or LLM/AI integration.

## Walkthrough

1. Start the app using the commands in the root [README](../README.md). It opens with sample project activity and a shared calendar-oriented workspace.
2. Move between the Design, Project, and Production areas. The divisions present their work in context instead of requiring a general-purpose, highly configurable project-management tool.
3. In Design, click **Suggest editable timeline** to generate milestones from the active contract. Edit a milestone’s owner or dates in **Tasks**. Under **Meeting notes**, paste notes and confirm the suggested follow-up tasks. Then check **Invoices** or mark a task done to see its reminder clear.
4. In Project, open **Vendor schedule**, review the overlap and confirm the sample worktop delivery. Draft or submit a weekly report, review instalments, and route an RFI/RFC to Design or Production. Open **Team requests** on the destination workspace to answer it.
5. In Production, find `001 CH` in the catalogue, open its spec and add it to the BOQ. Change the quantity or start date, flag an issue, or save a new build to reuse on another project.
6. Return to the shared calendar or activity/attention views to see dates and updates surfaced together. An `.ics` export is a downloadable file, not automatic sync to a Google Calendar account.

Exact controls may vary as the prototype evolves. Content is sample data; do not treat displayed people, projects, suppliers, dates, amounts, or other records as client records.

## What is and is not real

| In this prototype | Not implemented here |
| --- | --- |
| Three team-specific workspace areas; shared calendar view; sample contracts, tasks, payments, reports, requests and production records | Server-side or multi-user persistence, a shared database, account/role management, or access control |
| Local interactions that update the demo state in one browser | Cross-device synchronization, real-time collaboration, email/push notifications, or director delivery |
| Rule-based in-app attention indicators using demo dates and settings | Background scheduling or guaranteed reminders; vendor contract-expiry automation is not represented as a delivered service |
| Calendar export as an `.ics` file | Automatic account linking or two-way Google Calendar synchronization |
| Example forms and catalogue concepts | A production-ready BOQ/costing engine or AI assistant |

The demo starts from sample seed content. Changes are kept in that browser's local storage and do not reach another person or a service. Resetting browser storage can remove them.

## Deployment status

Open [Studio Desk on GitHub Pages](https://saulsayerz.github.io/studio-desk-demo/) for the hosted preview. The Pages workflow publishes the compiled app only. The client audio and verbatim transcript are not published.

## Related documents

- [Detailed requirements and acceptance criteria](spec.md)
- `docs/transcript.md` — local timestamped voice-note transcript; gitignored and not present in the public repo.
