import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type RefCallback } from 'react'
import { Search, ChevronDown, ChevronRight, ShoppingBag, X } from 'lucide-react'

const CallShopChecklist = lazy(() =>
  import('./CallShopChecklist').then(m => ({ default: m.CallShopChecklist })),
)
import { cn } from '../../lib/utils'
import { Badge } from '../ui/Badge'
import { GunbladeIcon, ItemSatchelIcon } from '../ui/GameIcons'
import { BlueMagicConnections } from '../ui/BlueMagicTracker'
import type { Item, TrackerState, Weapon } from '../../types'

interface Props {
  items: Item[]
  weapons: Weapon[]
  state: TrackerState
  onToggleBlueMagic: (abilityId: string, next?: boolean) => void
  targetId?: string
  targetKind?: 'item' | 'weapon'
  enemySources?: ReadonlyMap<string, readonly EnemySource[]>
  onOpenEnemy?: (id: string) => void
  checkedRoutePickups?: Readonly<Record<string, true>>
  onToggleRoutePickup?: (id: string, next?: boolean) => void
  onNavigateToChapter?: (id: string) => void
}

type Tab = 'items' | 'weapons' | 'call-shops'
type EnemySource = { id: string; name: string; method: 'Drop' | 'Mug' }

const SECTION_COLORS: Record<string, 'teal' | 'amber' | 'indigo' | 'emerald' | 'slate' | 'violet'> = {
  'Restorative Items':     'teal',
  'Revival Items':         'teal',
  'Forbidden Medicine':    'violet',
  'Status Recovery Items': 'amber',
  'Invincibility Items':   'amber',
  'Spell Stones':          'indigo',
  'GF Summon Items':       'violet',
  Shelters:                'emerald',
  'GF Recovery Medicine':  'violet',
  'Rename Card':           'slate',
  'Amnesia Greens':        'slate',
  'Junction Ability Items':'violet',
  'Command Ability Items': 'violet',
  'GF Enhancement Items':  'violet',
  'Character Ability Items':'violet',
  Ammo:                    'indigo',
  'Refinement Items':      'slate',
  'Blue Magic Items':      'teal',
  'GF Compatibility Items':'emerald',
  Fuel:                    'slate',
  'Event Items':           'slate',
  Nametags:                'slate',
  'GF Recruitment Items':  'violet',
  'Stat Boosting Items':   'amber',
  'LuvLuv G':              'emerald',
  'Weapons Monthly':       'slate',
  'Combat King':           'slate',
  'Pet Pals':              'slate',
  'Occult Fan':            'slate',
}

const CHARACTER_ORDER = ['Squall', 'Rinoa', 'Zell', 'Irvine', 'Quistis', 'Selphie']
const GUEST_ORDER = ['Seifer', 'Laguna', 'Kiros', 'Ward']
const WEAPON_TYPE_TO_CHAR: Record<string, string> = {
  GUNBLADE:       'Squall',
  'BLASTER EDGE': 'Rinoa',
  GLOVE:          'Zell',
  GUN:            'Irvine',
  WHIP:           'Quistis',
  NUNCHAKU:       'Selphie',
  HYPERION:       'Seifer',
  'MACHINE GUN':  'Laguna',
  KATAL:          'Kiros',
  HARPOON:        'Ward',
}
const CHAR_COLORS: Record<string, 'teal' | 'amber' | 'indigo' | 'emerald' | 'slate' | 'violet'> = {
  Squall:  'teal',
  Rinoa:   'violet',
  Zell:    'indigo',
  Irvine:  'amber',
  Quistis: 'emerald',
  Selphie: 'slate',
  Seifer:  'amber',
  Laguna:  'teal',
  Kiros:   'indigo',
  Ward:    'slate',
}

function textValue(value: unknown): string {
  if (Array.isArray(value)) return value.filter(Boolean).join('; ')
  return value == null ? '' : String(value)
}

function weaponIssueLabel(value: string) {
  return value.replace(/^Weapons Monthly\s+/i, 'Weapons Monthly ')
}

// ─── Item card (compact, expandable) ─────────────────────────────────────────

