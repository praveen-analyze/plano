---
name: "Plano"
description: "Project management tool — light-and-dark TailAdmin-inspired operations workspace with 12-column workload analytics, Kanban/List task queues, and collapsible team hierarchy administration."
colors:
  ta-brand: "#465fff"
  ta-brand-hover: "#3641f5"
  ta-brand-wash: "#ecf3ff"
  ta-brand-border: "#c2d6ff"
  ta-dark-panel: "#1c2434"
  ta-canvas: "#f9fafb"
  ta-surface: "#ffffff"
  ta-surface-subtle: "#f2f4f7"
  ta-surface-hover: "#f5f7fa"
  ta-input-bg: "#f9fafb"
  ta-border: "#e4e7ec"
  ta-border-strong: "#d0d5dd"
  ta-ink: "#101828"
  ta-ink-secondary: "#344054"
  ta-ink-muted: "#667085"
  ta-todo: "#667085"
  ta-todo-wash: "#f2f4f7"
  ta-progress: "#465fff"
  ta-progress-wash: "#ecf3ff"
  ta-blocked: "#d92d20"
  ta-blocked-wash: "#fef3f2"
  ta-blocked-border: "#fecdca"
  ta-done: "#039855"
  ta-done-wash: "#ecfdf3"
  ta-done-border: "#abefc6"
  ta-warn: "#dc6803"
  ta-warn-wash: "#fffaeb"
  ta-warn-border: "#fedf89"
  ta-chart-grid: "#f2f4f7"
  ta-chart-track: "#e4e7ec"
  ta-node-owner-bg: "#f7f9ff"
  ta-node-tl-bg: "#eef4ff"
  dark-ta-canvas: "#101828"
  dark-ta-surface: "#171f2e"
  dark-ta-surface-subtle: "#1e293b"
  dark-ta-surface-hover: "#1f2b3e"
  dark-ta-input-bg: "#111827"
  dark-ta-border: "#263244"
  dark-ta-border-strong: "#334155"
  dark-ta-ink: "#f8fafc"
  dark-ta-ink-secondary: "#cbd5e1"
  dark-ta-ink-muted: "#94a3b8"
  dark-ta-brand: "#5b72ff"
  dark-ta-brand-hover: "#465fff"
  dark-ta-brand-wash: "rgba(70, 95, 255, 0.16)"
  dark-ta-brand-border: "rgba(91, 114, 255, 0.35)"
  dark-ta-dark-panel: "#0b1120"
  dark-ta-todo: "#94a3b8"
  dark-ta-todo-wash: "rgba(148, 163, 184, 0.14)"
  dark-ta-progress: "#7589ff"
  dark-ta-progress-wash: "rgba(70, 95, 255, 0.18)"
  dark-ta-blocked: "#f97066"
  dark-ta-blocked-wash: "rgba(240, 68, 56, 0.16)"
  dark-ta-blocked-border: "rgba(240, 68, 56, 0.36)"
  dark-ta-done: "#32d583"
  dark-ta-done-wash: "rgba(18, 183, 106, 0.16)"
  dark-ta-done-border: "rgba(18, 183, 106, 0.36)"
  dark-ta-warn: "#fdb022"
  dark-ta-warn-wash: "rgba(247, 144, 9, 0.16)"
  dark-ta-warn-border: "rgba(247, 144, 9, 0.36)"
  dark-ta-chart-grid: "#243042"
  dark-ta-chart-track: "#263244"
  dark-ta-node-owner-bg: "#1b2538"
  dark-ta-node-tl-bg: "rgba(70, 95, 255, 0.12)"
  chart-done: "#12b76a"
  chart-blocked: "#f04438"
  chart-warn: "#f79009"
  chart-low: "#98a2b3"
typography:
  display:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0em"
  body:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: "0em"
  label:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
    letterSpacing: "0em"
  micro-label:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.27
    letterSpacing: "0em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
    letterSpacing: "0em"
    fontFeature: "tnum"
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  select-sm: "10px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  3xl: "28px"
  4xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.ta-brand}"
    textColor: "{colors.ta-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.ta-brand-hover}"
    textColor: "{colors.ta-surface}"
  button-secondary:
    backgroundColor: "{colors.ta-surface}"
    textColor: "{colors.ta-ink-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.ta-surface-subtle}"
    textColor: "{colors.ta-ink}"
  button-danger:
    backgroundColor: "{colors.ta-blocked}"
    textColor: "{colors.ta-surface}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "4px 10px"
  input-field:
    backgroundColor: "{colors.ta-input-bg}"
    textColor: "{colors.ta-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    height: "40px"
    padding: "0 14px"
  select-field:
    backgroundColor: "{colors.ta-input-bg}"
    textColor: "{colors.ta-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    height: "40px"
    padding: "0 36px 0 14px"
  select-field-sm:
    backgroundColor: "{colors.ta-input-bg}"
    textColor: "{colors.ta-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.select-sm}"
    height: "34px"
    padding: "0 30px 0 11px"
  chip-status-filter:
    backgroundColor: "{colors.ta-canvas}"
    textColor: "{colors.ta-ink-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "6px 12px"
  chip-status-filter-active:
    backgroundColor: "{colors.ta-brand-wash}"
    textColor: "{colors.ta-brand}"
  card-ta:
    backgroundColor: "{colors.ta-surface}"
    textColor: "{colors.ta-ink}"
    rounded: "{rounded.xl}"
    padding: "20px"
  card-ta-md:
    backgroundColor: "{colors.ta-surface}"
    textColor: "{colors.ta-ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  nav-sidebar:
    backgroundColor: "{colors.ta-surface}"
    textColor: "{colors.ta-ink-secondary}"
    width: "260px"
    padding: "20px"
