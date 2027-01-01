import { useEffect, useRef, useState } from "react";
import type { CookieConsentConfig } from "@ajitbubu/cookie-banner-sdk";
import { DEFAULT_PAGE_THEME, type PageTheme } from "../pageThemes";
import { Segmented } from "../panels/ui";

type Device = "desktop" | "tablet" | "mobile";
export type PreviewState = "banner" | "returning";

const WIDTHS: Record<Device, number> = { desktop: 1280, tablet: 768, mobile: 375 };

export function PreviewPane({
  config,
  page = DEFAULT_PAGE_THEME,
  state,
  onState,
}: {
  config: Partial<CookieConsentConfig>;
  page?: PageTheme;
  state: PreviewState;
  onState: (s: PreviewState) => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [device, setDevice] = useState<Device>("desktop");
  // `ready` is STATE (not a ref) so flipping it re-runs the post effect, and we
  // key it off the iframe's load event — which fires only after preview.html's
  // module has executed and attached its message listener. This avoids both the
  // dropped-edit race (debounce effect bailing while not-ready and never re-firing)
  // and the missed cc-preview-ready race (load is the authoritative ready signal).
  const [ready, setReady] = useState(false);

  // Re-key the iframe-ready flag if the iframe element is ever remounted.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "cc-config", config, state, page },
        window.location.origin,
      );
    }, 150);
    return () => clearTimeout(t);
  }, [ready, config, state, page]);

  return (
    <div className="flex h-full min-h-[560px] flex-col gap-3 p-4 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented<PreviewState>
          label="What visitors see"
          value={state}
          onChange={onState}
          options={[
            ["banner", "First Visit"],
            ["returning", "Returning"],
          ]}
        />
        <Segmented<Device>
          label="Screen size"
          value={device}
          onChange={setDevice}
          options={[
            ["desktop", "Desktop"],
            ["tablet", "Tablet"],
            ["mobile", "Mobile"],
          ]}
        />
      </div>
      <div className="flex min-h-0 flex-1 justify-center">
        <iframe
          ref={iframeRef}
          src={`${import.meta.env.BASE_URL}preview.html`}
          title="Live preview"
          onLoad={() => setReady(true)}
          className="h-full rounded-card border border-line bg-white shadow-lg"
          style={{ width: WIDTHS[device], maxWidth: "100%" }}
        />
      </div>
    </div>
  );
}
