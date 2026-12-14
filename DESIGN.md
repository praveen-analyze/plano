# Plano design system — Dashboard V22

Restyled to match the "@CODE.XR — Dashboard V22" reference reel frame-for-frame:
a pale mint-to-cream gradient canvas, a floating dark-green icon pill rail, dark-green
hero banners with peach pill CTAs, white glass cards, capsule/segmented bars, and
count-up numbers everywhere.

## Color

Tokens live in `src/app/globals.css` (`:root` and `:root.dark`):

- `--ta-app-bg` — the gradient canvas (mint glow top-left → peach glow bottom-right).
  Set on `body`; `.workspace-shell` is transparent so it floats over the gradient.
- `--ta-dark-panel` (#0a2e25) — rail, hero banners, dark pills.
- `--ta-mint-bright` (#8ff5c8) — rail active circle + indicator notch, "online" dots.
- `--ta-peach` (#f2a65a) — hero CTAs, warnings/high priority, ticks.
- `--ta-brand` — primary actions (dark green in light mode, mid green in dark).
- `--ta-card-bg` — translucent white (blurred glass) used by `.ta-card`/`.glass-card`.
- `--ta-accent` — mint-green for progress bars, logo crossbar, completion fills.
- Status colors: `--ta-todo` (grey-green), `--ta-progress` (teal), `--ta-blocked`
  (red), `--ta-done` (green), `--ta-warn` (peach-orange), each with `-wash`/`-border`.

## Layout

- **Rail** (`.rail`, `AppShell.tsx`): 68px dark-green pill, sticky, icon-only nav
  (Dashboard / Team Chat / Team Admin / User Profile), mint active circle with the
  protruding notch from the video, avatar + sign-out pinned to the bottom.
  Below `lg` the header shows pill nav instead (`.mobile-nav-pill`).
- **Header**: transparent/frosted over the gradient — no white top bar. Title left,
  glass pills (team, theme, notifications, profile, sign-out) right.
- **Hero banner** (`.v22-hero`): dark green rounded-24 banner on dashboard, admin,
  and the profile card — "Work's always *better* together" (serif-italic peach accent
  via `--next-font-serif`), peach pill CTA, overlapping avatar stack, count-up stats.
- **Profile**: dark banner with the avatar overlapping its bottom edge (like the
  Hannah Brooks frame), `.profile-overlap`.

## Components

- `.ta-card` / `.glass-card` / `.ta-card-md` — glass (blur + translucent surface),
  20px radius, soft green-tinted shadow. `.ta-card-interactive` lifts −4px on hover
  (the reel's `whileHover={{ y: -5 }}`).
- `.ui-button` / `.ui-button-primary` and `bg-[var(--ta-brand)].text-white` buttons —
  fully pill-shaped dark-green CTAs with lift + glow on hover.
- `.ta-input` — 12px radius; composer/search fields use `rounded-full`.
- `.capsule-bar` — tall rounded bars (Impact/Focus cards); `.tick-track`/`.tick-seg`
  — segmented statistics ticks. Recharts bars use capsule radii and V22 status colors.
- Chat: mine = dark-panel bubble (flat corner bottom-right), others = white glass
  bubble; conversation list is the pale mint wash column with rounded rows.
- Kanban lanes are frosted glass floating on the gradient; status/view filters are
  dark-pill segmented controls like the reel's Weekly/Monthly toggle.
- Motion: `CountUp` numbers, `RevealText`, `StaggerIn`, `MagneticButton` — all
  honor `prefers-reduced-motion`.

## Typography

Outfit (sans), JetBrains Mono (mono), plus Instrument Serif italic
(`--next-font-serif`, `.serif-accent`) for the accent word in hero headlines.