---

# Design System: Plano

## Overview

**Creative North Star: "The Precision Adaptive Ledger"**

Plano is a project management tool built for internal teams across four governed roles (Worker, Team Lead, Owner / Manager, and Admin). Drawing from TailAdmin's structured workspace architecture and supporting both light and `:root.dark` themes via CSS custom properties, Plano pairs a `260px` `ta-surface` sidebar and sticky top bar with a `ta-canvas` operational ground, generously rounded `16px` cards framed by `1px` `ta-border` hairline strokes and subtle `--ta-shadow-xs` elevation, and focused Brand Indigo (`#465fff` light / `#5b72ff` dark) highlights reserved for primary CTAs, active navigation, and interactive progress.

Every structural choice prioritizes clear hierarchy, fast workload scanning, and immediate role clarity across desktop and mobile viewports. `Outfit` provides clean geometric legibility across display headings, KPI metrics, and dense tables, while `JetBrains Mono` locks Employee IDs, effort budgets, and due timestamps into fixed-width `tabular-nums` columns. Team Leads and Owner/Managers land on four clickable status KPI cards, a 12-column asymmetric analytics grid (stacked teammate workload, status donut, horizontal priority bars, semi-circular `Team Completion` radial gauge, and `Who Completed What` leaderboard), and a four-column Kanban board; Workers land directly on a grouped List queue and can switch between Kanban and List views at any time. On `/admin`, the `ReportingHierarchy` stays tucked inside a collapsible summary card by default so permission toggles, member creation, and the team roster remain immediately accessible.

**Key Characteristics:**
- **Dual-mode adaptive shell:** Light mode pairs `#ffffff` (`ta-surface`) rails and cards over `#f9fafb` (`ta-canvas`), while `:root.dark` (toggled by `ThemeToggle` and persisted under `"plano-theme"`) shifts seamlessly to `#171f2e` surfaces over `#101828` canvas; `/login` pairs a `ta-surface` sign-in column with a deep `ta-dark-panel` (`#1c2434` light / `#0b1120` dark) brand showcase.
- **Unified `.ta-input` / `.ta-select` / `.ta-select-sm` control grammar:** All form inputs and custom-chevron selects share `12px`-radius (`10px` on `.ta-select-sm`) `ta-input-bg` wells with `ta-border-strong` strokes, rising to `ta-surface` with a `3px` indigo focus halo.
- **Hairline-framed radius cards:** Primary panels (`.ta-card`, `16px` radius) and Kanban cards (`.ta-card-md`, `12px` radius) combine `1px` `ta-border` strokes with calibrated ambient `--ta-shadow-xs` shadows (`0 1px 2px rgba(16, 24, 40, 0.04)` light; `0 1px 2px rgba(0, 0, 0, 0.28)` dark).
- **Dual-encoded status & pill taxonomy:** Task states pair distinct geometric SVG glyphs (`StatusGlyph`) with text labels and calibrated semantic hues, while counts, priorities, specialties, and permissions use crisp `9999px` pill badges (`rounded-full`).
- **Tabular monospace telemetry & collapsible hierarchy:** Employee IDs, effort tags (`15m`, `2h`), completion counts, KPI effort totals, and overdue-aware due dates align with `JetBrains Mono` and `tabular-nums`, while `ReportingHierarchy` toggles between a compact summary bar and the full multi-tier org chart.

## Colors

The palette runs on semantic CSS custom properties defined in `:root` (light mode) and overridden in `:root.dark` (dark mode), splitting adaptive UI surface/status tokens (`--ta-*`) from Recharts data-visualization fills (`chart-*`).

### Primary
- **Brand Indigo (`ta-brand`, `ta-brand-hover`, `ta-brand-wash`, `ta-brand-border` — `#465fff` light / `#5b72ff` dark):** Drives primary actions (`New Task`, `Create Task`, `Create First Task`, `New User`, `Add Team Member`, `Save`, `Sign In`, `Back to tasks`, `View Reporting Hierarchy`), active sidebar and mobile navigation pills, active status filter chips, active estimate preset buttons, `ToggleSwitch` active tracks, `In progress` status markers, `Medium` priority pills, `Who Completed What` progress bars, `Team Completion` radial arc, Team Lead hierarchy badges, `Admin` / `Yes` badges, `:focus-visible` outlines, input focus rings, `caret-color`, `accent-color`, and inline `Edit` links.
- **Brand Slate Dark (`ta-dark-panel` — `#1c2434` light / `#0b1120` dark):** Anchors the right-hand `/login` showcase panel, overlaid with a `7%`-opacity `44px` `#98a2b3` SVG grid.

