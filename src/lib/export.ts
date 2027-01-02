import type { CookieConsentConfig } from "@ajitbubu/cookie-banner-sdk";
import badge from "../assets/datasafeguard.png?inline";
import { DEFAULT_TITLE, defaultLabels, lawOf, newRule, type LawKey } from "../laws";
import type { BannerRecord } from "../store/banners";
import type { Look } from "./detailedLayout";
import detailed from "./detailedLayout.js?raw";
import { ruleConfig, type Site, type SiteRule } from "./siteRuntime";
import runtime from "./siteRuntime.js?raw";

// CDN base for the published SDK. Pinned to an exact version so a snippet a user
// pasted last month keeps behaving the same. 0.2.0 is the first release that
// parses the `data-config` attribute these snippets emit and that mounts from a
// <head> script tag — anything earlier ignores the config and renders nothing.
// Bump this in lockstep with a published SDK release.
export const SDK_CDN = "https://cdn.jsdelivr.net/npm/@ajitbubu/cookie-banner-sdk@0.2.0/dist";

// Platform (internal-delivery) install. The agency hosts a versioned consent CORE
// and an ingest endpoint; each client gets a thin stub with its config baked in
// (decisions T1 hybrid + 1A). Swap these bases for your platform's real domains.
export const PLATFORM_CDN = "https://cdn.your-platform.example/consent";
export const PLATFORM_INGEST = "https://app.your-platform.example";
export const CORE_CHANNEL = "stable";

/** Strip non-serializable fields (functions like onConsent). */
export function cleanConfig(config: Partial<CookieConsentConfig>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(config)) {
    if (typeof v === "function") continue; // onConsent is code-only
    clean[k] = v;
  }
  return clean;
}

/** Strip non-serializable fields (functions like onConsent) and stringify. */
export function toConfigJson(config: Partial<CookieConsentConfig>): string {
  return JSON.stringify(cleanConfig(config), null, 2);
}

const siteRule = (b: BannerRecord, law: LawKey): SiteRule => {
  const rule = b.rules[law] ?? newRule(law);
  return { ...rule, labels: defaultLabels(law, rule, b.layout) };
};

/** The SDK config a visitor under `law` gets. */
export const configFor = (b: BannerRecord, law: LawKey) => ruleConfig(b.config, siteRule(b, law), false);

/** What the detailed layout needs beyond the SDK config; undefined for the simple bar. */
export const lookOf = (b: BannerRecord): Look | undefined =>
  b.layout && { title: b.title ?? DEFAULT_TITLE, logo: b.logo, badge };

