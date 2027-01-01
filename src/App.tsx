import { useState } from "react";
import type { CookieConsentConfig } from "@ajitbubu/cookie-banner-sdk";
import { getChecks, type Check } from "./lib/checks";
import { CategoriesPanel } from "./panels/CategoriesPanel";
import { Badge, Button, PageTitle } from "./panels/ui";
import { AddWebsiteScreen } from "./screens/AddWebsiteScreen";
import { BannerScreen, type BannerSection } from "./screens/BannerScreen";
import { InstallScreen } from "./screens/InstallScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { WebsitesScreen } from "./screens/WebsitesScreen";
import { loadBanners, saveBanners, isUsingMemory, parseImportedBanner, type BannerRecord } from "./store/banners";

type Screen = "websites" | "add" | "banner" | "cookies" | "install" | "settings";

export interface ScreenProps {
  banner: BannerRecord;
  onConfig: (patch: Partial<CookieConsentConfig>) => void;
  onMeta: (patch: Partial<BannerRecord>) => void;
}

const NAV: { id: Screen; label: string; icon: string }[] = [
  { id: "websites", label: "Websites", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" },
  { id: "banner", label: "Banner", icon: "M4 5h16v14H4zM4 14h16" },
  { id: "cookies", label: "Cookies", icon: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" },
  { id: "install", label: "Install", icon: "M12 4v11M7 10l5 5 5-5M5 20h14" },
  { id: "settings", label: "Settings", icon: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" },
];

export default function App() {
  const [banners, setBanners] = useState<BannerRecord[]>(() => loadBanners());
  const [activeId, setActiveId] = useState<string | null>(() => banners[0]?.id ?? null);
  const [screen, setScreen] = useState<Screen>("websites");
  const [section, setSection] = useState<BannerSection | null>("style");
  const [importError, setImportError] = useState<string | null>(null);

  const active = banners.find((b) => b.id === activeId) ?? null;

  // Autosave model: every change writes through to localStorage. Functional
  // updates avoid stale-closure clobbering (e.g. async import landing after an
  // edit). There is no separate "dirty"/Save step — local builder, nothing to lose.
  function commit(updater: (prev: BannerRecord[]) => BannerRecord[]) {
    setBanners((prev) => {
      const next = updater(prev);
      saveBanners(next);
      return next;
    });
  }

  function updateActive(change: (b: BannerRecord) => BannerRecord) {
    commit((prev) =>
      prev.map((b) => (b.id === activeId ? { ...change(b), updatedAt: new Date().toISOString() } : b)),
    );
  }

  function open(id: string) {
    setActiveId(id);
    setSection("style");
    setScreen("banner");
  }

  function addBanner(b: BannerRecord) {
    commit((prev) => [...prev, b]);
    open(b.id);
  }

  function deleteBanner(id: string) {
    commit((prev) => prev.filter((b) => b.id !== id));
    setActiveId((cur) => (cur === id ? (banners.find((b) => b.id !== id)?.id ?? null) : cur));
  }

  function importBanner(file: File) {
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const rec = parseImportedBanner(String(reader.result));
      if (rec) addBanner(rec);
      else setImportError("This is not a banner file. Choose a JSON file that contains a config.");
    };
    reader.onerror = () => setImportError("Could not read the file.");
    reader.readAsText(file);
  }

  function fix(id: Check["id"]) {
    if (id === "address") return setScreen("settings");
    if (id === "cookies") return setScreen("cookies");
    setSection(id === "policy" ? "text" : "style");
    setScreen("banner");
  }

  const shown: Screen = active ? screen : "add";
  const inSite = active && shown !== "websites" && shown !== "add";
  const todo = active ? getChecks(active).filter((c) => !c.ok).length : 0;
  const props = active && {
    banner: active,
    onConfig: (patch: Partial<CookieConsentConfig>) =>
      updateActive((b) => ({ ...b, config: { ...b.config, ...patch } })),
    onMeta: (patch: Partial<BannerRecord>) => updateActive((b) => ({ ...b, ...patch })),
  };

  return (
    <div className="flex h-screen flex-col-reverse md:flex-row">
      {active && (
        <nav aria-label="Main" className="flex shrink-0 justify-around gap-1 bg-rail p-1 md:w-[108px] md:flex-col md:justify-start md:px-2 md:py-5">
          {NAV.map((n) => {
            const on = n.id === shown || (n.id === "websites" && shown === "add");
            return (
              <button
                key={n.id}
                type="button"
                aria-current={on ? "page" : undefined}
                onClick={() => setScreen(n.id)}
                className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-white focus-visible:outline-white md:min-h-16 md:flex-none md:text-[13px] ${
                  on ? "bg-tint-ink" : "hover:bg-white/10"
                }`}
              >
                <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={n.icon} />
                </svg>
                {n.label}
              </button>
            );
          })}
        </nav>
      )}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-white px-4 py-2.5 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <strong className="truncate text-base font-semibold">{inSite ? active.name : "Consent Studio"}</strong>
            {inSite && <Badge tone={todo ? "warn" : "ok"}>{todo ? `${todo} to Do` : "Ready"}</Badge>}
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-muted">{isUsingMemory() ? "Saved this session only" : "Saved in this browser"}</span>
            {inSite && shown !== "install" && <Button onClick={() => setScreen("install")}>Install</Button>}
          </div>
        </header>
        {props && shown === "banner" ? (
          <main className="flex min-h-0 flex-1 flex-col">
            <BannerScreen key={active.id} {...props} section={section} onSection={setSection} />
          </main>
        ) : (
          <main key={shown} className="min-h-0 flex-1 overflow-auto">
            <div className={`flex max-w-[1100px] flex-col gap-6 px-4 pt-8 pb-12 md:px-8 ${shown === "add" ? "mx-auto" : ""}`}>
              {shown === "add" && <AddWebsiteScreen onCreate={addBanner} onCancel={active ? () => setScreen("websites") : undefined} />}
              {shown === "websites" && (
                <WebsitesScreen
                  banners={banners}
                  importError={importError}
                  onOpen={open}
                  onAdd={() => setScreen("add")}
                  onDelete={deleteBanner}
                  onImport={importBanner}
                />
              )}
              {props && shown === "cookies" && (
                <>
                  <PageTitle title="Cookies" sub="List the cookies your website sets. Visitors see them in the preferences window." />
                  <CategoriesPanel config={props.banner.config} onChange={props.onConfig} />
                </>
              )}
              {props && shown === "install" && <InstallScreen {...props} onFix={fix} />}
              {props && shown === "settings" && <SettingsScreen {...props} />}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
