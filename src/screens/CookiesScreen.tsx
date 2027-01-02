import { useState } from "react";
import type { CookieDef } from "@ajitbubu/cookie-banner-sdk";
import type { ScreenProps } from "../App";
import { CATEGORIES, getServices, setService, type Service, type Slot } from "../lib/services";
import { Button, Card, PageTitle, Select, TextField, inputClass } from "../panels/ui";

export type CookieFilter = Slot | "all";

const SLOTS: [Slot, string][] = [["", "Choose a Category"], ...CATEGORIES];
const COLS: { key: "name" | "duration" | "domain"; label: string; example: string }[] = [
  { key: "name", label: "Cookie name", example: "_ga" },
  { key: "duration", label: "Expires after", example: "13 months" },
  { key: "domain", label: "Domain", example: "example.com" },
];
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

export function CookiesScreen({ banner, onMeta, initialFilter }: ScreenProps & { initialFilter: CookieFilter }) {
  const [filter, setFilter] = useState<CookieFilter>(initialFilter);
  const [openId, setOpenId] = useState("");
  const [adding, setAdding] = useState(false);
  const services = getServices(banner);
  const shown = services.filter((s) => filter === "all" || s.slot === filter);
  const count = services.reduce((n, s) => n + s.cookies.length, 0);

  const save = (s: Pick<Service, "slot" | "name">, cookies: CookieDef[], to?: Slot) => onMeta(setService(banner, s, cookies, to));

  function move(s: Service, to: Slot) {
    save(s, s.cookies, to);
    setOpenId("");
    if (filter === "" && shown.length === 1) setFilter("all");
  }
  function rename(s: Service, name: string) {
    const provider = name.trim();
    if (!provider || provider === s.name) return;
    save(s, s.cookies.map((c) => ({ ...c, provider })));
    setOpenId(`${s.slot}|${provider}`);
  }

  return (
    <>
      <PageTitle
        title="Cookies and services"
        sub={count ? `${plural(count, "cookie")} from ${plural(new Set(services.map((s) => s.name)).size, "provider")}. Visitors see this list under Preferences.` : "List the services your website uses and the cookies they set."}
        action={<Button onClick={() => setAdding(true)}>Add Service</Button>}
      />
      <p className="rounded-card border border-line bg-white p-5">
        <strong className="block font-semibold">What waits for consent</strong>
        <span className="text-muted">
          {banner.config.gtm?.consentMode === false ? "Google Consent Mode is off in Settings, so Google tags do not wait." : "Google tags wait through Google Consent Mode."} This list does not stop other services, such as Meta or Clarity, from loading. Set those to wait in Google Tag Manager.
        </span>
      </p>
      {adding && (
        <AddService
          slot={filter === "all" ? "" : filter}
          onCancel={() => setAdding(false)}
          onAdd={(name, cookie, slot) => {
            const same = services.find((s) => s.slot === slot && s.name === name);
            save({ slot, name }, [...(same?.cookies ?? []), cookie]);
            setAdding(false);
            setFilter("all");
          }}
        />
      )}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <nav aria-label="Categories" className="flex gap-1 max-lg:overflow-x-auto max-lg:p-0.5 lg:w-[280px] lg:shrink-0 lg:flex-col">
          {([["all", "All Services"], ["", "Needs a Category"], ...CATEGORIES] as [CookieFilter, string][]).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
              className={`flex min-h-11 shrink-0 items-center justify-between gap-3 rounded-lg px-3 font-medium ${filter === k ? "bg-tint text-tint-ink" : "hover:bg-white"}`}
            >
              <span>{label}</span>
              <span>{services.filter((s) => k === "all" || s.slot === k).length}</span>
            </button>
          ))}
        </nav>
        <section aria-label="Services" className="min-w-0 flex-1 overflow-hidden rounded-card border border-line bg-white">
          {shown.length === 0 && (
            <p className="p-5 text-muted">
              {!services.length ? "No services yet. Add the first one." : filter === "" ? "Every service has a category. Nothing to sort." : "No services here. Add one, or move one in from another category."}
            </p>
          )}
          {shown.map((s) => {
            const open = openId === s.id;
            const names = s.cookies.slice(0, 2).map((c) => c.name || "unnamed").join(", ");
            return (
              <div key={s.id} className="border-t border-line px-5 py-3 first:border-t-0">
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? "" : s.id)} className="flex min-h-11 min-w-0 flex-1 basis-52 items-center gap-3 text-left">
                    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${open ? "rotate-90" : ""}`}>
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                    <span className="min-w-0">
                      <strong className="block font-semibold break-words">{s.name}</strong>
                      <span className="break-words text-muted">{plural(s.cookies.length, "cookie")}: {names}{s.cookies.length > 2 && " and more"}</span>
                    </span>
                  </button>
                  <div className="w-full sm:w-52">
                    <Select<Slot> label={`Category for ${s.name}`} value={s.slot} onChange={(to) => to && to !== s.slot && move(s, to)} options={SLOTS} className={s.slot ? "" : "!border-2 !border-warn-ink"} />
                  </div>
                </div>
                {open && (
                  <div className="flex flex-col gap-3 pt-3 md:pl-7">
                    <label className="max-w-sm text-[13px] text-muted">
                      Service name
                      <input key={s.id} defaultValue={s.name} onBlur={(e) => rename(s, e.target.value)} className={`${inputClass} mt-1 text-ink`} />
                    </label>
                    {s.cookies.map((c, i) => (
                      <div key={i} role="group" aria-label={`Cookie ${i + 1}`} className="flex flex-wrap items-end gap-2">
                        {COLS.map((col) => (
                          <label key={col.key} className="min-w-36 flex-1 text-[13px] text-muted">
                            {col.label}
                            <input
                              value={c[col.key] ?? ""}
                              placeholder={col.example}
                              onChange={(e) => save(s, s.cookies.map((x, j) => (j === i ? { ...x, [col.key]: e.target.value } : x)))}
                              className={`${inputClass} mt-1 text-ink`}
                            />
                          </label>
                        ))}
                        <Button variant="danger" aria-label={`Remove ${c.name || "cookie"}`} onClick={() => save(s, s.cookies.filter((_, j) => j !== i))}>Remove</Button>
                      </div>
                    ))}
                    <div><Button variant="outline" onClick={() => save(s, [...s.cookies, { name: "", provider: s.name }])}>Add Cookie</Button></div>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}

function AddService({ slot: first, onAdd, onCancel }: { slot: Slot; onAdd: (name: string, cookie: CookieDef, slot: Slot) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [cookie, setCookie] = useState("");
  const [duration, setDuration] = useState("");
  const [slot, setSlot] = useState<Slot>(first);
  const [error, setError] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const provider = name.trim();
        if (!provider || !cookie.trim()) return setError(true);
        onAdd(provider, { name: cookie.trim(), provider, duration: duration.trim() || undefined }, slot);
      }}
    >
      <Card title="Add a service">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <TextField label="Service name" value={name} onChange={setName} placeholder="Google Analytics" />
          <TextField label="Cookie name" value={cookie} onChange={setCookie} placeholder="_ga" />
          <TextField label="Expires after (optional)" value={duration} onChange={setDuration} placeholder="13 months" />
          <div>
            <span className="mb-1.5 block font-medium">Category</span>
            <Select<Slot> label="Category" value={slot} onChange={setSlot} options={[["", "Decide Later"], ...CATEGORIES]} />
          </div>
        </div>
        {error && <p role="alert" className="text-bad-ink">Enter a service name and a cookie name.</p>}
        <div className="flex gap-2">
          <Button type="submit">Add</Button>
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
        </div>
      </Card>
    </form>
  );
}
