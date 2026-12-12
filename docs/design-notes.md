# Studio Desk design references

## Primary reference: Fajar’s Forma

[Forma — Studio Operations](https://www.figma.com/design/VSxqeVCRF6Q2wgq0oyWUB0/Forma-%E2%80%94-Studio-Operations?node-id=1-1000) is the visual source. The official board shows 24 screens. Individual frame previews were available for the lobby, three team Homes, the assistant, Schedule, Inbox, Teams, request and reply flow, Design contract, Meeting notes, Past builds, and BOQ. Site, report, production status and confirmation patterns were also read from the board.

| Forma pattern | Studio Desk implementation |
| --- | --- |
| Lobby and team Homes | Keep the 390 px reference palette: ivory canvas (`#fbfbf8`), ink (`#192e28`), fine rules (`#e5e4eb`) and green line icons. Team Homes show the active project once, then one icon-and-label directory with everyday pages first. Use one column on phones, two on desktop, and keep all 17 pages directly visible in their respective directories. Only show useful status badges and keep record shortcuts beside their parent pages. Old Teams links resolve to the corresponding Home. |
| App shell | The white **Home / Schedule / Inbox / Ask AI** bar and its mint active state (`#e0f2eb`) are consistent from the first screen. Home takes the studio lead to the chooser and team personas to their own team. The ••• tools remain available. |
| Shared screens | Schedule uses the demo date and project records. Inbox separates response work from upcoming and overdue deadlines; it doesn’t store pop-ups. Ask AI uses rounded example chips with 44 px or larger tap targets and shows the full question with the role-scoped simulated reply. Requests use divided lists, a readable thread, and a one-column compose form on phones. |
| Work pages with no exact frame | Apply the same typography, dividers, reading order and green actions. Keep real controls for stage generation, site overlaps, deadlines, invoices/payments, sourcing, exports, and optional form details. |

The interactive demo keeps its sample records, seven credited [catalogue photos](catalogue-images.md), browser storage key, role preview and existing deep links. It does not substitute Figma’s scenario or sample photos for working data. The profile/••• menu contains **Active project**, **Acting as**, search, quick task entry, and temporary notification previews. Desktop uses a wider reading column and makes room for week spans and production records where helpful.

## Earlier interaction references

| Reference | Applied to Studio Desk |
| --- | --- |
| [Linear’s UI redesign](https://linear.app/now/how-we-redesigned-the-linear-ui) | Give navigation, the working surface and the record title different visual weight. No copied navigation rails. |
| [Programa’s Meeting Notes](https://help.programa.com.au/en/articles/15885249-how-to-manage-your-meeting-notes) and [linked tasks](https://help.programa.com.au/en/articles/15868149-how-to-create-tasks-from-your-meeting-notes) | Date-led notes with an excerpt of what was recorded. Opening a note shows full text and links to real follow-ups. No auto-generated summaries or empty second pane. |
| [Buildertrend’s mobile agenda](https://buildertrend.com/help-article/schedule-on-mobile/) and [Client Updates](https://buildertrend.com/help-article/client-updates-overview/) | Dates and exceptions are easy to scan in the site daybook; report drafts and approved updates have distinct written states. |
| [Fieldwire’s RFIs](https://help.fieldwire.com/hc/en-us/articles/4408422176539-Introduction-to-RFIs-in-Fieldwire) | Keep the question, recipient, deadline and answer together. Preserve Studio Desk's two-team sharing and single reply action. |
| [FRAMA’s furniture collection](https://framacph.com/collections/furniture) and [Programa’s specifications](https://programa.design/features/product-specifications) | Use photos and captions to browse past builds, then an amount-led ledger to compare quantities. The spec copy form previews the new line cost and estimated finish. |
| [USWDS Collection](https://designsystem.digital.gov/components/collection/) and [GOV.UK Task list](https://design-system.service.gov.uk/components/task-list/default/) | One clear link per record, with enough context to choose it and written statuses rather than color alone. |

These references are not bundled assets. The demo uses the locally bundled Inter typeface and its seven credited Pexels photos, not actual client builds.

See the live [diagram and voice-note checklist](https://saulsayerz.github.io/studio-desk-demo/#checklist) for links to the workflows and the boundaries of the demo.
