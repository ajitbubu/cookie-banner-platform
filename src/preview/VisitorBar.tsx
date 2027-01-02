import type { ReactNode } from "react";
import { lawLabel, lawOf, type LawKey, type Rule } from "../laws";
import { Segmented, Select } from "../panels/ui";

export type Device = "desktop" | "tablet" | "mobile";
export type PreviewState = "banner" | "prefs" | "returning";

/** "A visitor in [place] on a [device]": chooses whose banner the preview shows. */
export function VisitorBar({
  law,
  rule,
  laws,
  onLaw,
  device,
  onDevice,
  state,
  onState,
  children,
}: {
  law: LawKey;
  rule: Rule;
  laws: LawKey[];
  onLaw: (k: LawKey) => void;
  device: Device;
  onDevice: (d: Device) => void;
  state: PreviewState;
  onState: (s: PreviewState) => void;
  children?: ReactNode;
}) {
  return (
    <section aria-label="Who is looking" className="border-b border-line bg-tint px-4 py-4 text-tint-ink md:px-8">
      {children}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-lg font-semibold max-md:w-full">
          <span>A visitor in</span>
          <Select label="Visitor location" value={law} onChange={onLaw} options={laws.map((k) => [k, lawLabel(lawOf(k))])} className="font-normal max-md:flex-1 md:w-64" />
          <span className="max-md:hidden">on a</span>
          <Select<Device>
            label="Screen size"
            value={device}
            onChange={onDevice}
            options={[["desktop", "Desktop"], ["tablet", "Tablet"], ["mobile", "Mobile"]]}
            className="font-normal max-md:hidden md:w-36"
          />
        </div>
        <Segmented<PreviewState>
          label="What they see"
          value={state}
          onChange={onState}
          options={[["banner", "First Visit"], ["prefs", "Preferences"], ["returning", "Returning"]]}
        />
      </div>
      <p className="mt-2">
        {rule.show ? "They are asked on the first visit." : "They see no banner, only the cookie button."}{" "}
        {rule.start ? "Optional cookies run until they opt out." : "Optional cookies start off."}
      </p>
    </section>
  );
}
