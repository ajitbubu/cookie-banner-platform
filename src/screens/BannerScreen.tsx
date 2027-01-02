import { useState, type ReactNode } from "react";
import { CategoriesPanel } from "../panels/CategoriesPanel";
import { LayoutPanel } from "../panels/LayoutPanel";
import { PageThemePanel } from "../panels/PageThemePanel";
import { BannerPositionPanel, ButtonPositionPanel } from "../panels/PositioningPanel";
import { TextPanel } from "../panels/TextPanel";
import { ThemePanel } from "../panels/ThemePanel";
import { Segmented } from "../panels/ui";
import { configFor, lookOf } from "../lib/export";
import { defaultLabels, type LawKey } from "../laws";
import { PreviewPane } from "../preview/PreviewPane";
import { VisitorBar, type Device, type PreviewState } from "../preview/VisitorBar";
import type { ScreenProps } from "../App";

export type BannerSection = "layout" | "style" | "text" | "cats" | "position" | "returning" | "page";

const VIEW_OF: Partial<Record<BannerSection, PreviewState>> = { cats: "prefs", returning: "returning", layout: "banner", style: "banner", text: "banner", position: "banner" };

export function BannerScreen({
  banner,
  onConfig,
  onMeta,
  section,
  onSection,
  visitor,
  onVisitor,
}: ScreenProps & {
  section: BannerSection | null;
  onSection: (s: BannerSection | null) => void;
  visitor: LawKey;
  onVisitor: (k: LawKey) => void;
}) {
  const [view, setView] = useState<PreviewState>((section && VIEW_OF[section]) || "banner");
  const [device, setDevice] = useState<Device>("desktop");
  const [pane, setPane] = useState<"preview" | "edit">("edit"); // phones show one at a time
  const form = { config: banner.config, onChange: onConfig };
  const rule = banner.rules[visitor]!;

  const sections: { id: BannerSection; label: string; hint: string; body: ReactNode }[] = [
    { id: "layout", label: "Layout", hint: "How much visitors see in the banner.", body: <LayoutPanel banner={banner} onMeta={onMeta} /> },
    { id: "style", label: "Banner Style", hint: "Colors and shape of the cookie banner.", body: <ThemePanel {...form} /> },
    { id: "text", label: "Banner Text", hint: "Leave a field blank to use the default wording for each location. Your own text is used everywhere.", body: <TextPanel {...form} defaults={defaultLabels(visitor, rule, banner.layout)} /> },
    { id: "cats", label: "Categories", hint: "Names and purposes shown to visitors.", body: <CategoriesPanel {...form} /> },
    { id: "position", label: "Position", hint: "Where the banner appears on the page.", body: <BannerPositionPanel {...form} /> },
    { id: "returning", label: "Returning Visitors", hint: "The button that lets people change their choice later.", body: <ButtonPositionPanel {...form} /> },
    { id: "page", label: "Website Preview", hint: "The page shown behind the banner. Visitors never see this.", body: <PageThemePanel value={banner.pageTheme} onChange={(pageTheme) => onMeta({ pageTheme })} /> },
  ];

  function toggle(id: BannerSection) {
    if (id === section) return onSection(null);
    onSection(id);
    const next = VIEW_OF[id];
    if (next) setView(next);
  }

  return (
    <>
      <VisitorBar law={visitor} rule={rule} laws={Object.keys(banner.rules) as LawKey[]} onLaw={onVisitor} device={device} onDevice={setDevice} state={view} onState={setView} />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="border-b border-line bg-white p-3 lg:hidden">
          <Segmented label="Edit or preview" value={pane} onChange={setPane} options={[["preview", "Preview"], ["edit", "Edit"]]} />
        </div>
        <section
          aria-label="Edit the banner"
          className={`${pane === "edit" ? "" : "max-lg:hidden"} min-h-0 overflow-auto border-line bg-white pt-5 pb-6 max-lg:flex-1 lg:w-[360px] lg:shrink-0 lg:border-r`}
        >
          <h1 className="px-5 pb-3.5 text-xl font-semibold">Edit the banner</h1>
          {sections.map(({ id, label, hint, body }) => {
            const open = id === section;
            return (
              <div key={id} className="border-t border-line">
                <h2>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => toggle(id)}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-3 px-5 text-left text-[15px] font-semibold -outline-offset-2 ${
                      open ? "bg-tint text-tint-ink" : "hover:bg-page"
                    }`}
                  >
                    {label}
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={open ? "rotate-180" : ""}>
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                </h2>
                {open && (
                  <div role="region" aria-label={label} className="flex flex-col gap-5 px-5 pt-3.5 pb-6">
                    <p className="text-muted">{hint}</p>
                    {body}
                  </div>
                )}
              </div>
            );
          })}
        </section>
        <section aria-label="Live preview" className={`${pane === "preview" ? "" : "max-lg:hidden"} min-h-0 min-w-0 flex-1 overflow-auto`}>
          <PreviewPane config={configFor(banner, visitor)} hidden={!rule.show} look={lookOf(banner)} page={banner.pageTheme} state={view} device={device} />
        </section>
      </div>
    </>
  );
}
