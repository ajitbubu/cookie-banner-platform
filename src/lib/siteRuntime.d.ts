import type { CookieConsentConfig, CookieConsentInstance, Labels } from "@ajitbubu/cookie-banner-sdk";
import type { Rule } from "../laws";

type Config = Partial<CookieConsentConfig>;
export type SiteRule = Rule & { labels: Partial<Labels> };
export interface Site {
  config: Config;
  rules: Record<string, SiteRule & { zones: string[] }>;
  fallback: string;
}
export function ruleConfig(base: Config, rule: SiteRule, gpcOn: boolean): Config;
export function hideBanner(instance: CookieConsentInstance, config: Config): void;
export function startBanner(sdk: { init(c: Config): CookieConsentInstance }, site: Site): { instance: CookieConsentInstance; config: Config };
