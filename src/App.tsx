import { Suspense, lazy, useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react'
import {
  BookOpen,
  CheckSquare,
  Compass,
  CreditCard,
  Download,
  Ellipsis,
  Sparkles,
  Search,
  Menu,
  Moon,
  Sun,
  X,
  FlaskConical,
  Package,
  Skull,
  Zap,
  NotebookPen,
  UserRound,
} from 'lucide-react'
import { cn } from './lib/utils'
import { useTracker } from './hooks/useTracker'
import { useSearch } from './hooks/useSearch'
import { Sidebar } from './components/layout/Sidebar'
import { ContextPanel } from './components/layout/ContextPanel'
import { BottomNav } from './components/layout/BottomNav'
import { CommandPalette } from './components/ui/CommandPalette'
import { NotesDrawer } from './components/ui/NotesDrawer'
import { SupportLinks } from './components/ui/SupportLinks'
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
  1: 'text-teal-400',
  2: 'text-indigo-400',
  3: 'text-violet-400',
  4: 'text-amber-400',
}

const DESKTOP_PRIMARY_TABS: { id: ViewMode; icon: React.ReactNode; label: string }[] = [
  { id: 'guide',      icon: <BookOpen size={13} aria-hidden="true" />,    label: 'Guide' },
  { id: 'checklist',  icon: <CheckSquare size={13} aria-hidden="true" />, label: 'Checklist' },
  { id: 'sidequests', icon: <Compass size={13} aria-hidden="true" />,     label: 'Sidequests' },
  { id: 'cards',      icon: <CreditCard size={13} aria-hidden="true" />,  label: 'Cards' },
]

