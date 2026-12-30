# UI Conventions

Tailwind-first styling conventions for `WSToolBoxFrontend`. (Obsolete MUI `Container` / `Grid` v7 rules have been retired; keep `CLAUDE.md` only as history.)

---

## 1. Spring Rain Theme Tokens (Non-Mahjong Pages)

Defined as CSS variables in `src/index.css` (light theme only). Always reference via Tailwind arbitrary values (`var(--...)`); never hardcode hex colors (except `components/record/StatsCard.jsx` shareable dark card).

| Intent | Token / Class |
|--------|---------------|
| Primary surface / frosted card | `bg-white/70 backdrop-blur-md` |
| Default border | `border-[var(--border)]` |
| Accent / focus / active border | `border-[var(--text-muted)]` (`--primary` is too light on white) |
| Primary CTA | `bg-[var(--text-muted)] text-white hover:bg-[var(--text-secondary)]` |
| Body / secondary / muted text | `text-[var(--text)]`, `text-[var(--text-secondary)]`, `text-[var(--text-muted)]` |
| Hover fill | `hover:bg-[var(--card-background)]` |
| Match outcomes | `--success` / `--error` / `--draw` (+ `*-strong` text, `*-tint` capsule fill) |

Tailwind runs with `corePlugins.preflight: false` (retained to preserve existing native-element styling across pages; MUI has been completely removed). `src/index.css` manually resets `input, textarea, select { box-sizing: border-box; }` and `button` chrome.

---

## 2. Layout, Surfaces & Controls

- **Container widths**:
  - `max-w-5xl` — data/feature pages (`Record`, `CardList`)
  - `max-w-3xl` — single-focus tool pages
  - `max-w-lg` — single-form pages (`Login`)
- **Outer panel**: `border border-[var(--border)] rounded-2xl overflow-hidden bg-white/70 backdrop-blur-md`
- **Top-accent panel**: add `border-t-[3px] border-t-[var(--text-muted)] p-5 sm:p-6`
- **Inner sub-panel**: `border border-[var(--border)] rounded-xl p-4 bg-transparent`
- **Border radius scale**: `rounded-2xl` (outer card) · `rounded-xl` (inner panel / CTA) · `rounded-lg` (inputs) · `rounded-full` (pills/badges) · `rounded-md` (inline chips)
- **Icons**: `lucide-react` only (`size={14}` inline, `size={16}` icon buttons, `size={18}` CTAs).
- **Dropdowns**: Never use native `<select>`. Use custom panels, and **portal to `document.body`** (`createPortal` + `position: fixed` + `getBoundingClientRect()` + scroll/resize reposition) whenever an ancestor has `backdrop-filter` or `overflow-hidden`. Reference: `src/components/record/PortalDropdown.jsx`.
- **Modals**: Prefer Headless UI `Dialog` via `src/components/record/RecordDialog.jsx` (or equivalent accessible modal with Esc close, focus trap, scroll lock, and `role="dialog"`).
- **Touch inputs**: Write normal desktop classes (`text-sm`); `index.css` enforces `16px` on coarse-pointer touch devices to stop iOS WebKit auto-zoom. Never override `font-size` inline on inputs.

---

## 3. Mahjong Pages (Tailwind B&W System)

Mahjong pages do **not** use Spring Rain `var(--primary)` tokens or MUI:
- Background: plain `bg-white` (`MahjongCentrepiece.jsx` stays transparent so route background shows through).
- Panels: `border border-gray-200 rounded-2xl`.
- Action buttons: black pill (`text-[11px] font-bold px-3 py-1 rounded-full bg-black text-white hover:bg-gray-700 transition-colors`); disabled: `text-gray-300 cursor-not-allowed`.
- Feasibility chips: grayscale spectrum.
- `MahjongCentrepiece.jsx` follows upstream `mahtools/riichi-centrepiece` borderless transparent controls.
