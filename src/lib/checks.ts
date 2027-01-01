import type { BannerRecord } from "../store/banners";
import { checkContrast } from "./contrast";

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
  id: "address" | "contrast" | "cookies" | "policy";
  text: string;
  why: string;
  ok: boolean;
  todo: string;
  tone: "warn" | "bad";
}

/** What still needs attention before this banner goes on a website. */
export function getChecks({ siteUrl, config }: BannerRecord): Check[] {
  const theme = config.theme ?? {};
  const readable = THEME_FIELDS.every(
    (f) => !f.against || checkContrast(effectiveColor(theme, f.var), effectiveColor(theme, f.against))?.passAA,
  );
  const listed = Object.values(config.categories ?? {}).some((c) => c.cookies?.some((k) => k.name.trim()));
  return [
    { id: "contrast", text: "Banner is readable", why: "Text and buttons need enough contrast.", ok: readable, todo: "Fix Colors", tone: "bad" },
    { id: "address", text: "Website address", why: "So you know where this banner belongs.", ok: isWebAddress(siteUrl ?? ""), todo: "Add Address", tone: "warn" },
    { id: "cookies", text: "Cookies are listed", why: "Visitors can see what each category covers.", ok: listed, todo: "Add Cookies", tone: "warn" },
    { id: "policy", text: "Privacy policy link", why: "Visitors expect to read more before they decide.", ok: !!config.policyUrl?.trim(), todo: "Add Link", tone: "warn" },
  ];
}
