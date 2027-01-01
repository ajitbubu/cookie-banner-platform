# DESIGN.md — Consent platform design system

Extracted from the existing builder + the approved monitoring-dashboard design
(/design-html, 2026-06-15). Future `/design-*` runs calibrate against this.

## Principles
- Calm, data-dense, trustworthy. App-UI, not marketing. Subtraction default.
- One accent color; neutrals carry the layout. Thin borders over heavy shadows.
- White-label: the accent + logo are tenant-set tokens; never hardcode brand.

## Color tokens
The builder uses the **Data Safeguard PMP** design system (light theme). The subset in use is
declared once, in the `@theme` block of `src/index.css`; use those Tailwind names
(`bg-page`, `text-muted`, `bg-primary`, `border-line`…), never raw palette colors.

Banner (SDK) theme tokens are separate and per-client: `--cc-bg`, `--cc-fg`,
`--cc-accent`, `--cc-accent-fg`, `--cc-radius` (see src/presets.ts).

## Typography
- Family: **Inter** (400, 600), system sans fallback. No raw default stacks as the primary face.
- Body 14px. H1 28px/600, card titles 16px/600. Buttons are Title Case; no emoji.
- Code/snippets: `ui-monospace, Menlo, monospace` on `rail` background.

## Spacing & shape
- Spacing scale: 4 / 8 / 10 / 12 / 14 / 16 / 18 / 20 / 24 px.
- Radius: 8px (inputs), 14.4px (buttons), 16px (cards), 50% (status dots), 10px pill (badges).
- Borders: 1px `line`. Avoid drop-shadow cards; cards earn their existence.

## Component vocabulary
- **Metric tile**: bordered card, uppercase muted key + 26px/600 value.
- **Bar row**: 130px label · flex track (`#eef2f7`, 9px, radius 5) · solid `primary` fill · right-aligned % .
- **Status dot + badge**: green/amber dot; pill badge (green "up to date" / amber "OUT OF DATE").
- **Primary button**: `primary` bg, white text, radius 14.4, min-height 44.
- **Empty/first-run**: lead sentence + onboarding checklist + install snippet block + pulsing "waiting" indicator.

## Accessibility (required)
- Body contrast ≥ 4.5:1; data fills solid (no low-contrast tints).
- Interactive targets ≥ 44px; visible `:focus-visible` outlines (`primary`).
- Semantic landmarks (`header`/`nav`/`main`), ARIA on charts, `prefers-reduced-motion` honored.

## Responsive
- Desktop-first operator tool. Breakpoints: ≤900px metrics 4→2 cols + charts stack; ≤680px sidebar stacks above main.
