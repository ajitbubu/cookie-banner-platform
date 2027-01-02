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
    App --> Modal["InstallScreen"]
  end
  App <--> LS[("localStorage<br/>cc-builder-banners")]
  Pane -- "postMessage cc-config" --> PM
  subgraph frame["preview.html (iframe)"]
    PM["previewMain.ts"] --> SDK["Real SDK<br/>init / update"]
  end
  Modal --> Out["consent-banner.js / snippets / JSON"]
```

| Path | Responsibility |
|---|---|
| `src/main.tsx` | Mounts `<App>` |
| `src/App.tsx` | Owns all banner state, the navigation and which screen shows |
| `src/screens/*Screen.tsx` | One per screen: Websites, Add Website, Overview, Cookies, Rules, Banner (accordion + preview), Install, Settings |
| `src/pageThemes.ts` | Looks for the sample page behind the banner |
| `src/lib/checks.ts` | "To do" checks for a banner, and the colors used for contrast |
| `src/store/banners.ts` | `BannerRecord` type, load/save, new banner, import validation |
| `src/panels/*Panel.tsx` | One form per section of the config |
| `src/panels/ui.tsx` | Shared form controls (`Card`, `TextField`, `ToggleRow`, `Choices`, `Segmented`) |
| `src/presets.ts` | Ready-made themes |
| `src/laws.ts` | The 15 laws a location rule can follow: wording, defaults, warnings and time zones |
| `src/lib/services.ts` | Groups cookies into services and moves them between categories |
| `src/lib/siteRuntime.js` | Runs on the customer's site: picks the visitor's rule and starts the SDK. Copied into the download and shared with the preview |
| `src/lib/detailedLayout.js` | The Detailed layout. Rearranges what the SDK draws, in the preview and in the download |
| `src/preview/VisitorBar.tsx` | "A visitor in [place] on a [device]" |
| `src/lib/contrast.ts` | WCAG contrast calculation |
| `src/preview/PreviewPane.tsx` | Parent side of the preview: the iframe and its messages |
| `src/preview/previewMain.ts` | Iframe side of the preview: runs the SDK |
| `src/lib/export.ts` | Pure functions that generate the snippets |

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
  siteUrl?: string;                      // builder-only, the website it is for
  pageTheme?: PageTheme;                 // builder-only, sample page look in the preview
  layout?: "detailed";                   // builder-only, unset = the SDK's simple bar
  title?: string; logo?: string;         // builder-only, used by the detailed layout
  rules: Partial<Record<LawKey, Rule>>;  // one per visitor location: show, start, gpc
  fallback: LawKey;                      // the rule for everywhere else
  loose: CookieDef[];                    // builder-only, cookies without a category yet
  config: Partial<CookieConsentConfig>;  // the SDK config shared by every rule
}
```

Anything the SDK should not see belongs beside `config`, not in it. `gtmContainerId` is the
example: the SDK does not load GTM, so the ID only feeds the export snippet.

Banners saved before rules existed get one on load: the US rule if every optional category
started on, otherwise the EU rule.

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

| Where | Panel | Edits | Notes |
|---|---|---|---|
| Banner | Layout | `layout`, `title`, `logo` | Logo is a data URL, up to 100 KB |
| Banner | Banner Style | `theme` (`--cc-*` CSS variables) | Presets **replace** the whole theme. Contrast needs 4.5:1 (WCAG AA); unset colors use a copy of the SDK defaults in `lib/checks.ts` |
| Banner | Banner Text | 5 of the SDK's `labels`, `policyUrl` | A blank field removes the key, so the law's wording (`laws.ts`) or the SDK default applies |
| Banner | Categories | `labels.categoryNames`, each category's `description` | |
| Banner | Position, Returning Visitors | `position` | Banner edge, and cookie-button corner |
| Banner | Website Preview | `pageTheme` | Preview only, never exported |
| Cookies | | `categories[*].cookies`, `loose` | The list informs visitors. It does not block anything |
| Rules | | `rules`, `fallback` | These set each category's *default* state and `honorGpc` when the config is built |
| Settings | | `name`, `siteUrl`, `gtm`, `gtmContainerId` | |

SDK options with no form yet: `cookieDomain`, `consentVersion`, `expiryDays`. They can be set
through an imported file.

## Live preview

The preview is a separate HTML page, so the SDK runs isolated from the editor's DOM and CSS.

```mermaid
sequenceDiagram
  participant P as PreviewPane
  participant I as previewMain (iframe)
  participant S as SDK
  I-->>P: iframe load event, ready = true
  P->>I: cc-config {config, hidden, look, state, page} (150 ms debounce)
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
- **First Visit / Preferences / Returning** picks which of those you see. Returning seeds a consent record based
  on each category's default.
- **Why `update()`:** it avoids flicker and replaying the entry animation on each keystroke.
- Both sides use the page's own origin, and the iframe ignores messages from any other.
- If the SDK throws, the iframe shows "Preview unavailable".
- The iframe also sends `cc-preview-ready`, but nothing listens; the `load` event is used.

## Export

The Install screen has four tabs, each backed by a pure function in `src/lib/export.ts`:

| Tab | Function | Output |
|---|---|---|
| Download | `toBundleFile` | `consent-banner.js`: Consent Mode default, the SDK, then the visitor's rule and `init()`. Upload it and load it first in `<head>`. **Works today** |
| CDN Snippet | `toInitSnippet`, or `toGtmHeadSnippet` if a container ID is set | Script tags with the config in `data-config='…'`. Needs the published SDK |
| Hosted Core | `toPlatformSnippet` | Config in `window.__CC_SITE__`, plus a script tag for the hosted consent core. The URLs are placeholders |
| Config JSON | `toConfigJson` | The bare config, for calling `CookieConsent.init()` yourself |

Only Download supports rules by location. The other three carry the "everywhere else" rule.

**How a visitor gets a rule** (`siteRuntime.js`): the time zone on their device is matched to a
law's `zones`; no match means the fallback. This needs no server but can be wrong for travellers
or unusual settings. A rule can also do two things the SDK cannot: hide the banner and leave only the
cookie button, and tell Google that cookies start on (never when Global Privacy Control is honored).

**The Detailed layout** (`detailedLayout.js`) depends on the SDK's class names (`.cc-banner`, `.cc-card`…)
and the order of its buttons, so run the tests after every SDK update. Saving still goes through the SDK:
Allow Selection opens its window, copies the switches and presses Save before the browser paints.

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

Tests cover contrast, export, the location rules in the downloaded file, services, the store and slider parsing. Components and the preview have none.

## Common changes

**Add a field to a panel.** Find the key in the SDK's `CookieConsentConfig` type, add a
control from `ui.tsx`, and call `onChange` with the full top-level key. Saving, preview and
export then work without further changes.

**Add a panel.** Create `src/panels/XPanel.tsx` and add it to `sections` in `BannerScreen.tsx`.

**Add a preset.** Append to `PRESETS` in `src/presets.ts`. Use only `--cc-*` variables the SDK
knows; it warns about others in the console.

**Update the SDK.** Run `npm install github:ajitbubu/cookie-sdk`, then check `SDK_CDN` and the
theme defaults in `lib/checks.ts`.

## Known issues

Checked on 2026-12-31 against SDK 0.1.0 (commit `a5e41ad`). Remove entries as they are fixed.

| # | Issue | Where |
|---|---|---|
| 1 | **CDN and hosted script tags do not work.** Use the Download tab. The package is not on npm, so the CDN URL returns 404. The installed SDK also has no `data-config` support: it auto-starts only with `data-auto-init` and reads a few individual attributes. The platform snippet points at placeholder `.example` URLs | `src/lib/export.ts`, SDK |
| 2 | **Exported JSON cannot be re-imported.** Export writes the bare config; import requires a `config` wrapper | `toConfigJson`, `parseImportedBanner` |
| 3 | **Turning Consent Mode off can leave consent denied.** The CDN snippet for GTM still includes the bootstrap (the download does not), but the SDK then sends no update | `toGtmHeadSnippet` |
| 4 | **Store tests fail on Node 25** because its built-in `localStorage` shadows happy-dom's. CI uses Node 20. Workaround: `NODE_OPTIONS=--no-experimental-webstorage npm test` | `test/store.test.ts` |
| 5 | **`npm run lint` fails.** ESLint is not installed or configured | `package.json` |
