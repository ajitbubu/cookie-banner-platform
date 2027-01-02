import { expect, it } from "vitest";
import { getServices, setService } from "../src/lib/services";
import { newBanner } from "../src/store/banners";

it("groups by provider and category, and moves a service without touching the rest", () => {
  const b = newBanner("x");
  b.loose = [{ name: "ab", provider: "This site" }];
  b.config.categories!.analytics.cookies = [{ name: "_ga", provider: "Google" }, { name: "_clck", provider: "Clarity" }, { name: "_gid", provider: "Google" }];
  const [site, google] = getServices(b);
  expect([site.slot, google.cookies.length]).toEqual(["", 2]);

  const moved = setService(b, google, google.cookies, "marketing");
  expect(moved.config.categories!.analytics.cookies.map((c) => c.name)).toEqual(["_clck"]);
  expect(moved.config.categories!.marketing.cookies.map((c) => c.name)).toEqual(["_ga", "_gid"]);
  expect(moved.loose).toEqual(b.loose);
  expect(setService(b, site, site.cookies, "necessary").loose).toEqual([]);
  expect(getServices(b)).toHaveLength(3); // the original is unchanged
});
