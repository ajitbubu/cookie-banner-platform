import { getChecks, type Check } from "../lib/checks";
import { describeRule, lawOf, type LawKey } from "../laws";
import { Badge, Button, PageTitle, RowButton } from "../panels/ui";
import type { BannerRecord } from "../store/banners";

export function OverviewScreen({
  banner,
  onFix,
  onPreview,
  onInstall,
}: {
  banner: BannerRecord;
  onFix: (id: Check["id"]) => void;
  onPreview: (k: LawKey) => void;
  onInstall: () => void;
}) {
  const checks = getChecks(banner);
  const open = checks.filter((c) => !c.ok);
  const blockers = open.filter((c) => c.tone === "bad").length;
  return (
    <>
      <PageTitle title={banner.name} sub={`The banner for ${banner.siteUrl || "your website"}. Visitors see it once you install it.`} />
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="overflow-hidden rounded-card border border-line bg-white">
          <div className="px-5 py-4">
            <h2 className="text-base font-semibold">Before you install</h2>
            <p className="text-muted">{checks.length - open.length} of {checks.length} done. Select an item to open it.</p>
          </div>
          {checks.map((c) => (
            <RowButton key={c.id} text={c.text} why={c.why} onClick={() => onFix(c.id)} badge={<Badge tone={c.ok ? "ok" : c.tone}>{c.ok ? "Passed" : c.todo}</Badge>} />
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
            <span role="status">
              {blockers
                ? `${blockers} red ${blockers === 1 ? "item" : "items"} to fix before you can install.`
                : open.length
                  ? "Ready to install. Items left in orange can wait, but are worth fixing."
                  : "Ready to install."}
            </span>
            <Button disabled={blockers > 0} onClick={onInstall}>Go to Install</Button>
          </div>
        </section>
        <section className="overflow-hidden rounded-card border border-line bg-white">
          <div className="px-5 py-4">
            <h2 className="text-base font-semibold">What each visitor gets</h2>
            <p className="text-muted">Select a place to see the banner as they do.</p>
          </div>
          {(Object.keys(banner.rules) as LawKey[]).map((k) => (
            <RowButton key={k} text={lawOf(k).region} why={describeRule(banner.rules[k]!)} onClick={() => onPreview(k)} />
          ))}
        </section>
      </div>
    </>
  );
}
