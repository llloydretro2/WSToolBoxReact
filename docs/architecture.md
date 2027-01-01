# Frontend Architecture

Current architecture reference for `WSToolBoxFrontend`. For historical session notes, see `PROJECT.md` and `CLAUDE.md` (frozen archives).

---

## 1. Provider Tree & Routing

```text
LocaleProvider      # i18n (src/contexts/LocaleContext.jsx)
  ThemeProvider     # Light-theme stub (src/contexts/ThemeContext.jsx)
    AuthProvider    # JWT auth (src/contexts/AuthContext.jsx)
      OptionsProvider  # Lazy WS filter/translation fetch on /ws/* routes
        Router + NavBar + AnimatedRoutes
```

All pages are lazy-loaded (`React.lazy` + `Suspense`) with `framer-motion` transitions.

| Namespace | Section | Routes |
|-----------|---------|--------|
| `/` | Game Hub | `/` |
| `/ws/*` | Weiss Schwarz | `/ws/cards`, `/ws/cards/en`, `/ws/cards/cn`, `/ws/packs`, `/ws/simulator`, `/ws/shuffle`, `/ws/damage`, `/ws/card-maker`, `/ws/record` (protected) |
| `/mahjong/*` | Riichi Mahjong | `/mahjong/trainer`, `/mahjong/efficiency`, `/mahjong/centrepiece` |
| `/tools/*` | General Tools | `/tools/first-second`, `/tools/dice`, `/tools/clock`, `/tools/audio` |
| `/login` | Auth | `/login` |

Legacy flat routes redirect via `LEGACY_REDIRECTS` in `src/config/siteStructure.js`.

---

## 2. Key Modules & Caveats

### Auth & API
- `src/utils/api.js:apiRequest(url, options)` attaches `Authorization: Bearer <token>`, redirects to `/login` on `401`, prepends `VITE_BACKEND_URL` (default `https://api.cardtoolbox.org`), and returns raw `Response`.
- `AuthContext` stores JWT in `localStorage` (`token`, `user`, `username`) and validates via `/api/auth/me` on mount.
- Endpoint constants live in `src/constants/api.js`.

### NavBar (`src/components/NavBar.jsx`)
- Floating frosted-glass pill (`position: fixed`), 3-column grid (`brand | centered nav | lang + auth`).
- Consumes `SITE_SECTIONS`, `getSectionToolItems()`, `getSectionToolCount()`, and `getSectionToolLabelKeys()` from `src/config/siteStructure.js`.
- Desktop nav supports horizontal overflow scrolling with edge fade & active `scrollIntoView`. Mobile uses a framer-motion dropdown with back-arrow + section subtitle on sub-routes.
- Built entirely with Tailwind CSS + Headless UI `Menu` (with portal `anchor` positioning for desktop group and account dropdowns) — zero MUI dependencies.

### Match Records (`/ws/record`)
- Two tabs (Create / Query) backed by `src/pages/Record.jsx`, `src/components/record/` (`RecordCreateTab`, `RecordQueryTab`, `TagsPanel`, `RecordDialogs`, `AnalysisDialog`, `CommittedField`, `SeriesCombobox`, `FieldCapsule`, `RecordCard` memoized, `TagSelector`, `DateRangePicker`, `StatsCard`, `exportModules`, `PortalDropdown`, `RecordDialog`, `ActiveFilters`, `Highlight`), and pure modules `src/utils/{recordDraft,recordCsv,recordStats,recordMatrixPng}.js`.
- **Single metric source**: All stats and analysis tabs must compute from `searchedRecords` (date + deck + tag + search filters applied), never raw `records`. Pure stats live in `recordStats.js` with unit tests in `tests/record/test-recordStats.js`.
- **Dialogs**: Always wrap modals in `RecordDialog` (Headless UI Dialog) with conditional rendering `{cond && <RecordDialog open ...>}`. Keep the offscreen `StatsCard` node used by `html-to-image` outside `RecordDialog` so it is not marked `inert`.
- **Bundle splitting**: Keep `react-day-picker` (`React.lazy`) and `html-to-image` (dynamic `import()`) off the top-level bundle.
- **Draft & view persistence (`src/utils/recordDraft.js`)**:
  - `DRAFT_FIELDS` is the single source of truth for `record:draft`.
  - Check `goesFirst === undefined` (not truthiness) because `false` (going second) is valid.
  - Writes are 400ms debounced with `pagehide` / `visibilitychange` / unmount flush.
  - `CLEAR_ON_SUBMIT` clears `result` and `goesFirst` after submit while keeping deck/series/tags.
  - Self-tests live in `tests/record/`.

