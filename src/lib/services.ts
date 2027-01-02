// Cookies shown as services: every cookie from one provider in one category.
import type { CategoryKey, CookieConsentConfig, CookieDef } from "@ajitbubu/cookie-banner-sdk";
import type { BannerRecord } from "../store/banners";

export const CATEGORIES: [CategoryKey, string][] = [
  ["necessary", "Strictly Necessary"],
  ["analytics", "Analytics"],
  ["functional", "Functional"],
  ["marketing", "Marketing"],
];

/** "" means the cookie still needs a category. */
export type Slot = CategoryKey | "";

export interface Service {
  id: string;
  slot: Slot;
  name: string;
  cookies: CookieDef[];
}

const providerOf = (c: CookieDef) => c.provider?.trim() || "Unknown";
type Cookies = Pick<BannerRecord, "config" | "loose">;

const listOf = (b: Cookies, slot: Slot): CookieDef[] =>
  slot ? (b.config.categories?.[slot]?.cookies ?? []) : b.loose;

export function getServices(b: Cookies): Service[] {
  const found = new Map<string, Service>();
  for (const slot of ["", ...CATEGORIES.map(([k]) => k)] as Slot[]) {
    for (const c of listOf(b, slot)) {
      const name = providerOf(c);
      const id = `${slot}|${name}`;
      if (!found.has(id)) found.set(id, { id, slot, name, cookies: [] });
      found.get(id)!.cookies.push(c);
    }
  }
  return [...found.values()];
}

function withList(b: Cookies, slot: Slot, cookies: CookieDef[]): Cookies {
  if (!slot) return { ...b, loose: cookies };
  const categories = { ...b.config.categories } as CookieConsentConfig["categories"];
  categories[slot] = { ...categories[slot], cookies };
  return { ...b, config: { ...b.config, categories } };
}

/** Replace a service's cookies, moving them to `to` when given. Other cookies keep their order. */
export function setService(b: Cookies, s: Pick<Service, "slot" | "name">, cookies: CookieDef[], to: Slot = s.slot): Cookies {
  const old = listOf(b, s.slot);
  const at = old.findIndex((c) => providerOf(c) === s.name);
  const rest = old.filter((c) => providerOf(c) !== s.name);
  if (to !== s.slot) {
    const removed = withList(b, s.slot, rest);
    return withList(removed, to, [...listOf(removed, to), ...cookies]);
  }
  const i = at < 0 ? rest.length : at;
  return withList(b, s.slot, [...rest.slice(0, i), ...cookies, ...rest.slice(i)]);
}