/** Config JSON escaped for a single-quoted HTML attribute; the browser decodes it on read. */
function toConfigAttr(config: Partial<CookieConsentConfig>): string {
  return toConfigJson(config).replace(/&/g, "&amp;").replace(/'/g, "&#39;");
}

/**
 * One self-hosted file: Consent Mode default, the SDK, then the visitor's rule and init().
 * Loaded synchronously at the top of <head>, so the default is set before GTM runs;
 * init waits for <body> because the SDK mounts there.
 */
export function toBundleFile(
  banner: BannerRecord,
  src: { sdk: string; bootstrap: string },
): string {
  const { config } = banner;
  const site: Site = {
    config: cleanConfig(config),
    rules: Object.fromEntries(
      (Object.keys(banner.rules) as LawKey[]).map((k) => [k, { ...siteRule(banner, k), zones: lawOf(k).zones }]),
    ),
    fallback: banner.fallback,
  };
  // ASCII-only, so translated text survives servers that send no charset.
  const js = (v: unknown) =>
    JSON.stringify(v, null, 2).replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  const clean = (s: string) => s.replace(/^\/\/# sourceMappingURL=.*$/gm, "").trim();
  // With Consent Mode off the SDK never sends an update, so a denied default would stick.
  const consentDefault =
    config.gtm?.consentMode === false
      ? []
      : [`window.CC_BOOTSTRAP = ${js({ cookieName: config.cookieName ?? "cc_consent" })};`, clean(src.bootstrap)];
  const look = lookOf(banner);
  const plain = (s: string) => s.replace(/^export /gm, "");
  return [
    "/* Cookie banner made with Consent Studio. Replace this file after every change. */",
    ...consentDefault,
    clean(src.sdk),
    `(function () {
${plain(runtime)}${look ? plain(detailed) : ""}
  function start() {
    var banner = startBanner(window.CookieConsent, ${js(site)});
    ${look ? `detailedLayout(banner.instance, banner.config, ${js(look)});` : ""}
  }
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();`,
  ].join("\n;\n") + "\n";
}

/** Minimal install: single CDN tag with config embedded as a data attribute. */
export function toInitSnippet(config: Partial<CookieConsentConfig>): string {
  // onConsent is a function — stripped by toConfigJson, must be added in code if needed.
  return `<script
  src="${SDK_CDN}/cookie-consent.global.js"
  data-config='${toConfigAttr(config)}'
></script>`;
}

/**
 * Full GTM-ready <head> block. Script ORDER is the whole point:
 *   1) cc-bootstrap  (pushes Consent Mode default = denied)  — BEFORE GTM
 *   2) GTM container snippet
 *   3) SDK main bundle + init()
 * Plus the <body> noscript fallback. (Eng-review TE3 critical path.)
 */
export function toGtmHeadSnippet(
  config: Partial<CookieConsentConfig>,
  gtmId: string,
): { head: string; body: string } {
  const cookieName = config.cookieName ?? "cc_consent";
  const head = `<!-- 1. Consent default (denied) — MUST be above the GTM snippet -->
<script>window.CC_BOOTSTRAP = ${JSON.stringify({ cookieName })};</script>
<script src="${SDK_CDN}/cc-bootstrap.global.js"></script>

<!-- 2. Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;
j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;
f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');</script>

<!-- 3. Consent banner SDK -->
<script src="${SDK_CDN}/cookie-consent.global.js" data-config='${toConfigAttr(config)}'></script>`;
  const body = `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;
  return { head, body };
}

export interface PlatformSnippetOpts {
  siteKey: string; // public per-client key (the platform assigns the real one)
  cdnBase?: string;
  ingestBase?: string;
  coreChannel?: string;
}

/**
 * Per-client platform install (internal-delivery model). A thin stub bakes the
 * client's config + site key + ingest endpoint into `window.__CC_SITE__`, then
 * loads the hosted, versioned consent CORE which renders the banner and POSTs
 * consent events to the ingest endpoint. Updating the core centrally patches all
 * client sites at once.
 *
 * Decisions baked in:
 *   T1  — config/styling baked per client, but consent logic loads from a hosted
 *         versioned core (`consent-core@<channel>`) so compliance fixes ship fleet-wide.
 *   2A/3A — buffering/retry/idempotency + origin-checked ingest live in the core,
 *         not the stub; the stub only declares where to send events.
 */
export function toPlatformSnippet(
  config: Partial<CookieConsentConfig>,
  opts: PlatformSnippetOpts,
): string {
  const cdn = opts.cdnBase ?? PLATFORM_CDN;
  const ingest = opts.ingestBase ?? PLATFORM_INGEST;
  const channel = opts.coreChannel ?? CORE_CHANNEL;
  const site = {
    key: opts.siteKey,
    ingest: `${ingest}/ingest`,
    config: cleanConfig(config),
  };
  return `<!-- Consent Monitor — paste in <head>. Core updates are pushed centrally; this stub stays put. -->
<script>window.__CC_SITE__ = ${indent(JSON.stringify(site, null, 2), 2)};</script>
<script src="${cdn}/consent-core@${channel}.js" defer></script>`;
}

function indent(s: string, n: number): string {
  const pad = " ".repeat(n);
  return s
    .split("\n")
    .map((line, i) => (i === 0 ? line : pad + line))
    .join("\n");
}
