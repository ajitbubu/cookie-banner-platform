import type { CookieConsentConfig, CookieDef } from "@ajitbubu/cookie-banner-sdk";
import { LAWS, newRule, type LawKey, type Rule } from "../laws";
import type { PageTheme } from "../pageThemes";

// A saved banner = builder metadata + the SDK config it produces.
export interface BannerRecord {
  id: string;
  name: string;
  updatedAt: string; // ISO
  gtmContainerId?: string; // builder-only, for the export snippet
  siteUrl?: string; // builder-only, the website this banner is for
  pageTheme?: PageTheme; // builder-only, look of the sample page in the preview
  layout?: "detailed"; // builder-only, unset means the SDK's own simple bar
  title?: string; // heading in the detailed layout
  logo?: string; // data: URL, shown in the detailed layout
  rules: Partial<Record<LawKey, Rule>>; // one per visitor location
  fallback: LawKey; // the rule for everywhere else
  loose: CookieDef[]; // builder-only, cookies that still need a category
  config: Partial<CookieConsentConfig>;
}

/**
 * Fill in rules for banners saved before rules existed. One that started every optional
 * cookie on becomes the US opt-out rule; anything else gets the stricter opt-in rule.
 */
function withRules(b: Omit<BannerRecord, "rules" | "fallback" | "loose"> & Partial<BannerRecord>): BannerRecord {
  const rules: BannerRecord["rules"] = {};
  for (const { key } of LAWS) {
    const r = b.rules?.[key];
    if (r && typeof r === "object") rules[key] = { show: r.show !== false, start: r.start === true, gpc: r.gpc !== false };
  }
  let keys = Object.keys(rules) as LawKey[];
  if (!keys.length) {
    const c = b.config.categories;
    const on = [c?.analytics, c?.functional, c?.marketing].every((x) => x?.enabled);
    const key = on ? "us" : "gdpr";
    rules[key] = { ...newRule(key), gpc: b.config.honorGpc ?? true };
    keys = [key];
  }
  return {
    ...b,
    rules,
    fallback: b.fallback && rules[b.fallback] ? b.fallback : keys[0],
    loose: Array.isArray(b.loose) ? b.loose.filter((c) => typeof c?.name === "string") : [],
  };
}

// Versioned envelope so a future record-shape change can migrate, not corrupt.
// (Eng-review TE1 — mirrors the SDK cookie schemaVersion fail-safe.)
const KEY = "cc-builder-banners";
const SCHEMA_VERSION = 1;

interface Stored {
  schemaVersion: number;
  banners: BannerRecord[];
}

// In-memory fallback when localStorage is unavailable (private mode / quota).
let memory: BannerRecord[] | null = null;
let usingMemory = false;

export function isUsingMemory(): boolean {
  return usingMemory;
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    usingMemory = true;
    return null;
  }
}

/**
 * Load saved banners. Unknown schemaVersion or corrupt JSON fails safe to an
 * empty list (never throws). Returns a fresh array each call.
 */
export function loadBanners(): BannerRecord[] {
  if (usingMemory && memory) return [...memory];
  const raw = readRaw();
  if (raw == null) return memory ? [...memory] : [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.warn("[builder] corrupt banner store — resetting.");
    return [];
  }
  if (typeof parsed !== "object" || parsed === null) return [];
  const env = parsed as Partial<Stored>;
  if (env.schemaVersion !== SCHEMA_VERSION) {
    // Only v1 exists today; unknown version → drop with a warning rather than
    // render a shape the editor can't handle. Future versions add migration here.
    console.warn(`[builder] unknown store schemaVersion ${env.schemaVersion} — resetting.`);
    return [];
  }
  if (!Array.isArray(env.banners)) return [];
  // Validate each record — a corrupt/old entry missing id/name/config would crash
  // the panels or preview downstream (code-review #7). Drop bad ones, keep the rest.
  const valid = env.banners.filter(
    (b): b is BannerRecord =>
      !!b &&
      typeof (b as BannerRecord).id === "string" &&
      typeof (b as BannerRecord).name === "string" &&
      typeof (b as BannerRecord).config === "object" &&
      (b as BannerRecord).config !== null,
  );
  if (valid.length !== env.banners.length) {
    console.warn(
      `[builder] dropped ${env.banners.length - valid.length} malformed banner record(s).`,
    );
  }
  return valid.map(withRules);
}

/** Persist banners. Falls back to in-memory (this session only) if blocked. */
export function saveBanners(banners: BannerRecord[]): { persisted: boolean } {
  const env: Stored = { schemaVersion: SCHEMA_VERSION, banners };
  try {
    localStorage.setItem(KEY, JSON.stringify(env));
    return { persisted: true };
  } catch {
    usingMemory = true;
    memory = [...banners];
    return { persisted: false };
  }
}

export function newBanner(name: string): BannerRecord {
  return {
    id: crypto.randomUUID(),
    name,
    updatedAt: new Date().toISOString(),
    rules: { dpdp: newRule("dpdp") },
    fallback: "dpdp",
    loose: [],
    config: {
      cookieName: "cc_consent",
      categories: {
        necessary: { enabled: true, locked: true, cookies: [] },
        analytics: { cookies: [] },
        functional: { cookies: [] },
        marketing: { cookies: [] },
      },
    },
  };
}

/** Parse + validate an imported banner JSON. Returns null on any problem. */
export function parseImportedBanner(json: string): BannerRecord | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const r = parsed as Partial<BannerRecord>;
  if (typeof r.config !== "object" || r.config === null) return null;
  return withRules({
    // Always mint a fresh id — importing a previously-exported banner must not
    // collide with the original (duplicate ids break selection + React keys).
    id: crypto.randomUUID(),
    name: typeof r.name === "string" ? r.name : "Imported banner",
    updatedAt: new Date().toISOString(),
    gtmContainerId: typeof r.gtmContainerId === "string" ? r.gtmContainerId : undefined,
    siteUrl: typeof r.siteUrl === "string" ? r.siteUrl : undefined,
    layout: r.layout === "detailed" ? r.layout : undefined,
    title: typeof r.title === "string" ? r.title : undefined,
    logo: typeof r.logo === "string" && r.logo.startsWith("data:image/") ? r.logo : undefined,
    rules: r.rules,
    fallback: r.fallback,
    loose: r.loose,
    config: r.config as Partial<CookieConsentConfig>,
  });
}
