import { DEFAULT_PAGE_THEME, PAGE_FONTS, PAGE_THEMES, type PageTheme } from "../pageThemes";
import { ColorField, SwatchButton } from "./ThemePanel";
import { ring } from "./ui";

export function PageThemePanel({
  value = DEFAULT_PAGE_THEME,
  onChange,
}: {
  value?: PageTheme;
  onChange: (t: PageTheme) => void;
}) {
  const set = (patch: Partial<PageTheme>) => onChange({ ...value, ...patch });
  return (
    <>
      <PageThemePicker value={value} onChange={onChange} />
      <ColorField label="Background" value={value.bg} onChange={(bg) => set({ bg })} />
      <ColorField label="Text" value={value.fg} onChange={(fg) => set({ fg })} />
      <ColorField label="Accent" value={value.accent} onChange={(accent) => set({ accent })} />
      <div role="group" aria-label="Page font" className="flex gap-2">
        {PAGE_FONTS.map(([stack, name]) => (
          <button
            key={name}
            type="button"
            aria-pressed={value.font === stack}
            onClick={() => set({ font: stack })}
            className={`min-h-11 flex-1 rounded-btn bg-white ${ring(value.font === stack)}`}
            style={{ fontFamily: stack }}
          >
            {name}
          </button>
        ))}
      </div>
      <p className="rounded-lg bg-tint p-3 text-tint-ink">
        This is for the preview only. It is saved with the banner but never changes your website.
      </p>
    </>
  );
}

export function PageThemePicker({ value, onChange }: { value: PageTheme; onChange: (t: PageTheme) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {PAGE_THEMES.map(({ name, theme }) => (
        <SwatchButton
          key={name}
          name={name}
          colors={[theme.bg, theme.accent]}
          on={JSON.stringify(theme) === JSON.stringify(value)}
          onClick={() => onChange(theme)}
        />
      ))}
    </div>
  );
}