### Secondary
- **Slate Neutral Status (`ta-todo`, `ta-todo-wash` — `#667085` light / `#94a3b8` dark):** Marks `To do` tasks in `StatusGlyph`, KPI percentage pills, and stacked/donut charts, and styles `Low` priority badges (`chart-low` `#98a2b3` on horizontal priority bars).
- **Signal Crimson (`ta-blocked`, `ta-blocked-wash`, `ta-blocked-border`, `chart-blocked` — `#d92d20` light / `#f97066` dark):** Reserved strictly for `Blocked` task indicators, `Urgent` priority tags, overdue open due dates, inline `role="alert"` error banners, and destructive `Delete` / `Confirm` roster actions (with `#f04438` in Recharts `Blocked` and `Urgent` series).
- **Emerald Success (`ta-done`, `ta-done-wash`, `ta-done-border`, `chart-done` — `#039855` light / `#32d583` dark):** Signals completed tasks (`Done` glyph, `done-check` feedback, `Team Completion` badge and completed count, `Done` KPI percentage pill) and Admin `"Team member added."` status banners (with `#12b76a` in Recharts `Done` series).
- **Amber Warning (`ta-warn`, `ta-warn-wash`, `ta-warn-border`, `chart-warn` — `#dc6803` light / `#fdb022` dark):** Highlights `High` priority badges, amber `Avatar` tones, and `High` priority Recharts bars (`#f79009`).

### Neutral
- **Canvas Ground (`ta-canvas` — `#f9fafb` light / `#101828` dark):** Workspace ground behind `.ta-card` panels, sidebar user card fill, table header background, unselected status filter chip fill, and inline row edit background.
- **Primary Surface (`ta-surface` — `#ffffff` light / `#171f2e` dark):** `.ta-card` and `.ta-card-md` card bodies, desktop sidebar rail, sticky top header, `/login` sign-in column, `ThemeToggle` pill, active segmented view button, Recharts tooltip popovers, and focused `.ta-input` / `.ta-select` controls.
- **Subtle Surface & Chart Chrome (`ta-surface-subtle`, `ta-surface-hover`, `ta-chart-grid`, `ta-chart-track`):** Subtle cool fills (`#f2f4f7` light / `#1e293b` dark) for KPI icon wells (`44px × 44px`), Kanban column wells (`80%` opacity), segmented view switcher track, `Team Completion` 3-column footer band, progress bar tracks, disabled inputs, count/specialty/self-assigned pills, and `Hide Hierarchy` open-state button; `#f5f7fa` / `#1f2b3e` for table row hover; `--ta-chart-grid` (`#f2f4f7` / `#243042`) and `--ta-chart-track` (`#e4e7ec` / `#263244`) for Recharts grids and the radial gauge remainder.
- **Input & Node Surfaces (`ta-input-bg`, `ta-node-owner-bg`, `ta-node-tl-bg`):** Resting control well fill (`#f9fafb` light / `#111827` dark) for `.ta-input` and `.ta-select`, plus hierarchy node washes (`#f7f9ff` / `#1b2538` for Owner/Manager and `#eef4ff` / `rgba(70, 95, 255, 0.12)` for Team Lead).
- **Border & Ink Scales (`ta-border`, `ta-border-strong`, `ta-ink`, `ta-ink-secondary`, `ta-ink-muted`):** `#e4e7ec` / `#263244` hairline card/shell strokes and `#d0d5dd` / `#334155` control strokes paired with three calibrated ink steps (`#101828` / `#f8fafc` primary, `#344054` / `#cbd5e1` secondary, `#667085` / `#94a3b8` muted).

### Named Rules
**The Brand Focus Rule.** Reserve `ta-brand` (`#465fff` light / `#5b72ff` dark) for primary calls to action, active navigation states, interactive progress indicators, and `In progress` status; keep surrounding chrome neutral `ta-surface` and `ta-canvas` so indigo signals actionability immediately.
**The Signal Scarcity Rule.** Use `ta-blocked` (`#d92d20` / `#f97066` / `#f04438`) and `ta-warn` (`#dc6803` / `#fdb022` / `#f79009`) exclusively for blocked tasks, overdue due dates, `Urgent`/`High` priority badges, validation alerts, and destructive delete confirmations.
**The Dual-Mode Token Parity Rule.** Never hardcode light-mode white or slate hexes onto surfaces, inputs, or cards; bind every surface, border, and text role to `--ta-*` CSS variables so `:root` and `:root.dark` stay symmetric.

## Typography

**Display & Body Font:** `Outfit` (weights `400`, `500`, `600`, `700`, loaded via `next/font/google` with `ui-sans-serif, system-ui, sans-serif` fallback, mapped to `--font-sans`)
**Label / Mono Font:** `JetBrains Mono` (weights `400`, `500`, `600`, loaded via `next/font/google` with `ui-monospace, monospace` fallback, mapped to `--font-mono`)

