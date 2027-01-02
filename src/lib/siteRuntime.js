// Runs on the customer's website: picks the visitor's rule and starts the SDK with it.
// Copied as text into consent-banner.js (see export.ts) and used by the preview, so the two
// match. Keep it free of imports.

/** SDK settings for one rule. Text typed by the user wins over the law's wording. */
export function ruleConfig(base, rule, gpcOn) {
  const on = rule.start && !(rule.gpc && gpcOn);
  const categories = {};
  for (const k of ["necessary", "analytics", "functional", "marketing"]) {
    categories[k] = { cookies: [], ...(base.categories || {})[k], enabled: k === "necessary" || on };
  }
  const labels = { ...rule.labels, ...base.labels };
  labels.categoryNames = { ...(rule.labels.categoryNames || {}), ...((base.labels || {}).categoryNames || {}) };
  return { ...base, honorGpc: rule.gpc, labels, categories };
}

/** The SDK always asks on the first visit. This swaps its banner for the cookie button. */
export function hideBanner(instance, config) {
  const root = document.querySelector("[data-cookie-consent-root]").shadowRoot;
  root.querySelectorAll("[data-early-button]").forEach((b) => b.remove());
  const banner = root.querySelector(".cc-banner");
  if (!banner) return;
  banner.remove();
  const label = (config.labels && config.labels.reopenButton) || "Cookie settings";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cc-fab cc-fab-" + ((config.position && config.position.button) || "bottom-left");
  button.setAttribute("data-early-button", "");
  button.setAttribute("aria-label", label);
  button.title = label;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", width: "22", height: "22", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "aria-hidden": "true" })) svg.setAttribute(k, v);
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M12 2a10 10 0 1 0 10 10 4 4 0 0 1-4-4 4 4 0 0 1-4-4 2 2 0 0 0-2-2zM9 9h.01M14 12h.01M10 15h.01");
  svg.appendChild(path);
  button.appendChild(svg);
  button.addEventListener("click", () => instance.openPreferences());
  root.appendChild(button);
  // After a choice the SDK adds its own button, so this one goes.
  const watch = new MutationObserver(() => {
    if (!root.querySelector(".cc-fab:not([data-early-button])")) return;
    button.remove();
    watch.disconnect();
  });
  watch.observe(root, { childList: true });
}

export function startBanner(sdk, site) {
  let zone = "";
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    // No time zone: the "everywhere else" rule applies.
  }
  const law = Object.keys(site.rules).find((k) => site.rules[k].zones.includes(zone)) || site.fallback;
  const rule = site.rules[law];
  const config = ruleConfig(site.config, rule, navigator.globalPrivacyControl === true);
  const instance = sdk.init(config);
  if (!rule.show) hideBanner(instance, config);
  // The SDK only pre-selects what "starts on". Google must be told too, or its tags stay blocked.
  const gtm = config.gtm || {};
  if (config.categories.analytics.enabled && !instance.getConsent() && gtm.consentMode !== false) {
    const granted = {};
    for (const s of ["ad_storage", "ad_user_data", "ad_personalization", "analytics_storage", "functionality_storage", "personalization_storage"]) granted[s] = "granted";
    window.gtag("consent", "update", granted);
    window.dataLayer.push({
      event: gtm.dataLayerEvent || "cookie_consent_update",
      consent: { necessary: true, analytics: true, functional: true, marketing: true },
    });
  }
  return { instance, config };
}
