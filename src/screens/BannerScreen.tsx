import { useState, type ReactNode } from "react";
import { PageThemePanel } from "../panels/PageThemePanel";
import { BannerPositionPanel, ButtonPositionPanel } from "../panels/PositioningPanel";
import { TemplatesPanel } from "../panels/TemplatesPanel";
import { TextPanel } from "../panels/TextPanel";
import { ThemePanel } from "../panels/ThemePanel";
import { Segmented } from "../panels/ui";
import { PreviewPane, type PreviewState } from "../preview/PreviewPane";
import type { ScreenProps } from "../App";

export type BannerSection = "template" | "style" | "text" | "position" | "returning" | "page";

export function BannerScreen({
  banner,
  onConfig,
  onMeta,
  section,
  onSection,
}: ScreenProps & { section: BannerSection | null; onSection: (s: BannerSection | null) => void }) {
  const [view, setView] = useState<PreviewState>(section === "returning" ? "returning" : "banner");
  const [pane, setPane] = useState<"edit" | "preview">("edit"); // phones show one at a time
  const form = { config: banner.config, onChange: onConfig };

  const sections: { id: BannerSection; label: string; hint: string; body: ReactNode }[] = [
    { id: "template", label: "Template", hint: "Replaces the style, position and starting choices. Your text and cookies stay.", body: <TemplatesPanel {...form} /> },
    { id: "style", label: "Banner Style", hint: "Colors and shape of the cookie banner.", body: <ThemePanel {...form} /> },
    { id: "text", label: "Banner Text", hint: "Leave a field blank to use the standard wording.", body: <TextPanel {...form} /> },
    { id: "position", label: "Position", hint: "Where the banner appears on the page.", body: <BannerPositionPanel {...form} /> },
    { id: "returning", label: "Returning Visitors", hint: "The button that lets people change their choice later.", body: <ButtonPositionPanel {...form} /> },
    { id: "page", label: "Sample Page", hint: "Make the preview look like your website.", body: <PageThemePanel value={banner.pageTheme} onChange={(pageTheme) => onMeta({ pageTheme })} /> },
  ];

  function toggle(id: BannerSection) {
    if (id === section) return onSection(null);
    onSection(id);
    if (id !== "page") setView(id === "returning" ? "returning" : "banner");
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <div className="border-b border-line bg-white p-3 lg:hidden">
        <Segmented label="Edit or preview" value={pane} onChange={setPane} options={[["edit", "Edit"], ["preview", "Preview"]]} />
      </div>
      <section
        aria-label="Edit the banner"
        className={`${pane === "edit" ? "" : "max-lg:hidden"} min-h-0 overflow-auto border-line bg-white pt-5 pb-6 max-lg:flex-1 lg:w-[380px] lg:shrink-0 lg:border-r`}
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
      <section aria-label="Live preview" className={`${pane === "preview" ? "" : "max-lg:hidden"} min-h-0 min-w-0 flex-1`}>
        <PreviewPane config={banner.config} page={banner.pageTheme} state={view} onState={setView} />
      </section>
    </div>
  );
}
