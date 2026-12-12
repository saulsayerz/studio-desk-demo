# Studio Desk

Studio Desk is a lightweight, browser-based demo for Design, Project, and Production teams. It opens with a three-workspace index for the Studio lead. The day-to-day tools for dates, team tasks, supplier coordination, requests, and production records live inside the workspaces.

The repository is a **front-end prototype**, not a production service. **Acting as** previews which records and pages each team sees. It uses sample content and saves changes in the current browser. There is no server, sign-in, enforced permissions, external notification delivery, or connected AI. See [the demo guide](docs/README.md) and [the product requirements](docs/spec.md).

## Run locally

Requirements: Node.js 22 or later.

```sh
npm install
npm test
npm run dev
```

Vite prints the local URL after startup. The demo can also be built with `npm run build`.

## Deployment

Preview: [Studio Desk on GitHub Pages](https://saulsayerz.github.io/studio-desk-demo/). The [demo checklist](https://saulsayerz.github.io/studio-desk-demo/#checklist) maps the diagram and voice note to the screens where you can try each item. The Pages workflow tests and builds the `main` branch, then publishes only `dist/`.

The original client audio is not in the repository. The local timestamped transcription is `docs/transcript.md` and is intentionally gitignored.

## Design assets

See the [live product references and design notes](docs/design-notes.md) and the [photo credits](docs/catalogue-images.md). Fraunces and Manrope are bundled with their SIL Open Font License notices.
