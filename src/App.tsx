import { useState } from "react";
import type { CookieConsentConfig } from "@ajitbubu/cookie-banner-sdk";
import { getChecks, type Check } from "./lib/checks";
import type { LawKey } from "./laws";
import { Badge, Button } from "./panels/ui";
import { AddWebsiteScreen } from "./screens/AddWebsiteScreen";
import { BannerScreen, type BannerSection } from "./screens/BannerScreen";
import { CookiesScreen, type CookieFilter } from "./screens/CookiesScreen";
import { InstallScreen } from "./screens/InstallScreen";
import { OverviewScreen } from "./screens/OverviewScreen";
import { RulesScreen } from "./screens/RulesScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { WebsitesScreen } from "./screens/WebsitesScreen";
import { loadBanners, saveBanners, isUsingMemory, parseImportedBanner, type BannerRecord } from "./store/banners";

type Screen = "websites" | "add" | "overview" | "cookies" | "rules" | "banner" | "install" | "settings";

export interface ScreenProps {
  banner: BannerRecord;
  onConfig: (patch: Partial<CookieConsentConfig>) => void;
  onMeta: (patch: Partial<BannerRecord>) => void;
}

// `more`: behind the More button on phones.
const NAV: { id: Screen; label: string; icon: string; more?: boolean }[] = [
  { id: "websites", label: "Websites", icon: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" },
  { id: "overview", label: "Overview", icon: "m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8" },
  { id: "cookies", label: "Cookies", icon: "M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5M8.5 8.5v.01M16 15.5v.01M12 12v.01M11 17v.01M7 14v.01" },
  { id: "rules", label: "Rules", more: true, icon: "m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" },
  { id: "banner", label: "Banner", icon: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 15h18" },
  { id: "install", label: "Install", more: true, icon: "m16 18 6-6-6-6M8 6l-6 6 6 6" },
  { id: "settings", label: "Settings", more: true, icon: "M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" },
];

export default function App() {
  const [banners, setBanners] = useState<BannerRecord[]>(() => loadBanners());
  const [activeId, setActiveId] = useState<string | null>(() => banners[0]?.id ?? null);
  const [screen, setScreen] = useState<Screen>("websites");
  const [section, setSection] = useState<BannerSection | null>("style");
  const [visitor, setVisitor] = useState<LawKey | null>(null); // whose banner the preview shows
  const [cookieFilter, setCookieFilter] = useState<CookieFilter>("all");
  const [more, setMore] = useState(false);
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

  function go(to: Screen) {
    setMore(false);
    setCookieFilter("all");
    setScreen(to);
  }

  function open(id: string, to: Screen = "overview") {
    setActiveId(id);
    setSection("style");
    setVisitor(null);
    go(to);
  }

  function preview(k: LawKey) {
    setVisitor(k);
    setSection("style");
    go("banner");
  }

  function addBanner(b: BannerRecord) {
    commit((prev) => [...prev, b]);
    open(b.id, "banner");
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

  function fix(id: Check["id"], site = active) {
    if (id === "address" || id === "google") return go("settings");
    if (id === "rules") return go("rules");
    if (id === "cookies" || id === "sorted") {
      go("cookies");
      if (id === "sorted" && site?.loose.length) setCookieFilter("");
      return;
    }
    setSection(id === "policy" ? "text" : "style");
    go("banner");
  }

  const shown: Screen = active ? screen : "add";
  const inSite = active && shown !== "websites" && shown !== "add";
  const todo = active ? getChecks(active).filter((c) => !c.ok) : [];
  const props = active && {
    banner: active,
    onConfig: (patch: Partial<CookieConsentConfig>) =>
      updateActive((b) => ({ ...b, config: { ...b.config, ...patch } })),
    onMeta: (patch: Partial<BannerRecord>) => updateActive((b) => ({ ...b, ...patch })),
  };

  return (
    <div className="flex h-screen flex-col-reverse md:flex-row">
      <nav aria-label="Main" className="relative z-10 flex shrink-0 justify-around gap-1 bg-rail p-1 md:w-[108px] md:flex-col md:justify-start md:overflow-y-auto md:px-2 md:py-5">
        {NAV.map((n) => (
          <NavButton
            key={n.id}
            label={n.label}
            icon={n.icon}
            on={n.id === shown || (n.id === "websites" && shown === "add")}
            disabled={!active && n.id !== "websites"}
            onClick={() => go(n.id)}
            className={n.more ? "max-md:hidden" : ""}
          />
        ))}
        <NavButton label="More" icon="M4 6h16M4 12h16M4 18h16" on={NAV.some((n) => n.more && n.id === shown)} disabled={!active} expanded={more} onClick={() => setMore(!more)} className="md:hidden" />
        {more && (
          <div className="absolute inset-x-0 bottom-full flex flex-col bg-rail p-2 md:hidden">
            {NAV.filter((n) => n.more).map((n) => (
              <button key={n.id} type="button" aria-current={n.id === shown ? "page" : undefined} onClick={() => go(n.id)} className={`min-h-12 rounded-lg px-3 text-left text-[15px] font-medium text-white ${n.id === shown ? "bg-tint-ink" : ""}`}>
                {n.label}
              </button>
            ))}
          </div>
        )}
      </nav>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-white px-4 py-2.5 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <strong className="truncate text-base font-semibold">{inSite ? active.name : "Consent Studio"}</strong>
            {inSite && <Badge tone={todo.some((c) => c.tone === "bad") ? "bad" : todo.length ? "warn" : "ok"}>{todo.length ? `${todo.length} to Do` : "Ready"}</Badge>}
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-muted">{isUsingMemory() ? "Saved this session only" : "Saved in this browser"}</span>
            {inSite && shown !== "overview" && <Button onClick={() => go("overview")}>Review and Install</Button>}
          </div>
        </header>
        {shown === "add" && (
          <main className="flex min-h-0 flex-1 flex-col overflow-auto">
            <AddWebsiteScreen onCreate={addBanner} onCancel={active ? () => go("websites") : undefined} />
          </main>
        )}
        {props && shown === "banner" && (
          <main className="flex min-h-0 flex-1 flex-col">
            <BannerScreen
              key={props.banner.id}
              {...props}
              section={section}
              onSection={setSection}
              visitor={visitor && props.banner.rules[visitor] ? visitor : (Object.keys(props.banner.rules)[0] as LawKey)}
              onVisitor={setVisitor}
            />
          </main>
        )}
        {props && shown !== "banner" && shown !== "add" && (
          <main key={shown} className="min-h-0 flex-1 overflow-auto">
            <div className="flex flex-col gap-6 px-4 pt-8 pb-12 md:px-8">
              {shown === "websites" && (
                <WebsitesScreen
                  banners={banners}
                  importError={importError}
                  onOpen={(id) => open(id)}
                  onFix={(id, check) => {
                    open(id);
                    fix(check, banners.find((b) => b.id === id));
                  }}
                  onAdd={() => go("add")}
                  onDelete={deleteBanner}
                  onImport={importBanner}
                />
              )}
              {shown === "overview" && <OverviewScreen banner={props.banner} onFix={(id) => fix(id)} onPreview={preview} onInstall={() => go("install")} />}
              {shown === "cookies" && <CookiesScreen key={cookieFilter} {...props} initialFilter={cookieFilter} />}
              {shown === "rules" && <RulesScreen {...props} onPreview={preview} />}
              {shown === "install" && <InstallScreen {...props} onOverview={() => go("overview")} />}
              {shown === "settings" && <SettingsScreen {...props} />}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}

function NavButton({
  label,
  icon,
  on,
  disabled,
  expanded,
  onClick,
  className,
}: {
  label: string;
  icon: string;
  on: boolean;
  disabled: boolean;
  expanded?: boolean;
  onClick: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      aria-current={on && expanded === undefined ? "page" : undefined}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-white focus-visible:outline-white disabled:opacity-40 md:min-h-16 md:flex-none md:text-[13px] ${
        on ? "bg-tint-ink" : "enabled:hover:bg-white/10"
      } ${className}`}
    >
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={icon} />
      </svg>
      {label}
    </button>
  );
}
