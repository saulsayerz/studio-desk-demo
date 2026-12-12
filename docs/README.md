# Studio Desk — demo guide

## TL;DR

Studio Desk is a simple shared workspace concept for three connected teams: **Design**, **Project** (site delivery), and **Production**. The product idea is to replace scattered chat threads and disconnected trackers with a low-friction, phone- and laptop-friendly place for project calendars, responsibilities, updates, approvals, deadlines, and production knowledge. A lead should be able to see what needs attention, while staff can make a quick update and the relevant people are made aware.

This is an interactive front-end demo, not the complete service. The [demo checklist](https://saulsayerz.github.io/studio-desk-demo/#checklist) maps each diagram item to a screen and marks what is simulated. Records persist in the current browser. The calendar and reminder previews use 15 December 2026 as the demo date. Notifications are temporary on-screen pop-ups, with no inbox or real delivery. There is no shared server, real account system, or connected AI.

## Walkthrough

1. Open the [demo](https://saulsayerz.github.io/studio-desk-demo/#home) or start it using the root [README](../README.md). Studio lead can select the **Active project** before choosing **Design**, **Project**, or **Production**. Each opens a team **Home** with boxes for its pages. Team personas start directly at their own Home.
2. Use the project picker on a team Home, then open a page. The page’s **Design Home**, **Project Home**, or **Production Home** link takes you back to the boxes. Studio lead can return to **All workspaces** from there. Search, quick tasks, calendar and reminder previews are folded under **Calendar and tools** on team Home.
3. On **Design Home**, open **Agreement & timeline** and click **Suggest editable timeline**. Open a milestone in **Tasks** and edit its dates or owner. In **Meeting notes**, paste notes or expand **Import notes or suggest follow-up tasks** to try a sample `.txt` and choose which tasks to save. In **Invoices**, use a fixed date or expand **Milestone link and reminder**.
4. On **Project Home**, open **Site daybook** or **Vendor schedule** to review conflicts and confirm deliveries. In **Weekly reports**, open the Week 51 draft and submit it for approval by **Studio lead** or **Project manager**. In **RFI / RFC**, send a confirmation to Design; expand **Recipient and reply date** to name Maya. Back on **Project Home**, open the name in the header and choose **Acting as → Maya**. This opens **Design Home**. Reply from **Team requests** and check the same thread in Project as the sender.
5. On **Production Home**, open **Workbench** to review flagged builds or **Past builds** to find `001 CH`. Open the chair spec and copy it into the **Bill of quantities**. In a BOQ editor, change quantity and cost up front; expand **Timing, specifications and photo** to edit dates and the rest of the spec. You can flag an issue, export the BOQ or save a build for reuse.
6. Open **Calendar and tools → Calendar** for dates or **Studio overview** for combined activity (lead only). As Maya, search and **Calendar → Filters and export → Export .ics** only show Design work and shared requests. **Preview notification** shows a temporary pop-up, not an inbox or external message. The lead can also find the scripted assistant and checklist there. Calendar export does not sync a Google account.

**Acting as** is a browser-only role preview: Maya, Nico, Rae and Nadia see Design; the Project manager and Dimas see Project; Alya sees Production. Studio lead can see all three and change global demo settings. The project picker gives shared project context. An RFI/RFC is visible to both teams on the thread without opening the other team’s workspace. Switching roles doesn’t move, delete, or reset your saved records.

Exact controls may vary as the prototype evolves. Content is sample data; do not treat displayed people, projects, suppliers, dates, amounts, or other records as client records.

## What is and is not real

| In this prototype | Not implemented here |
| --- | --- |
| Team-scoped demo personas, team Home navigation, calendar and search; Studio lead view across all teams | Server-side or multi-user persistence, a shared database, real sign-in, or enforced permissions |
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
