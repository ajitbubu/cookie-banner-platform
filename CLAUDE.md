# CLAUDE.md — cookie-banner-platform (Consent Studio)

## What this is
A client-only React + Vite visual builder for cookie consent banners ("Consent Studio").
You edit theme / text / categories / GTM / positioning / rules by location, **live-preview the real
SDK** in an origin-verified iframe, and export an install snippet. No backend, no accounts;
banners persist in `localStorage`.

This builder is **one piece of a larger platform vision** (internal client-delivery, not a
sold SaaS): build a banner here → generate a per-client SDK snippet → install on the client
site → consent events stream to a central monitoring dashboard. See the planning artifacts:
- Design doc: `~/.gstack/projects/ajitbubu-cookie-banner-platform/ajitsahu-main-design-*.md`
  (reframed to internal delivery; SaaS pricing/GTM sections superseded)
- `TODOS.md` (6 tracked compliance gaps: retention/DSAR, jurisdictions, offboarding, proof
  tamper-evidence, ingest-loss measurement, scanner upkeep)
- `DESIGN.md` (the shared design-token system)

### Locked platform decisions (from CEO + eng review)
- Per-client **generated SDK bundle** = thin stub: **baked styling/config + a hosted,
  versioned consent CORE** loaded from CDN, so compliance fixes patch all client sites at
  once (decision T1). The stub also declares the ingest endpoint.
- Consent ingestion: SDK **buffers + retries with an idempotency key** (no silent loss; 2A).
- Ingest endpoint: **per-site Origin allowlist + rate-limit + server-derived IP/geo** (3A).
- Dashboard reads **lightweight rollups** (`consent_daily`); raw `consent_events` kept,
  append-only + RLS, for proof export (4A).
- Build order (foundation-first): banner inventory + SDK → scanner → backend/ingest/dashboard.

## Run / test / build
```bash
npm install
npm run dev        # http://localhost:5173 (Vite, hot-reload)
npm run test       # vitest run
npm run typecheck  # tsc --noEmit  (the real gate)
npm run build      # tsc --noEmit && vite build
npm run preview
```
Note: `npm run lint` is wired to `eslint src` but **eslint is not installed** in devDeps —
lint does not run today. Typecheck + tests are the gate.

## Testing
- Framework: **vitest** (happy-dom). Tests live in `test/*.test.ts`.
- Prefer pure, testable functions (e.g. `src/lib/services.ts` `setService`, `src/lib/export.ts`)
  with unit tests over logic embedded in components.

## Architecture / conventions
- TypeScript strict; React 18; Tailwind CSS 4 (via `@tailwindcss/vite`, no PostCSS config).
- The SDK is a GitHub dependency: `@ajitbubu/cookie-banner-sdk` ← `github:ajitbubu/cookie-sdk`.
  Its types are the source of truth for the config model (`CookieConsentConfig`,
  `CategoryKey`, `CookieDef`). Import types from the package; never redeclare them.
- State: `src/store/banners.ts` — versioned localStorage envelope, autosave, fail-safe load.
- Screens: `src/screens/*` (Websites, Add Website, Overview, Cookies, Rules, Banner, Install, Settings); `App.tsx` owns
  state + navigation. Panels: `src/panels/*` edit slices of the config inside the screens.
- `BannerRecord.siteUrl` and `pageTheme` are builder-only (preview/list); never export them.
- Preview: `src/preview/*` — real SDK in an iframe via origin-verified `postMessage` + `update()`.
- Export: `src/lib/export.ts` — init snippet, GTM `<head>` block, config JSON, and the
  **platform** thin-stub snippet (`toPlatformSnippet`). `toBundleFile` builds the
  self-hosted `consent-banner.js` (the one install that works today). UI: `InstallScreen.tsx`.
- Rules by location: `src/laws.ts` (approved legal wording, English only) + `BannerRecord.rules`.
  `src/lib/siteRuntime.js` applies them on the customer's site and in the preview; it is copied
  into `consent-banner.js` as text, so keep it import-free.
- The SDK has **no banner-layout field** (only `position`: top/bottom + button corner).
  `BannerRecord.layout: "detailed"` is ours: `src/lib/detailedLayout.js` rearranges the SDK's DOM
  (also copied as text, so import-free). Other variants (box/modal/slide-in) belong in `cookie-sdk`.

## State (`src/store/banners.ts`)

`BannerRecord` = builder metadata (`id`, `name`, `updatedAt`, optional `gtmContainerId`) +
`Partial<CookieConsentConfig>` from the SDK.

Stored in `localStorage` under key `cc-builder-banners` as a versioned envelope
(`{ schemaVersion: 1, banners: [...] }`). Falls back silently to in-memory when
`localStorage` is unavailable (private mode / quota); `isUsingMemory()` exposes this
so the UI can show "Saved this session only".

## Preview (`src/preview/`)

`PreviewPane` renders an `<iframe src="preview.html">`. Config updates are sent as
`postMessage({ type: "cc-config", config, state })` after the iframe fires its `load`
event (the `ready` state flag). `previewMain.ts` runs inside the iframe and calls the
real SDK. The iframe communicates config back using `window.location.origin` as the
target origin (same-origin only).

## Export format design

Both the init snippet and the GTM SDK script tag use a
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

## Key constraints

- **No router** — single-page editor, URL does not change.
- **No backend** — all persistence is `localStorage`; all preview is iframe postMessage.
- **SDK is a peer dep from GitHub** — `@ajitbubu/cookie-banner-sdk` resolves via
  `github:ajitbubu/cookie-sdk`. Updating it means bumping `package.json` and running
  `npm install`.
- **TypeScript strict** — unused imports/vars fail `tsc`. Clean them up when refactoring.

## Skill routing
When the user's request matches an available skill, invoke it via the Skill tool. When in doubt, invoke the skill.
- Product ideas/brainstorming → /office-hours
- Strategy/scope → /plan-ceo-review
- Architecture → /plan-eng-review
- Design system/plan review → /design-consultation or /plan-design-review
- Bugs/errors → /investigate
- QA/testing site behavior → /qa or /qa-only
- Code review/diff check → /review
- Visual polish → /design-review
- Ship/deploy/PR → /ship or /land-and-deploy
