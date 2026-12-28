# Final Fantasy VIII Omni-Guide — Specification (Wave 11 Upgrade)

## 1. Mission & Backwards-Compatibility Contract
- **Repository:** `Appl3Tree/FFVIII-Guide` (`VITE_GUIDE_SLUG=ff8`, GitHub Pages base `/FFVIII-Guide/`).
- **Zero User Data Loss Guarantee:**
  - Firestore path `/users/{userId}/guides/ff8` preserves both legacy v1 (`{ checked, guideSlug, schemaVersion: 1, updatedAt }`) and v2 (`{ checked, state, guideSlug: 'ff8', schemaVersion: 2, updatedAt }`) schemas on read and continues writing the exact v2 shape with legacy `checked` mirror.
  - `localStorage` key `ffviii-tracker-v2` and every existing checkpoint/achievement/missable/card/GF/character key (including `character-squall-leonheart`) remain 100% intact.

## 2. Visual Identity & Ergonomics
- **Bespoke SeeD / Balamb Garden Glass Console:** Preserves the guide's signature 3-column desktop cockpit (Chapter Sidebar · Main Guide/Reference · Live Party & Progression Context Panel) + responsive mobile shell, upgraded with:
  - **Dark (default) & SeeD Light Theme** (`ffviii-theme`, pre-paint `public/theme-init.js`, WCAG AA contrast).
  - **Zero-Redirect Inline Walkthrough Dossiers:** Collapsible Full Boss Dossiers inside `BossStatBlock` (party-level-scaled stats, affinities, status hit rates, Draw/Mug/Drop/Card tables, Blue Magic hooks) plus collapsible inline GF (with ability-learn checkboxes), Card (ranks + Card Mod + collected toggle), and Item/Weapon dossiers directly beneath chapter callouts.
  - **Keyboard & Dialog Accessibility:** Native `<input type="checkbox">`, visible `:focus-visible` outlines, full `ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter` keyboard navigation in `CommandPalette` (`Cmd/Ctrl+K`), `role="dialog"` / `aria-modal="true"` / focus trap + background `inert` across all modals & drawers, and skip-to-content link.

## 3. Data & Bundle Architecture
- **Lazy Compact Bestiary:** Replaced the eager 14.6 MB `ff8_bestiary.json` static import with a verified, reproducible **225 KB** dynamic-import chunk (`src/data/ff8_bestiary_compact.json`, built via `scripts/buildCompactBestiary.mjs`) computing exact stats across 132 charts (`82,720` verified stat cells, 0 mismatches).
- **Complete Reference Catalogs:** 47 chapters (13 Reference + 34 Story), 22 Sidequests, 19 GFs (incl. standalone Gilgamesh), 110 Triple Triad Cards, 198 Inventory Items, 32 Weapons, 50 Spells, 115 Abilities, 19 Refinement Tables, 16 Blue Magic abilities, 34 Remastered Steam Achievements, and full Bestiary (Enemies, Bosses, Chocobo World).
- **Cloud Sync & Portability:** Full-state 3-way conflict resolution (`Keep Local`, `Keep Cloud`, `Merge Both`) with per-UID acknowledged baseline (`ffviii-tracker-sync-baselines-v1`), async auth-generation guard, pre-signout & `pagehide` flush, validated 1 MB prototype-pollution-safe JSON Export/Import (`BackupModal`), strict CSP, and hardened standalone `firestore.rules`.
