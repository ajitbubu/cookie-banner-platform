import type { CookieConsentConfig, CategoryConfig, CookieDef, CategoryKey } from "@ajitbubu/cookie-banner-sdk";
import { Badge, Button, Card, TextField, ToggleRow, inputClass } from "./ui";

const ORDER: { key: CategoryKey; name: string }[] = [
  { key: "necessary", name: "Strictly Necessary" },
  { key: "analytics", name: "Performance / Analytics" },
  { key: "functional", name: "Functional" },
  { key: "marketing", name: "Marketing" },
];

const COLS: { key: keyof CookieDef; label: string; example: string }[] = [
  { key: "name", label: "Cookie name", example: "_ga" },
  { key: "provider", label: "Provider", example: "Google Analytics" },
  { key: "domain", label: "Domain", example: "example.com" },
  { key: "duration", label: "Expires after", example: "13 months" },
];

export function CategoriesPanel({
  config,
  onChange,
}: {
  config: Partial<CookieConsentConfig>;
  onChange: (patch: Partial<CookieConsentConfig>) => void;
}) {
  const cats = (config.categories ?? {}) as Record<CategoryKey, CategoryConfig>;

  function patchCat(key: CategoryKey, patch: Partial<CategoryConfig>) {
    const base = cats[key] ?? { cookies: [] };
    onChange({ categories: { ...cats, [key]: { ...base, ...patch } } as Record<CategoryKey, CategoryConfig> });
  }

  function setCookie(key: CategoryKey, i: number, field: keyof CookieDef, value: string) {
    const cookies = [...(cats[key]?.cookies ?? [])];
    cookies[i] = { ...cookies[i], [field]: value };
    patchCat(key, { cookies });
  }
  function addCookie(key: CategoryKey) {
    patchCat(key, { cookies: [...(cats[key]?.cookies ?? []), { name: "" }] });
  }
  function removeCookie(key: CategoryKey, i: number) {
    patchCat(key, { cookies: (cats[key]?.cookies ?? []).filter((_, j) => j !== i) });
  }

  return (
    <>
      {ORDER.map(({ key, name }) => {
        const cat = cats[key] ?? { cookies: [] };
        const cookies = cat.cookies ?? [];
        return (
          <Card key={key}>
            {key === "necessary" ? (
              <div className="flex min-h-11 items-center justify-between gap-3">
                <h2 className="text-base font-semibold">{name}</h2>
                <Badge tone="ok">Always On</Badge>
              </div>
            ) : (
              <div>
                <h2 className="text-base font-semibold">{name}</h2>
                <ToggleRow
                  label="On before the visitor chooses"
                  hint="Keep this off where the law asks for consent first."
                  checked={cat.enabled ?? false}
                  onChange={(enabled) => patchCat(key, { enabled })}
                />
              </div>
            )}
            <TextField
              label="What it is for"
              value={cat.description ?? ""}
              placeholder="Leave blank to use the standard wording"
              onChange={(v) => patchCat(key, { description: v || undefined })}
            />
            {cookies.map((ck, i) => (
              <div key={i} role="group" aria-label={`Cookie ${i + 1}`} className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
                {COLS.map((c) => (
                  <label key={c.key} className="min-w-36 flex-1 text-[13px] text-muted">
                    {c.label}
                    <input
                      value={ck[c.key] ?? ""}
                      placeholder={c.example}
                      onChange={(e) => setCookie(key, i, c.key, e.target.value)}
                      className={`${inputClass} mt-1 text-ink`}
                    />
                  </label>
                ))}
                <Button variant="danger" aria-label={`Remove ${ck.name || "cookie"}`} onClick={() => removeCookie(key, i)}>
                  Remove
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={() => addCookie(key)}>Add Cookie</Button>
              {cookies.length === 0 && <span className="text-muted">No cookies listed yet.</span>}
            </div>
          </Card>
        );
      })}
    </>
  );
}
