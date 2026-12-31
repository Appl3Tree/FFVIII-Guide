// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { User } from 'firebase/auth'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import masterDataRaw from '../src/data/ff8_master.json'
import { BLUE_MAGIC } from '../src/data/blueMagic'
import { SIDEQUESTS } from '../src/data/sidequests'
import {
  COMPANION_STORAGE_KEY,
  createCompanionStore,
} from '../src/lib/companionStore'
import { useCompanion, type CompanionHookResult } from '../src/hooks/useCompanion'
import { useTracker } from '../src/hooks/useTracker'
import { useWakeLock, type WakeLockResult } from '../src/hooks/useWakeLock'
import type * as FirebaseModule from '../src/lib/firebase'
import {
  INLINE_CARD_RULES,
  INLINE_DRAW_POINTS,
  INLINE_SHOP_STOPS,
  PRE_CUTOFF_GATES,
  ROUTE_PICKUPS,
  STANDALONE_BOSS_PLACEMENTS,
  buildBossQuickCard,
  computeChapterPlaystyleProgress,
  computePlaystyleSummary,
  evaluatePreCutoffGate,
  getCheckpointRecoveryInfo,
  isCheckpointVisibleInPlaystyle,
  isPermanentMissable,
} from '../src/data/companionData'
import { createDefaultTrackerState } from '../src/lib/backup'
import { ChecklistView } from '../src/components/views/ChecklistView'
import { GuideView } from '../src/components/views/GuideView'
import type { MasterData, TrackerState } from '../src/types'

const firebase = vi.hoisted(() => ({
  readState: vi.fn(),
  writeState: vi.fn(),
  signInWithGoogle: vi.fn(),
  signInWithEmail: vi.fn(),
  createAccount: vi.fn(),
  resetPassword: vi.fn(),
  signOut: vi.fn(),
  subscribe: vi.fn(),
}))

vi.mock('../src/lib/firebase', async importOriginal => ({
  ...(await importOriginal<typeof FirebaseModule>()),
  firebaseEnabled: true,
  loadFirebaseAuth: vi.fn(async () => ({
    subscribe: firebase.subscribe,
    signInWithGoogle: firebase.signInWithGoogle,
    signInWithEmail: firebase.signInWithEmail,
    createAccount: firebase.createAccount,
    resetPassword: firebase.resetPassword,
    signOut: firebase.signOut,
  })),
  loadFirebaseFirestore: vi.fn(async () => ({
    readState: firebase.readState,
    writeState: firebase.writeState,
  })),
}))

const data = masterDataRaw as unknown as MasterData
const account = { uid: 'seed-cadet-01', email: 'squall@balamb.test' } as User

let host: HTMLElement
let root: Root
let authChanged: (user: User | null) => void

function cloudDocument(state: TrackerState) {
  return {
    metadata: { fromCache: false, hasPendingWrites: false },
    data: () => ({ state, checked: state.completedItems, schemaVersion: 2 }),
  }
}