### Card Lists (`JPCardList.jsx` / `ENCardList.jsx` / `CNCardList.jsx`)
- All three pages are thin config wrappers around shared `src/components/cards/CardSearchPage.jsx` + `src/hooks/useCardSearch.js` (`CardImage`, `FilterControls`, `PaginationBar`, `CardDetailModal`, `constants.js`). `CardSearchPage` supports an optional `footerNoteKey` used by `CNCardList` for U-CLIMAX / Card-缪 attribution.
- Climax artwork is landscape (`559×400`) and rotated 90° inside a `5/7` portrait container (`CLIMAX_IMG_STYLE` in `CardImage.jsx`) in the list grid; detail modal uses unrotated `objectFit: contain`.
- `related_cards` are attached by the backend; clicking one refetches the full card via `${endpoint}?cardno=...&pageSize=1` and falls back to the embedded summary. Note that EN `attachRelatedCards` maps `feature` → `trait` on related cards while the main card keeps `feature`; CN keeps `feature`.
- On JP cards, the backend enriches `en_{name,feature,effect,flavor}` in parallel from `cards_en` when a normalized card number (`-E`/`-TE`/`-PE`) matches; `CardDetailModal` renders a compact header toggle pill to show/hide Official EN text (defaults open when UI locale is `en`).
- `SeriesCombobox` (`/ws/record`), `Simulator` (`/ws/simulator`, with `"高潮卡"` in `CLIMAX_TYPES`), and Home `RecentUpdates` all support `JP | EN | CN`.

### Mahjong Suite (`src/utils/mahjong/`)
- **Trainer** (`/mahjong/trainer`): 3-tier pipeline (`findScenarios` → `searchYakuRoute` bounded BFS → heuristic fallback). Uses `extractAllHandGroups` (cap 20) and `checkRyanmenWait`.
- **Efficiency** (`/mahjong/efficiency`): Tenhou-exact ukeire (`shanten(original - discard + draw) < originalShanten`), URL `?q=` state sync, red-five (`0m/0p/0s`) support.
- **Centrepiece** (`/mahjong/centrepiece`): Fixed transparent 3×3 table board below NavBar (`top: clamp(64px, 9dvh, 80px); bottom: 0`). Intentionally minimal (no scoring/riichi sticks/history).
- **Tests**: `tests/mahjong/` (`npm run test:mahjong`). Optional Python reference check:
  ```bash
  python3 tests/mahjong/validate-ukeire.py > /tmp/ukeire-reference.json && node tests/mahjong/validate-ukeire.js
  ```

### Damage Calculator (`/ws/damage`), Pack Simulator (`/ws/simulator`) & Card Maker (`/ws/card-maker`)
- **Damage Calculator**: Pure-frontend engine in `src/utils/wsDamage/` (Monte Carlo `simulator.js` + MDP `dp.js:buildPolicySequence` + `stepSpecBuilder.js`). UI modules live in `src/components/damage/` (`stepHelpers.js`, `FieldControls.jsx`, `StepCard.jsx`, `GroupPanel.jsx`, `VariableDefPanel.jsx`, `ResultPanels.jsx`, `InteractiveSession.jsx`). Tests & fixtures live in `tests/wsDamage/` (`npm run test:damage`).
- **Pack Simulator**: Auto-inferred JP/EN/CN booster specs, 6-tier rarity classifier, and official box cover catalog in `src/utils/wsSimulator/{rarityTiers,productSpecs,packEngine,soundFx,productCatalog.json}` (filters out Trial Decks, Power Up Sets & PR sets; supports Booster/Extra/Premium with slot-ordered packs and optional Advanced Override). Covers are crawled via `WSToolBoxBackend/scripts/maintenance/fetch_product_covers.py` (`ws-tcg.com`, `en.ws-tcg.com`, U-CLIMAX CN series icons). Uses a direct pack-count flow (numeric input + quick chips) with visual card-shop shelf (`ProductShelf`), real box cover art (`ProductBoxArt`), drag-to-tear foil pack (`PackTearStage`), landscape-aware Climax rendering (`HoloCard`), 3D card flip (`CardRevealStage`), and summary spotlight (`PullSummary`). Tests live in `tests/wsSimulator/` (`npm run test:simulator`).
- **Card Maker**: Canvas renderer in `src/utils/wsCardMaker/{layout,renderer}.js`; live frame assets live in `public/assets/card-maker/`.

### Mobile / Capacitor
- `capacitor.config.ts` targets `webDir: 'dist'` (matches Vite output). Never re-introduce a legacy CRA `build/` folder.
