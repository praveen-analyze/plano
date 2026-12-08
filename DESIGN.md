# Plano design system

## Direction
Plano already had a distinctive indigo brand and a clean Outfit/JetBrains Mono type pairing — the problem was flatness, not color: no elevation on hover, no motion anywhere, and a stock two-column login template. This pass keeps the existing identity and adds depth + purposeful motion (GSAP) instead of a rebrand. No gradient-text headlines, no glassmorphism, no identical-card clichés.

## Color
Unchanged from the existing `--ta-*` tokens in `src/app/globals.css` (light `:root` and `:root.dark`):
- `--ta-brand` (#465fff light / #5b72ff dark) — primary actions, links, focus rings.
- `--ta-canvas` / `--ta-surface` / `--ta-surface-subtle` / `--ta-surface-hover` — background layers.
- `--ta-border` / `--ta-border-subtle` / `--ta-border-strong` — dividers and outlines.
- `--ta-ink` / `--ta-ink-secondary` / `--ta-ink-muted` — text hierarchy.
- Status colors: `--ta-todo`, `--ta-progress`, `--ta-blocked`, `--ta-done`, `--ta-warn` (+ `-wash`/`-border` variants).

## Elevation (new)
Added alongside the existing `--ta-shadow-xs`/`-sm`:
- `--ta-shadow-md` — hover-lift resting shadow for interactive cards.
- `--ta-shadow-lg` — reserved for larger overlays.
- `--ta-shadow-glow` — brand-tinted ring + glow, used on primary button hover.

## Typography
Outfit (sans) and JetBrains Mono (mono), unchanged. One addition: a reusable word-stagger reveal (`RevealText`) used sparingly — the login hero heading, the brand panel headline, and the dashboard page title — not on every heading, so it reads as a deliberate accent rather than decoration.

## Motion principles (GSAP)
- Entrances: `power3.out`, 300–450ms, small rise (8–16px) + fade, children staggered 30–50ms apart (`StaggerIn`).
- Hover: `power1.out`/CSS transition, 150–200ms, `translateY(-2px to -4px)` + shadow swap (`.ta-card-interactive`, `.ui-button-primary`).
- Pointer-follow: a few px of magnetic pull on primary CTAs only (`MagneticButton`), never on secondary actions.
- Everything checks `prefers-reduced-motion` (`src/lib/motion/prefersReducedMotion.ts`) and falls back to an instant, static state.

## Components
- `.ta-card-interactive` — opt-in hover-lift for clickable cards (kanban cards, KPI tiles, chart cards, hierarchy member cards). Static `.ta-card`/`.ta-card-md` are unchanged for non-interactive surfaces.
- `.ui-button-primary` — lift + glow on hover, slight press-scale on active.
- `.bg-dot-grid` — subtle dot pattern for dark showcase panels, used once (login) rather than as a repeated motif.
- Shared motion primitives live in `src/components/motion/`: `RevealText`, `StaggerIn`, `MagneticButton`, `CountUp`.
- The sign-in screen frames Plano as a team task workspace and previews the real task lifecycle on desktop and mobile.
