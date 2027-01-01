import { Suspense, lazy, useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react'
import {
  ArrowLeft,
  Download,
  Search,
  Menu,
  Moon,
  Sun,
  X,
  NotebookPen,
} from 'lucide-react'
import { cn, discLabel } from './lib/utils'
import { useTracker } from './hooks/useTracker'
import { useCompanion } from './hooks/useCompanion'
import { useSearch } from './hooks/useSearch'
import {
  computeChapterPlaystyleProgress,
  evaluateCutoffs,
  findNextUnresolvedCutoff,
} from './data/companionData'
import { Sidebar } from './components/layout/Sidebar'
import { ContextPanel, computeSeedSummary } from './components/layout/ContextPanel'
import { CommandWindow, FF8_COMMAND_BY_ID, SeedTelemetryBox } from './components/layout/CommandWindow'
import { BottomNav } from './components/layout/BottomNav'
import { CommandPalette } from './components/ui/CommandPalette'
import { NotesDrawer } from './components/ui/NotesDrawer'
import { SupportLinks } from './components/ui/SupportLinks'
import { GardenMark } from './components/ui/GardenMark'
import { AuthControl } from './components/ui/AuthControl'
import { BackupModal } from './components/ui/BackupModal'
import { SyncConflictModal } from './components/ui/SyncConflictModal'
import { useDialogA11y } from './components/ui/useDialogA11y'
import { GuideView } from './components/views/GuideView'
import { ChecklistView } from './components/views/ChecklistView'
import { SidequestView } from './components/views/SidequestView'
import { GFView } from './components/views/GFView'
import { CardView } from './components/views/CardView'
import { RefinementView } from './components/views/RefinementView'
import { ItemsView } from './components/views/ItemsView'
import { AbilitiesView } from './components/views/AbilitiesView'
import { PlayerView } from './components/views/PlayerView'
import type { MasterData, ViewMode } from './types'
import masterDataRaw from './data/ff8_master.json'
import { SIDEQUESTS } from './data/sidequests'
import { createProgressLabeler } from './lib/progressLabels'
import { createPartyLevelContext } from './lib/enemyLevelData'
import {
  createCanonicalEnemyLookup,
  loadCompactBestiary,
  type CompactBestiaryData,
} from './lib/bestiaryData'
import {
  buildItemByNormalizedName,
  buildItemEnemySources,
  normalizeLookupName,
} from './lib/itemLootIndex'
import {
  blueMagicAvailableByProgression,
  gfIdsAvailableByProgression,
  magicAvailableByProgression,
} from './lib/progression'

const BestiaryView = lazy(() =>
  import('./components/views/BestiaryView').then(m => ({ default: m.BestiaryView })),
)

const THEME_STORAGE_KEY = 'ffviii-theme'
type ThemeMode = 'dark' | 'light'

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark'
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

const baseData = masterDataRaw as unknown as MasterData
const VIEW_MODES: ViewMode[] = [
  'guide',
  'checklist',
  'sidequests',
  'cards',
  'gfs',
  'abilities',
  'refinement',
  'items',
  'bestiary',
  'player',
]
const initialChapterId =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('chapter')
    : null
const initialView =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('view')
    : null

const DISC_COLORS: Record<number, string> = {
  1: 'text-sky-400',
  2: 'text-indigo-400',
  3: 'text-violet-400',
  4: 'text-amber-400',
}

const BOSS_HEADER_RE = /^\*\*Boss:/m

export default function App() {
  const [compactBestiary, setCompactBestiary] = useState<CompactBestiaryData | null>(null)
  const [bestiaryError, setBestiaryError] = useState(false)
  const [bestiaryLoadAttempt, setBestiaryLoadAttempt] = useState(0)
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme)
  const [view, setView] = useState<ViewMode>(
    VIEW_MODES.includes(initialView as ViewMode) ? (initialView as ViewMode) : 'guide',
  )
  const [activeChapterId, setActiveChapterId] = useState(
    baseData.chapters.find(c => c.id === initialChapterId)?.id ??
      baseData.chapters.find(c => c.id === 'r0-about')?.id ??
      baseData.chapters[0]?.id ??
      '',
  )
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [hoveredView, setHoveredView] = useState<ViewMode | null>(null)
  const [notesOpen, setNotesOpen] = useState(false)
  const [backupOpen, setBackupOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [bestiaryTarget, setBestiaryTarget] = useState<{ id: string; seq: number } | null>(null)
  const [itemsTarget, setItemsTarget] = useState<{ id: string; kind: 'item' | 'weapon'; seq: number } | null>(null)
  const [pendingGateId, setPendingGateId] = useState<string | null>(null)

  const shellRef = useRef<HTMLDivElement>(null)
  const notesWrapperRef = useRef<HTMLDivElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const mobileDrawerRef = useRef<HTMLDivElement>(null)
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null)
  const backupTriggerRef = useRef<HTMLButtonElement>(null)
  const targetSeqRef = useRef(0)
  const viewScrollPositions = useRef<Partial<Record<ViewMode, number>>>({})
  const pendingScrollRestore = useRef<ViewMode | null>(null)

  // Fetch the compact ~225 KB canonical bestiary JSON cleanly (retryable on error).
  useEffect(() => {
    let active = true
    setBestiaryError(false)
    loadCompactBestiary()
      .then(dataset => {
        if (active) {
          setCompactBestiary(dataset)
          setBestiaryError(false)
        }
      })
      .catch(() => {
        if (active) setBestiaryError(true)
      })
    return () => {
      active = false
    }
  }, [bestiaryLoadAttempt])

  const retryBestiaryLoad = useCallback(() => {
    setBestiaryLoadAttempt(n => n + 1)
  }, [])

  // Apply Dark / Light theme classes and persist preference.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('light', theme === 'light')
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }, [theme])

  const data = useMemo<MasterData>(() => {
    if (!compactBestiary) return baseData
    return {
      ...baseData,
      lookup: {
        ...baseData.lookup,
        enemies: createCanonicalEnemyLookup(baseData.lookup.enemies, compactBestiary),
      },
    }
  }, [compactBestiary])

  // Pass stable baseData so resolving compactBestiary never tears down Firebase Auth subscription.
  const tracker = useTracker(baseData)
  // Companion settings live strictly in localStorage (ff-guides:companion:ff8) outside cloud sync.
  const companion = useCompanion()
  const search = useSearch(data, SIDEQUESTS)
  const formatProgressLabel = useMemo(() => createProgressLabeler(baseData, SIDEQUESTS), [])
  const itemByNormalizedName = useMemo(() => buildItemByNormalizedName(baseData.lookup.items), [])
  const itemEnemySources = useMemo(
    () => buildItemEnemySources(compactBestiary, baseData.lookup.items),
    [compactBestiary],
  )

  const mobileSidebarBlocking = sidebarOpen && view === 'guide'
  const isModalBlocking =
    search.open ||
    backupOpen ||
    authModalOpen ||
    Boolean(tracker.syncConflict) ||
    mobileSidebarBlocking

  useLayoutEffect(() => {
    for (const node of [shellRef.current, notesWrapperRef.current]) {
      const el = node as (HTMLDivElement & { inert?: boolean }) | null
      if (!el) continue
      el.inert = isModalBlocking
      if (isModalBlocking) {
        el.setAttribute('aria-hidden', 'true')
      } else {
        el.removeAttribute('aria-hidden')
      }
    }
  }, [isModalBlocking])

  useDialogA11y({
    open: mobileSidebarBlocking,
    dialogRef: mobileDrawerRef,
    onClose: () => setSidebarOpen(false),
    returnFocusRef: mobileMenuButtonRef,
  })

  // Close mobile sidebar if viewport grows to desktop width.
  useEffect(() => {
    if (!sidebarOpen) return
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setSidebarOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [sidebarOpen])


  const activeChapterIdx = data.chapters.findIndex(c => c.id === activeChapterId)
  const activeChapter = data.chapters[activeChapterIdx] ?? data.chapters[0]
  const prevChapter = activeChapterIdx > 0 ? data.chapters[activeChapterIdx - 1] : null
  const nextChapter = activeChapterIdx < data.chapters.length - 1 ? data.chapters[activeChapterIdx + 1] : null
  const hasNotes = Object.values(tracker.state.notes).some(value => value.trim().length > 0)
  const playerCharacters = useMemo(() => baseData.lookup.characters ?? [], [])

  const partyContext = useMemo(
    () =>
      createPartyLevelContext(
        playerCharacters
          .filter(character => tracker.state.activeParty[character.id])
          .map(character => character.id),
        tracker.state.characterLevels,
      ),
    [playerCharacters, tracker.state.activeParty, tracker.state.characterLevels],
  )

  const availableMagicIds = useMemo(
    () =>
      magicAvailableByProgression(
        data.chapters,
        tracker.state.progressionChapterId,
        data.lookup.enemies,
        data.lookup.magic ?? [],
        partyContext,
      ),
    [data.chapters, data.lookup.enemies, data.lookup.magic, tracker.state.progressionChapterId, partyContext],
  )
  const availableGFIds = useMemo(
    () => gfIdsAvailableByProgression(baseData.chapters, tracker.state.progressionChapterId, baseData.lookup.gfs),
    [tracker.state.progressionChapterId],
  )
  const availableBlueMagicIds = useMemo(
    () => blueMagicAvailableByProgression(baseData.chapters, tracker.state.progressionChapterId),
    [tracker.state.progressionChapterId],
  )
  const visibleGFIds = useMemo(
    () =>
      new Set(
        baseData.lookup.gfs
          .filter(gf => tracker.state.completedItems[gf.id] || availableGFIds.has(gf.id))
          .map(gf => gf.id),
      ),
    [availableGFIds, tracker.state.completedItems],
  )

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    params.set('chapter', activeChapterId)
    if (view === 'guide') params.delete('view')
    else params.set('view', view)

    const query = params.toString()
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (nextUrl !== currentUrl) window.history.replaceState(null, '', nextUrl)
  }, [activeChapterId, view])

  const openSearch = search.openSearch
  const closeSearch = search.closeSearch

  // Cmd/Ctrl+K global search shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (backupOpen || authModalOpen || Boolean(tracker.syncConflict)) return
        e.preventDefault()
        openSearch()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [openSearch, backupOpen, authModalOpen, tracker.syncConflict])

  // Local-only render audit hook for scripts/auditRenderedRoutes.mjs.
  useEffect(() => {
    if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) return
    const w = window as typeof window & {
      __FF8_CHAPTERS__?: Array<{ id: string; title: string; disc: number }>
      __FF8_SET_CHAPTER__?: (id: string) => void
    }
    w.__FF8_CHAPTERS__ = baseData.chapters.map(({ id, title, disc }) => ({ id, title, disc }))
    w.__FF8_SET_CHAPTER__ = (id: string) => {
      setActiveChapterId(id)
      setView('guide')
    }
    return () => {
      delete w.__FF8_CHAPTERS__
      delete w.__FF8_SET_CHAPTER__
    }
  }, [])

  // ← / → arrow-key chapter navigation (guide view only, not while typing or in dialogs)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (view !== 'guide') return
      if (isModalBlocking || notesOpen) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
      if (e.key === 'ArrowLeft' && prevChapter) setActiveChapterId(prevChapter.id)
      if (e.key === 'ArrowRight' && nextChapter) setActiveChapterId(nextChapter.id)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [view, prevChapter, nextChapter, isModalBlocking, notesOpen])

  const selectView = useCallback(
    (nextView: ViewMode) => {
      if (nextView === view) return
      if (mainRef.current) viewScrollPositions.current[view] = mainRef.current.scrollTop
      pendingScrollRestore.current = nextView
      setHoveredView(null)
      if (nextView !== 'bestiary') setBestiaryTarget(null)
      if (nextView !== 'items') setItemsTarget(null)
      setView(nextView)
    },
    [view],
  )

  const openBestiaryEnemy = useCallback(
    (enemyId: string) => {
      targetSeqRef.current += 1
      setBestiaryTarget({ id: enemyId, seq: targetSeqRef.current })
      setItemsTarget(null)
      setHoveredView(null)
      if (view !== 'bestiary') {
        if (mainRef.current) viewScrollPositions.current[view] = mainRef.current.scrollTop
        pendingScrollRestore.current = 'bestiary'
        setView('bestiary')
      }
    },
    [view],
  )

  const openInventoryTarget = useCallback(
    (id: string, kind: 'item' | 'weapon') => {
      targetSeqRef.current += 1
      setItemsTarget({ id, kind, seq: targetSeqRef.current })
      setBestiaryTarget(null)
      setHoveredView(null)
      if (view !== 'items') {
        if (mainRef.current) viewScrollPositions.current[view] = mainRef.current.scrollTop
        pendingScrollRestore.current = 'items'
        setView('items')
      }
    },
    [view],
  )

  const openItemByName = useCallback(
    (itemName: string) => {
      const found = itemByNormalizedName.get(normalizeLookupName(itemName))
      if (!found) return
      openInventoryTarget(found.id, 'item')
    },
    [itemByNormalizedName, openInventoryTarget],
  )

  const handleSearchSelect = useCallback(
    (result: { type: string; chapterId?: string; id: string }) => {
      closeSearch()
      if (result.type === 'chapter') {
        setActiveChapterId(result.id)
        selectView('guide')
      } else if (result.type === 'sidequest') {
        selectView('sidequests')
      } else if (result.chapterId) {
        setActiveChapterId(result.chapterId)
        selectView('guide')
      } else if (result.type === 'card') {
        selectView('cards')
      } else if (result.type === 'gf') {
        selectView('gfs')
      } else if (result.type === 'ability') {
        selectView('abilities')
      } else if (result.type === 'refinement') {
        selectView('refinement')
      } else if (result.type === 'magic') {
        setActiveChapterId('r0-magic-reference')
        selectView('guide')
      } else if (result.type === 'item') {
        openInventoryTarget(result.id, 'item')
      } else if (result.type === 'weapon') {
        openInventoryTarget(result.id, 'weapon')
      } else if (result.type === 'enemy') {
        openBestiaryEnemy(result.id)
      }
    },
    [closeSearch, selectView, openInventoryTarget, openBestiaryEnemy],
  )

  const handleSelectChapter = useCallback(
    (id: string) => {
      setActiveChapterId(id)
      selectView('guide')
      setSidebarOpen(false)
    },
    [selectView],
  )

  const navigateToChapter = useCallback(
    (id: string) => {
      setActiveChapterId(id)
      selectView('guide')
    },
    [selectView],
  )

  const navigateChapter = useCallback((id: string) => {
    setActiveChapterId(id)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  useLayoutEffect(() => {
    if (pendingScrollRestore.current !== view) return
    if (mainRef.current) mainRef.current.scrollTop = viewScrollPositions.current[view] ?? 0
    pendingScrollRestore.current = null
  }, [view])

  const chapterProgress = useCallback(
    (chapterId: string) => {
      const ch = baseData.chapters.find(candidate => candidate.id === chapterId)
      if (!ch) return 0
      return computeChapterPlaystyleProgress(
        ch,
        tracker.state.completedItems,
        companion.state.checkedRoutePickups,
        companion.state.playstyle,
      ).pct
    },
    [tracker.state.completedItems, companion.state.checkedRoutePickups, companion.state.playstyle],
  )

  const seedSummary = useMemo(
    () =>
      computeSeedSummary(
        data,
        tracker.state.completedItems,
        companion.state.playstyle,
        companion.state.checkedRoutePickups,
        tracker.state.learnedBlueMagic,
      ),
    [
      data,
      tracker.state.completedItems,
      companion.state.playstyle,
      companion.state.checkedRoutePickups,
      tracker.state.learnedBlueMagic,
    ],
  )

  const evaluatedCutoffs = useMemo(
    () =>
      evaluateCutoffs(
        data,
        tracker.state.completedItems,
        companion.state.checkedRoutePickups,
        companion.state.playstyle,
        tracker.state.learnedBlueMagic,
      ),
    [
      data,
      tracker.state.completedItems,
      companion.state.checkedRoutePickups,
      companion.state.playstyle,
      tracker.state.learnedBlueMagic,
    ],
  )

  const nextUnresolvedCutoff = useMemo(
    () => findNextUnresolvedCutoff(activeChapter?.id ?? '', data.chapters, evaluatedCutoffs),
    [activeChapter?.id, data.chapters, evaluatedCutoffs],
  )

  const jumpToCutoffGate = useCallback((targetChapterId: string, gateId: string) => {
    setPendingGateId(gateId)
    setActiveChapterId(targetChapterId)
    selectView('guide')
  }, [selectView])

  const clearPendingGate = useCallback(() => {
    setPendingGateId(null)
  }, [])

  // Publish spoiler-safe active-run telemetry to ff-guides:companion:ff8 for the FF-Guides Hub.
  const setCompanionTelemetry = companion.setTelemetry
  useEffect(() => {
    const label = activeChapter
      ? `${discLabel(activeChapter.disc)} — ${activeChapter.title}`
      : FF8_COMMAND_BY_ID[view].locationTitle
    const cutoffText = nextUnresolvedCutoff
      ? `${nextUnresolvedCutoff.gate.shortLabel} (${nextUnresolvedCutoff.remaining.length} open)`
      : 'Safe to Advance'
    setCompanionTelemetry(label, cutoffText)
  }, [activeChapter, view, nextUnresolvedCutoff, setCompanionTelemetry])

  const resetTrackerProgress = tracker.resetAllProgress
  const clearCompanionRoutePickups = companion.clearRoutePickups
  const resetAllProgressWithCompanion = useCallback(
    (expectedAuthGen?: number) => {
      const ok = resetTrackerProgress(expectedAuthGen)
      if (ok) clearCompanionRoutePickups()
      return ok
    },
    [resetTrackerProgress, clearCompanionRoutePickups],
  )
  const activeCommand = FF8_COMMAND_BY_ID[hoveredView ?? view]
  const currentLocationLabel =
    view === 'guide' && activeChapter
      ? `${discLabel(activeChapter.disc)} — ${activeChapter.title}`
      : FF8_COMMAND_BY_ID[view].locationTitle

  const themeToggleLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
  const chapterNeedsCompactBestiary = Boolean(
    activeChapter &&
      ((activeChapter.encounters?.length ?? 0) > 0 || BOSS_HEADER_RE.test(activeChapter.content)),
  )

  return (
    <div className="min-h-screen ff8-stage">
      {/* Authentic PS1 FFVIII modular metallic menu shell: ONE <main>, ONE <AuthControl>, zero duplicate mounts */}
      <div
        ref={shellRef}
        className={cn(
          'flex h-dvh flex-col overflow-hidden lg:grid lg:h-screen lg:gap-[3px] lg:p-[3px] lg:ff8-shell-grid',
          view === 'bestiary'
            ? 'lg:grid-cols-[minmax(0,1fr)_clamp(228px,19vw,286px)]'
            : 'lg:grid-cols-[clamp(192px,15.5vw,248px)_minmax(0,1fr)_clamp(228px,19vw,286px)]',
        )}
      >
        <a
          href="#ff8-main-content"
          onClick={event => {
            event.preventDefault()
            const main = mainRef.current
            if (main) {
              main.setAttribute('tabindex', '-1')
              main.focus({ preventScroll: true })
            }
          }}
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[120] focus:junction-button-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:shadow-lg"
        >
          Skip to content
        </a>

        {/* Column 1 (Desktop, non-Bestiary): Balamb Garden Field Index Plate */}
        {view !== 'bestiary' && (
          <aside className="hidden min-h-0 lg:flex junction-window flex-col overflow-hidden">
            <div className="junction-titlebar flex shrink-0 items-center justify-between gap-1.5 pl-3 pr-2 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <GardenMark className="h-7 w-7" />
                <div className="min-w-0">
                  <div className="ff8-menu-text font-display text-sm font-bold leading-none tracking-tight whitespace-nowrap">
                    FFVIII <span className="font-semibold text-rose-400">Guide</span>
                  </div>
                  <div className="terminal-label mt-0.5 truncate text-[9px] tracking-wide">Balamb Garden</div>
                </div>
              </div>
              <SupportLinks compact />
            </div>
            <Sidebar
              chapters={data.chapters}
              activeChapterId={activeChapterId}
              onSelectChapter={handleSelectChapter}
              getChapterProgress={chapterProgress}
              className="min-h-0 flex-1 overflow-y-auto"
            />
            <div className="chapter-status shrink-0 px-2.5 py-2">
              <button
                type="button"
                onClick={openSearch}
                className="junction-button flex w-full items-center gap-2 px-2.5 py-1.5 text-xs"
              >
                <Search size={12} aria-hidden="true" />
                <span>Search guide…</span>
                <kbd className="junction-inset ml-auto px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                  ⌘K
                </kbd>
              </button>
            </div>
          </aside>
        )}

        {/* Column 2 (Desktop + Mobile): PS1 FFVIII HELP Bar, open <main> stage & bottom Location Strip */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:gap-[3px]">
          <header className="ff8-menu-plate relative z-40 shrink-0 border-x-0 border-t-0 lg:border">
            {/* Iconic PS1 FFVIII HELP Masthead */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 sm:px-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <a
                  href="https://appl3tree.github.io/FF-Guides/"
                  className="hub-return shrink-0 px-2.5 py-1.5"
                >
                  <ArrowLeft size={13} aria-hidden="true" />
                  <span>All Guides</span>
                </a>
                <div className="flex min-w-0 items-center gap-1.5 lg:hidden">
                  <GardenMark className="h-6 w-6" />
                  <span className="ff8-menu-text font-display truncate text-sm font-bold tracking-tight">
                    FFVIII
                  </span>
                </div>
                <div className="hidden min-w-0 flex-col lg:flex">
                  <span className="ff8-plate-tag">HELP</span>
                  <span className="ff8-menu-text mt-0.5 truncate text-xs leading-tight">
                    {activeCommand.help}
                  </span>
                </div>
              </div>

              {/* Mobile quick controls */}
              <div className="flex shrink-0 items-center gap-0.5 lg:hidden">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={themeToggleLabel}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center text-slate-200 hover:text-amber-300 transition-colors"
                >
                  {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  onClick={() => setNotesOpen(true)}
                  aria-label={hasNotes ? 'Open notes with saved notes' : 'Open notes'}
                  className={cn(
                    'relative flex min-h-[44px] min-w-[44px] items-center justify-center transition-colors',
                    hasNotes ? 'text-amber-300 hover:text-amber-200' : 'text-slate-200 hover:text-amber-300',
                  )}
                >
                  <NotebookPen size={16} aria-hidden="true" />
                  {hasNotes && <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-rose-400" />}
                </button>
                {view === 'guide' && (
                  <button
                    ref={mobileMenuButtonRef}
                    type="button"
                    onClick={() => setSidebarOpen(s => !s)}
                    aria-label={sidebarOpen ? 'Close guide menu' : 'Open guide menu'}
                    aria-expanded={sidebarOpen}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center text-slate-200 hover:text-amber-300 transition-colors"
                  >
                    {sidebarOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
                  </button>
                )}
              </div>

              {/* Shared Support (mobile & bestiary) + Theme (desktop) + Backup + AuthControl bar */}
              <div className="flex w-full items-center gap-1.5 lg:ml-auto lg:w-auto lg:shrink-0">
                <div className={cn(view === 'bestiary' ? 'block' : 'lg:hidden')}>
                  <SupportLinks compact />
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={themeToggleLabel}
                  title={themeToggleLabel}
                  className="junction-button hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center p-0"
                >
                  {theme === 'dark' ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
                </button>
                <button
                  ref={backupTriggerRef}
                  type="button"
                  onClick={() => setBackupOpen(true)}
                  aria-label="Backup and restore progress"
                  title="Back up or restore progress"
                  className="junction-button inline-flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-8 lg:w-8 shrink-0 items-center justify-center p-0"
                >
                  <Download size={15} aria-hidden="true" />
                </button>
                <div className="min-w-0 flex-1 lg:w-[13rem] lg:flex-none">
                  <AuthControl
                    tracker={tracker}
                    onOpenBackup={() => setBackupOpen(true)}
                    onOpenChange={setAuthModalOpen}
                  />
                </div>
              </div>
            </div>

            {/* Mobile chapter location strip */}
            {view === 'guide' && activeChapter && (
              <div className="chapter-status flex items-center gap-2 px-3 py-1 text-xs sm:px-4 lg:hidden">
                <span
                  className={cn(
                    'shrink-0 font-mono text-[11px] font-semibold uppercase',
                    activeChapter.disc === 0 ? 'text-rose-300' : DISC_COLORS[activeChapter.disc],
                  )}
                >
                  {discLabel(activeChapter.disc)}
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  —
                </span>
                <span className="ff8-menu-text min-w-0 truncate leading-snug">
                  {activeChapter.title}
                </span>
              </div>
            )}
          </header>

          <main
            id="ff8-main-content"
            ref={mainRef}
            className="ff8-stage min-h-0 flex-1 overflow-y-auto px-4 py-4 lg:px-6"
          >
            {renderView()}
          </main>

          {/* Desktop Bottom Metallic Location Bar (aligned with bottom-right SeeD Telemetry Box) */}
          <div className="hidden lg:flex ff8-menu-plate shrink-0 items-center justify-between gap-3 px-3.5 py-2">
            <div className="flex min-w-0 items-baseline gap-2.5">
              <span className="ff8-plate-tag shrink-0">LOCATION</span>
              <span className="ff8-menu-text min-w-0 truncate font-display text-sm font-semibold leading-tight">
                {currentLocationLabel}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {view === 'bestiary' && (
                <button
                  type="button"
                  onClick={openSearch}
                  className="junction-button inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium"
                >
                  <Search size={12} aria-hidden="true" />
                  <span>Search</span>
                  <kbd className="junction-inset px-1 py-0.5 font-mono text-[9px] text-slate-300">⌘K</kbd>
                </button>
              )}
              <button
                type="button"
                onClick={() => setNotesOpen(true)}
                aria-label={hasNotes ? 'Open notes with saved notes' : 'Open notes'}
                className={cn(
                  'relative inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium',
                  hasNotes ? 'junction-button-primary' : 'junction-button',
                )}
              >
                <NotebookPen size={12} aria-hidden="true" />
                <span>Notes</span>
                {hasNotes && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-rose-400" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="shrink-0 lg:hidden">
            <BottomNav active={view} onChange={selectView} onSearch={openSearch} />
          </div>
        </div>

        {/* Column 3 (Desktop): Authentic PS1 FFVIII Right-Column Stacked Command Window + Status + SeeD Telemetry */}
        <div className="hidden lg:flex min-h-0 flex-col gap-[3px] overflow-hidden">
          <CommandWindow
            active={view}
            onSelect={selectView}
            onHoverChange={setHoveredView}
          />
          <div className="junction-window flex min-h-0 flex-1 flex-col overflow-hidden">
            <ContextPanel
              chapter={view === 'guide' ? (activeChapter ?? null) : null}
              data={data}
              completedItems={tracker.state.completedItems}
              onToggleItem={tracker.toggleItem}
              characters={playerCharacters}
              magic={data.lookup.magic ?? []}
              gfs={data.lookup.gfs}
              availableMagicIds={availableMagicIds}
              availableBlueMagicIds={availableBlueMagicIds}
              visibleGFIds={visibleGFIds}
              state={tracker.state}
              partyContext={partyContext}
              onToggleParty={tracker.setActiveCharacter}
              onSetLevel={tracker.setCharacterLevel}
              onToggleMagic={tracker.setMagicCompleted}
              onToggleGFAbility={tracker.setGFAbilityLearned}
              onToggleBlueMagic={tracker.setBlueMagicLearned}
              onSetProgressionChapter={tracker.setProgressionChapter}
              playstyle={companion.state.playstyle}
              onChangePlaystyle={companion.setPlaystyle}
              checkedRoutePickups={companion.state.checkedRoutePickups}
            />
          </div>
          <SeedTelemetryBox
            seedRank={seedSummary.seedRank}
            doneTracked={seedSummary.doneTracked}
            totalTracked={seedSummary.totalTracked}
            overallPct={seedSummary.overallPct}
            activePartyCount={partyContext.activeCharacterIds.length}
            partyBaseLevel={partyContext.baseLevel}
          />
        </div>
      </div>

      {/* Non-modal NotesDrawer: wrapped in its own inert boundary while a blocking modal is open */}
      <div ref={notesWrapperRef}>
        <NotesDrawer
          open={notesOpen}
          chapter={activeChapter ?? null}
          chapters={data.chapters}
          notes={tracker.state.notes}
          onClose={() => setNotesOpen(false)}
          onJumpToChapter={navigateToChapter}
          onUpdateNote={tracker.updateNote}
          onDeleteNote={tracker.deleteNote}
        />
      </div>

      {/* Mobile guide sidebar drawer (outside inert shell for dialog accessibility) */}
      {mobileSidebarBlocking && (
        <div className="fixed inset-0 z-[70] flex lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
          <div
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Guide chapters"
            tabIndex={-1}
            className="relative flex h-dvh w-64 flex-col overflow-hidden terminal-chrome border-r"
          >
            <div className="junction-titlebar flex items-center justify-between pl-4 pr-2 py-2">
              <span className="terminal-label text-slate-200">Chapters</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close guide menu"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-slate-400 hover:text-slate-100"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <Sidebar
              chapters={data.chapters}
              activeChapterId={activeChapterId}
              onSelectChapter={handleSelectChapter}
              getChapterProgress={chapterProgress}
              className="min-h-0 flex-1"
            />
          </div>
        </div>
      )}

      <CommandPalette
        open={search.open}
        query={search.query}
        results={search.results}
        onQueryChange={search.setQuery}
        onClose={closeSearch}
        onSelect={handleSearchSelect}
      />

      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        authGeneration={tracker.authGeneration}
        exportBackupJson={tracker.exportBackupJson}
        importBackupJson={tracker.importBackupJson}
        resetAllProgress={resetAllProgressWithCompanion}
        signedIn={Boolean(tracker.user)}
        restoreBlocked={tracker.authStatus === 'loading' || tracker.syncStatus === 'loading-cloud'}
        returnFocusRef={backupTriggerRef}
      />

      {tracker.syncConflict && (
        <SyncConflictModal
          key={tracker.syncConflict.authGeneration}
          conflict={tracker.syncConflict}
          formatLabel={formatProgressLabel}
          onResolve={tracker.resolveSyncConflict}
        />
      )}
    </div>
  )

  function renderBestiaryGateNotice(contextLabel: string) {
    if (bestiaryError) {
      return (
        <div
          role="alert"
          className="mx-auto my-6 max-w-xl rounded-xl border border-rose-500/40 bg-rose-950/25 p-5 text-sm text-rose-200 space-y-3"
        >
          <p>Could not load enemy stats for {contextLabel}.</p>
          <button
            type="button"
            onClick={retryBestiaryLoad}
            className="junction-button-primary text-xs font-semibold"
          >
            Retry Loading Bestiary
          </button>
        </div>
      )
    }
    return (
      <div role="status" className="mx-auto my-6 max-w-xl rounded-xl border border-slate-700/60 bg-slate-900/40 p-5 text-sm text-slate-300">
        Loading enemy stats for {contextLabel}…
      </div>
    )
  }

  function renderView() {
    switch (view) {
      case 'guide':
        if (!activeChapter) return null
        if (chapterNeedsCompactBestiary && !compactBestiary) {
          return renderBestiaryGateNotice(activeChapter.title)
        }
        return (
          <GuideView
            chapter={activeChapter}
            completedItems={tracker.state.completedItems}
            onToggleItem={tracker.toggleItem}
            enemies={data.lookup.enemies}
            magic={data.lookup.magic ?? []}
            shops={data.lookup.shops ?? []}
            junctions={data.lookup.junctions ?? []}
            characters={data.lookup.characters ?? []}
            sidequests={SIDEQUESTS}
            prevChapter={prevChapter}
            nextChapter={nextChapter}
            onNavigate={navigateChapter}
            characterLevels={tracker.state.characterLevels}
            activePartyIds={partyContext.activeCharacterIds}
            magicCompletedByCharacter={tracker.state.magicCompletedByCharacter}
            onToggleMagic={tracker.setMagicCompleted}
            learnedBlueMagic={tracker.state.learnedBlueMagic}
            availableBlueMagicIds={availableBlueMagicIds}
            onToggleBlueMagic={tracker.setBlueMagicLearned}
            items={data.lookup.items}
            refinement={data.lookup.refinement}
            gfs={data.lookup.gfs}
            cards={data.lookup.cards}
            learnedGFAbilities={tracker.state.learnedGFAbilities}
            onToggleGFAbility={tracker.setGFAbilityLearned}
            masterData={data}
            playstyle={companion.state.playstyle}
            onChangePlaystyle={companion.setPlaystyle}
            focusMode={companion.state.focusMode}
            onToggleFocusMode={companion.toggleFocusMode}
            checkedRoutePickups={companion.state.checkedRoutePickups}
            onToggleRoutePickup={companion.toggleRoutePickup}
            evaluatedCutoffs={evaluatedCutoffs}
            nextCutoff={nextUnresolvedCutoff}
            pendingGateId={pendingGateId}
            onJumpToCutoff={jumpToCutoffGate}
            onClearPendingGate={clearPendingGate}
          />
        )

      case 'checklist':
        return (
          <ChecklistView
            data={data}
            completedItems={tracker.state.completedItems}
            onToggleItem={tracker.toggleItem}
            onNavigateToChapter={navigateToChapter}
            playstyle={companion.state.playstyle}
            onChangePlaystyle={companion.setPlaystyle}
            checkedRoutePickups={companion.state.checkedRoutePickups}
            onToggleRoutePickup={companion.toggleRoutePickup}
            learnedBlueMagic={tracker.state.learnedBlueMagic}
          />
        )

      case 'sidequests':
        return (
          <SidequestView
            sidequests={SIDEQUESTS}
            completedItems={tracker.state.completedItems}
            onToggleItem={tracker.toggleItem}
            onNavigateToChapter={navigateToChapter}
            items={data.lookup.items}
            state={tracker.state}
            onToggleBlueMagic={tracker.setBlueMagicLearned}
          />
        )

      case 'gfs':
        return (
          <GFView
            gfs={data.lookup.gfs}
            completedItems={tracker.state.completedItems}
            onToggleItem={tracker.toggleItem}
            learnedGFAbilities={tracker.state.learnedGFAbilities}
            onToggleAbility={tracker.setGFAbilityLearned}
          />
        )

      case 'cards':
        return (
          <CardView
            cards={data.lookup.cards}
            completedItems={tracker.state.completedItems}
            onToggleItem={tracker.toggleItem}
            items={data.lookup.items}
            state={tracker.state}
            onToggleBlueMagic={tracker.setBlueMagicLearned}
          />
        )

      case 'refinement':
        return (
          <RefinementView
            refinement={data.lookup.refinement}
            items={data.lookup.items}
            state={tracker.state}
            onToggleBlueMagic={tracker.setBlueMagicLearned}
          />
        )

      case 'items':
        return (
          <ItemsView
            key={itemsTarget ? `items-${itemsTarget.seq}` : 'items'}
            items={data.lookup.items}
            weapons={data.lookup.weapons}
            state={tracker.state}
            onToggleBlueMagic={tracker.setBlueMagicLearned}
            targetId={itemsTarget?.id}
            targetKind={itemsTarget?.kind}
            enemySources={itemEnemySources}
            onOpenEnemy={openBestiaryEnemy}
            checkedRoutePickups={companion.state.checkedRoutePickups}
            onToggleRoutePickup={companion.toggleRoutePickup}
            onNavigateToChapter={navigateToChapter}
          />
        )

      case 'abilities':
        return (
          <AbilitiesView
            gfs={data.lookup.gfs}
            abilities={data.lookup.abilities ?? []}
            abilitySections={data.lookup.abilitySections ?? []}
          />
        )

      case 'bestiary':
        return (
          <Suspense fallback={<div className="p-6 text-sm text-slate-400">Loading Bestiary…</div>}>
            <BestiaryView
              key={bestiaryTarget ? `bestiary-${bestiaryTarget.seq}` : 'bestiary'}
              enemies={data.lookup.enemies}
              completedItems={tracker.state.completedItems}
              onSetItem={tracker.setCheck}
              items={data.lookup.items}
              state={tracker.state}
              onToggleBlueMagic={tracker.setBlueMagicLearned}
              dataset={compactBestiary ?? undefined}
              targetEnemyId={bestiaryTarget?.id}
              onOpenItem={openItemByName}
            />
          </Suspense>
        )

      case 'player':
        if (!compactBestiary) {
          return renderBestiaryGateNotice('Player Progression')
        }
        return (
          <PlayerView
            characters={playerCharacters}
            magic={data.lookup.magic ?? []}
            gfs={data.lookup.gfs}
            items={data.lookup.items}
            state={tracker.state}
            availableMagicIds={availableMagicIds}
            availableBlueMagicIds={availableBlueMagicIds}
            visibleGFIds={visibleGFIds}
            onToggleMagic={tracker.setMagicCompleted}
            onToggleGFAbility={tracker.setGFAbilityLearned}
            onToggleBlueMagic={tracker.setBlueMagicLearned}
            onSetLevel={tracker.setCharacterLevel}
            onToggleParty={tracker.setActiveCharacter}
          />
        )

      default:
        return null
    }
  }
}
