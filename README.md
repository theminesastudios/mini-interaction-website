# mini-interaction website

Documentation and visual builder for [`@minesa-org/mini-interaction`](https://github.com/theminesastudios/mini-interaction), centered on the production [`mini-app`](https://github.com/theminesastudios/mini-app) template.

## Stack

- React + TypeScript + Vite
- shadcn/ui components and Tailwind CSS
- React Flow for the interaction builder
- Lucide icons

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:4173/`. The visual builder is available at `http://localhost:4173/#/builder`.

## Validate

```bash
npm run build
```

## Contents

- `src/pages/DocsPage.tsx` — dark, app-style documentation shell with search, grouped navigation, mobile drawer, and scrollspy.
- `src/pages/BuilderPage.tsx` — functional visual interaction builder with draggable nodes, connections, inspector editing, local persistence, JSON export, and generated TypeScript preview.
- `src/data/docsSections.ts` — structured documentation content covering the mini-app setup path and mini-interaction API reference.
- `src/components/ui/` — shadcn/ui component source.
- `public/assets/` — icons and static assets.
