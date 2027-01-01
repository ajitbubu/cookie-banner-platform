import { describe, it, expect } from "vitest";
import { toConfigJson, toInitSnippet, toGtmHeadSnippet, toPlatformSnippet } from "../src/lib/export";

const cfg = {
  cookieName: "cc_demo",
  onConsent: () => {}, // function — must be stripped
  theme: { "--cc-accent": "#2563eb" },
};

describe("export", () => {
  it("strips non-serializable onConsent from JSON", () => {
    const json = toConfigJson(cfg);
    expect(json).not.toContain("onConsent");
    expect(JSON.parse(json).cookieName).toBe("cc_demo");
  });

  it("init snippet is a single CDN script tag with data-config attribute", () => {
    const s = toInitSnippet(cfg);
    expect(s).toContain("cookie-consent.global.js");
    expect(s).toContain("data-config='");
    expect(s).not.toContain("CookieConsent.init(");
    // Must be exactly one script tag (no separate inline init block)
    expect(s.split("<script").length - 1).toBe(1);
  });

  it("GTM head snippet keeps the critical script order: bootstrap < GTM < SDK", () => {
    const { head, body } = toGtmHeadSnippet(cfg, "GTM-ABC123");
    const iBootstrap = head.indexOf("cc-bootstrap.global.js");
    const iGtm = head.indexOf("googletagmanager.com/gtm.js");
    const iSdk = head.indexOf("cookie-consent.global.js");
    expect(iBootstrap).toBeGreaterThan(-1);
    expect(iBootstrap).toBeLessThan(iGtm);
    expect(iGtm).toBeLessThan(iSdk);
    expect(head).toContain("GTM-ABC123");
    expect(body).toContain("GTM-ABC123");
    // SDK init is now via data-config, not a separate inline script
    expect(head).toContain("data-config='");
    expect(head).not.toContain("CookieConsent.init(");
  });

  it("data-config survives apostrophes and ampersands in both snippets", () => {
    const tricky = { cookieName: "cc_demo", theme: { "--cc-font": "Don't & &#39; &amp; \"x\"" } };
    for (const html of [toInitSnippet(tricky), toGtmHeadSnippet(tricky, "GTM-ABC123").head]) {
      const doc = document.createElement("div"); // detached, so scripts are parsed but not run
      doc.innerHTML = html;
      const attr = doc.querySelector("script[data-config]")!.getAttribute("data-config")!;
      expect(JSON.parse(attr)).toEqual(tricky);
    }
  });

  it("platform snippet bakes site key + ingest + config and loads the hosted core", () => {
    const s = toPlatformSnippet(cfg, { siteKey: "site_abc123" });
    expect(s).toContain("window.__CC_SITE__");
    expect(s).toContain('"key": "site_abc123"');
    expect(s).toContain("/ingest");
    expect(s).toContain("consent-core@stable.js");
    expect(s).toContain("cc_demo"); // config is baked in
    expect(s).not.toContain("onConsent"); // function stripped
  });

  it("platform snippet honors custom bases", () => {
    const s = toPlatformSnippet(cfg, {
      siteKey: "k",
      cdnBase: "https://cdn.acme.io/c",
      ingestBase: "https://app.acme.io",
      coreChannel: "v2",
    });
    expect(s).toContain("https://cdn.acme.io/c/consent-core@v2.js");
    expect(s).toContain("https://app.acme.io/ingest");
  });
});