**Character:** `Outfit` pairs clean geometric proportions with friendly legibility across both `30px` auth headlines and compact `12px` table headers, while `JetBrains Mono` keeps Employee IDs, estimated minutes/hours, and due timestamps strictly column-aligned.

### Hierarchy
- **Display** (`600` semibold, `1.875rem` / `30px`, line-height `1.2`, letter-spacing `-0.02em`, `Outfit`): `/login` `Sign In to Plano` heading (`text-2xl sm:text-3xl`), `/login` dark-panel headline (`Plano Project Management Tool`), plus `700` bold `24px`/`30px` KPI card metric counts and `30px` radial completion gauge percentage.
- **Headline** (`600` semibold, `1.25rem` / `20px`, line-height `1.35`, letter-spacing `-0.01em`, `Outfit`): Sticky top-bar `<h1>` titles (`Plano · Project Board`, `Plano · Team Admin`, `Plano · Admin`, `text-lg sm:text-xl`) and `700` bold `18px` `Plano` sidebar/auth brand wordmark.
- **Title** (`600` semibold, `1rem` / `16px`, line-height `1.4`, `Outfit`): Card and section titles (`Analytics Filters`, `Workload by Teammate`, `Tasks by Status`, `Tasks by Priority`, `Team Completion`, `Who Completed What`, `Task Queue`, `Create a New Task`, `Reporting Hierarchy`, `Team Members`, `Add a Team Member`, `Current Team`).
- **Body** (`400` regular / `500` medium / `600` semibold, `0.875rem` / `14px` desktop, `1rem` / `16px` mobile inputs, line-height `1.43`, `Outfit`): Table cell values, Kanban task titles, sidebar nav items, `MemberNode` names, primary button labels (`sm:text-sm`), and desktop `.ta-input` / `.ta-select` form controls.
- **Label** (`500` medium / `600` semibold, `0.75rem` / `12px`, line-height `1.33`, `Outfit`): Form field labels, table column `<th>` headers, chart subtitles, filter chips, segmented view buttons, status group count badges, `.ta-select-sm` compact status selectors, List-view priority pills, `Sign out` button, and inline `Edit` / `Delete` actions.
- **Micro-label** (`500` medium, `0.6875rem` / `11px`, line-height `1.27`, `Outfit`): Kanban priority pills, `Self` badge, assignee `job_title` subtitles, `ReportingHierarchy` role/Admin pills, `TeamSettingsPanel` permission badge, status donut `"Tasks"` caption, and `xs`/`sm` `Avatar` initials.
- **Mono** (`400`–`600` weight, `0.6875rem`–`0.875rem` / `11px`–`14px`, `font-variant-numeric: tabular-nums`, `JetBrains Mono`): Employee IDs, estimated time pills and preset chips (`15m`–`4h`), KPI estimated effort sub-labels, due dates, date/datetime inputs, and Employee ID inputs.

### Named Rules
**The Tabular Telemetry Rule.** Apply `JetBrains Mono` (`font-mono`) and `tabular-nums` to Employee IDs, estimated durations, due dates, KPI counts, and completion ratios so numbers never shift horizontally on filter or status updates.
**The Mobile Zoom Floor Rule.** Keep interactive `<input>` and `<select>` controls at `1rem` (`16px`) below `640px` (`text-base sm:text-sm` or `text-base sm:text-xs`) to prevent iOS Safari focus zoom, stepping down only at `sm:` and above.

## Layout

Authenticated routes (`/dashboard`, `/admin`) share `AppShell` over a `ta-canvas` ground (`min-h-screen flex flex-col lg:flex-row`), while `/login` uses an equal two-column auth split:
- **Authenticated Shell (`AppShell`):**
  - Desktop (`lg` / `1024px+`): Fixed `260px` (`lg:w-[260px]`) `ta-surface` sidebar (`border-r border-[var(--ta-border)]`) paired with a fluid workspace column featuring a sticky `ta-surface` top bar (`sticky top-0 z-20`, `px-4 sm:px-6 lg:px-8 py-3.5`) and `<main>` (`px-4 sm:px-6 lg:px-8 py-6`).
  - Both `/dashboard` and `/admin` share a centered `max-w-7xl` (`1280px`) container with `24px` (`space-y-6`) vertical rhythm between primary sections.
