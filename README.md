# Studio Desk

Studio Desk is a lightweight, browser-based demo of a shared workspace for Design, Project, and Production teams. It brings project dates, team tasks, vendor coordination, payment reminders, requests, and production records into one calm, calendar-led interface.

The repository is a **front-end prototype**, not a production service. It uses seeded demo content and saves changes in the current browser only. It has no server, shared database, account system, real push/email notifications, or connected AI. See [the demo guide](docs/README.md) and [the product requirements](docs/spec.md).

## Run locally

Requirements: Node.js 22 or later.

```sh
npm install
npm test
npm run dev
```

Vite prints the local URL after startup. The demo can also be built with `npm run build`.

## Deployment

Preview: [Studio Desk on GitHub Pages](https://saulsayerz.github.io/studio-desk-demo/). The Pages workflow tests and builds the `main` branch, then publishes only `dist/`.

The original client audio is not in the repository. The local timestamped transcription is `docs/transcript.md` and is intentionally gitignored.

## Design assets

Fraunces and Manrope font files are bundled in `src/assets/fonts/` with their SIL Open Font License notices.