const DESKTOP_MORE_TABS: { id: ViewMode; icon: React.ReactNode; label: string }[] = [
  { id: 'player',     icon: <UserRound size={13} aria-hidden="true" />,    label: 'Player' },
  { id: 'gfs',        icon: <Sparkles size={13} aria-hidden="true" />,     label: 'GFs' },
  { id: 'abilities',  icon: <Zap size={13} aria-hidden="true" />,          label: 'Abilities' },
  { id: 'refinement', icon: <FlaskConical size={13} aria-hidden="true" />, label: 'Refine' },
  { id: 'items',      icon: <Package size={13} aria-hidden="true" />,      label: 'Items' },
  { id: 'bestiary',   icon: <Skull size={13} aria-hidden="true" />,        label: 'Bestiary' },
]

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
  const [desktopMoreOpen, setDesktopMoreOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [backupOpen, setBackupOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [bestiaryTarget, setBestiaryTarget] = useState<{ id: string; seq: number } | null>(null)
  const [itemsTarget, setItemsTarget] = useState<{ id: string; kind: 'item' | 'weapon'; seq: number } | null>(null)

  const shellRef = useRef<HTMLDivElement>(null)
  const notesWrapperRef = useRef<HTMLDivElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const mobileDrawerRef = useRef<HTMLDivElement>(null)
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null)
  const desktopMoreRef = useRef<HTMLDivElement>(null)
  const desktopMoreButtonRef = useRef<HTMLButtonElement>(null)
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

  // Close desktop "More" popover on Escape (restoring focus) or outside pointer click.
  useEffect(() => {
    if (!desktopMoreOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setDesktopMoreOpen(false)
        desktopMoreButtonRef.current?.focus({ preventScroll: true })
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      if (desktopMoreRef.current && !desktopMoreRef.current.contains(event.target as Node)) {
        setDesktopMoreOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [desktopMoreOpen])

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
      setDesktopMoreOpen(false)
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
      setDesktopMoreOpen(false)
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
      setDesktopMoreOpen(false)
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

  const getProgress = tracker.getProgress
  const chapterProgress = useCallback(
    (chapterId: string) => getProgress('chapter', baseData, chapterId),
    [getProgress],
  )

  const themeToggleLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
  const chapterNeedsCompactBestiary = Boolean(
    activeChapter &&
      ((activeChapter.encounters?.length ?? 0) > 0 || BOSS_HEADER_RE.test(activeChapter.content)),
  )

  return (
    <div className="min-h-screen">
      {/* Single responsive shell: ONE <main>, ONE <AuthControl>, zero duplicate mounts */}
      <div
        ref={shellRef}
        className={cn(
          'flex h-dvh flex-col overflow-hidden lg:grid lg:h-screen',
          view === 'bestiary'
            ? 'lg:grid-cols-[clamp(200px,16vw,280px)_minmax(0,1fr)]'
            : 'lg:grid-cols-[clamp(200px,16vw,280px)_minmax(0,1fr)_clamp(220px,18vw,320px)]',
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
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[120] focus:rounded-lg focus:border focus:border-teal-400 focus:bg-slate-950 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-teal-200 focus:shadow-lg"
        >
          Skip to content
        </a>

        {/* Column 1 (Desktop only): Navigation sidebar */}
        <aside className="hidden lg:flex glass-panel border-r border-slate-700/60 rounded-none flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-700/40 shrink-0">
            <div className="text-sm font-bold tracking-tight">
              <span className="text-slate-400">FF</span>
              <span className="text-white font-black">VIII</span>
              <span className="text-slate-400 font-normal ml-1">Guide</span>
            </div>
            <SupportLinks compact />
          </div>
          <Sidebar
            chapters={data.chapters}
            activeChapterId={activeChapterId}
            onSelectChapter={handleSelectChapter}
            getChapterProgress={chapterProgress}
            className="flex-1 overflow-y-auto"
          />
          <div className="px-3 py-2 border-t border-slate-700/40 shrink-0">
            <button
              type="button"
              onClick={openSearch}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700/50 text-slate-400 hover:text-slate-200 hover:border-slate-500 transition-colors text-xs"
            >
              <Search size={12} aria-hidden="true" />
              <span>Search…</span>
              <kbd className="ml-auto text-[10px] bg-slate-800/60 border border-slate-700 rounded px-1 text-slate-300">
                ⌘K
              </kbd>
            </button>
          </div>
        </aside>

        {/* Column 2 (Desktop + Mobile): Unified header & single <main> */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <header className="relative z-40 shrink-0 border-b border-slate-700/50 bg-slate-950/90">
            {/* Top utility bar: Mobile brand + utility controls + single AuthControl */}
            <div className="flex flex-col gap-2 px-3 py-2 sm:px-4 lg:flex-row lg:items-center lg:gap-2 lg:py-1">
              {/* Mobile brand + action icons row */}
              <div className="flex items-center justify-between gap-2 lg:hidden">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <div className="text-sm font-bold tracking-tight leading-tight">
                      <span className="text-slate-400">FF</span>
                      <span className="text-white font-black">VIII</span>
                      <span className="text-slate-400 font-normal ml-1">Guide</span>
                    </div>
                    <SupportLinks compact />
                  </div>
                  {view === 'guide' && activeChapter && (
                    <p
                      className={cn(
                        'mt-0.5 text-[11px] leading-tight break-words [overflow-wrap:anywhere]',
                        activeChapter.disc === 0 ? 'text-sky-400' : DISC_COLORS[activeChapter.disc],
                      )}
                    >
                      {activeChapter.disc === 0 ? 'Reference' : `Disc ${activeChapter.disc}`} · {activeChapter.title}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={themeToggleLabel}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-slate-400 hover:text-slate-100 transition-colors"
                  >
                    {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotesOpen(true)}
                    aria-label={hasNotes ? 'Open notes with saved notes' : 'Open notes'}
                    className={cn(
                      'relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md transition-colors',
                      hasNotes ? 'text-teal-300 hover:text-teal-200' : 'text-slate-400 hover:text-slate-100',
                    )}
                  >
                    <NotebookPen size={16} aria-hidden="true" />
                    {hasNotes && <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-teal-300" />}
                  </button>
                  {view === 'guide' && (
                    <button
                      ref={mobileMenuButtonRef}
                      type="button"
                      onClick={() => setSidebarOpen(s => !s)}
                      aria-label={sidebarOpen ? 'Close guide menu' : 'Open guide menu'}
                      aria-expanded={sidebarOpen}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-slate-400 hover:text-slate-100 transition-colors"
                    >
                      {sidebarOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Desktop navigation tabs (single <nav> switching compact More vs full tabs via CSS) */}
              <nav aria-label="Guide sections" className="hidden lg:flex lg:min-w-0 lg:flex-1 lg:items-center">
                {DESKTOP_PRIMARY_TABS.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={view === tab.id ? 'page' : undefined}
                    onClick={() => selectView(tab.id)}
                    className={cn(
                      'relative flex items-center gap-1.5 px-2.5 py-2 text-xs transition-colors whitespace-nowrap',
                      view === tab.id
                        ? 'text-teal-300 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-teal-400 after:rounded-t'
                        : 'text-slate-400 hover:text-slate-200',
                    )}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}

                {/* Compact More menu (1024px–1159px) */}
                <div ref={desktopMoreRef} className="desktop-tabs-compact relative items-center">
                  <button
                    ref={desktopMoreButtonRef}
                    type="button"
                    aria-label="More sections"
                    aria-expanded={desktopMoreOpen}
                    aria-controls={desktopMoreOpen ? 'desktop-more-menu-panel' : undefined}
                    onClick={() => setDesktopMoreOpen(open => !open)}
                    className={cn(
                      'relative flex items-center gap-1.5 px-2.5 py-2 text-xs transition-colors whitespace-nowrap',
                      DESKTOP_MORE_TABS.some(tab => tab.id === view) || desktopMoreOpen
                        ? 'text-teal-300 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-teal-400 after:rounded-t'
                        : 'text-slate-400 hover:text-slate-200',
                    )}
                  >
                    <Ellipsis size={13} aria-hidden="true" />
                    More
                  </button>
                  {desktopMoreOpen && (
                    <div
                      id="desktop-more-menu-panel"
                      data-testid="desktop-more-menu"
                      className="absolute left-0 top-full z-[80] mt-1 w-44 overflow-hidden rounded-lg border border-slate-700/70 bg-slate-950/95 shadow-2xl shadow-black/50"
                    >
                      {DESKTOP_MORE_TABS.map(tab => (
                        <button
                          key={tab.id}
                          type="button"
                          aria-current={view === tab.id ? 'page' : undefined}
                          onClick={() => selectView(tab.id)}
                          className={cn(
                            'flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors',
                            view === tab.id
                              ? 'bg-teal-950/30 text-teal-300'
                              : 'text-slate-300 hover:bg-slate-900/80 hover:text-slate-100',
                          )}
                        >
                          {tab.icon}
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Full secondary tabs (>= 1160px) */}
                <div className="desktop-tabs-full items-center">
                  {DESKTOP_MORE_TABS.map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      aria-current={view === tab.id ? 'page' : undefined}
                      onClick={() => selectView(tab.id)}
                      className={cn(
                        'relative flex items-center gap-1.5 px-2.5 py-2 text-xs transition-colors whitespace-nowrap',
                        view === tab.id
                          ? 'text-teal-300 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-teal-400 after:rounded-t'
                          : 'text-slate-400 hover:text-slate-200',
                      )}
                    >
                      {tab.icon}
                      {tab.label}
                    </button>
                  ))}
                </div>
              </nav>

              {/* Single shared Backup + Theme (desktop) + AuthControl bar */}
              <div className="flex w-full items-center gap-1.5 lg:ml-auto lg:w-auto lg:shrink-0">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={themeToggleLabel}
                  title={themeToggleLabel}
                  className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 transition-colors"
                >
                  {theme === 'dark' ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
                </button>
                <button
                  ref={backupTriggerRef}
                  type="button"
                  onClick={() => setBackupOpen(true)}
                  aria-label="Backup and restore progress"
                  title="Backup & Restore JSON"
                  className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-8 lg:w-8 shrink-0 items-center justify-center rounded-md border border-slate-700/50 lg:border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 transition-colors"
                >
                  <Download size={15} aria-hidden="true" />
                </button>
                <div className="min-w-0 flex-1 lg:w-[13.5rem] lg:flex-none">
                  <AuthControl
                    tracker={tracker}
                    onOpenBackup={() => setBackupOpen(true)}
                    onOpenChange={setAuthModalOpen}
                  />
                </div>
              </div>
            </div>

            {/* Desktop chapter breadcrumb strip */}
            {view === 'guide' && activeChapter && (
              <div className="hidden lg:flex px-4 py-1.5 items-center gap-3 text-xs border-t border-slate-700/30">
                <span
                  className={cn(
                    'font-semibold',
                    activeChapter.disc === 0 ? 'text-sky-400' : DISC_COLORS[activeChapter.disc],
                  )}
                >
                  {activeChapter.disc === 0 ? 'Reference' : `Disc ${activeChapter.disc}`}
                </span>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-300 leading-relaxed break-words [overflow-wrap:anywhere]">
                  {activeChapter.title}
                </span>
              </div>
            )}
          </header>

          <main
            id="ff8-main-content"
            ref={mainRef}
            className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:px-6 lg:py-5"
          >
            {renderView()}
          </main>

          <div className="lg:hidden">
            <BottomNav active={view} onChange={selectView} onSearch={openSearch} />
          </div>
        </div>

        {/* Column 3 (Desktop only): Contextual progress; Bestiary uses full width */}
        {view !== 'bestiary' && (
          <div className="hidden lg:flex border-l border-slate-700/60 overflow-hidden flex-col">
            <ContextPanel
              chapter={view === 'guide' ? (activeChapter ?? null) : null}
              data={data}
              completedItems={tracker.state.completedItems}
              onToggleItem={tracker.toggleItem}
              onOpenNotes={() => setNotesOpen(true)}
              hasNotes={hasNotes}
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
            />
          </div>
        )}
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
            className="relative flex h-dvh w-64 flex-col overflow-hidden rounded-none border-r border-slate-700/60 glass-panel"
          >
            <div className="flex items-center justify-between border-b border-slate-700/50 px-3 py-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Chapters</span>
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
        resetAllProgress={tracker.resetAllProgress}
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
          <p>Could not load canonical encounter stats for {contextLabel}.</p>
          <button
            type="button"
            onClick={retryBestiaryLoad}
            className="glass-button-teal text-xs font-semibold"
          >
            Retry Loading Bestiary
          </button>
        </div>
      )
    }
    return (
      <div role="status" className="mx-auto my-6 max-w-xl rounded-xl border border-slate-700/60 bg-slate-900/40 p-5 text-sm text-slate-300">
        Loading verified encounter data for {contextLabel}…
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
          />
        )

      case 'checklist':
        return (
          <ChecklistView
            data={data}
            completedItems={tracker.state.completedItems}
            onToggleItem={tracker.toggleItem}
            onNavigateToChapter={navigateToChapter}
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
