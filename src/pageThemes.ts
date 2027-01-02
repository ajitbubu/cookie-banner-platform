// Look of the sample page behind the banner. Preview only: never exported.
export interface PageTheme {
  bg: string;
  fg: string;
  accent: string;
  font: string;
}

export const PAGE_FONTS: [string, string][] = [
  ["system-ui, sans-serif", "Sans"],
  ["Georgia, serif", "Serif"],
  ["ui-monospace, Menlo, monospace", "Mono"],
];
const [SANS, SERIF] = [PAGE_FONTS[0][0], PAGE_FONTS[1][0]];

export const PAGE_THEMES: { name: string; theme: PageTheme }[] = [
  { name: "Clean", theme: { bg: "#ffffff", fg: "#111827", accent: "#2563eb", font: SANS } },
  { name: "Fresh", theme: { bg: "#f1f8f4", fg: "#12261c", accent: "#15803d", font: SANS } },
  { name: "Night", theme: { bg: "#0f172a", fg: "#e5e7eb", accent: "#38bdf8", font: SANS } },
  { name: "Editorial", theme: { bg: "#ffffff", fg: "#1a1a1a", accent: "#b4321a", font: SERIF } },
];

export const DEFAULT_PAGE_THEME = PAGE_THEMES[0].theme;
