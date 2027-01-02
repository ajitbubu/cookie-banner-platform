import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sdk from "@ajitbubu/cookie-banner-sdk/dist/cookie-consent.global.js?raw";
import bootstrap from "@ajitbubu/cookie-banner-sdk/dist/cc-bootstrap.global.js?raw";
import { LAWS, newRule, type LawKey, type Rule } from "../src/laws";
import { getChecks } from "../src/lib/checks";
import { toBundleFile } from "../src/lib/export";
import { PRESETS } from "../src/presets";
import { newBanner } from "../src/store/banners";

const win = window as unknown as { dataLayer?: ArrayLike<unknown>[]; gtag?: unknown };
const run = (js: string) => new Function(js)();
const bannerText = () =>
  [...document.body.querySelectorAll("*")].map((e) => e.shadowRoot?.textContent ?? "").join("");

function reset() {
  (window as unknown as { __cookieConsentInitialized?: { destroy(): void } }).__cookieConsentInitialized?.destroy();
  document.body.innerHTML = "";
  delete win.dataLayer;
  delete win.gtag;
}
beforeEach(reset);
afterEach(reset);

describe("toBundleFile", () => {
  const text = "Don't </script> पसंद & \"quotes\"";
  const banner = newBanner("x");
  banner.config.labels = { bannerText: text } as never;

  it("runs on its own: sets the denied default first, then shows the banner", () => {
    const js = toBundleFile(banner, { sdk, bootstrap });
    expect(js).not.toContain("पसंद"); // escaped, so the file's charset does not matter
    run(js);
    expect(bannerText()).toContain(text);
    expect(Array.from(win.dataLayer![0]).slice(0, 2)).toEqual(["consent", "default"]);
  });

  it("leaves out the denied default when Consent Mode is off", () => {
    const js = toBundleFile({ ...banner, config: { ...banner.config, gtm: { consentMode: false, dataLayerEvent: "e" } } }, { sdk, bootstrap });
    expect(js).not.toContain("CC_BOOTSTRAP");
    run(js);
    expect(bannerText()).toContain(text);
  });
});

describe("rules by location in the downloaded file", () => {
  const nav = navigator as unknown as { globalPrivacyControl?: boolean };
  const buttons = () =>
    [...document.querySelector("[data-cookie-consent-root]")!.shadowRoot!.querySelectorAll("button")].map((b) => b.textContent || b.title);
  const updates = () => (win.dataLayer ?? []).map((a) => Array.from(a)).filter((a) => a[0] === "consent" && a[1] === "update");

  function visit(zone: string, rules: Partial<Record<LawKey, Rule>>, gpc = false) {
    nav.globalPrivacyControl = gpc;
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({ timeZone: zone } as never);
    run(toBundleFile({ ...newBanner("x"), rules, fallback: "gdpr" }, { sdk, bootstrap }));
  }
  afterEach(() => {
    vi.restoreAllMocks();
    delete nav.globalPrivacyControl;
  });
  const both = { gdpr: newRule("gdpr"), us: newRule("us") };

  it("US visitors get opt-out wording, and Google is told that cookies start on", () => {
    visit("America/Chicago", both);
    expect(buttons()).toContain("Do Not Sell or Share");
    expect(updates()).toHaveLength(1);
    expect(updates()[0][2]).toMatchObject({ ad_storage: "granted", analytics_storage: "granted" });
  });

  it("Global Privacy Control stops cookies from starting on", () => {
    visit("America/Chicago", both, true);
    expect(updates()).toEqual([]);
  });

  it("EU visitors and unknown places get the opt-in rule, with nothing granted", () => {
    for (const zone of ["Europe/Paris", "Asia/Dubai", "UTC"]) {
      visit(zone, both);
      expect(buttons(), zone).toEqual(["Preferences", "Reject All", "Accept All"]);
      expect(updates(), zone).toEqual([]);
      reset();
    }
  });

  it("a hidden banner leaves only the cookie button, which opens the preferences", () => {
    visit("Europe/Paris", { gdpr: { ...newRule("gdpr"), show: false } });
    expect(buttons()).toEqual(["Cookie settings"]);
    const root = document.querySelector("[data-cookie-consent-root]")!.shadowRoot!;
    root.querySelector("button")!.click();
    expect(root.querySelector(".cc-modal")).not.toBeNull();
  });

  it("uses real time zones, each in one place only", () => {
    const all = LAWS.flatMap((l) => l.zones);
    expect(new Set(all).size).toBe(all.length);
    for (const z of all) expect(() => new Date().toLocaleString("en", { timeZone: z }), z).not.toThrow();
  });
});

