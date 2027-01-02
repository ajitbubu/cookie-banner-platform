import { describe, it, expect, beforeEach } from "vitest";
import { loadBanners, saveBanners, newBanner, parseImportedBanner } from "../src/store/banners";

beforeEach(() => localStorage.clear());

describe("banner store", () => {
  it("loads empty when nothing saved", () => {
    expect(loadBanners()).toEqual([]);
  });

  it("round-trips saved banners", () => {
    const b = newBanner("Site A");
    saveBanners([b]);
    const loaded = loadBanners();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe("Site A");
  });

  it("resets on corrupt JSON without throwing", () => {
    localStorage.setItem("cc-builder-banners", "{not json");
    expect(loadBanners()).toEqual([]);
  });

  it("resets on unknown schemaVersion", () => {
    localStorage.setItem("cc-builder-banners", JSON.stringify({ schemaVersion: 999, banners: [newBanner("x")] }));
    expect(loadBanners()).toEqual([]);
  });

  it("drops malformed records but keeps valid ones (code-review #7)", () => {
    const good = newBanner("Good");
    localStorage.setItem(
      "cc-builder-banners",
      JSON.stringify({
        schemaVersion: 1,
        banners: [good, { id: "x", name: "no-config" }, null, { name: "no-id", config: {} }],
      }),
    );
    const loaded = loadBanners();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe("Good");
  });

  it("newBanner forces necessary locked + enabled", () => {
    const b = newBanner("x");
    expect(b.config.categories!.necessary).toMatchObject({ enabled: true, locked: true });
  });

  it("parseImportedBanner rejects malformed input", () => {
    expect(parseImportedBanner("garbage")).toBeNull();
    expect(parseImportedBanner(JSON.stringify({ name: "no config" }))).toBeNull();
  });

  it("parseImportedBanner accepts a valid record", () => {
    const rec = parseImportedBanner(JSON.stringify({ name: "Imported", config: { cookieName: "x" } }));
    expect(rec).not.toBeNull();
    expect(rec!.name).toBe("Imported");
  });

  it("parseImportedBanner always mints a fresh id (no collision on re-import)", () => {
    const json = JSON.stringify({ id: "fixed-id", name: "A", config: { cookieName: "x" } });
    const a = parseImportedBanner(json)!;
    const b = parseImportedBanner(json)!;
    expect(a.id).not.toBe("fixed-id");
    expect(a.id).not.toBe(b.id);
  });

  it("gives banners saved before rules existed a matching rule", () => {
    const save = (enabled: boolean) => {
      const { rules: _r, fallback: _f, loose: _l, ...old } = newBanner("Old");
      for (const k of ["analytics", "functional", "marketing"] as const) old.config.categories![k].enabled = enabled;
      localStorage.setItem("cc-builder-banners", JSON.stringify({ schemaVersion: 1, banners: [old] }));
      return loadBanners()[0];
    };
    expect(save(false)).toMatchObject({ rules: { gdpr: { show: true, start: false } }, fallback: "gdpr", loose: [] });
    expect(save(true)).toMatchObject({ rules: { us: { start: true } }, fallback: "us" });
  });

  it("ignores unknown laws and a fallback without a rule", () => {
    const b = { ...newBanner("x"), rules: { us: { show: true, start: true, gpc: true }, mars: {} }, fallback: "mars" };
    const rec = parseImportedBanner(JSON.stringify(b))!;
    expect(Object.keys(rec.rules)).toEqual(["us"]);
    expect(rec.fallback).toBe("us");
  });
});
