import { useEffect, useRef, useState } from "react";
import type { CookieConsentConfig } from "@ajitbubu/cookie-banner-sdk";
import { DEFAULT_PAGE_THEME, type PageTheme } from "../pageThemes";
import type { Look } from "../lib/detailedLayout";
import type { Device, PreviewState } from "./VisitorBar";

const WIDTHS: Record<Device, number | string> = { desktop: "100%", tablet: 768, mobile: 375 };

export function PreviewPane({
  config,
  hidden,
  look,
  page = DEFAULT_PAGE_THEME,
  state,
  device,
}: {
  config: Partial<CookieConsentConfig>;
  hidden: boolean; // the rule hides the banner until the visitor asks
  look?: Look; // set for the detailed layout
  page?: PageTheme;
  state: PreviewState;
  device: Device;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  // `ready` is STATE (not a ref) so flipping it re-runs the post effect, and we
  // key it off the iframe's load event — which fires only after preview.html's
  // module has executed and attached its message listener. This avoids both the
  // dropped-edit race (debounce effect bailing while not-ready and never re-firing)
  // and the missed cc-preview-ready race (load is the authoritative ready signal).
  const [ready, setReady] = useState(false);
  const message = JSON.stringify({ type: "cc-config", config, hidden, look, state, page });

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      iframeRef.current?.contentWindow?.postMessage(JSON.parse(message), window.location.origin);
    }, 150);
    return () => clearTimeout(t);
  }, [ready, message]);

  return (
    <div className="flex h-full min-h-[480px] justify-center p-4 md:px-6">
      <iframe
        ref={iframeRef}
        src={`${import.meta.env.BASE_URL}preview.html`}
        title="Live preview"
        onLoad={() => setReady(true)}
        className="h-full min-h-[448px] max-w-full rounded-card border border-line bg-white shadow-lg"
        style={{ width: WIDTHS[device] }}
      />
    </div>
  );
}