describe("detailed layout in the downloaded file", () => {
  const root = () => document.querySelector("[data-cookie-consent-root]")!.shadowRoot!;
  const button = (text: string) => [...root().querySelectorAll("button")].find((b) => b.textContent === text)!;
  const sw = (key: string) => root().querySelector<HTMLInputElement>(`[data-pick="${key}"]`)!;
  const saved = () => (window as never as { __cookieConsentInitialized: { getConsent(): unknown } }).__cookieConsentInitialized.getConsent();
  const lastUpdate = () => (win.dataLayer ?? []).map((a) => Array.from(a)).filter((a) => a[0] === "consent" && a[1] === "update").pop()?.[2];

  // A cookie name of its own: the SDK remembers choices in memory for the whole run.
  function open(cookieName: string, change: (b: ReturnType<typeof newBanner>) => void = () => {}) {
    const b = { ...newBanner("x"), layout: "detailed" as const };
    b.config.cookieName = cookieName;
    b.config.policyUrl = "/privacy";
    b.config.categories!.analytics.cookies = [{ name: "_ga", provider: "Google", purpose: "<b>Counts</b> visits", duration: "2 years" }];
    change(b);
    run(toBundleFile(b, { sdk, bootstrap }));
  }

  it("starts optional categories off and saves exactly the switches the visitor picked", () => {
    open("dl_pick");
    expect(root().querySelector(".dl-main")!.textContent).toContain("listed under Show details");
    expect(["functional", "analytics", "marketing"].map((k) => sw(k).checked)).toEqual([false, false, false]);
    sw("analytics").checked = true;
    button("Allow Selection").click();
    expect(saved()).toEqual({ necessary: true, analytics: true, functional: false, marketing: false });
    expect(lastUpdate()).toMatchObject({ analytics_storage: "granted", ad_storage: "denied", functionality_storage: "denied" });
    expect(root().querySelector(".cc-banner, .cc-overlay")).toBeNull();
  });

  it("Reject Cookies ignores the switches, and Allow All turns on everything", () => {
    open("dl_reject");
    sw("marketing").checked = true;
    button("Reject Cookies").click();
    expect(saved()).toEqual({ necessary: true, analytics: false, functional: false, marketing: false });
    reset();
    open("dl_all");
    button("Allow All").click();
    expect(saved()).toEqual({ necessary: true, analytics: true, functional: true, marketing: true });
  });

  it("details keeps the banner's choices, lists cookies as text, and matches names to switches", async () => {
    open("dl_details");
    sw("functional").checked = true;
    button("Show details").click();
    await new Promise((r) => setTimeout(r));
    const card = (name: string) => [...root().querySelectorAll(".cc-card")].find((c) => c.querySelector("h3")!.textContent!.startsWith(name))!;
    expect(card("Preferences").querySelector("input")!.checked).toBe(true);
    expect(card("Statistics").querySelector("input")!.checked).toBe(false);
    expect(card("Statistics").querySelector("table")!.textContent).toContain("<b>Counts</b> visits");
    card("Statistics").querySelector("input")!.click();
    expect(sw("analytics").checked).toBe(true);
    root().querySelector<HTMLButtonElement>("[data-save]")!.click();
    expect(saved()).toEqual({ necessary: true, analytics: true, functional: true, marketing: false });
  });

  it("keeps the other names when one category is renamed, and stays out of simple banners", () => {
    open("dl_name", (b) => (b.config.labels = { categoryNames: { analytics: "Numbers" } } as never));
    const names = root().querySelector(".dl-picks")!.textContent;
    expect(names).toContain("Numbers");
    expect(names).toContain("Preferences");
    expect(toBundleFile(newBanner("x"), { sdk, bootstrap })).not.toContain("detailedLayout");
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
    b.loose = [{ name: "ab_variant" }];
    b.rules.dpdp!.start = true;
    b.config.gtm = { consentMode: false, dataLayerEvent: "e" };
    expect(failing(b)).toEqual(["sorted", "contrast", "rules", "google"]);
  });

  it("every preset is readable", () => {
    for (const p of PRESETS) {
      const b = newBanner(p.name);
      b.config.theme = p.theme;
      expect(failing(b), p.name).not.toContain("contrast");
    }
  });
});
