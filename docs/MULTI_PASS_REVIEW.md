# Final Fantasy VIII Omni-Guide — 6-Persona Multi-Pass Review & Remediation Log (Wave 11)

All 6 specialist review passes ran independently via dedicated `reviewer` and `security-reviewer` subagents (`FF8ReviewFullStackPerf`, `FF8ReviewUxA11y`, `FF8ReviewCompletionist`, `FF8ReviewSecurity`). Every Critical, High, Medium, and Low finding was remediated in isolated `ovnfs` slices and re-verified before browser QA and publishing.

---

## Pass Summary Matrix

| Pass | Specialist Role | Initial Findings | Remediation Status | Final Verdict |
| --- | --- | --- | --- | --- |
| 1 | Senior Full-Stack Developer | 2 Critical, 3 High, 6 Medium, 2 Low | All 13 resolved | PASS |
| 2 | Principal UI/UX Designer | 2 High, 2 Medium, 1 Low | All 5 resolved | PASS |
| 3 | Veteran FFVIII 100% Completionist & Fact-Checker | 0 Critical, 6 High, 6 Medium, 2 Low | All 14 resolved | PASS |
| 4 | Application Security Engineer | 0 Critical, 0 High, 7 Medium, 5 Low | All 12 resolved | PASS |
| 5 | Performance Engineer | 1 Medium, 2 Low | All 3 resolved | PASS |
| 6 | QA & Accessibility Engineer | 2 Critical, 3 High, 3 Medium, 1 Low | All 9 resolved | PASS |

---

## Key Remediations Verified

- **Pass 1 & 5 (Full-Stack & Performance):**
  - Passed stable `baseData` to `useTracker` and `createProgressLabeler` (plus `dataRef` inside `useTracker`) so lazy bestiary loading never tears down/re-subscribes `onAuthStateChanged`.
  - Fixed `BackupModal` `busy` deadlock & `confirmReset` pinning across `authGeneration` transitions, and guarded `handleCopy` post-await state writes.
  - Fixed `reconcileCloudState` to honor intentional offline/cloud full-resets when a per-UID baseline exists; serialized all cloud writes through UID-keyed `inFlightSaveRef`; kept `SyncConflictModal` mounted until Firestore write settles; blocked/deferred backup import & reset during `'loading-cloud'`; bounded `signOut` flush to prevent offline hangs; split `localProvenance` from the 10-baseline metadata store.
  - Converted `loadCompactBestiary()` to retryable Vite-hashed JSON URL fetch; gated encounter/boss chapters & `PlayerView` until compact bestiary resolves; added standalone bidirectional `Items ↔ Bestiary` lookup links and exact search-target routing; lazy-loaded Firebase SDK modules inside `firebase.ts`; split `master-data`, `firebase`, `motion`, and `vendor` chunks in `vite.config.ts`.
  - Memoized `InlineCalloutDossiers` entity matching and `GuideView` chapter parsing; consolidated `App.tsx` to a single responsive `<main>` and single `<AuthControl>`.

- **Pass 2 & 6 (UI/UX & Accessibility):**
  - Allowed `'unsafe-inline'` in `vite.config.ts` `script-src`/`style-src` **only in dev mode (`isDev`)** while enforcing strict `'self'` in production builds (resolving dev React Refresh white-screen).
  - Added `modal?: boolean` and `returnFocusRef` to `useDialogA11y` (with `queueMicrotask` focus restoration after `shellRef.inert` clears); migrated `NotesDrawer` to `modal: false` + resize re-clamping + dedicated inert wrapper during blocking modals; migrated `AuthControl`, `BackupModal`, and `SyncConflictModal` onto the shared `useDialogA11y` dialog stack.
  - Added WCAG AA Light Theme tokens for `fuchsia`, `lime`, `pink`, `neutral`, and shade `600` (`tailwind.config.js`, `src/index.css`); removed `backdrop-blur` from `.glass-panel`/`.glass-panel-sm` content containers; lifted remaining dark-mode `text-slate-600/700` and small `text-slate-500` labels to `text-slate-400`.
  - Converted `ItemsView` `ItemCard` headers to semantic `<button type="button" aria-expanded>`, added explicit `ariaLabel` across all standalone `<Checkbox>` usages + expanded touch target, fixed `CardView` hidden checkbox, added roving `tabIndex` + arrow-key navigation to `SyncConflictModal` `radiogroup`, fixed mobile 390px `AuthControl` tooltip clipping (`left-0` + `role="tooltip"` + `aria-describedby`) & 44px touch targets, replaced nested `<main>` in `SidequestView`, and narrowed `BottomNav` Escape guard to `[aria-modal="true"]`.

- **Pass 3 (FFVIII Fact-Check & Completionist):**
  - Removed false Remastered Angelo Search obtainability for `Chocobo's Tag` and added the Chocobo-ride prerequisite note on `Mog's Amulet`.
  - Restored `+30` for `2:59–2:00` in `r0-seed-system` Judgment table; fixed `PC (1999/2013)` → `PC (2000/2013)` across all Omega Weapon notes and regenerated `ff8_bestiary_compact.json` (`143` records, `225,459` bytes, `82,720` stat cells verified, `0` mismatches).
  - Implemented `Lunatic Pandora final assault` Lv. 1 zone override (excluding bosses & Zell's interior) and surfaced `levelContext.sourceLabel` in `EnemyRow`.
  - Rendered `BlueMagicAbility.cardModNote` in `BlueMagicTracker` and corrected `lv-death` / `acid` enemy location notes.
  - Added `**Boss: Edea**` inline dossier in `d2-battle-of-the-gardens` (Alexander draw), cleared fabricated learn lists & `"Gungnir"` on non-junctionable `Odin` and `Phoenix`, wired `enemy-sorceress-a/b/c` in `createCanonicalEnemyLookup`, forwarded `Enemy.versionNote`, widened `BossStatBlock` `lvMatch` regex for `(fixed encounter Lv 1-11)` on Granaldo/Raldo, replaced remaining Chocobo Forests redirect with inline 6-forest rewards, aligned `Pet Nametag #2` chronologically by its Disc 1 trigger, and tightened `matchCardsForCallout` Rule 4.

- **Pass 4 (Application Security):**
  - Tightened `isSafeRecordKey` (`1..128` chars, no control chars, no `^__.*__$`, no `Object.prototype` keys), enforced explicit map/note bounds matching `firestore.rules`, rejected unrelated `{"state":{...}}` files, and sanitized validation errors without reflecting untrusted JSON strings.
  - Set `syncBlockedRef.current = true` on failed initial `getDoc` to block unreconciled overwrites; cleared `password` state in `AuthControl` on success/close/sign-out; added `https://apis.google.com/_/scs/` to production Firebase `script-src`, removed unused `lh3.googleusercontent.com` from `img-src`, aligned `firebase.ts` `authDomain` trimming/validation with `vite.config.ts`, scoped standalone `firestore.rules` to `guideSlug == 'ff8'`, `allow get`, and strict v1/v2 `schemaVersion` ↔ `state` binding, and added `fetch-depth: 0` + `audit:bestiary` to `.github/workflows/deploy.yml`.
