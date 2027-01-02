import type { CookieConsentConfig } from "@ajitbubu/cookie-banner-sdk";
import { checkContrast } from "../lib/contrast";
import { THEME_FIELDS, effectiveColor } from "../lib/checks";
import { PRESETS } from "../presets";
import { Badge, inputClass, ring } from "./ui";

// Parse a px-ish theme value to a number for the sliders. Non-px values
// ("1rem", "medium", undefined) fall back to `fallback` instead of NaN, which
// would make the range input uncontrolled (code-review #5).
export function pxValue(raw: string | undefined, fallback: number): number {
  const n = parseInt(raw ?? "", 10);
  return Number.isNaN(n) ? fallback : n;
}

export function ThemePanel({
  config,
  onChange,
}: {
  config: Partial<CookieConsentConfig>;
  onChange: (patch: Partial<CookieConsentConfig>) => void;
}) {
  const theme = config.theme ?? {};
  const current = JSON.stringify(theme);
  const setVar = (name: string, value: string) => onChange({ theme: { ...theme, [name]: value } });

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <SwatchButton
            key={p.id}
            name={p.name}
            colors={[p.theme["--cc-bg"], p.theme["--cc-accent"]]}
            on={JSON.stringify(p.theme) === current}
            // Replace the theme wholesale so presets are predictable (not merged onto stale vars).
            onClick={() => onChange({ theme: p.theme })}
          />
        ))}
      </div>
      {THEME_FIELDS.map((f) => {
        const value = effectiveColor(theme, f.var);
        const result = f.against ? checkContrast(value, effectiveColor(theme, f.against)) : null;
        return (
          <ColorField key={f.var} label={f.label} value={value} onChange={(v) => setVar(f.var, v)}>
            {result && (
              <Badge tone={result.passAA ? "ok" : "bad"}>
                {result.passAA ? "Readable" : "Hard to Read"} {result.ratio.toFixed(1)}:1
              </Badge>
            )}
          </ColorField>
        );
      })}
      <Slider label="Text size" min={12} max={20} value={pxValue(theme["--cc-font-size"], 14)} onChange={(n) => setVar("--cc-font-size", `${n}px`)} />
      <Slider label="Corner radius" min={0} max={20} value={pxValue(theme["--cc-radius"], 10)} onChange={(n) => setVar("--cc-radius", `${n}px`)} />
    </>
  );
}

export function SwatchButton({
  name,
  colors,
  on,
  onClick,
}: {
  name: string;
  colors: string[];
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex min-h-11 items-center gap-2 rounded-btn bg-white px-3 font-medium ${ring(on)}`}
    >
      <span aria-hidden className="flex overflow-hidden rounded border border-line">
        {colors.map((c, i) => (
          <span key={i} className="h-[18px] w-[11px]" style={{ background: c }} />
        ))}
      </span>
      {name}
    </button>
  );
}

export function ColorField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <span className="mb-1.5 block font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-11 shrink-0 rounded-lg border border-field bg-white p-[3px]"
        />
        <div className="w-28 shrink-0">
          <input aria-label={`${label} hex code`} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
        </div>
        {children}
      </div>
    </div>
  );
}

function Slider({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block font-medium">
      <span className="flex justify-between">
        <span>{label}</span>
        <span>{value}px</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-8 w-full accent-primary"
      />
    </label>
  );
}
