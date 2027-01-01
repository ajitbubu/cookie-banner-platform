import { useState, type ReactNode } from "react";
import type { ScreenProps } from "../App";
import { getChecks, type Check } from "../lib/checks";
import { toBundleFile, toConfigJson, toGtmHeadSnippet, toInitSnippet, toPlatformSnippet } from "../lib/export";
import { Badge, Button, Card, PageTitle, Segmented } from "../panels/ui";
import type { BannerRecord } from "../store/banners";

type Way = "download" | "cdn" | "hosted" | "json";

const FILE = "consent-banner.js";
const TAG = `<script src="/${FILE}"></script>`;

function save(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function cdnSnippet(b: BannerRecord): string {
  const gtmId = b.gtmContainerId?.trim();
  if (!gtmId) return toInitSnippet(b.config);
  const { head, body } = toGtmHeadSnippet(b.config, gtmId);
  return `<!-- In <head> -->\n${head}\n\n<!-- Top of <body> -->\n${body}`;
}

export function InstallScreen({ banner, onFix }: ScreenProps & { onFix: (id: Check["id"]) => void }) {
  const [way, setWay] = useState<Way>("download");
  const [failed, setFailed] = useState(false);
  const checks = getChecks(banner);

  async function download() {
    setFailed(false);
    try {
      // Loaded on demand: the SDK text is only needed here.
      const [sdk, bootstrap] = await Promise.all([
        import("@ajitbubu/cookie-banner-sdk/dist/cookie-consent.global.js?raw"),
        import("@ajitbubu/cookie-banner-sdk/dist/cc-bootstrap.global.js?raw"),
      ]);
      save(FILE, toBundleFile(banner.config, { sdk: sdk.default, bootstrap: bootstrap.default }), "text/javascript");
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <PageTitle title="Install" sub={`Put this banner on ${banner.siteUrl || "your website"}.`} />
      <Card title="Before you install" sub="You can install at any time, but fix these first if you can.">
        <ul className="-mx-5 -mb-5">
          {checks.map((c) => (
            <li key={c.id} className="flex min-h-14 items-center justify-between gap-4 border-t border-line px-5 py-2">
              <span>
                <span className="block font-medium">{c.text}</span>
                <span className="text-muted">{c.why}</span>
              </span>
              <span className="flex shrink-0 items-center gap-3">
                {!c.ok && <Button variant="link" onClick={() => onFix(c.id)}>{c.todo}</Button>}
                <Badge tone={c.ok ? "ok" : c.tone}>{c.ok ? "Passed" : "To Do"}</Badge>
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Choose how to install">
        <div>
          <Segmented<Way>
            label="Install method"
            value={way}
            onChange={setWay}
            options={[
              ["download", "Download"],
              ["cdn", "CDN Snippet"],
              ["hosted", "Hosted Core"],
              ["json", "Config JSON"],
            ]}
          />
        </div>
        {way === "download" && (
          <>
            <ol className="flex list-decimal flex-col gap-4 pl-5">
              <li>
                <p>Download the banner file. It holds the SDK and all your settings.</p>
                <Button className="mt-2" onClick={download}>Download {FILE}</Button>
                {failed && <p role="alert" className="mt-2 text-bad-ink">The file could not be created. Reload the page and try again.</p>}
              </li>
              <li>Upload it to the top folder of your website.</li>
              <li>
                <p>Paste this line at the top of the &lt;head&gt; on every page, above Google Tag Manager and all other scripts.</p>
                <Code className="mt-2" text={TAG} />
              </li>
            </ol>
            <p className="text-muted">After you change the banner, download the file and upload it again.</p>
          </>
        )}
        {way === "cdn" && (
          <>
            <Notice>Not available yet. This code only works once SDK 0.2.0 is published. Use Download for now.</Notice>
            <Code text={cdnSnippet(banner)} />
          </>
        )}
        {way === "hosted" && (
          <>
            <Notice>Not available yet. The addresses in this code are placeholders for your own consent platform.</Notice>
            <Code text={toPlatformSnippet(banner.config, { siteKey: banner.id })} />
          </>
        )}
        {way === "json" && (
          <>
            <p>For developers: pass this object to CookieConsent.init().</p>
            <Code text={toConfigJson(banner.config)} />
          </>
        )}
      </Card>
    </>
  );
}

const Notice = ({ children }: { children: ReactNode }) => (
  <p className="rounded-lg bg-warn-bg p-3 text-warn-ink">{children}</p>
);

function Code({ text, className = "" }: { text: string; className?: string }) {
  const [note, setNote] = useState("Copy");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied");
    } catch {
      setNote("Select the code to copy it");
    }
    setTimeout(() => setNote("Copy"), 2000);
  }
  return (
    <div className={className}>
      <pre tabIndex={0} aria-label="Code" className="max-h-80 overflow-auto rounded-lg bg-rail p-4 text-[13px] text-white">{text}</pre>
      <Button variant="outline" className="mt-2" onClick={copy}><span aria-live="polite">{note}</span></Button>
    </div>
  );
}
