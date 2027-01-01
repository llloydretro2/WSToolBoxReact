# UI Conventions

Tailwind-first design system and styling conventions for `WSToolBoxFrontend`. (Obsolete MUI and B&W Mahjong rules have been retired; keep `CLAUDE.md` only as history.)

---

## 1. 4-Idol × Light/Dark Theme Tokens

CardToolBox themes every section around an **Idolm@ster Shiny Colors** idol image color, with full **Light / Dark** mode support controlled by `<html data-section="hub|ws|mahjong|tools" data-theme="light|dark">` (defined in `src/index.css`):

| Section | Idol | Official `--idol` | Light `--accent` | Dark `--accent` |
|---------|------|-------------------|------------------|-----------------|
| `hub` (`/`) | 七草日花 (Nichika Nanakusa) | `#a6ceb6` | `#3d7055` | `#a6ceb6` |
| `ws` (`/ws/*`) | 黛冬优子 (Fuyuko Mayuzumi) | `#5ce626` | `#287a10` | `#6ee83e` |
| `mahjong` (`/mahjong/*`) | 樋口圆香 (Madoka Higuchi) | `#be1e3e` | `#be1e3e` | `#f05371` |
| `tools` (`/tools/*`) | 浅仓透 (Toru Asakura) | `#50d0d0` | `#0e7e82` | `#50d0d0` |

- Bright idols are deepened in **Light** mode (`--accent`) for WCAG AA contrast on white/tinted buttons while keeping `--idol` as decorative highlight.
- In **Dark** mode, official vibrant hues shine directly against dark idol-tinted surfaces (`--bg`, `--surface`, `--surface-elevated`).
- Anti-FOUC inline script in `index.html` applies `data-theme` before first paint using `localStorage.getItem("theme")` (falling back to `prefers-color-scheme: dark`).
- Read/toggle theme via `useTheme()` from `src/contexts/ThemeContext.jsx` (`{ theme, isDark, setTheme, toggleTheme }`).

### Core Semantic Tokens

| Intent | Token |
|--------|-------|
| Primary CTA / active state | `var(--accent)`, hover `var(--accent-hover)`, foreground `var(--accent-fg)`, soft tint `var(--accent-soft)` |
| Page background | `var(--bg)` |
| Surfaces | `var(--surface)` (frosted glass), `var(--surface-solid)`, `var(--surface-elevated)`, `var(--surface-tint)` |
| Borders | `var(--border)`, `var(--border-strong)` |
| Typography | `var(--text)`, `var(--text-secondary)`, `var(--text-muted)` |
| Navigation shell | `var(--nav-bg)`, `var(--nav-border)`, `var(--nav-shadow)`, `var(--nav-active)`, `var(--nav-hover)`, `var(--dropdown-bg)` |
| Match / feedback statuses | `--success`, `--danger`, `--draw` (+ `*-strong` text, `*-tint` fill) |
| Z-index scale | `--z-nav: 40`, `--z-dropdown: 60`, `--z-stage: 80`, `--z-modal: 90`, `--z-toast: 100` |

> Legacy aliases (`--primary`, `--primary-dark`, `--background`, `--card-background`, `--divider`, `--error*`) remain mapped on `:root` until Phases 1–2 finish migrating older pages. Use the semantic tokens above for all new or updated code.

### Base CSS Reset

Tailwind runs with `corePlugins.preflight: false`. `src/index.css` declares an explicit `@layer base` reset that enables **global `box-sizing: border-box`**, zeroes default border widths with `border-color: var(--border)`, strips native button chrome, and sets body colors/transitions. iOS touch inputs remain pinned to `16px` under `@media (hover: none) and (pointer: coarse)` to prevent WebKit auto-zoom.

---

## 2. Shared UI Primitives (`src/components/ui/`)

Import from `src/components/ui` instead of hand-rolling glass cards, primary buttons, segmented tabs, modals, eyebrows, or spinners:

| Component | Purpose |
|-----------|---------|
| `PageShell` | Centered responsive container (`size="sm" \| "md" \| "lg" \| "xl"`). |
| `Panel` | Rounded card surface (`variant="surface" \| "elevated" \| "tint" \| "solid"`, `padding`, `accentTop`). |
| `Button` | Unified action button (`variant="primary" \| "secondary" \| "ghost" \| "danger"`, `size="sm" \| "md" \| "lg"`). |
| `SegmentedControl` | Accessible tablist switcher for language/mode toggles (`options`, `value`, `onChange`, `size`, `fullWidth`). |
| `Modal` | Headless UI `Dialog` wrapper using `--z-modal` (`size="sm" \| "md" \| "lg"`, `variant="centered" \| "fullscreen"`). |
| `SectionEyebrow` | Consistent uppercase tracking eyebrow label. |
| `Spinner`, `EmptyState` | Theme-aware loading indicator and dashed empty placeholder. |

---

## 3. Interaction & Layout Rules

- **Border radius scale**: `rounded-2xl` (outer panel) · `rounded-xl` (inner panel / CTA) · `rounded-lg` (inputs / small controls) · `rounded-full` (pills/badges) · `rounded-md` (inline chips / segmented tabs).
- **Icons**: `lucide-react` only (`size={14}` inline, `size={16}` icon buttons, `size={18}` CTAs).
- **Dropdowns**: Never use native `<select>`. Use custom panels portaled to `document.body` whenever an ancestor has `backdrop-filter` or `overflow-hidden` (see `src/components/record/PortalDropdown.jsx`).
- **Touch inputs**: Write normal desktop classes (`text-sm`); do not override `font-size` inline on inputs.
- **No hardcoded colors** in general UI (never write `rgba(166,206,182,...)`, `bg-white/70`, or `bg-[var(--text-muted)] text-white`).

---

## 4. Domain-Color Exceptions

Do **not** force these domain-authentic visuals into section theme tokens:

- `MahjongTile.jsx` — traditional riichi tile suit pigments.
- `MahjongCentrepiece.jsx` — borderless transparent tabletop controls.
- WS 5-color badges (`yellow` / `green` / `red` / `blue` / `purple`).
- `Simulator` dark tear stage (`PackTearStage.jsx`) and rarity pull VFX (`RarityEffects.jsx`).
- `StatsCard.jsx` — shareable dark export card.
