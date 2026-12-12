# Studio Desk — demo guide

## TL;DR

Studio Desk is a simple shared workspace concept for three connected teams: **Design**, **Project** (site delivery), and **Production**. The product idea is to replace scattered chat threads and disconnected trackers with a low-friction, phone- and laptop-friendly place for project calendars, responsibilities, updates, approvals, deadlines, and production knowledge. A lead should be able to see what needs attention, while staff can make a quick update and the relevant people are made aware.

This is an interactive front-end demo, not the complete service. The [demo checklist](https://saulsayerz.github.io/studio-desk-demo/#checklist) maps each diagram item to a screen and marks what is simulated. Records persist in the current browser. The calendar and reminder previews use 15 December 2026 as the demo date. Notifications are temporary on-screen pop-ups, with no inbox or real delivery. There is no shared server, real account system, or connected AI.

## Walkthrough

1. Open the [demo](https://saulsayerz.github.io/studio-desk-demo/) or start it using the root [README](../README.md). As **Studio lead**, the first screen is an index of **Design**, **Project**, and **Production**, not the calendar or tool list. Pick a team to work on the active project. Team personas go directly to their own workspace.
2. Inside a workspace, open **Menu** on a phone or use the sidebar on a laptop. As Studio lead, tap a team name to expand its pages without changing screens; only one team expands at a time. Choose a page to open it. Use **Workspaces** to return to the index and **Studio overview** for the combined activity and reminders.
3. In Design, click **Suggest editable timeline** to generate milestones from the active contract. Edit a milestone’s owner or dates in **Tasks**. Under **Meeting notes**, paste notes or import a sample `.txt` and confirm the suggested follow-ups. In **Invoices**, link a reminder to a milestone or choose a fixed date.
4. In Project, open **Vendor schedule**, review the overlap and confirm the sample worktop delivery. Under **Weekly reports**, edit and submit a draft to see the approval pop-up. Approve the report as **Studio lead** or **Project manager**. In **RFI / RFC**, send a confirmation request to Maya. Click the name at the bottom of the menu and set **Acting as → Maya**. Open **Team requests** to answer, then switch back to **Studio lead** or **Project manager** to see the reply on the original Project thread.
5. In Production, find `001 CH` in **Past builds**, open its spec and add it to the **Bill of quantities**. Change the quantity or start date, flag an issue, or save a new build with an optional local photo to reuse on another project.
6. Open **Calendar** to see dates and updates together. As Maya, you’ll only see Design work and RFI/RFC deadlines shared with Design; try search or **Export .ics** to confirm the same scope. The bell previews a reminder for the current view. Studio lead can see the combined calendar and overview. **Demo tools** in the lead sidebar holds the assistant preview and checklist. An `.ics` export is a downloadable file, not live Google Calendar sync.

**Acting as** is a browser-only role preview: Maya, Nico, Rae and Nadia see Design; the Project manager and Dimas see Project; Alya sees Production. Studio lead can see all three and change global demo settings. The project picker gives shared project context. An RFI/RFC is visible to both teams on the thread without opening the other team’s workspace. Switching roles doesn’t move, delete, or reset your saved records.

Exact controls may vary as the prototype evolves. Content is sample data; do not treat displayed people, projects, suppliers, dates, amounts, or other records as client records.

## What is and is not real

| In this prototype | Not implemented here |
| --- | --- |
| Team-scoped demo personas, sidebar navigation, calendar and search; Studio lead view across all teams | Server-side or multi-user persistence, a shared database, real sign-in, or enforced permissions |
| Local interactions that update the demo state in one browser | Cross-device synchronization, real-time collaboration, email/push notifications, or director delivery |
| Rule-based in-app attention indicators, simulated pop-ups, and report review using demo dates and settings | Background scheduling or external notifications |
| Calendar export as an `.ics` file | Automatic account linking or two-way Google Calendar synchronization |
| Costed BOQ lines, reusable photos/specs, and scripted assistant samples using saved fields | A production-ready BOQ/costing engine, AI model, or PDF interpretation |

The demo starts from sample seed content. Changes are kept in that browser's local storage and do not reach another person or a service. Resetting browser storage can remove them.

## Deployment status

Open [Studio Desk on GitHub Pages](https://saulsayerz.github.io/studio-desk-demo/) for the hosted preview. The Pages workflow publishes the compiled app only. The client audio and verbatim transcript are not published.

## Related documents

- [Detailed requirements and acceptance criteria](spec.md)
- [Design references](design-notes.md)
- `docs/transcript.md` — local timestamped voice-note transcript; gitignored and not present in the public repo.