- **Analytics 12-Column Grid (`AnalyticsPanel`):**
  - Top row: 4-column clickable status KPI metric grid (`grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5`).
  - Filter card: 5-column filter bar (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5`).
  - Charts grid: `grid-cols-1 xl:grid-cols-12 gap-5` splitting `xl:col-span-8` (`Workload by Teammate` stacked bar above a `md:grid-cols-2` row for `Tasks by Status` donut and `Tasks by Priority` horizontal bar) alongside `xl:col-span-4` (`Team Completion` semi-circular gauge + 3-column summary footer above `Who Completed What`).
- **Unauthenticated Split (`/login`):**
  - `grid-cols-1 lg:grid-cols-2`: Left `ta-surface` sign-in column (`px-6 py-12 sm:px-12 lg:px-16`, `max-w-md` form container), fixed top-right `ThemeToggle` (`top-4 right-4 z-20`), and right `ta-dark-panel` showcase panel (`p-12`, visible `lg:+`).
- **Responsive breakpoints:**
  - `sm` (`640px`): Steps mobile `16px` form text down to `14px`/`12px`, expands edit/admin grids (`sm:grid-cols-2`, `sm:grid-cols-6`), reveals header subtitle & user avatar, and aligns task search + filter controls horizontally.
  - `md` (`768px`): Switches `TaskBoard` List view and `TeamTable` from mobile `<ul>` cards (`md:hidden`) to full-width data `<table>` views (`hidden md:block`), reveals the header `{team} team` pill, and sets Kanban Board view to `2` columns (`md:grid-cols-2`).
  - `lg` (`1024px`): Replaces mobile header navigation pills and sign-out button with the `260px` left sidebar, reveals the `/login` dark showcase panel, expands KPI cards and task creator fields to `4` columns (`lg:grid-cols-4`), analytics filters to `5` columns (`lg:grid-cols-5`), and `ReportingHierarchy` workers to `3` columns (`lg:grid-cols-3`).
  - `xl` (`1280px`): Activates the `12`-column asymmetric analytics grid (`xl:grid-cols-12`), reveals full user name/role text in the top header, and expands Kanban Board view to `4` side-by-side status columns (`xl:grid-cols-4`).

## Elevation & Depth

This system follows a **hairline-first minimal-shadow** model: cards rely primarily on crisp `1px` `ta-border` borders over `ta-canvas`, reinforced by an ambient `--ta-shadow-xs` shadow on outer `.ta-card` and `.ta-card-md` containers while nested tiles, buttons, inputs, and table rows remain flat at rest.

### Shadow Vocabulary
- **Card Whisper (`box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04)` light / `0 1px 2px rgba(0, 0, 0, 0.28)` dark):** Defined as `--ta-shadow-xs` on `.ta-card` (`16px` radius) and `.ta-card-md` (`12px` radius) across KPI cards, analytics panels, task tables, Kanban cards, creation drawers, and Admin cards.
- **Elevated Surface & Chart Tooltip (`box-shadow: 0 1px 3px rgba(16, 24, 40, 0.06), 0 1px 2px rgba(16, 24, 40, 0.04)` light / `0 2px 6px rgba(0, 0, 0, 0.35)` dark):** Defined as `--ta-shadow-sm` and applied to Recharts hover tooltip popovers (`12px` radius) inside `AnalyticsPanel`.
- **Control Micro-lift (`box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05)`):** Applied via Tailwind `shadow-xs` / `shadow-sm` to the `ToggleSwitch` circular thumb, active segmented view button, and sidebar brand icon badge.
- **Input Focus Halo (`box-shadow: 0 0 0 3px rgba(70, 95, 255, 0.16)`):** Applied on `.ta-input:focus` and `.ta-select:focus` alongside `border-color: var(--ta-brand)` and `background-color: var(--ta-surface)`.
- **Global Focus Outline (`outline: 2px solid var(--ta-brand); outline-offset: 2px`):** Global `:focus-visible` indicator across interactive buttons, links, switches, and chips.

### Named Rules
**The Whisper-Shadow Rule.** Keep elevation subtle (`--ta-shadow-xs` on `.ta-card` and `.ta-card-md`, `--ta-shadow-sm` on chart tooltips); rely on `1px` `ta-border` strokes and `ta-canvas`/`ta-surface` contrast rather than heavy drop shadows.

## Shapes

The geometric system uses seven clean radius steps (`4px`, `6px`, `8px`, `10px`, `12px`, `16px`, `9999px`), pairing `10px`–`16px` rounded containers and form controls with `8px` navigation items and full `9999px` pill badges:
- **4px Micro-Checkboxes & Scrollbars (`4px`):** Native admin checkboxes (`rounded`) and `7px` scrollbar thumbs (`border-radius: 4px`).
- **6px Presets (`6px`):** `15m`–`4h` estimate preset chips (`rounded-md`).
- **8px Navigation & Inline Actions (`8px`):** Sidebar and mobile nav links, desktop and mobile `Sign out` buttons, segmented Kanban/List inner buttons, header brand badge, and inline `Confirm` delete buttons (`rounded-lg`).
- **10px Compact Table Select (`10px`):** `.ta-select-sm` inline table row status selectors (`border-radius: 10px`).
- **12px Standard Controls, Inputs & Sub-Cards (`12px`):** `.ta-input` and `.ta-select` controls (`border-radius: 12px`), `.ta-card-md` Kanban task cards (`border-radius: 12px`), primary/secondary CTA buttons, status filter chips, segmented view wrapper, alert/status banners, `MemberNode` hierarchy cards, sidebar user profile card, `44px × 44px` KPI icon wells, `40px × 40px` `ReportingHierarchy` icon well, empty Kanban dashed frames, Recharts tooltips, and `/login` brand mark and showcase tiles (`rounded-xl`).
- **16px Primary Cards & Column Wells (`16px`):** `.ta-card` workspace cards (`border-radius: 16px`), Kanban status column wells (`rounded-2xl`), and `/login` center icon badge (`rounded-2xl`).
- **9999px Pills, Avatars & Switches (`9999px`):** `Avatar` circles (`20px`, `28px`, `36px`), `ThemeToggle` circular button (`36px × 36px`), `ToggleSwitch` track and thumb (`44px × 24px`, `16px` thumb), priority tags, `Self` tags, estimated time Kanban chips, KPI percentage pills, `Task Queue` / `Analytics Filters` / `Reporting Hierarchy` count pills, specialty pills, `Admin` / `Yes` badges, `ReportingHierarchy` tier headers and connector dot, `{team} team` indicator pill, and progress bars (`rounded-full`).
- **Iconography:** All icons are crisp `1.75`–`2.0` stroke-width inline SVGs in `Icons.tsx` and `StatusGlyph.tsx`.

## Components

### Buttons
Crisp `12px`-radius (`rounded-xl`) primary/secondary triggers (`8px` `rounded-lg` on inline danger `Confirm` and `Sign out`) with `transition-colors` feedback and flat resting elevation.
- **Shape:** `12px` corner radius (`rounded-xl`) on primary/secondary workspace buttons and `8px` (`rounded-lg`) on inline `Confirm` and `Sign out` buttons.
- **Primary:** `ta-brand` fill with white `500` medium text (`px-4 py-2` `12px`/`14px` on `New Task`, `Create Task`, `Create First Task`, `New User`, `Add Team Member`, `View Reporting Hierarchy`, `Back to tasks`; `px-3.5 py-2` on `Save`; `h-11` full-width on `/login`).
- **Hover / Focus:** Shifts to `ta-brand-hover` (`#3641f5` light / `#465fff` dark) on hover and uses the global `2px` `ta-brand` `:focus-visible` outline (`2px` offset); disabled state drops to `50%`–`60%` opacity.
- **Secondary / Danger / Text Links:** Secondary actions (`Cancel`, `Reset filters`, `Clear filters`, `Clear all filters`, `Sign out`) use `ta-surface` fill, `1px` `ta-border`, `ta-ink-secondary` text (or `ta-brand` on `Clear filters` / `Clear all filters`), and `ta-surface-subtle` hover fill (or `ta-canvas` on `Sign out`). Expanded `Hide Hierarchy` switches to `ta-surface-subtle` with `ta-border-strong`. Inline delete confirmation (`Confirm`) uses solid `ta-blocked` with white text (`px-2.5 py-1 rounded-lg`). Row `Edit` and `Delete` actions render as `12px` semibold underline-on-hover text buttons in `ta-brand` and `ta-blocked`.

