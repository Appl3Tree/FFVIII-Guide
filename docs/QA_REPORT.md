# Final Fantasy VIII Omni-Guide — Automated & Real Browser QA Report (Wave 11)

Verified after the final edit on `FFVIII-Guide` (`ff8`, backwards-compatible v1/v2 Firestore & `ffviii-tracker-v2` localStorage).

---

## 1. Automated Repository Gates (All Green After Final Edit)

| Check | Command | Result | Summary |
| --- | --- | --- | --- |
| TypeScript Strict Check | `npm run typecheck` | PASS | `tsc -b` — 0 errors |
| ESLint 9 Flat Config | `npm run lint` | PASS | `eslint .` — 0 errors, 0 warnings |
| Unit & Component Tests | `npm test` | PASS | `3` test files, `76 / 76` tests passed (`backup`, `sync`, `bestiary`) |
| Guide Quality Audit | `npm run audit:guide-quality` | PASS | `47` chapters, `24` canonical missables, `0` warnings |
| Search Relevance Audit | `npm run audit:search` | PASS | `11 / 11` query suites passed |
| Compact Bestiary Audit | `npm run audit:bestiary` | PASS | `143` records, `225,459` bytes (98.5% smaller than legacy 14.6 MB JSON); all `132` Guide IDs mapped; `10,340` rows (`82,720` stat cells) verified across `132` charts; `73` EXP formulas corrected, `0` mismatches |
| Production Build & SPA Fallback | `npm run build` | PASS | `dist/index.html` + `dist/404.html`; `vendor` `45.72 kB` gz, `index` `125.68 kB` gz, `master-data` `193.64 kB` gz, lazy `ff8_bestiary_compact.json` (`~225 kB`), lazy `firebase` chunk |
| Dependency Security | `npm audit --omit=dev --audit-level=moderate` & `npm audit --audit-level=high` | PASS | `0` vulnerabilities (production & dev) |

---

## 2. Real Headless Chromium QA (`vite preview`, 3 Viewports + Dark & SeeD Light Themes)

| Viewport | Overflow (`scrollWidth - clientWidth`) | `<main>` Count | Console / Page / Network Errors | Visual Inspection |
| --- | --- | --- | --- | --- |
| **Desktop (`1440×900`) — Dark & SeeD Light** | `0 px` | `1` | `0` console, `0` page, `0` failed requests | Verified via `01-desktop-dark-fixed.png` (220 px gap between `More` and utility bar, all 6 More items unobstructed), `02-desktop-light-fixed.png`, `03-desktop-edea-dossier.png`, `04-desktop-bestiary-elnoyle.png` |
| **Tablet (`768×1024`) — Dark** | `0 px` | `1` | `0` console, `0` page, `0` failed requests | Verified via `05-tablet-768.png` |
| **Mobile (`390×844`) — Dark** | `0 px` (`r0-magic-reference`) | `1` | `0` console, `0` page, `0` failed requests | Verified via `06-mobile-390-magic-ref.png` (Wave 0 24px overflow resolved) & `07-mobile-390-header-tooltip.png` (Auth info tooltip centered within viewport, 0 left clipping) |

### Verified Live Interactions
- **Zero-Redirect Inline Walkthrough Dossiers:** Verified `d2-battle-of-the-gardens` inline **Boss: Edea** Full Boss Dossier (`Alexander` draw, `Royal Crown` mug, `Force Armlet` drop), `d3-the-final-mission` non-junctionable `Odin`/`Gilgamesh` inline GF dossiers (0 fabricated abilities, no `"Gungnir"`), and `d4-commencement-room` populated Sorceress A/B/C encounters.
- **Global Search (`Ctrl+K`) & Bidirectional `Items ↔ Bestiary` Lookup:** Typed `"Elnoyle"` → pressed `ArrowDown` + `Enter` → jumped directly to `Elnoyle` (`30,968–159,000 HP`) in `Bestiary` → clicked `"Energy Crystal"` drop → jumped to `Energy Crystal` in `Items` showing uncapped enemy sources (`Elnoyle`, `Ruby Dragon`) → clicked `Elnoyle` → jumped back to `Bestiary`.
- **Real JSON Backup Export → Reset → Restore → Reload Persistence:** Checked 2 items → copied real exported JSON (`1,354` chars) → two-step Reset All Progress → pasted & restored (`Restored 2 ...`) → reloaded page → both checkboxes persisted cleanly.
- **SeeD Light Theme & Keyboard Dialog Accessibility:** Verified instant Dark ↔ SeeD Light toggle (`4.81:1`–`12.62:1` sampled light contrast), `More` menu Escape focus restoration, and zero console/page/CSP errors.

---

## 3. Tier 3 GameFAQs Deepening QA (`T3-08`, 2027-01-01)

- **Automated Gates (Post-Final-Edit):** `tsc -b` (0 errors), `eslint .` (0 errors/warnings), `vitest run` (`6` test files, `100 / 100` tests passing including `referenceGuides.test.ts`, `referenceViews.test.tsx`, `companion.test.ts`), `audit:guide-quality` (`47` chapters, `0` warnings), `audit:bestiary` (`143` records, `82,720` stat cells, `0` mismatches), `audit:search` (`11 / 11` query suites), `vite build` + `dist/404.html` (lazy chunks split cleanly for `CardRuleControlPanel`, `JunctionProgressionPanel`, `CallShopChecklist`), and `audit-player-voice.mjs FFVIII-Guide --check` (`0 copy candidates`).
- **4-Viewport Managed Chromium QA (`1440×900`, `1024×768`, `768×1024`, `390×844` — Dark & SeeD Light):**
  - `0 px` horizontal overflow across every tested view (`Cards → Remastered Rule Control`, `Refine → Junction Spell Tiers`, `Items → Call Shops`, `Guide → r0-shop-reference`, `Guide → r0-junction-reference`, `Guide → r0-triple-triad-rules`, `Guide → d1-preparing-for-the-exam`, `Abilities`).
  - `0` console errors, `0` uncaught page errors, `0` failed local asset requests, strict `style-src 'self'` CSP clean.
  - Verified live Call Shop checkbox toggle (`Esthar Shop!!!` → `1/12 registered` persisted to `ff-guides:companion:ff8`, synced 1:1 to `r0-shop-reference` and `DONE 1/350`), zero bogus Haggle discounts in `Items → Weapons`, `Ctrl+K` alias recall (`Remastered card rules`, `left diamond`, `Call Shop`), live `AbilitiesView` updated `Rare Item` / `Haggle` / `Call Shop` descriptions, and visible inset keyboard focus rings on all six collapsible disclosures.
