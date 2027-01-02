import type { CookieConsentConfig, CookieConsentInstance } from "@ajitbubu/cookie-banner-sdk";

export interface Look {
  title: string;
  logo?: string; // data: URL
  badge: string; // data: URL of the "Powered by" logo
}
export function detailedLayout(instance: CookieConsentInstance, config: Partial<CookieConsentConfig>, look: Look): () => void;