### Chips, Badges & Avatars
Pill-shaped (`9999px`) metadata indicators paired with `12px`-radius status filter chips and circular `Avatar` badges.
- **Status Filter Chips:** `rounded-xl px-3 py-1.5`, `12px` type pairing a `14px` `StatusGlyph` with label and tabular count. Unselected chips use `ta-canvas` fill and `ta-ink-secondary` text (`hover:bg-[var(--ta-surface-subtle)]`); selected chips highlight with `ta-brand-wash` fill and `ta-brand` semibold text.
- **Priority Pills:** `rounded-full px-2.5 py-0.5`, `12px` medium (`11px` on Kanban cards) with borderless semantic washes: `Low` (`ta-todo-wash` / `ta-ink-secondary`), `Medium` (`ta-brand-wash` / `ta-brand`), `High` (`ta-warn-wash` / `ta-warn`), `Urgent` (`ta-blocked-wash` / `ta-blocked`).
- **Effort, Count & Role Pills:** Count pills (`12 total`, `12 tasks in view`, `4 members`), `Self` tags, specialty tags, and Kanban effort pills (`ClockIcon` + `formatEstimatedTime`) use `rounded-full` on `ta-surface-subtle`, with `1px` `ta-border` on Kanban column counts and the header `{team} team` pill (`6px` `ta-brand` dot + `ta-canvas` fill). KPI share pills use `STATUS_BADGE` (`ta-todo-wash`/`ta-todo`, `ta-progress-wash`/`ta-progress`, `ta-blocked-wash`/`ta-blocked`, `ta-done-wash`/`ta-done`).
- **Avatar (`Avatar.tsx`):** Circular (`rounded-full`) `1px`-bordered initials badge in three sizes (`xs` `20px`/`11px`, `sm` `28px`/`11px`, `md` `36px`/`12px`), deterministically hashing the name across four token-driven wash/ink/border tones (`ta-brand-*`, `ta-done-*`, `ta-warn-*`, and `ta-todo-wash` / `ta-ink-secondary` / `ta-border`).

