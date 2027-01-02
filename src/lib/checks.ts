import type { BannerRecord } from "../store/banners";
import { ruleWarning, type LawKey } from "../laws";
import { checkContrast } from "./contrast";
import { getServices } from "./services";

// SDK default palette: unset vars fall back to these, so contrast is checked on
// the colors visitors actually see.
const DEFAULTS: Record<string, string> = {
  "--cc-bg": "#ffffff",
  "--cc-fg": "#111827",
  "--cc-accent": "#2563eb",
  "--cc-accent-fg": "#ffffff",
};

export const THEME_FIELDS: { var: string; label: string; against?: string }[] = [
  { var: "--cc-bg", label: "Background" },
  { var: "--cc-fg", label: "Text", against: "--cc-bg" },
  { var: "--cc-accent", label: "Buttons", against: "--cc-bg" },
  { var: "--cc-accent-fg", label: "Button text", against: "--cc-accent" },
  { var: "--cc-heading-color", label: "Heading", against: "--cc-bg" },
];

export const effectiveColor = (theme: Record<string, string>, name: string): string =>
  theme[name] ?? (name === "--cc-heading-color" ? effectiveColor(theme, "--cc-fg") : DEFAULTS[name]);

export const isWebAddress = (s: string) =>
  /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(s.trim());

export interface Check {
  id: "address" | "sorted" | "contrast" | "rules" | "google" | "cookies" | "policy";
  text: string;
  why: string;
  ok: boolean;
  todo: string;
  tone: "warn" | "bad"; // "bad" blocks the download
}

/** What still needs attention before this banner goes on a website. */
export function getChecks(b: BannerRecord): Check[] {
  const { siteUrl, config } = b;
  const theme = config.theme ?? {};
  const readable = THEME_FIELDS.every(
    (f) => !f.against || checkContrast(effectiveColor(theme, f.var), effectiveColor(theme, f.against))?.passAA,
  );
  const services = getServices(b);
  const unsorted = services.filter((s) => !s.slot).length;
  const listed = services.some((s) => s.cookies.some((c) => c.name.trim()));
  const fits = (Object.keys(b.rules) as LawKey[]).every((k) => !ruleWarning(k, b.rules[k]!));
  return [
    { id: "address", text: "Website address", why: "The banner needs to know where it runs.", ok: isWebAddress(siteUrl ?? ""), todo: "Add Address", tone: "bad" },
    { id: "sorted", text: "Every service has a category", why: "Visitors must see what each service is for.", ok: !unsorted, todo: `${unsorted} to Sort`, tone: "bad" },
    { id: "contrast", text: "Banner is readable", why: "Text and buttons need enough contrast.", ok: readable, todo: "Fix Colors", tone: "bad" },
    { id: "rules", text: "Rules fit each location", why: "Opt-in laws need a visible banner that starts off.", ok: fits, todo: "Review", tone: "warn" },
    { id: "google", text: "Google tags wait for consent", why: "Google Consent Mode holds them back until visitors choose.", ok: config.gtm?.consentMode !== false, todo: "Turn On", tone: "warn" },
    { id: "cookies", text: "Cookies are listed", why: "Visitors can see what each category covers.", ok: listed, todo: "Add Cookies", tone: "warn" },
    { id: "policy", text: "Privacy policy link", why: "Visitors expect to read more before they decide.", ok: !!config.policyUrl?.trim(), todo: "Add Link", tone: "warn" },
  ];
}
