# CLAUDE.md — cookie-banner-platform

Visual builder for `@ajitbubu/cookie-banner-sdk`. Edit theme/text/categories/GTM/positioning,
preview the real SDK live in an iframe, and export a ready-to-paste snippet. No backend.
Nothing leaves the browser.

## Stack

- **React 18 + TypeScript (strict)** — `noUnusedLocals` and `noUnusedParameters` are on; the
  build (`tsc --noEmit`) fails if either fires.
- **Vite 5** with `@vitejs/plugin-react` and `@tailwindcss/vite` (Tailwind v4).
- **Multi-page build**: `index.html` (main editor) + `preview.html` (isolated iframe document).
  The preview page is a separate entry so the SDK can run in a clean browsing context.
- **SDK**: `@ajitbubu/cookie-banner-sdk` installed from `github:ajitbubu/cookie-sdk`.

## Dev commands

```
npm run dev        # Vite dev server at localhost:5173
npm run build      # tsc --noEmit && vite build (multi-page)
npm run preview    # serve the dist/ output locally
npm test           # vitest run (happy-dom)
npm run typecheck  # tsc --noEmit only
```

## Architecture

### State (`src/store/banners.ts`)

`BannerRecord` = builder metadata (`id`, `name`, `updatedAt`, optional `gtmContainerId`) +
`Partial<CookieConsentConfig>` from the SDK.

Stored in `localStorage` under key `cc-builder-banners` as a versioned envelope
(`{ schemaVersion: 1, banners: [...] }`). Falls back silently to in-memory when
`localStorage` is unavailable (private mode / quota); `isUsingMemory()` exposes this
so the UI can show "Saved this session only".

### Preview (`src/preview/`)

`PreviewPane` renders an `<iframe src="preview.html">`. Config updates are sent as
`postMessage({ type: "cc-config", config, state })` after the iframe fires its `load`
event (the `ready` state flag). `previewMain.ts` runs inside the iframe and calls the
real SDK. The iframe communicates config back using `window.location.origin` as the
target origin (same-origin only).

### Panels (`src/panels/`)

Each panel is a controlled form component: `(config, onChange) => JSX`. `onChange`
receives a `Partial<CookieConsentConfig>` patch; `App.tsx` merges it and writes
through to `localStorage` on every change (no save button).

### Export (`src/export/ExportModal.tsx`, `src/lib/export.ts`)

Three export modes: plain init snippet, GTM head+body snippet (bootstrap → GTM → SDK
load order matters), and raw JSON config download. Functions live in `src/lib/export.ts`.

**Export format design**: Both the init snippet and the GTM SDK script tag use a
`data-config='...'` attribute (JSON, single-quoted) instead of a separate inline
`<script>CookieConsent.init({...})</script>` block. This produces a single CDN tag for
the init case. Requires `@ajitbubu/cookie-sdk` to read
`document.currentScript?.dataset?.config` on load and auto-call `init()`. The `onConsent`
callback cannot be embedded in the attribute (it's a function); users must add it in code.

GTM still has two unavoidable inline blocks: the `window.CC_BOOTSTRAP` bootstrap script
(must fire before GTM for Consent Mode) and the GTM container boilerplate.

## Deploy target

GitHub Pages at `https://<user>.github.io/cookie-banner-platform/`. Vite `base` is set
to `/cookie-banner-platform/` on `build` and `/` on `dev`. The preview iframe `src`
uses `import.meta.env.BASE_URL` so it resolves under both.

## Tests

Files in `test/`. Runner: `vitest` with `happy-dom`. Globals enabled (`describe`, `it`,
`expect` — no import needed). Current coverage: `contrast.ts`, `export.ts`,
`store/banners.ts`, theme utilities.

To add a test: create `test/<name>.test.ts`. No config changes needed.

## Key constraints

- **No router** — single-page editor, URL does not change.
- **No backend** — all persistence is `localStorage`; all preview is iframe postMessage.
- **SDK is a peer dep from GitHub** — `@ajitbubu/cookie-banner-sdk` resolves via
  `github:ajitbubu/cookie-sdk`. Updating it means bumping `package.json` and running
  `npm install`.
- **TypeScript strict** — unused imports/vars fail `tsc`. Clean them up when refactoring.
