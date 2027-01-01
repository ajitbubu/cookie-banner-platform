import type { CookieConsentConfig } from "@ajitbubu/cookie-banner-sdk";
import { TEMPLATES, applyTemplate, isTemplateActive } from "../templates";
import { ring } from "./ui";

export function TemplatesPanel({
  config,
  onChange,
}: {
  config: Partial<CookieConsentConfig>;
  onChange: (patch: Partial<CookieConsentConfig>) => void;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
      {TEMPLATES.map((t) => {
        const active = isTemplateActive(config, t);
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(applyTemplate(config, t))}
            aria-pressed={active}
            className={`rounded-btn bg-white p-3.5 text-left ${ring(active)}`}
          >
            <span className="flex items-center gap-2 font-medium">
              <span aria-hidden className="flex overflow-hidden rounded border border-line">
                {["--cc-bg", "--cc-accent"].map((v) => (
                  <span key={v} className="h-[18px] w-[11px]" style={{ background: t.theme[v] ?? "#fff" }} />
                ))}
              </span>
              {t.name}
            </span>
            <span className="mt-1 block text-[13px] text-muted">{t.description}</span>
          </button>
        );
      })}
    </div>
  );
}