### Cards / Containers
Generously rounded sheets (`16px` / `12px`) framed by `1px` `ta-border` strokes and `--ta-shadow-xs`.
- **Corner Style:** `16px` (`.ta-card`) on all outer dashboard/admin panels, KPI metric buttons, chart cards, task tables, creation drawers, and collapsible hierarchy header/tree cards; `12px` (`.ta-card-md`) on Kanban task cards and `MemberNode` hierarchy cards; `16px` (`rounded-2xl`) on Kanban status column wells (`bg-[var(--ta-surface-subtle)]/80 border border-[var(--ta-border)]`).
- **Background:** `ta-surface` over `ta-canvas`, with `ta-surface-subtle` inside KPI glyph boxes, Kanban column wells, and the `Team Completion` 3-column summary band; `--ta-node-owner-bg` and `--ta-node-tl-bg` on `ReportingHierarchy` nodes.
- **Shadow Strategy:** `--ta-shadow-xs` on `.ta-card` and `.ta-card-md`; flat on nested sub-tiles, `MemberNode` cards, and table rows.
- **Border:** `1px` solid `ta-border` at rest, shifting to `ta-border-strong` on KPI/Kanban card hover or `ta-brand` + `ring-2 ring-[var(--ta-brand)]/15` when a KPI filter card is active; `1px` dashed `ta-border-strong` on empty Kanban columns.
- **Internal Padding:** `16px`–`28px` (`p-5` on KPI cards, `p-4 sm:p-5` on filters/toolbar/hierarchy summary bar, `p-5 sm:p-6` on charts/forms/settings, `p-6 sm:p-7` on expanded `ReportingHierarchy`, `p-4` on Kanban cards).

### Inputs / Fields (`.ta-input`, `.ta-select`, `.ta-select-sm`)
Unified `12px`-radius (`10px` compact) CSS component controls in `globals.css` with custom SVG select chevrons, explicit focus halos, and clear read-only states.
- **Style:** `.ta-input` (`40px` height, `12px` radius, `0 14px` padding, `14px` font) and `.ta-select` (`40px` height, `12px` radius, `0 36px 0 14px` padding, inline SVG chevron at `right 12px`) share `1px` `ta-border-strong` strokes and `ta-input-bg` resting fill (`#f9fafb` light / `#111827` dark). Compact table row status selects use `.ta-select-sm` (`34px` height, `10px` radius, `0 30px 0 11px` padding, `12px` font). Overrides apply `h-9` (`36px`) in `EditEmployeeForm` and Kanban `TaskStatusSelect`, or `h-11` (`44px`) on `/login`. Mobile inputs step to `16px` (`text-base sm:text-sm` or `text-base sm:text-xs`).
- **Hover / Focus:** Resting borders darken to `ta-ink-muted` on `:hover:not(:disabled)`. On `:focus`, background lifts to `ta-surface`, border shifts to `ta-brand`, and a `3px` indigo halo (`0 0 0 3px rgba(70, 95, 255, 0.16)`) appears.
- **Disabled / Locked:** Disabled `.ta-input` and `.ta-select` controls (`Self-assignment only` assignee input and view-only self-assigned status `<select>`) drop to `65%` opacity (`opacity: 0.65`) on `ta-surface-subtle` with `cursor: not-allowed` and an adjacent `LockIcon` explaining the Worker/TL lock reason.
- **Toggle Switch:** `44px × 24px` `rounded-full` button (`ta-border-strong` off, `ta-brand` on) with a `16px` white thumb (`shadow-sm`) translating smoothly over `200ms ease-in-out`.

### Navigation & Theme Toggle
Adaptive shell (`AppShell`) uniting a `260px` desktop sidebar with a sticky top bar, mobile action pills, and circular `ThemeToggle`.
- **Desktop Sidebar (`lg:+`):** `260px` fixed-width `ta-surface` rail (`border-r border-[var(--ta-border)]`) containing the `36px × 36px` `ta-brand` `SurveyMarkIcon` badge, `Plano` wordmark (`Project management tool` subtitle), `Tasks & Analytics` / `Team Admin` links (`rounded-lg px-3 py-2.5`, `14px` medium, active `ta-brand-wash` fill with `ta-brand` semibold text), and a bottom user section holding a `rounded-xl` `ta-canvas` profile card (`md` `36px` `Avatar`, name, `job_title · role`, mono Employee ID) and full-width `ta-surface` `Sign out` button.
- **Sticky Top Header & ThemeToggle:** `sticky top-0 z-20` `ta-surface` bar (`border-b border-[var(--ta-border)]`) holding the mobile `32px` brand badge, `<h1>` title and subtitle, mobile `Tasks` / `Admin` nav pills (`rounded-lg`), desktop `{team} team` pill, the `36px × 36px` circular `ThemeToggle` (`SunIcon` / `MoonIcon`, `rounded-full border-[var(--ta-border)] bg-[var(--ta-surface)]`), top-right user `sm` `Avatar` + name/role, and mobile `Sign out` button.

