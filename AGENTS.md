# WSToolBoxFrontend (`AGENTS.md`)

**CardToolBox** frontend (`https://www.cardtoolbox.org`) — React 19 + Vite 7 + Tailwind CSS 3 PWA with Capacitor packaging. Hosts Weiss Schwarz tools, Riichi Mahjong tools, and general tabletop utilities.

- Architecture & feature details: [docs/architecture.md](./docs/architecture.md)
- Tailwind & component styling rules: [docs/ui-conventions.md](./docs/ui-conventions.md)
- Frozen historical logs: `CLAUDE.md` and `PROJECT.md` (read-only archives; prefer `AGENTS.md` + `docs/`)

---

## 1. Commands

```bash
npm run dev              # Dev server on :3000 (proxies /api and /audios → localhost:4000)
npm run build            # Production build → dist/
npm run preview          # Preview dist/
npm run lint             # ESLint (must pass with 0 errors)
npm test                 # Run all suites (record + mahjong + wsDamage + wsSimulator + wsDeckImage)
npm run test:record      # tests/record/{test-recordDraft,test-recordCsv,test-recordStats}.js
npm run test:mahjong     # Core + yaku + optional Python ukeire validation
npm run test:damage      # tests/wsDamage/{test-engine,test-cross-validation}.js
npm run test:simulator   # tests/wsSimulator/test-simulator.js
npm run test:deckImage   # tests/wsDeckImage/test-deckImage.js
```

Override backend in dev with `VITE_BACKEND_URL` in `.env.local` (production default: `https://api.cardtoolbox.org`).

---

## 2. Directory Map

```text
WSToolBoxFrontend/
├── AGENTS.md                 # Current rules & quick reference (this file)
├── CLAUDE.md / PROJECT.md    # Frozen historical archives
├── index.html                # Vite HTML entrypoint
├── vite.config.js            # Vite + PWA + chunk config
├── capacitor.config.ts       # Capacitor config (webDir: 'dist')
├── design-assets/            # Non-deployed sources (GIMP .xcf, unused MSE assets & fonts — never put in public/)
├── public/                   # Static assets served verbatim (favicon.ico, mahjong tiles, CardMaker .webp frames & active fonts)
├── src/
│   ├── App.jsx / main.jsx    # Router, providers, lazy routes
│   ├── index.css             # Tailwind directives, Spring Rain CSS vars, iOS 16px input rule
│   ├── config/
│   │   └── siteStructure.js  # Single source of truth: sections, nav, home chips/counts, legacy redirects
│   ├── constants/api.js      # API endpoint constants
│   ├── contexts/             # Locale, Theme (stub), Auth, Options
│   ├── hooks/                # Shared hooks (e.g. useApiError, useCardSearch)
│   ├── locales/              # zh.json & en.json (must stay key-symmetric)
│   ├── data/pinnedMessage.md # Home pinned notice (loaded as raw markdown)
│   ├── components/           # NavBar, PageTransition, ProtectedRoute, LazyImage + cards/, damage/, home/, mahjong/, record/, simulator/
│   ├── pages/                # Route-level page components
│   └── utils/                # api.js, record{Csv,Draft,MatrixPng,Stats}.js + mahjong/, wsCardMaker/, wsDamage/, wsDeckImage/, wsSimulator/
├── tests/
│   ├── mahjong/              # Shanten/agari/ukeire/yaku/yakuman/fu/scoring tests & Python cross-checks
│   ├── record/               # recordDraft & recordCsv tests
│   ├── wsDamage/             # Engine tests, cross-validation runner, and fixtures/
│   ├── wsDeckImage/          # Deck code parser, stats, trigger mapping & sorter tests
│   └── wsSimulator/          # Rarity tiers, product specs & pack engine tests
└── docs/
    ├── architecture.md       # Feature architecture & key engineering caveats
    └── ui-conventions.md     # Tailwind tokens, layout scale, Mahjong B&W rules
```

---

## 3. Non-Negotiable Conventions

1. **Single source of truth for navigation**: Add, move, or rename pages through `src/config/siteStructure.js` (consumed by `NavBar.jsx`, `Home.jsx`, and `App.jsx` redirects). Never hardcode tool counts or tool lists in locales.
2. **API layer**: Always call the backend via `src/utils/api.js:apiRequest()`. Never define local `BACKEND_URL` constants or call `fetch` directly (audio playback URLs via `new Audio(url)` are the sole exception).
3. **Options loading**: `OptionsContext` lazily fetches live JP/EN/CN filter options and translations only on routes that consume them (`/ws/cards`, `/ws/cards/en`, `/ws/cards/cn`, `/ws/simulator`, `/ws/record`); `JPCardList`, `ENCardList`, and `CNCardList` all read from context (no duplicate option fetches or static `src/data/*.json` fallbacks). CN option fetch gracefully falls back to `{}` if missing.
4. **Styling (100% Tailwind + Headless UI, zero MUI)**:
   - All pages and components use Tailwind CSS + CSS variables from `src/index.css` + `@headlessui/react` (`@mui/material` and `@emotion/*` have been completely removed — do not reintroduce them).
   - `corePlugins.preflight: false` is intentionally retained for backwards compatibility with existing pages.
   - Never hardcode hex colors (sole exception: dark shareable export card in `src/components/record/StatsCard.jsx`).
5. **No native `<select>` & portal dropdowns**: Use custom dropdown panels. Whenever an ancestor has `backdrop-filter` (`backdrop-blur-*`) or `overflow-hidden`, render the dropdown via `createPortal` + `position: fixed` (use `src/components/record/PortalDropdown.jsx` or `VarDropdown` pattern).
6. **iOS touch input zoom**: `src/index.css` forces `font-size: 16px` on form controls under `@media (hover: none) and (pointer: coarse)`. Do not override input `font-size` inline and do not set `user-scalable=no`.
7. **i18n discipline**: Never hardcode user-visible Chinese strings in JSX/JS. Add every new key to **both** `src/locales/zh.json` and `src/locales/en.json` with identical key structure. (Existing `locale === 'zh' ? ... : ...` ternaries in Mahjong pages are legacy exceptions; prefer `t()` for new copy.)
8. **Engine isolation**: Do **not** modify `src/utils/mahjong/*` or `src/utils/wsDamage/*` engine files when making UI-only changes.
9. **WS card data rules**:
   - `trigger` is `[String]` (never string equality; use `.includes()` / `.join()`).
   - `color` includes `"purple"`; `side` includes `"ws"`; `soul` is numeric (`0` / `1`, send `soul=1`).
   - Encode `+` in trigger query params via `URLSearchParams` (so `soul+1` → `soul%2B1`).
   - JP `card_type` values are Japanese (`"クライマックス"`, `"キャラ"`, `"イベント"`).
10. **Docs & tests**: Keep new tests in `tests/<domain>/` and wired into `package.json`. Run `npm run lint && npm test && npm run build` after structural or code changes.