beforeEach(() => {
  ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  localStorage.clear()
  vi.clearAllMocks()
  authChanged = () => {}
  firebase.subscribe.mockImplementation((callback: (user: User | null) => void) => {
    authChanged = callback
    return () => {}
  })
  firebase.writeState.mockResolvedValue(undefined)
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

describe('FFVIII local companion store & strict cloud sync isolation', () => {
  it('never overwrites playstyle, focusMode, or local route pickups during cloud hydration or conflict adoption', async () => {
    const store = createCompanionStore()
    store.update({
      playstyle: 'story',
      focusMode: true,
      currentLabel: 'Disc 1 — The Timber Mission',
      nextCutoff: 'Disc 1 · Timber / Journalist Cutoff (3 open)',
    })
    store.setRoutePickup('route-shop-timber-pet-pals', true)

    // Pre-seed conflicting local tracker progress so cloud sign-in triggers a real conflict + cloud adoption.
    const localProgress = createDefaultTrackerState(data)
    localProgress.completedItems['miss-girl-next-door-5a6b50'] = true
    localStorage.setItem('ffviii-tracker-v2', JSON.stringify(localProgress))

    const cloudProgress = createDefaultTrackerState(data)
    cloudProgress.completedItems['miss-siren-elvoret'] = true
    cloudProgress.completedItems['ach-siren'] = true
    firebase.readState.mockResolvedValue(cloudDocument(cloudProgress))

    let resolveConflictFn!: (choice: 'local' | 'cloud' | 'merge') => Promise<void>
    let hasConflict = false
    let trackerCompleted: Record<string, boolean> = {}
    let companionApi!: CompanionHookResult

    function Harness() {
      const tracker = useTracker(data)
      hasConflict = tracker.syncConflict !== null
      resolveConflictFn = tracker.resolveSyncConflict
      trackerCompleted = tracker.state.completedItems
      companionApi = useCompanion(store)
      return null
    }

    await act(async () => root.render(createElement(Harness)))
    await act(async () => {
      authChanged(account)
      await Promise.resolve()
      await Promise.resolve()
    })

    // Conflict detected — adopt cloud state explicitly!
    expect(hasConflict).toBe(true)
    await act(async () => {
      await resolveConflictFn('cloud')
    })

    // Cloud progress adopted into tracker
    expect(trackerCompleted['miss-siren-elvoret']).toBe(true)
    expect(trackerCompleted['miss-girl-next-door-5a6b50']).toBeUndefined()


    // Companion key ff-guides:companion:ff8 MUST remain 100% intact!
    expect(companionApi.state.playstyle).toBe('story')
    expect(companionApi.state.focusMode).toBe(true)
    expect(companionApi.state.checkedRoutePickups['route-shop-timber-pet-pals']).toBe(true)

    const rawStored = JSON.parse(localStorage.getItem(COMPANION_STORAGE_KEY) ?? '{}')
    expect(rawStored.playstyle).toBe('story')
    expect(rawStored.focusMode).toBe(true)
    expect(rawStored.checkedRoutePickups['route-shop-timber-pet-pals']).toBe(true)
  })

  it('survives blocked window.localStorage getter and syncs across tabs via storage events', () => {
    // 1. Blocked storage fallback
    const blockedStore = createCompanionStore(() => ({ storage: null, events: null }))
    expect(blockedStore.getSnapshot().playstyle).toBe('100%')
    blockedStore.update({ playstyle: 'platinum', focusMode: true })
    expect(blockedStore.getSnapshot().playstyle).toBe('platinum')
    expect(blockedStore.getSnapshot().focusMode).toBe(true)

    // 2. Cross-tab storage sync
    const backing = new Map<string, string>()
    const listeners = new Set<(event: Event) => void>()
    const sharedHost = {
      storage: {
        getItem: (key: string) => backing.get(key) ?? null,
        setItem: (key: string, value: string) => {
          backing.set(key, value)
        },
      },
      events: {
        addEventListener: (_type: string, fn: EventListenerOrEventListenerObject) => {
          if (typeof fn === 'function') listeners.add(fn)
        },
        removeEventListener: (_type: string, fn: EventListenerOrEventListenerObject) => {
          if (typeof fn === 'function') listeners.delete(fn)
        },
      },
    }

    const tabA = createCompanionStore(() => sharedHost)
    const tabB = createCompanionStore(() => sharedHost)
    const onTabBChange = vi.fn()
    const unsubscribe = tabB.subscribe(onTabBChange)

    tabA.update({ playstyle: 'story', focusMode: true })
    for (const listener of listeners) {
      listener(new StorageEvent('storage', { key: COMPANION_STORAGE_KEY }))
    }

    expect(onTabBChange).toHaveBeenCalledTimes(1)
    expect(tabB.getSnapshot().playstyle).toBe('story')
    expect(tabB.getSnapshot().focusMode).toBe(true)
    unsubscribe()
  })
})

describe('FFVIII playstyle completion recalculation & recovery badges', () => {
  it('recalculates completion percentages across Story, Platinum, and True 100% without hiding permanent missables or PONR', () => {
    const completed: Record<string, boolean> = {
      'ach-first-salary': true,
      'miss-battle-meter-magical-lamp-325705': true,
      'miss-location-displayer-7d6b56': true,
    }
    const story = computePlaystyleSummary(data, completed, {}, 'story')
    const platinum = computePlaystyleSummary(data, completed, {}, 'platinum')
    const true100 = computePlaystyleSummary(data, completed, {}, '100%')

    expect(story.totalTracked).toBeGreaterThan(0)
    expect(story.totalTracked).toBeLessThan(platinum.totalTracked)
    expect(platinum.totalTracked).toBeLessThan(true100.totalTracked)
    expect(story.overallPct).toBeGreaterThan(platinum.overallPct)
    expect(platinum.overallPct).toBeGreaterThan(true100.overallPct)

    // Hard invariant: every permanent missable and Point of No Return remains visible in Story mode
    const allCps = data.chapters.flatMap(ch => ch.checkpoints)
    const permanentCps = allCps.filter(cp => isPermanentMissable(cp))
    expect(permanentCps.length).toBeGreaterThanOrEqual(20)
    for (const cp of permanentCps) {
      expect(isCheckpointVisibleInPlaystyle(cp, 'story')).toBe(true)
      expect(isCheckpointVisibleInPlaystyle(cp, 'platinum')).toBe(true)
      expect(isCheckpointVisibleInPlaystyle(cp, '100%')).toBe(true)
    }

    // Shared alias & legacy-pickup helpers keep summary, chapter progress, and gates consistent
    const aliasCompleted: Record<string, boolean> = {
      'ach-siren': true,
      'miss-magic-miner-draw-points': true,
    }
    const seedExamChapter = data.chapters.find(ch => ch.id === 'd1-the-seed-exam')!
    const missileChapter = data.chapters.find(ch => ch.id === 'd2-missile-base')!
    expect(
      computeChapterPlaystyleProgress(seedExamChapter, aliasCompleted, {}, '100%').done,
    ).toBeGreaterThanOrEqual(2)
    expect(
      computeChapterPlaystyleProgress(missileChapter, aliasCompleted, {}, '100%').done,
    ).toBeGreaterThanOrEqual(3)

    // Recovery status distinguishes Disc 4 Recoverable GFs from Permanent missables
    expect(getCheckpointRecoveryInfo({ id: 'miss-siren-elvoret', type: 'missable' })?.status).toBe('recoverable-disc4')
    expect(getCheckpointRecoveryInfo({ id: 'miss-carbuncle-iguion', type: 'missable' })?.status).toBe('recoverable-disc4')
    expect(getCheckpointRecoveryInfo({ id: 'miss-leviathan-norg', type: 'missable' })?.status).toBe('recoverable-disc4')
    expect(getCheckpointRecoveryInfo({ id: 'miss-pandemona', type: 'missable' })?.status).toBe('recoverable-disc4')
    expect(getCheckpointRecoveryInfo({ id: 'miss-cerberus', type: 'missable' })?.status).toBe('recoverable-disc4')
    expect(getCheckpointRecoveryInfo({ id: 'miss-alexander', type: 'missable' })?.status).toBe('recoverable-disc4')
    expect(getCheckpointRecoveryInfo({ id: 'miss-eden-5ff6f4', type: 'missable' })?.status).toBe('recoverable-disc4')
    expect(getCheckpointRecoveryInfo({ id: 'miss-location-displayer-7d6b56', type: 'missable' })?.status).toBe('permanent')
    expect(getCheckpointRecoveryInfo({ id: 'miss-end-of-disc-3-d3f342', type: 'missable' })?.status).toBe('permanent')
  })
})

describe('FFVIII Pre-Cutoff Gates & Gate Release Invariant', () => {
  it('validates all inline placements and keeps gates OPEN whenever any checkpoint or 100% route pickup is skipped', () => {
    const chapterIds = new Set(data.chapters.map(ch => ch.id))
    const enemyIds = new Set(data.lookup.enemies.map(enemy => enemy.id))
    const shopIds = new Set((data.lookup.shops ?? []).map(shop => shop.id))

    for (const stop of INLINE_SHOP_STOPS) {
      expect(chapterIds.has(stop.chapterId)).toBe(true)
      for (const shopId of stop.shopIds) expect(shopIds.has(shopId)).toBe(true)
    }
    for (const group of INLINE_DRAW_POINTS) expect(chapterIds.has(group.chapterId)).toBe(true)
    for (const rule of INLINE_CARD_RULES) expect(chapterIds.has(rule.chapterId)).toBe(true)
    for (const boss of STANDALONE_BOSS_PLACEMENTS) {
      expect(chapterIds.has(boss.chapterId)).toBe(true)
      expect(enemyIds.has(boss.enemyId)).toBe(true)
    }

    // Every Pre-Cutoff Gate references valid chapters and known route pickups
    const pickupIdSet = new Set(ROUTE_PICKUPS.map(p => p.id))
    for (const gate of PRE_CUTOFF_GATES) {
      expect(chapterIds.has(gate.chapterId)).toBe(true)
      for (const pickupId of gate.routePickupIds ?? []) {
        expect(pickupIdSet.has(pickupId)).toBe(true)
      }
    }

    // Every ROUTE_PICKUPS entry renders an interactive checkbox inside its own chapterId
    const renderedInOwnChapter = new Set<string>()
    for (const stop of INLINE_SHOP_STOPS) {
      for (const id of stop.routePickupIds) {
        const pickup = ROUTE_PICKUPS.find(item => item.id === id)
        if (pickup?.chapterId === stop.chapterId) renderedInOwnChapter.add(id)
      }
    }
    for (const group of INLINE_DRAW_POINTS) {
      for (const pt of group.points) {
        const pickup = ROUTE_PICKUPS.find(item => item.id === pt.routePickupId)
        if (pickup?.chapterId === group.chapterId) renderedInOwnChapter.add(pt.routePickupId)
      }
    }
    for (const gate of PRE_CUTOFF_GATES) {
      for (const id of gate.routePickupIds ?? []) {
        const pickup = ROUTE_PICKUPS.find(item => item.id === id)
        if (pickup?.chapterId === gate.chapterId) renderedInOwnChapter.add(id)
      }
    }
    for (const pickup of ROUTE_PICKUPS) {
      expect(renderedInOwnChapter.has(pickup.id)).toBe(true)
    }

    // Disc 3 Lunatic Pandora Point of No Return gate release invariant in True 100%
    const disc3Gate = PRE_CUTOFF_GATES.find(g => g.id === 'gate-d3-lunatic-pandora-ponr')!
    expect(disc3Gate).toBeDefined()

    const allCpsChecked: Record<string, boolean> = {}
    for (const id of disc3Gate.checkpointIds) allCpsChecked[id] = true
    for (const sqId of disc3Gate.sidequestIds ?? []) allCpsChecked[`sidequest-${sqId}`] = true
    const allBlueMagic: Record<string, boolean> = {}
    for (const bmId of disc3Gate.blueMagicIds ?? []) allBlueMagic[bmId] = true

    const allPickupsExceptOne: Record<string, true> = {}
    for (const pickup of ROUTE_PICKUPS) {
      if (pickup.id !== 'route-callshop-johnny') allPickupsExceptOne[pickup.id] = true
    }

    // Skipping ONE local route pickup (Johnny's Call-Shop registration) MUST keep the gate OPEN!
    const skippedEval = evaluatePreCutoffGate(disc3Gate, data, allCpsChecked, allPickupsExceptOne, '100%', allBlueMagic)
    expect(skippedEval.safeToAdvance).toBe(false)
    expect(skippedEval.remaining.map(item => item.id)).toEqual(['route-callshop-johnny'])

    // Checking that final pickup flips the gate cleanly to Safe to Advance and exposes reversible undo!
    const fullPickups: Record<string, true> = { ...allPickupsExceptOne, 'route-callshop-johnny': true }
    const clearEval = evaluatePreCutoffGate(disc3Gate, data, allCpsChecked, fullPickups, '100%', allBlueMagic)
    expect(clearEval.safeToAdvance).toBe(true)
    expect(clearEval.remaining).toHaveLength(0)
    expect(clearEval.checkedLocalRouteItems.some(item => item.id === 'route-callshop-johnny')).toBe(true)

    // Skipping ONE permanent missable checkpoint in Story mode MUST also keep the Disc 1 Timber gate OPEN!
    const timberGate = PRE_CUTOFF_GATES.find(g => g.id === 'gate-d1-timber-deling')!
    const timberPartial: Record<string, boolean> = {
      'miss-angelo-recover-angelo-reverse-db52fb': true,
      'miss-pet-nametag-2-21588b': true,
      // intentionally skipping miss-girl-next-door-5a6b50
    }
    const timberEval = evaluatePreCutoffGate(timberGate, data, timberPartial, {}, 'story')
    expect(timberEval.safeToAdvance).toBe(false)
    expect(timberEval.remaining.map(item => item.id)).toEqual(['miss-girl-next-door-5a6b50'])
  })
})

describe('FFVIII Boss Quick-Cards, GuideView inline companion UI & Wake Lock', () => {
  it('builds verified Boss Quick-Cards from normalized lookup.enemies for key bosses', () => {
    const byId = new Map(data.lookup.enemies.map(e => [e.id, e]))

    const elvoret = buildBossQuickCard(byId.get('enemy-elvoret')!)
    expect(elvoret.mustDraw.join(' ')).toMatch(/Siren/i)
    expect(elvoret.killMoveWarning.join(' ')).toMatch(/Storm Breath/i)
    expect(elvoret.recovery).toBe('recoverable-disc4')

    const iguion = buildBossQuickCard(byId.get('enemy-iguion')!)
    expect(iguion.weakness.join(' ')).toMatch(/Earth/i)
    expect(iguion.mustDraw.join(' ')).toMatch(/Carbuncle/i)
    expect(iguion.killMoveWarning.join(' ')).toMatch(/Magma Breath/i)
    expect(iguion.killMoveWarning.join(' ')).toMatch(/Junction Break to ST-Def.*Soft/i)
    expect(iguion.killMoveWarning.join(' ')).not.toMatch(/Golden Needles/i)

    const norg = buildBossQuickCard(byId.get('enemy-norg')!)
    expect(norg.mustMugOrDrop.join(' ')).toMatch(/Circlet \(Mag\+20%\)/)

    const adel = buildBossQuickCard(byId.get('enemy-adel')!)
    expect(adel.immuneOrAbsorb.join(' ')).toMatch(/Absorbs Holy/i)
    expect(adel.killMoveWarning.join(' ')).toMatch(/Rinoa/i)

    const omega = buildBossQuickCard(byId.get('enemy-omega-weapon')!)
    expect(omega.immuneOrAbsorb.join(' ')).toMatch(/ALL 8 Elements/i)
    expect(omega.killMoveWarning.join(' ')).toMatch(/Terra Break/i)
  })

  it('renders Inline Shop disclosures, Boss Quick-Cards, Pre-Cutoff Gates & Focus Mode with zero inline styles', async () => {
    const timberChapter = data.chapters.find(ch => ch.id === 'd1-the-timber-mission')!
    const nextCutoff = evaluatePreCutoffGate(
      PRE_CUTOFF_GATES.find(g => g.id === 'gate-d1-timber-deling')!,
      data,
      {},
      {},
      '100%',
    )

    await act(async () => {
      root.render(
        createElement(GuideView, {
          chapter: timberChapter,
          completedItems: {},
          onToggleItem: vi.fn(),
          enemies: data.lookup.enemies,
          shops: data.lookup.shops ?? [],
          items: data.lookup.items,
          refinement: data.lookup.refinement,
          sidequests: SIDEQUESTS,
          learnedBlueMagic: { 'laser-eye': true },
          availableBlueMagicIds: new Set(['laser-eye']),
          onToggleBlueMagic: vi.fn(),
          masterData: data,
          playstyle: '100%',
          onChangePlaystyle: vi.fn(),
          focusMode: false,
          onToggleFocusMode: vi.fn(),
          checkedRoutePickups: {},
          onToggleRoutePickup: vi.fn(),
          nextCutoff,
        }),
      )
    })

    // Timber Pet Shop disclosure, Gerogero Boss Quick-Card, and Timber Pre-Cutoff Gate all render inline!
    const petShop = host.querySelector<HTMLDetailsElement>('[data-testid="inline-shop-shop-stop-timber-pet"]')!
    expect(petShop.textContent).toContain('Pet Pals Vol. 3')
    expect(petShop.textContent).toContain('1,000 Gil')
    expect(petShop.textContent).toContain('Visit Timber Pet Shop')
    expect(petShop.textContent).not.toMatch(/Call Shop|Familiar|Angelo Search/)
    expect(host.querySelector('[data-testid="boss-quick-card-enemy-gerogero"]')).not.toBeNull()
    expect(host.querySelector('[data-testid="pre-cutoff-gate-gate-d1-timber-deling"]')).not.toBeNull()

    // Strict zero inline [style] DOM invariant
    expect(host.querySelectorAll('[style]').length).toBe(0)

    // Focus Mode isolates current step with thumb-friendly Prev & Complete Step & Advance controls
    await act(async () => {
      root.render(
        createElement(GuideView, {
          chapter: timberChapter,
          completedItems: {},
          onToggleItem: vi.fn(),
          enemies: data.lookup.enemies,
          shops: data.lookup.shops ?? [],
          items: data.lookup.items,
          refinement: data.lookup.refinement,
          sidequests: SIDEQUESTS,
          learnedBlueMagic: { 'laser-eye': true },
          availableBlueMagicIds: new Set(['laser-eye']),
          onToggleBlueMagic: vi.fn(),
          masterData: data,
          playstyle: '100%',
          onChangePlaystyle: vi.fn(),
          focusMode: true,
          onToggleFocusMode: vi.fn(),
          checkedRoutePickups: {},
          onToggleRoutePickup: vi.fn(),
          nextCutoff,
        }),
      )
    })

    expect(host.querySelector('[data-testid="ff8-focus-step-header"]')).not.toBeNull()
    expect(host.querySelector('[data-testid="ff8-focus-sticky-bar"]')).not.toBeNull()
    expect(host.textContent).toContain('Complete Step & Advance →')
    expect(host.querySelectorAll('[style]').length).toBe(0)
  })

  it('renders the Doomtrain ingredient matrix as a three-column table', async () => {
    const chapter = data.chapters.find(ch => ch.id === 'd3-journey-to-the-silent-country')!

    await act(async () => {
      root.render(createElement(GuideView, {
        chapter,
        completedItems: {},
        onToggleItem: vi.fn(),
        items: data.lookup.items,
        refinement: data.lookup.refinement,
        learnedBlueMagic: {},
        availableBlueMagicIds: new Set<string>(),
        onToggleBlueMagic: vi.fn(),
      }))
    })

    const table = [...host.querySelectorAll('table')].find(candidate =>
      candidate.tHead?.textContent?.includes('Enemy farm route'),
    )
    const rows = Array.from(table?.tBodies[0]?.rows ?? [], row =>
      Array.from(row.cells, cell => cell.textContent?.trim()),
    )
    expect(rows).toEqual([
      ['Steel Pipe', expect.stringContaining('6 Elastoid Cards'), expect.stringContaining('Wendigo')],
      ['Remedy+', expect.stringContaining('60 Remedies'), expect.stringContaining('Med LV Up')],
      ['Malboro Tentacle', expect.stringContaining('24 Malboro Cards'), expect.stringContaining('Grandidi Forest')],
    ])
  })

  it('reaches 100% in ChecklistView when all True 100% trackables including Blue Magic are complete', async () => {
    const completedItems: Record<string, boolean> = {}
    for (const ch of data.chapters) {
      for (const cp of ch.checkpoints) completedItems[cp.id] = true
    }
    for (const gf of data.lookup.gfs) completedItems[gf.id] = true
    for (const card of data.lookup.cards) completedItems[card.id] = true
    for (const sq of SIDEQUESTS) completedItems[`sidequest-${sq.id}`] = true

    const checkedRoutePickups: Record<string, true> = {}
    for (const pickup of ROUTE_PICKUPS) checkedRoutePickups[pickup.id] = true

    const learnedBlueMagic: Record<string, boolean> = {}
    for (const ability of BLUE_MAGIC) learnedBlueMagic[ability.id] = true

    const expected = computePlaystyleSummary(
      data,
      completedItems,
      checkedRoutePickups,
      '100%',
      learnedBlueMagic,
    )
    expect(expected.blueMagicDone).toBe(15)
    expect(expected.blueMagicTotal).toBe(15)
    expect(expected.overallPct).toBe(100)

    await act(async () => {
      root.render(
        createElement(ChecklistView, {
          data,
          completedItems,
          onToggleItem: vi.fn(),
          onNavigateToChapter: vi.fn(),
          playstyle: '100%',
          onChangePlaystyle: vi.fn(),
          checkedRoutePickups,
          onToggleRoutePickup: vi.fn(),
          learnedBlueMagic,
        }),
      )
    })

    expect(host.textContent).toContain('100%')
    expect(host.querySelectorAll('[style]').length).toBe(0)
  })

  it('acquires, re-acquires on visibilitychange, and releases Screen Wake Lock cleanly', async () => {
    const release = vi.fn(async () => {})
    const request = vi.fn(async () => ({
      released: false,
      release,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const originalWakeLock = Object.getOwnPropertyDescriptor(navigator, 'wakeLock')
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: { request },
    })
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    })

    let hookResult!: WakeLockResult
    function WakeHarness({ enabled }: { enabled: boolean }) {
      hookResult = useWakeLock(enabled)
      return null
    }

    try {
      await act(async () => root.render(createElement(WakeHarness, { enabled: true })))
      expect(hookResult.supported).toBe(true)
      expect(hookResult.status).toBe('active')
      expect(request).toHaveBeenCalledWith('screen')

      // Hide tab → releases sentinel
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'))
      })
      expect(release).toHaveBeenCalledTimes(1)

      // Show tab again → re-acquires screen wake lock
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'))
        await Promise.resolve()
      })
      expect(request).toHaveBeenCalledTimes(2)

      // Toggle off → releases cleanly
      await act(async () => root.render(createElement(WakeHarness, { enabled: false })))
      expect(release).toHaveBeenCalledTimes(2)
      expect(hookResult.status).toBe('idle')
    } finally {
      if (originalWakeLock) {
        Object.defineProperty(navigator, 'wakeLock', originalWakeLock)
      } else {
        Reflect.deleteProperty(navigator, 'wakeLock')
      }
    }
  })
})