### Collapsible Reporting Hierarchy (`ReportingHierarchy.tsx`)
Admin org-chart panel that stays compact by default and expands on demand.
- **Summary Header Card:** `.ta-card` (`p-4 sm:p-5`) with a `40px × 40px` `rounded-xl` `ta-brand-wash` `HierarchyIcon` well, `"Reporting Hierarchy"` title + tabular `{totalMembers} member(s)` pill, tier description subtitle, and a `12px`-radius toggle button (`View Reporting Hierarchy` in `ta-brand` when collapsed; `Hide Hierarchy` in `ta-surface-subtle` with `ta-border-strong` when expanded) featuring a `200ms` rotating `ChevronDownIcon`.
- **Expanded Tier Tree:** Opens a `.ta-card` (`p-6 sm:p-7`) organizing `MemberNode` cards (`12px` radius) across Owner / Manager (`ta-node-owner-bg`, `ta-ink` role pill), Team Lead (`ta-node-tl-bg`, `ta-brand` role pill), and Team Specialists & Workers (`ta-surface`, `ta-surface-subtle` role pill, `lg:grid-cols-3`), linked by `TierConnector` lines with `ta-brand`-bordered circular dots and an optional Dedicated Admin Accounts footer.

### Status Glyphs, Segmented View Switcher & Dual-Mode Task Queue
The core workspace pattern combines geometric `StatusGlyph` indicators, a `Kanban` / `List` segmented toggle, overdue due-date highlighting, effort budgets, and quiet CSS arrival/completion feedback.
- **Kanban vs. List Switcher:** A `12px`-radius (`rounded-xl`) `ta-surface-subtle` track (`p-1`) toggles between `Kanban` (`BoardViewIcon`) and `List` (`ListViewIcon`), defaulting to `Kanban` for Team Leads and Owner/Managers and `List` for Workers, lifting the active tab (`rounded-lg`) onto `ta-surface` with `shadow-xs` and `ta-ink` text.
- **List Mode:** Groups tasks under `StatusGlyph` + count pill headers into `ta-card` (`16px` radius) containers—rendering divided tables on `md:+` (`ta-surface-hover` row hover, `Est. time`, `job_title` sub-labels, `.ta-select-sm` status controls) and `16px`-padded `<ul>` cards below `768px`.
- **Kanban Mode:** Displays four `16px`-radius (`rounded-2xl`) `ta-surface-subtle/80` status columns (`xl:grid-cols-4`) holding `.ta-card-md` (`12px` radius) task cards (`p-4 space-y-3`, hover `ta-border-strong`) with priority pill, `ClockIcon` effort pill, `Self` pill, title, `Avatar` + assignee specialty, overdue-aware due date, and full-width `TaskStatusSelect`.
- **Micro-feedback:** Newly created tasks pulse once with `.row-arrive` (`1.6s ease-out` from `ta-brand-wash` to transparent), and transitioning a task to `Done` triggers `.done-check` (`0.25s cubic-bezier(0.22, 1, 0.36, 1)`) on the checkmark icon; both honor `prefers-reduced-motion: reduce`.

## Do's and Don'ts

### Do:
- **Do** frame primary `.ta-card` (`16px` radius) and `.ta-card-md` (`12px` radius) containers with `1px` `ta-border` strokes and `--ta-shadow-xs` over `ta-canvas`, keeping every color bound to `--ta-*` tokens so light and `:root.dark` modes stay in sync.
- **Do** keep `ta-brand` (`#465fff` light / `#5b72ff` dark) focused on primary CTAs, active nav pills, active filters, interactive progress, and `In progress` states so neutral surfaces stay calm.
- **Do** use `.ta-input`, `.ta-select`, and `.ta-select-sm` for text fields and dropdowns so `12px`/`10px` radii, `ta-input-bg` wells, custom SVG chevrons, and `3px` indigo focus halos remain uniform.
- **Do** pair every status indicator with its geometric `StatusGlyph` and text label so state never relies on color alone.
- **Do** use `JetBrains Mono` with `tabular-nums` on Employee IDs, numeric counts, estimated effort pills, completion ratios, and due dates.
- **Do** keep interactive `<input>` and `<select>` controls at `16px` (`text-base sm:text-sm` or `text-base sm:text-xs`) below `640px` to prevent mobile auto-zoom.

### Don't:
- **Don't** hardcode light-mode hexes (`#ffffff`, `#f9fafb`, `#101828`) on surfaces or text inside components; always reference `--ta-*` CSS variables so `ThemeToggle` switches cleanly between light and `:root.dark`.
- **Don't** stack heavy drop shadows onto cards, nested tiles, table rows, filter chips, or standard buttons; preserve the hairline-first `--ta-shadow-xs` system.
- **Don't** introduce dark sidebars or decorative gradients inside the authenticated `AppShell` (`ta-dark-panel` belongs strictly to the `/login` showcase panel).
- **Don't** spend `ta-blocked` (`#d92d20` / `#f97066` / `#f04438`) or `ta-warn` (`#dc6803` / `#fdb022` / `#f79009`) on non-urgent badges, non-overdue dates, or routine navigation chrome.
- **Don't** invent custom corner radii beyond the `4px` / `6px` / `8px` / `10px` / `12px` / `16px` / `9999px` scale.