function ItemEnemySources({ sources, onOpenEnemy }: {
  sources: readonly EnemySource[]
  onOpenEnemy?: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const uniqueSources = useMemo(() => {
    const seen = new Set<string>()
    return sources.filter(source => {
      const key = `${source.method}:${source.id}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [sources])
  const isLongList = uniqueSources.length > 6

  return (
    <div className="text-xs">
      {isLongList ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(value => !value)}
          className="inline-flex items-center gap-1 rounded px-1 py-1 font-medium text-teal-300 hover:text-teal-200"
        >
          Enemy sources ({uniqueSources.length})
          {open ? <ChevronDown size={12} aria-hidden="true" /> : <ChevronRight size={12} aria-hidden="true" />}
        </button>
      ) : (
        <p className="font-medium text-slate-400">Enemy sources</p>
      )}
      {(!isLongList || open) && (
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {uniqueSources.map(source => (
            <li key={`${source.method}:${source.id}`} className="min-w-0 max-w-full [overflow-wrap:anywhere]">
              {onOpenEnemy ? (
                <button
                  type="button"
                  onClick={() => onOpenEnemy(source.id)}
                  className="rounded border border-slate-700/60 bg-slate-900/60 px-2 py-1 text-left text-teal-300 hover:text-teal-200"
                >
                  {source.name} ({source.method})
                </button>
              ) : (
                <span className="inline-block rounded border border-slate-700/60 bg-slate-900/60 px-2 py-1 text-slate-300">
                  {source.name} ({source.method})
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ItemCard({ item, state, onToggleBlueMagic, sources, onOpenEnemy, focusRef }: {
  item: Item
  state: TrackerState
  onToggleBlueMagic: Props['onToggleBlueMagic']
  sources?: readonly EnemySource[]
  onOpenEnemy?: Props['onOpenEnemy']
  focusRef?: RefCallback<HTMLElement>
}) {
  const [open, setOpen] = useState(!!focusRef)
  const obtain = textValue(item.obtain)
  const hasDetail = !!(obtain || item.refineFrom.length || item.refineTo.length || sources?.length)
  const header = (
    <span className="flex items-start justify-between gap-2">
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-medium leading-tight text-slate-100 [overflow-wrap:anywhere]">{item.name}</span>
          {hasDetail && (
            open
              ? <ChevronDown size={12} aria-hidden="true" className="shrink-0 text-slate-400" />
              : <ChevronRight size={12} aria-hidden="true" className="shrink-0 text-slate-400" />
          )}
        </span>
        {item.useDesc && (
          <span className="mt-0.5 block text-xs leading-relaxed text-slate-400 [overflow-wrap:anywhere]">{item.useDesc}</span>
        )}
      </span>
      <span className="shrink-0 space-y-0.5 text-right">
        {item.buy != null && <span className="block font-mono text-xs text-teal-400"><span className="text-[10px] text-teal-600">Buy </span>{item.buy.toLocaleString()}g</span>}
        {item.sell != null && <span className="block font-mono text-xs text-slate-400"><span className="text-[10px]">Sell </span>{item.sell.toLocaleString()}g</span>}
      </span>
    </span>
  )

  return (
    <article className={cn(
      'min-w-0 rounded-lg border',
      open && hasDetail ? 'border-slate-600/60 bg-white/[0.03]' : 'border-slate-700/40 bg-slate-800/30',
    )}>
      {hasDetail ? (
        <button
          ref={focusRef}
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(value => !value)}
          className="block w-full rounded-lg p-3 text-left transition-colors hover:bg-white/[0.03]"
        >
          {header}
        </button>
      ) : (
        <div ref={focusRef} tabIndex={focusRef ? -1 : undefined} className="p-3">{header}</div>
      )}

      {open && hasDetail && (
        <div className="space-y-1.5 border-t border-slate-700/40 px-3 pb-3 pt-2">
          <BlueMagicConnections text={item.name} items={[item]} state={state} onToggle={onToggleBlueMagic} compact />
          {obtain && (
            <div className="flex gap-2 text-xs">
              <span className="w-16 shrink-0 text-slate-400">Obtain</span>
              <span className="min-w-0 leading-relaxed text-slate-300 [overflow-wrap:anywhere]">{obtain}</span>
            </div>
          )}
          {item.refineFrom.length > 0 && (
            <div className="flex gap-2 text-xs">
              <span className="w-16 shrink-0 text-slate-400">Refine from</span>
              <div className="min-w-0 space-y-0.5 text-slate-400">
                {item.refineFrom.map((r, i) => <div key={i} className="[overflow-wrap:anywhere]">{r}</div>)}
              </div>
            </div>
          )}
          {item.refineTo.length > 0 && (
            <div className="flex gap-2 text-xs">
              <span className="w-16 shrink-0 text-slate-400">Refines to</span>
              <span className="min-w-0 leading-relaxed text-emerald-400 [overflow-wrap:anywhere]">{item.refineTo.join('; ')}</span>
            </div>
          )}
          {!!sources?.length && <ItemEnemySources sources={sources} onOpenEnemy={onOpenEnemy} />}
        </div>
      )}
    </article>
  )
}

// ─── Section group: header + 2-col grid ──────────────────────────────────────

function ItemSection({
  section,
  items,
  state,
  onToggleBlueMagic,
  enemySources,
  onOpenEnemy,
}: Pick<Props, 'items' | 'state' | 'onToggleBlueMagic' | 'enemySources' | 'onOpenEnemy'> & { section: string }) {
  const [open, setOpen] = useState(true)
  const color = SECTION_COLORS[section] ?? 'slate'
  const Chevron = open ? ChevronDown : ChevronRight

  return (
    <section>
      <h3 className="mb-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(value => !value)}
          className="flex w-full items-center gap-2 rounded text-left"
        >
          <Badge variant={color}>{section}</Badge>
          <Chevron size={12} aria-hidden="true" className="shrink-0 text-slate-400" />
        </button>
      </h3>
      {open && (
        <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map(item => (
            <ItemCard
              key={item.id}
              item={item}
              state={state}
              onToggleBlueMagic={onToggleBlueMagic}
              sources={enemySources?.get(item.id)}
              onOpenEnemy={onOpenEnemy}
            />
          ))}
        </div>
      )}
    </section>
  )
}

// ─── Weapon card ──────────────────────────────────────────────────────────────

function WeaponCard({ weapon, focusRef }: { weapon: Weapon; focusRef?: RefCallback<HTMLElement> }) {
  return (
    <article ref={focusRef} tabIndex={focusRef ? -1 : undefined} aria-label={weapon.name} className="min-w-0 rounded-lg border border-slate-700/40 bg-slate-800/30 p-3">
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="text-sm font-medium text-slate-100 leading-tight break-words [overflow-wrap:anywhere]">{weapon.name}</span>
        <div className="shrink-0 text-right">
          <div className="text-xs font-mono text-amber-300">+{weapon.strBonus} Str</div>
          {weapon.hitBonus > 0 && <div className="text-xs font-mono text-sky-400">{weapon.hitBonus}% Hit</div>}
          {weapon.price > 0 && <div className="text-xs font-mono text-slate-400">{weapon.price.toLocaleString()}g</div>}
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        {weapon.materials.map((m, i) => (
          <span key={i} className="text-xs text-slate-400 bg-slate-700/50 border border-slate-600/40 rounded px-1.5 py-0.5 break-words [overflow-wrap:anywhere]">
            {m}
          </span>
        ))}
      </div>
      {weapon.weaponsMonthly && (
        <p className="text-xs text-slate-400 mt-1.5 break-words [overflow-wrap:anywhere]">{weaponIssueLabel(weapon.weaponsMonthly)}</p>
      )}
      {weapon.limitBreaks && (
        <p className="text-xs text-slate-400 mt-1 break-words [overflow-wrap:anywhere]">Unlocks: {weapon.limitBreaks}</p>
      )}
    </article>
  )
}

function WeaponSection({
  character,
  weapons,
  guest,
}: {
  character: string
  weapons: Weapon[]
  guest?: boolean
}) {
  const color = CHAR_COLORS[character] ?? 'slate'
  const label = guest ? 'non-upgradeable' : null
  return (
    <div className="mb-5">
      <div className="flex items-center gap-2 mb-2">
        <Badge variant={color}>{character}</Badge>
        {label && <span className="text-xs italic text-slate-400">{label}</span>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {weapons.map(w => <WeaponCard key={w.id} weapon={w} />)}
      </div>
    </div>
  )
}

// ─── Main view ────────────────────────────────────────────────────────────────

export function ItemsView({
  items,
  weapons,
  state,
  onToggleBlueMagic,
  targetId,
  targetKind,
  enemySources,
  onOpenEnemy,
  checkedRoutePickups = {},
  onToggleRoutePickup,
  onNavigateToChapter,
}: Props) {
  const target = useMemo(() => {
    if (!targetId) return
    if (targetKind === 'weapon') {
      const entry = weapons.find(weapon => weapon.id === targetId)
      return entry && { kind: 'weapon' as const, entry }
    }
    const entry = items.find(item => item.id === targetId)
    return entry && { kind: 'item' as const, entry }
  }, [items, weapons, targetId, targetKind])
  const [activeTarget, setActiveTarget] = useState(target)
  const [tab, setTab] = useState<Tab>(target?.kind === 'weapon' ? 'weapons' : 'items')
  const [query, setQuery] = useState(target?.entry.name ?? '')
  const [section, setSection] = useState('all')
  const searchRef = useRef<HTMLInputElement>(null)
  const targetRef = useRef<HTMLElement | null>(null)
  const registerTarget = useCallback<RefCallback<HTMLElement>>(element => { targetRef.current = element }, [])

  useEffect(() => {
    setActiveTarget(target)
    if (target) {
      setTab(target.kind === 'weapon' ? 'weapons' : 'items')
      setQuery(target.entry.name)
      setSection('all')
    }
  }, [target])

  useEffect(() => {
    if (!activeTarget) return
    // The palette's queued focus return and App's scroll restoration run first.
    const frame = window.requestAnimationFrame(() => {
      const element = targetRef.current
      if (!element || !element.getClientRects().length || element.closest('[inert]')) return
      element.scrollIntoView({ block: 'nearest' })
      element.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [activeTarget])

  const isSearching = query.trim().length > 0
  const sections = useMemo(() => ['all', ...new Set(items.map(i => i.section))], [items])

  const filteredItems = useMemo(() => {
    if (activeTarget || tab !== 'items') return []
    const q = query.toLowerCase()
    return items.filter(it => {
      if (section !== 'all' && it.section !== section) return false
      if (!q) return true
      return (
        it.name.toLowerCase().includes(q) ||
        textValue(it.obtain).toLowerCase().includes(q) ||
        textValue(it.useDesc).toLowerCase().includes(q) ||
        it.refineFrom.some(r => r.toLowerCase().includes(q)) ||
        it.refineTo.some(r => r.toLowerCase().includes(q))
      )
    })
  }, [activeTarget, tab, items, query, section])

  const filteredWeapons = useMemo(() => {
    if (activeTarget || tab !== 'weapons') return []
    const q = query.toLowerCase()
    if (!q) return weapons
    return weapons.filter(w =>
      w.name.toLowerCase().includes(q) ||
      (w.sourceAliases ?? []).some(alias => alias.toLowerCase().includes(q)) ||
      w.materials.some(m => m.toLowerCase().includes(q)) ||
      (WEAPON_TYPE_TO_CHAR[w.type] ?? '').toLowerCase().includes(q)
    )
  }, [activeTarget, tab, weapons, query])

  // Group items by section for "All" view
  const groupedItems = useMemo(() => {
    if (isSearching || section !== 'all' || !filteredItems.length) return []
    const map: Record<string, Item[]> = {}
    for (const it of filteredItems) {
      ;(map[it.section] ??= []).push(it)
    }
    // preserve original section order
    return sections.filter(s => s !== 'all' && map[s]?.length).map(s => ({ section: s, items: map[s] }))
  }, [filteredItems, isSearching, section, sections])

  // Group weapons by character (main party and guests separately)
  const { groupedWeapons, groupedGuests } = useMemo(() => {
    const map: Record<string, Weapon[]> = {}
    for (const w of filteredWeapons) {
      const char = WEAPON_TYPE_TO_CHAR[w.type] ?? 'Other'
      ;(map[char] ??= []).push(w)
    }
    return {
      groupedWeapons: CHARACTER_ORDER.filter(c => map[c]?.length).map(c => ({ character: c, weapons: map[c] })),
      groupedGuests:  GUEST_ORDER.filter(c => map[c]?.length).map(c => ({ character: c, weapons: map[c] })),
    }
  }, [filteredWeapons])

  const tabBtn = (t: Tab) => cn(
    'flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors',
    tab === t
      ? 'bg-teal-900/50 border-teal-600/50 text-teal-200'
      : 'bg-slate-800/40 border-slate-700/40 text-slate-500 hover:text-slate-300'
  )

  function changeTab(next: Tab) {
    if (tab === next) return
    setTab(next)
    if (activeTarget) {
      setActiveTarget(undefined)
      setQuery('')
    }
  }

  return (
    <div className="mx-auto min-w-0 max-w-3xl space-y-3 pb-6">
      {/* Header */}
      <div className="junction-window overflow-hidden">
        <div className="junction-titlebar flex flex-col gap-2 pl-4 pr-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="dossier-title text-base sm:text-lg">Items &amp; Weapons</h1>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Items and shops sections">
            <button type="button" aria-pressed={tab === 'items'} onClick={() => changeTab('items')} className={tabBtn('items')}>
              <ItemSatchelIcon size={13} /> Items
            </button>
            <button type="button" aria-pressed={tab === 'weapons'} onClick={() => changeTab('weapons')} className={tabBtn('weapons')}>
              <GunbladeIcon size={13} /> Weapons
            </button>
            <button type="button" aria-pressed={tab === 'call-shops'} onClick={() => changeTab('call-shops')} className={tabBtn('call-shops')}>
              <ShoppingBag size={13} aria-hidden="true" /> Call Shops
            </button>
          </div>
        </div>

        {tab !== 'call-shops' && (
        <div className="p-4 space-y-3">
        <div className="relative">
          <Search size={13} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchRef}
            type="text"
            aria-label={tab === 'items' ? 'Search items' : 'Search weapons'}
            value={query}
            onChange={event => {
              setActiveTarget(undefined)
              setQuery(event.target.value)
            }}
            placeholder={
              tab === 'items'
                ? 'Search by name, use, obtain method…'
                : 'Search by name, material, or character…'
            }
            className="w-full rounded-lg border border-slate-700/60 bg-slate-800/60 py-2 pl-8 pr-10 text-sm text-slate-200 placeholder-slate-400"
          />
          {!!query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setActiveTarget(undefined)
                setQuery('')
                searchRef.current?.focus()
              }}
              className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-slate-400 hover:text-slate-200"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Section filter — items only, hidden during search */}
        {tab === 'items' && !isSearching && (
          <div className="flex flex-wrap gap-1">
            {sections.map(s => (
              <button
                key={s}
                type="button"
                aria-pressed={section === s}
                onClick={() => setSection(s)}
                className={cn(
                  'px-2 py-0.5 rounded text-xs border transition-colors',
                  section === s
                    ? 'bg-sky-900/50 border-sky-400/70 text-sky-200'
                    : 'bg-slate-800/40 border-slate-700/60 text-slate-300 hover:text-slate-100'
                )}
              >
                {s === 'all' ? 'All' : s}
              </button>
            ))}
          </div>
        )}
        </div>
        )}
      </div>

      {/* Content */}
      {tab === 'call-shops' ? (
        <Suspense fallback={<div className="junction-window p-6 text-sm text-slate-400">Loading Call Shop Checklist…</div>}>
          <CallShopChecklist
            checkedRoutePickups={checkedRoutePickups}
            onToggleRoutePickup={onToggleRoutePickup ?? (() => {})}
            onNavigateToChapter={onNavigateToChapter}
          />
        </Suspense>
      ) : (
      <div className="junction-window p-4">
        {activeTarget?.kind === 'item' ? (
          <ItemCard
            key={activeTarget.entry.id}
            item={activeTarget.entry}
            state={state}
            onToggleBlueMagic={onToggleBlueMagic}
            sources={enemySources?.get(activeTarget.entry.id)}
            onOpenEnemy={onOpenEnemy}
            focusRef={registerTarget}
          />
        ) : activeTarget?.kind === 'weapon' ? (
          <WeaponCard weapon={activeTarget.entry} focusRef={registerTarget} />
        ) : tab === 'items' ? (
          <>
            {filteredItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400 [overflow-wrap:anywhere]">No items match "{query}"</p>
            ) : isSearching || section !== 'all' ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {filteredItems.map(item => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    state={state}
                    onToggleBlueMagic={onToggleBlueMagic}
                    sources={enemySources?.get(item.id)}
                    onOpenEnemy={onOpenEnemy}
                  />
                ))}
              </div>
            ) : (
              groupedItems.map(({ section: name, items: sectionItems }) => (
                <ItemSection
                  key={name}
                  section={name}
                  items={sectionItems}
                  state={state}
                  onToggleBlueMagic={onToggleBlueMagic}
                  enemySources={enemySources}
                  onOpenEnemy={onOpenEnemy}
                />
              ))
            )}
          </>
        ) : (
          <>
            {filteredWeapons.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400 [overflow-wrap:anywhere]">No weapons match "{query}"</p>
            ) : isSearching ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredWeapons.map(w => <WeaponCard key={w.id} weapon={w} />)}
              </div>
            ) : (
              <>
                {groupedWeapons.map(({ character, weapons: cw }) => (
                  <WeaponSection key={character} character={character} weapons={cw} />
                ))}
                {groupedGuests.length > 0 && (
                  <>
                    <div className="border-t border-slate-700/40 pt-4 mb-4">
                      <p className="text-xs text-slate-400 mb-3">Guest &amp; temporary characters — weapons cannot be purchased or upgraded</p>
                      {groupedGuests.map(({ character, weapons: cw }) => (
                        <WeaponSection key={character} character={character} weapons={cw} guest />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
      )}
    </div>
  )
}
