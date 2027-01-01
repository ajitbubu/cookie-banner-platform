import { afterEach, beforeEach, describe, expect, it } from "vitest";
import sdk from "@ajitbubu/cookie-banner-sdk/dist/cookie-consent.global.js?raw";
import bootstrap from "@ajitbubu/cookie-banner-sdk/dist/cc-bootstrap.global.js?raw";
import { getChecks } from "../src/lib/checks";
import { toBundleFile } from "../src/lib/export";
import { PRESETS } from "../src/presets";
import { newBanner } from "../src/store/banners";

const win = window as unknown as { dataLayer?: ArrayLike<unknown>[]; gtag?: unknown };
const run = (js: string) => new Function(js)();
const bannerText = () =>
  [...document.body.querySelectorAll("*")].map((e) => e.shadowRoot?.textContent ?? "").join("");

beforeEach(() => {
  document.body.innerHTML = "";
  delete win.dataLayer;
  delete win.gtag;
});
afterEach(() => {
  document.body.innerHTML = "";
});

describe("toBundleFile", () => {
  const text = "Don't </script> पसंद & \"quotes\"";
  const config = { ...newBanner("x").config, labels: { bannerText: text } as never };

  it("runs on its own: sets the denied default first, then shows the banner", () => {
    const js = toBundleFile(config, { sdk, bootstrap });
    expect(js).not.toContain("पसंद"); // escaped, so the file's charset does not matter
    run(js);
    expect(bannerText()).toContain(text);
    expect(Array.from(win.dataLayer![0]).slice(0, 2)).toEqual(["consent", "default"]);
  });

  it("leaves out the denied default when Consent Mode is off", () => {
    const js = toBundleFile({ ...config, gtm: { consentMode: false, dataLayerEvent: "e" } }, { sdk, bootstrap });
    expect(js).not.toContain("CC_BOOTSTRAP");
    expect(js).toContain("CookieConsent.init(");
  });
});

describe("getChecks", () => {
  const failing = (b: Parameters<typeof getChecks>[0]) => getChecks(b).filter((c) => !c.ok).map((c) => c.id);

  it("lists what a new banner needs, and passes a finished one", () => {
    const b = newBanner("x");
    expect(failing(b)).toEqual(["address", "cookies", "policy"]);
    b.siteUrl = "www.example.com";
    b.config.policyUrl = "/privacy";
    b.config.categories!.analytics.cookies = [{ name: "_ga" }];
    expect(failing(b)).toEqual([]);
    b.config.theme = { "--cc-fg": "#eeeeee" };
    expect(failing(b)).toEqual(["contrast"]);
  });

  it("every preset is readable", () => {
    for (const p of PRESETS) {
      const b = newBanner(p.name);
      b.config.theme = p.theme;
      expect(failing(b), p.name).not.toContain("contrast");
    }
  });
});
