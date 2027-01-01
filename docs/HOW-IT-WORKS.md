# How Consent Studio works

Consent Studio is a browser-only editor for cookie consent banners. You edit a config
object through forms, see the real SDK render it in an iframe, and export a snippet to
paste into a website. There is no server: banners are saved in `localStorage`.

It does not implement the banner. That is the job of `@ajitbubu/cookie-banner-sdk` (the
[cookie-sdk](https://github.com/ajitbubu/cookie-sdk) repo). This app only produces the
SDK's config.

- [The big picture](#the-big-picture)
- [What happens when you edit something](#what-happens-when-you-edit-something)
- [Data model and storage](#data-model-and-storage)
- [Editor panels](#editor-panels)
- [Live preview](#live-preview)
- [Export](#export)
- [What the SDK does on a real site](#what-the-sdk-does-on-a-real-site)
- [Build, test and deploy](#build-test-and-deploy)
- [Common changes](#common-changes)
- [Known issues](#known-issues)

## The big picture

```mermaid
flowchart LR
  subgraph editor["index.html (React app)"]
    Panels["Panels<br/>src/panels/*"] -- "onChange(patch)" --> App["App.tsx<br/>banners state"]
    App -- config --> Panels
    App --> Pane["PreviewPane"]
    App --> Modal["ExportModal"]
  end
  App <--> LS[("localStorage<br/>cc-builder-banners")]
  Pane -- "postMessage cc-config" --> PM
  subgraph frame["preview.html (iframe)"]
    PM["previewMain.ts"] --> SDK["Real SDK<br/>init / update"]
  end
  Modal --> Out["Platform / Init / GTM snippet / JSON"]
```

| Path | Responsibility |
|---|---|
| `src/main.tsx` | Mounts `<App>` |
| `src/App.tsx` | Owns all banner state and the layout: banner list, active panel, preview |
| `src/store/banners.ts` | `BannerRecord` type, load/save, new banner, import validation |
| `src/panels/*Panel.tsx` | One form per section of the config |
| `src/panels/ui.tsx` | Shared form controls (`Card`, `Field`, `TextInput`, `Toggle`, `Segmented`) |
| `src/presets.ts` | Ready-made themes |
| `src/templates.ts` | Ready-made banners (theme, position, GPC, category defaults) |
| `src/lib/contrast.ts` | WCAG contrast calculation |
| `src/preview/PreviewPane.tsx` | Parent side of the preview: iframe and device/state switches |
| `src/preview/previewMain.ts` | Iframe side of the preview: runs the SDK |
| `src/lib/export.ts` | Pure functions that generate the snippets |
| `src/export/ExportModal.tsx` | Export dialog: tabs, copy, download |

## What happens when you edit something

Example: changing the accent color.

1. `ThemePanel` calls `onChange({ theme: { ...theme, "--cc-accent": "#b4321a" } })`.
2. `updateConfig` in `App.tsx` merges that patch into the active banner and sets `updatedAt`.
3. `commit` updates React state and writes every banner to `localStorage`. This is the
   autosave; there is no Save button.
4. `PreviewPane` receives the new config, waits 150 ms for further edits, then posts it to
   the iframe.
5. `previewMain.ts` calls the SDK's `update(config)` and the banner re-renders.

The merge in step 2 is **shallow**. A panel that changes a nested value must send the whole
top-level key (`theme`, `labels`, `categories`…), or it will erase the sibling values.

## Data model and storage

```ts
interface BannerRecord {
  id: string;                            // UUID
  name: string;
  updatedAt: string;                     // ISO date
  gtmContainerId?: string;               // builder-only, used by the GTM export
  config: Partial<CookieConsentConfig>;  // what the SDK receives
}
```

Anything the SDK should not see belongs beside `config`, not in it. `gtmContainerId` is the
example: the SDK does not load GTM, so the ID only feeds the export snippet.

Records are stored under `cc-builder-banners` as `{ schemaVersion: 1, banners: [...] }`.

| Situation | Result |
|---|---|
| Corrupt JSON or unknown `schemaVersion` | Loads as an empty list, with a console warning |
| One record lacks a string `id`/`name` or an object `config` | That record is dropped, the rest load |
| Storage blocked or full | Falls back to memory; header shows "Saved this session only" |

The first two do not erase the stored data at load time, but the **next save overwrites it**.
Add a migration in `loadBanners` before raising `SCHEMA_VERSION`.

**Import** (`parseImportedBanner`) needs JSON containing a `config` object. It always assigns
a new ID so an import cannot collide with an existing banner.

## Editor panels

Each panel is a controlled component taking `config` and `onChange(patch)`. None holds
its own copy of the data.

| Panel | Edits | Notes |
|---|---|---|
| Theme | `theme` (`--cc-*` CSS variables) | Contrast badge needs 4.5:1 (WCAG AA). Unset colors are checked using a copy of the SDK defaults kept in `ThemePanel.tsx` |
| Text & Labels | 5 of the SDK's `labels` | Other labels use SDK defaults |
| Categories & Cookies | `categories` | Necessary is always on. The toggle sets a category's *default* state; the cookie rows appear in the preferences modal |
| GTM | `gtm`, plus `gtmContainerId` | The container ID is saved through a separate `onMeta` callback |
| Positioning | `position` | Banner edge and floating-button corner |
| Templates | `theme`, `position`, `honorGpc`, each category's default | Opens first. `applyTemplate` keeps existing cookie lists |
| Presets | `theme` | **Replaces** the whole theme instead of merging |

SDK options with no form yet: `cookieDomain`, `consentVersion`, `expiryDays`, `policyUrl`,
`honorGpc` (only through a template). They can be set through an imported file.

## Live preview

The preview is a separate HTML page, so the SDK runs isolated from the editor's DOM and CSS.

```mermaid
sequenceDiagram
  participant P as PreviewPane
  participant I as previewMain (iframe)
  participant S as SDK
  I-->>P: iframe load event, ready = true
  P->>I: cc-config {config, state} (150 ms debounce)
  I->>I: check message origin
  I->>I: clear consent cookie, or seed it for "Returning"
  alt first message
    I->>S: init(config)
  else later messages
    I->>S: instance.update(config)
  end
```

- **Why the cookie is reset:** the SDK reads it to choose between the banner (no consent yet)
  and the floating button (already consented). Resetting it makes each render predictable.
- **Banner / Returning** picks which of those you see. Returning seeds a consent record based
  on each category's default.
- **Why `update()`:** it avoids flicker and replaying the entry animation on each keystroke.
- Both sides use the page's own origin, and the iframe ignores messages from any other.
- If the SDK throws, the iframe shows "Preview unavailable".
- The iframe also sends `cc-preview-ready`, but nothing listens; the `load` event is used.

## Export

`src/lib/export.ts` has four generators, one per tab:

| Tab | Function | Output |
|---|---|---|
| Hosted (platform) | `toPlatformSnippet` | Config in `window.__CC_SITE__`, plus a script tag for the hosted consent core. The URLs are placeholders |
| Init snippet | `toInitSnippet` | One `<script>` tag with the config in `data-config='…'` |
| GTM-ready | `toGtmHeadSnippet` | A `<head>` block and a `<body>` noscript block. Needs a container ID |
| Config JSON | `toConfigJson` | The bare config, for calling `CookieConsent.init()` yourself |

`onConsent` is a function, so it is removed from every export and must be added in code.

Script order in the GTM output is essential:

1. **Bootstrap** sets the Consent Mode default (denied for new visitors).
2. **GTM** loads and sees that default.
3. **SDK** shows the banner and sends updates.

If GTM loads first, tags can fire before consent is set. `test/export.test.ts` checks the order.

`SDK_CDN` pins the SDK version used in the snippets. See [Known issues](#known-issues): none of
the script-tag exports work yet.

## What the SDK does on a real site

1. `init(config)` fills in defaults and adds a shadow-DOM host to `<body>`.
2. No valid consent cookie, or one older than `consentVersion`: show the banner. Otherwise
   show the floating button.
3. On a choice, it writes the cookie (default name `cc_consent`, 182 days), sends a Consent
   Mode `update`, pushes the `dataLayer` event, and calls `onConsent` if provided.
4. If the browser sends Global Privacy Control, marketing defaults to off.

The SDK package ships only `dist/`. Its TypeScript source can be read from `sourcesContent`
in `dist/*.map`.

## Build, test and deploy

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest + happy-dom
npm run typecheck
npm run build      # typecheck, then build to dist/
```

- Vite builds two pages, `index.html` and `preview.html` (`vite.config.ts`).
- Production is served from `/cookie-banner-platform/`, dev from `/`. Use
  `import.meta.env.BASE_URL` for links to static pages, as `PreviewPane` does.
- `ci.yml` runs typecheck, tests and build on pull requests and on pushes to `main`.
- `deploy.yml` publishes `main` to GitHub Pages. It is a separate workflow, so it **does not
  wait for tests to pass**.

Tests cover contrast, export, templates, the store and slider parsing. Components and the preview have none.

## Common changes

**Add a field to a panel.** Find the key in the SDK's `CookieConsentConfig` type, add a
control from `ui.tsx`, and call `onChange` with the full top-level key. Saving, preview and
export then work without further changes.

**Add a panel.** Create `src/panels/XPanel.tsx`, add its name to `SECTIONS` in `App.tsx`, and
render it in the `<main>` block.

**Add a preset.** Append to `PRESETS` in `src/presets.ts`. Use only `--cc-*` variables the SDK
knows; it warns about others in the console.

**Update the SDK.** Run `npm install github:ajitbubu/cookie-sdk`, then check `SDK_CDN` and the
theme defaults in `ThemePanel.tsx`.

## Known issues

Checked on 2026-12-31 against SDK 0.1.0 (commit `a5e41ad`). Remove entries as they are fixed.

| # | Issue | Where |
|---|---|---|
| 1 | **Exported script tags do not work.** The package is not on npm, so the CDN URL returns 404. The installed SDK also has no `data-config` support: it auto-starts only with `data-auto-init` and reads a few individual attributes. The platform snippet points at placeholder `.example` URLs | `src/lib/export.ts`, SDK |
| 2 | **Exported JSON cannot be re-imported.** Export writes the bare config; import requires a `config` wrapper | `toConfigJson`, `parseImportedBanner` |
| 3 | **A cleared label exports as blank.** The panel says blank means the SDK default, but it stores `""`, which overrides the default | `TextPanel.tsx` |
| 4 | **Turning Consent Mode off can leave consent denied.** The GTM export still includes the bootstrap, but the SDK then sends no update | `toGtmHeadSnippet` |
| 5 | **The GTM hint is misleading.** It says to paste the block above your GTM tag, but the block already contains GTM, so an existing tag would load twice | `ExportModal.tsx` |
| 6 | **Desktop and Tablet previews look the same.** The preview column is 430 px wide and the iframe is capped to it | `PreviewPane.tsx` |
| 7 | **Store tests fail on Node 25** because its built-in `localStorage` shadows happy-dom's. CI uses Node 20. Workaround: `NODE_OPTIONS=--no-experimental-webstorage npm test` | `test/store.test.ts` |
| 8 | **`npm run lint` fails.** ESLint is not installed or configured | `package.json` |
