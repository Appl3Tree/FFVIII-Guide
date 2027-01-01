import { Suspense, lazy, useState, useMemo, useRef } from 'react'
import { Layers, Search, X } from 'lucide-react'

const JunctionProgressionPanel = lazy(() =>
  import('./JunctionProgressionPanel').then(m => ({ default: m.JunctionProgressionPanel })),
)
import { cn } from '../../lib/utils'
import { BlueMagicConnections } from '../ui/BlueMagicTracker'
import { DrawMagicIcon } from '../ui/GameIcons'
import type { Item, RefinementAbility, TrackerState } from '../../types'

interface Props {
  refinement: RefinementAbility[]
  items: Item[]
  state: TrackerState
  onToggleBlueMagic: (abilityId: string, next?: boolean) => void
}

// ── Category definitions ─────────────────────────────────────────────────────

type Category = 'all' | 'magic' | 'items' | 'ammo' | 'gf' | 'cardmod'

const CATEGORIES: { id: Category; label: string; abilities: string[] }[] = [
  { id: 'all',     label: 'All',         abilities: [] },
  {
    id: 'magic',   label: 'Magic RF',
    abilities: ['T Mag-RF','I Mag-RF','F Mag-RF','L Mag-RF','Mid Mag-RF','High Mag-RF','Time Mag-RF','ST Mag-RF','Supt Mag-RF','Forbid Mag-RF'],
  },
  {
    id: 'items',   label: 'Items & Meds',
    abilities: ['Recov Med-RF','ST Med-RF','Med LV UP','Forbid Med-RF'],
  },
  {
    id: 'ammo',    label: 'Ammo',
    abilities: ['Ammo-RF'],
  },
  {
    id: 'gf',      label: 'GF & Tools',
    abilities: ['GFRecov Med-RF','GFAbl Med-RF','Tool-RF'],
  },
  { id: 'cardmod', label: 'Card Mod',    abilities: ['Card Mod'] },
]

// ── Card Mod level groups ─────────────────────────────────────────────────────

type CardGroup = 'all' | 'monster' | 'boss' | 'gfcard' | 'player'

const CARD_GROUP_META: { id: CardGroup; label: string; sub: { label: string; cards: string[] }[] }[] = [
  {
    id: 'monster', label: 'Monster',
    sub: [
      { label: 'L1', cards: ['Geezard','Funguar','Bite Bug','Red Bat','Blobra','Gayla','Gesper','Fastitocalon-F','Blood Soul','Caterchipillar','Cockatrice'] },
      { label: 'L2', cards: ['Grat','Buel','Mesmerize','Glacial Eye','Belhelmel','Thrustaevis','Anacondaur','Creeps','Grendel','Jelleye','Grand Mantis'] },
      { label: 'L3', cards: ['Forbidden','Armadodo','Tri-Face','Fastitocalon','Snow Lion','Ochu','SAM08G','Death Claw','Cactuar','Tonberry','Abyss Worm'] },
      { label: 'L4', cards: ['Turtapod','Vysage','T-Rexaur','Bomb','Blitz','Wendigo','Torama','Imp','Blue Dragon','Adamantoise','Hexadragon'] },
      { label: 'L5', cards: ['Iron Giant','Behemoth','Chimera','PuPu','Elastoid','GIM47N','Malboro','Ruby Dragon','Elnoyle','Tonberry King','Wedge, Biggs'] },
    ],
  },
  {
    id: 'boss', label: 'Boss',
    sub: [
      { label: 'L6', cards: ['Fujin, Raijin','Elvoret','X-ATM092','Granaldo','Gerogero','Iguion','Abadon','Trauma','Oilboyle','Shumi Tribe','Krysta'] },
      { label: 'L7', cards: ['Propagator','Jumbo Cactuar','Tri-Point','Gargantua','Mobile Type 8','Sphinxara','Tiamat','BGH251F2','Red Giant','Catoblepas','Ultima Weapon'] },
    ],
  },
  {
    id: 'gfcard', label: 'GF',
    sub: [
      { label: 'L8', cards: ['Chubby Chocobo','Angelo','Gilgamesh','MiniMog','Chicobo','Quezacotl','Shiva','Ifrit','Siren','Sacred','Minotaur'] },
      { label: 'L9', cards: ['Carbuncle','Diablos','Leviathan','Odin','Pandemona','Cerberus','Alexander','Phoenix','Bahamut','Doomtrain','Eden'] },
    ],
  },
  {
    id: 'player', label: 'Player',
    sub: [
      { label: 'L10', cards: ['Ward','Kiros','Laguna','Selphie','Quistis','Irvine','Zell','Rinoa','Edea','Seifer','Squall'] },
    ],
  },
]

// ── Per-ability accent colours ────────────────────────────────────────────────

const ABILITY_ACCENT: Record<string, { text: string; badge: string }> = {
  'T Mag-RF':      { text: 'text-yellow-400',  badge: 'bg-yellow-400/10 text-yellow-400 border-yellow-400/25' },
  'I Mag-RF':      { text: 'text-sky-400',     badge: 'bg-sky-400/10 text-sky-400 border-sky-400/25' },
  'F Mag-RF':      { text: 'text-orange-400',  badge: 'bg-orange-400/10 text-orange-400 border-orange-400/25' },
  'L Mag-RF':      { text: 'text-emerald-400', badge: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/25' },
  'Mid Mag-RF':    { text: 'text-violet-400',  badge: 'bg-violet-400/10 text-violet-400 border-violet-400/25' },
  'High Mag-RF':   { text: 'text-rose-400',    badge: 'bg-rose-400/10 text-rose-400 border-rose-400/25' },
  'Time Mag-RF':   { text: 'text-indigo-400',  badge: 'bg-indigo-400/10 text-indigo-400 border-indigo-400/25' },
  'ST Mag-RF':     { text: 'text-purple-400',  badge: 'bg-purple-400/10 text-purple-400 border-purple-400/25' },
  'Supt Mag-RF':   { text: 'text-teal-400',    badge: 'bg-teal-400/10 text-teal-400 border-teal-400/25' },
  'Forbid Mag-RF': { text: 'text-red-400',     badge: 'bg-red-400/10 text-red-400 border-red-400/25' },
  'Recov Med-RF':  { text: 'text-green-400',   badge: 'bg-green-400/10 text-green-400 border-green-400/25' },
  'ST Med-RF':     { text: 'text-amber-400',   badge: 'bg-amber-400/10 text-amber-400 border-amber-400/25' },
  'Med LV UP':     { text: 'text-cyan-400',    badge: 'bg-cyan-400/10 text-cyan-400 border-cyan-400/25' },
  'Forbid Med-RF': { text: 'text-pink-400',    badge: 'bg-pink-400/10 text-pink-400 border-pink-400/25' },
  'Ammo-RF':       { text: 'text-orange-300',  badge: 'bg-orange-300/10 text-orange-300 border-orange-300/25' },
  'Tool-RF':       { text: 'text-slate-300',   badge: 'bg-slate-300/10 text-slate-300 border-slate-300/25' },
  'GFRecov Med-RF':{ text: 'text-lime-400',    badge: 'bg-lime-400/10 text-lime-400 border-lime-400/25' },
  'GFAbl Med-RF':  { text: 'text-violet-300',  badge: 'bg-violet-300/10 text-violet-300 border-violet-300/25' },
  'Card Mod':      { text: 'text-yellow-300',  badge: 'bg-yellow-300/10 text-yellow-300 border-yellow-300/25' },
}
const fallbackAccent = { text: 'text-teal-400', badge: 'bg-teal-400/10 text-teal-400 border-teal-400/25' }

// ── Recipe row ────────────────────────────────────────────────────────────────

function RecipeRow({
  from, fromQty, to, toQty, striped, items, state, onToggleBlueMagic,
}: { from: string; fromQty: number; to: string; toQty: number; striped?: boolean; items: Item[]; state: TrackerState; onToggleBlueMagic: (abilityId: string, next?: boolean) => void }) {
  return (
    <div className={cn('px-3 py-1.5', striped && 'bg-slate-800/25')}>
      <div className="flex items-start gap-2 text-xs">
        <span className="text-slate-500 font-mono w-5 text-right shrink-0">{fromQty}×</span>
        <span className="text-slate-200 flex-1 min-w-0 leading-relaxed break-words [overflow-wrap:anywhere]">{from}</span>
        <span className="text-slate-600 shrink-0 pt-0.5">→</span>
        <span className="text-emerald-300 font-medium flex-1 min-w-0 leading-relaxed text-right break-words [overflow-wrap:anywhere]">
          {toQty}× {to}
        </span>
      </div>
      <BlueMagicConnections text={to} items={items} state={state} onToggle={onToggleBlueMagic} />
    </div>
  )
}

// ── Ability panel (always-expanded) ──────────────────────────────────────────

function AbilityPanel({ ability, entries, items, state, onToggleBlueMagic }: { ability: string; entries: RefinementAbility['entries']; items: Item[]; state: TrackerState; onToggleBlueMagic: (abilityId: string, next?: boolean) => void }) {
  const accent = ABILITY_ACCENT[ability] ?? fallbackAccent
  return (
    <div className="junction-window overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-slate-800/50 border-b border-slate-700/40">
        <span className={cn('text-xs font-semibold', accent.text)}>{ability}</span>
      </div>
      {entries.map((e, i) => (
        <RecipeRow key={i} striped={i % 2 === 1} {...e} items={items} state={state} onToggleBlueMagic={onToggleBlueMagic} />
      ))}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

type RefinementTab = 'recipes' | 'junction-tiers'

export function RefinementView({ refinement, items, state, onToggleBlueMagic }: Props) {
  const [activeTab,  setActiveTab]  = useState<RefinementTab>('recipes')
  const [query,      setQuery]      = useState('')
  const [category,   setCategory]   = useState<Category>('all')
  const [cardGroup,  setCardGroup]  = useState<CardGroup>('all')
  const [expanded,   setExpanded]   = useState<Set<string>>(new Set())
  const searchRef = useRef<HTMLInputElement>(null)

  const abilityMap = useMemo(
    () => new Map(refinement.map(r => [r.ability, r])),
    [refinement],
  )
  const cardMod = abilityMap.get('Card Mod')!
  const cardEntryMap = useMemo(
    () => new Map(cardMod.entries.map(e => [e.from, e])),
    [cardMod],
  )

  // ── Search results: flat rows across all abilities ──────────────────────────
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out: Array<{ ability: string; from: string; fromQty: number; to: string; toQty: number }> = []
    for (const r of refinement) {
      for (const e of r.entries) {
        if (e.from.toLowerCase().includes(q) || e.to.toLowerCase().includes(q)) {
          out.push({ ability: r.ability, ...e })
        }
      }
    }
    return out
  }, [query, refinement])

  const isSearching = query.trim().length >= 1

  // ── Toggle for "All" accordion ──────────────────────────────────────────────
  function toggleExpand(ability: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(ability)) next.delete(ability)
      else next.add(ability)
      return next
    })
  }

  // ── Card Mod: which sub-groups to render ────────────────────────────────────
  const cardGroupsToShow = cardGroup === 'all'
    ? CARD_GROUP_META
    : CARD_GROUP_META.filter(g => g.id === cardGroup)

  // ── Render helpers ──────────────────────────────────────────────────────────

  function renderSearchMode() {
    if (searchResults.length === 0) {
      return (
        <p className="py-10 text-center text-sm text-slate-400 [overflow-wrap:anywhere]">
          No recipes match <span className="text-slate-300">"{query}"</span>
        </p>
      )
    }
    return (
      <div className="junction-window overflow-hidden">
        {searchResults.map((r, i) => {
          const accent = ABILITY_ACCENT[r.ability] ?? fallbackAccent
          return (
            <div key={i} className={cn(i % 2 === 1 && 'bg-slate-800/25')}>
              <div className="flex items-start gap-2 px-3 py-1.5 text-xs">
                <span className="text-slate-500 font-mono w-5 text-right shrink-0">{r.fromQty}×</span>
                <span className="text-slate-200 flex-1 min-w-0 leading-relaxed break-words [overflow-wrap:anywhere]">{r.from}</span>
                <span className="text-slate-600 shrink-0 pt-0.5">→</span>
                <span className="text-emerald-300 font-medium flex-1 min-w-0 leading-relaxed break-words [overflow-wrap:anywhere]">{r.toQty}× {r.to}</span>
                <span className={cn('text-[10px] px-1.5 py-0.5 rounded border font-medium shrink-0 hidden sm:inline mt-0.5', accent.badge)}>
                  {r.ability}
                </span>
              </div>
              <BlueMagicConnections text={r.to} items={items} state={state} onToggle={onToggleBlueMagic} />
            </div>
          )
        })}
      </div>
    )
  }

  function renderCategoryAbilities(abilities: string[]) {
    const panels = abilities.map(a => abilityMap.get(a)).filter(Boolean) as RefinementAbility[]
    return (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {panels.map(r => (
          <AbilityPanel key={r.ability} ability={r.ability} entries={r.entries} items={items} state={state} onToggleBlueMagic={onToggleBlueMagic} />
        ))}
      </div>
    )
  }

  function renderCardMod() {
    return (
      <div className="space-y-3">
        {/* Group filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'monster', 'boss', 'gfcard', 'player'] as CardGroup[]).map(id => {
            const meta = id === 'all' ? null : CARD_GROUP_META.find(g => g.id === id)
            const totalCards = id === 'all' ? CARD_GROUP_META.reduce((n, g) => n + g.sub.reduce((m, s) => m + s.cards.length, 0), 0) : (meta?.sub.flatMap(s => s.cards).length ?? 0)
            const label = id === 'all' ? 'All' : meta?.label ?? id
            const isActive = cardGroup === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setCardGroup(id)}
                className={cn(
                  'px-3 py-1 rounded text-xs border transition-colors',
                  isActive
                    ? 'bg-yellow-400/15 text-yellow-300 border-yellow-400/30'
                    : 'text-slate-500 border-slate-700/50 hover:text-slate-200 hover:border-slate-600',
                )}
              >
                {label}
                <span className="ml-1">({totalCards})</span>
              </button>
            )
          })}
        </div>

        {/* Card groups */}
        {cardGroupsToShow.map(group => (
          <div key={group.id}>
            {cardGroup === 'all' && (
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600 mb-2 px-0.5">
                {group.label} Cards
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {group.sub.map(level => (
                <div key={level.label} className="junction-window overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-slate-800/50 border-b border-slate-700/40">
                    <span className="text-xs font-semibold text-yellow-300">{level.label}</span>
                  </div>
                  {level.cards.map((cardName, i) => {
                    const entry = cardEntryMap.get(cardName)
                    if (!entry) return null
                    return (
                      <RecipeRow key={cardName} striped={i % 2 === 1} from={cardName} fromQty={entry.fromQty} to={entry.to} toQty={entry.toQty} items={items} state={state} onToggleBlueMagic={onToggleBlueMagic} />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  function renderAllAccordion() {
    const nonCard = refinement.filter(r => r.ability !== 'Card Mod')
    return (
      <div className="space-y-3">
        {/* Non-Card Mod: collapsible grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
          {nonCard.map(r => {
            const accent = ABILITY_ACCENT[r.ability] ?? fallbackAccent
            const isOpen = expanded.has(r.ability)
            return (
              <div key={r.ability} className="junction-window overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleExpand(r.ability)}
                  className="flex w-full items-center justify-between px-3 py-2.5 transition-colors [--focus-ring-offset:-3px] hover:bg-white/5"
                >
                  <span className={cn('text-xs font-semibold', accent.text)}>{r.ability}</span>
                  <div className="flex items-center gap-2">
                    <svg
                      className={cn('w-3 h-3 text-slate-400 transition-transform duration-150', isOpen && 'rotate-180')}
                      aria-hidden="true"
                      viewBox="0 0 12 12" fill="none"
                    >
                      <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                </button>
                {isOpen && (
                  <div className="border-t border-slate-700/40">
                    {r.entries.map((e, i) => (
                      <RecipeRow key={i} striped={i % 2 === 1} {...e} items={items} state={state} onToggleBlueMagic={onToggleBlueMagic} />
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Card Mod: compact summary with expand */}
        <div className="junction-window overflow-hidden">
          <button
            type="button"
            aria-expanded={expanded.has('Card Mod')}
            onClick={() => toggleExpand('Card Mod')}
            className="flex w-full items-center justify-between px-3 py-2.5 transition-colors [--focus-ring-offset:-3px] hover:bg-white/5"
          >
            <span className="text-xs font-semibold text-yellow-300">Card Mod</span>
            <div className="flex items-center gap-2">
              <svg
                className={cn('w-3 h-3 text-slate-400 transition-transform duration-150', expanded.has('Card Mod') && 'rotate-180')}
                aria-hidden="true"
                viewBox="0 0 12 12" fill="none"
              >
                <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </button>
          {expanded.has('Card Mod') && (
            <div className="border-t border-slate-700/40 p-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2">
                {CARD_GROUP_META.flatMap(g => g.sub).map(level => (
                  <div key={level.label} className="bg-slate-800/40 rounded-lg overflow-hidden border border-slate-700/40">
                    <div className="px-2 py-1.5 border-b border-slate-700/40">
                      <span className="text-[10px] font-semibold text-yellow-300">{level.label}</span>
                    </div>
                    {level.cards.map((cardName, i) => {
                      const entry = cardEntryMap.get(cardName)
                      if (!entry) return null
                      return (
                        <div key={cardName} className={i % 2 === 1 ? 'bg-slate-800/30' : ''}>
                          <RecipeRow from={cardName} fromQty={entry.fromQty} to={entry.to} toQty={entry.toQty} items={items} state={state} onToggleBlueMagic={onToggleBlueMagic} />
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ── Render ────────────────────────────────────────────────────────────────

  function renderBody() {
    if (isSearching) return renderSearchMode()
    if (category === 'cardmod') return renderCardMod()
    if (category !== 'all') {
      const cat = CATEGORIES.find(c => c.id === category)!
      return renderCategoryAbilities(cat.abilities)
    }
    return renderAllAccordion()
  }

  return (
    <div className="space-y-3 pb-6 w-full">
      <div className="junction-window overflow-hidden">
        <div className="junction-titlebar flex flex-col gap-2 pl-4 pr-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <DrawMagicIcon size={16} className="text-violet-300" />
            <h1 className="dossier-title text-base sm:text-lg">Refinement &amp; Junction Tiers</h1>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Refinement sections">
            <button
              type="button"
              aria-pressed={activeTab === 'recipes'}
              onClick={() => setActiveTab('recipes')}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium',
                activeTab === 'recipes' ? 'junction-button-primary' : 'junction-button',
              )}
            >
              <DrawMagicIcon size={12} />
              <span>Refinement Recipes</span>
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'junction-tiers'}
              onClick={() => setActiveTab('junction-tiers')}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium',
                activeTab === 'junction-tiers' ? 'junction-button-primary' : 'junction-button',
              )}
            >
              <Layers size={12} aria-hidden="true" />
              <span>Junction Spell Tiers</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'junction-tiers' ? (
        <Suspense fallback={<div className="junction-window p-6 text-sm text-slate-400">Loading Junction Spell Tiers…</div>}>
          <JunctionProgressionPanel />
        </Suspense>
      ) : (
      <>
      {/* Search + category pills */}
      <div className="space-y-2.5">
        {/* Search */}
        <div className="relative">
          <Search size={13} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchRef}
            type="text"
            aria-label="Search refinement recipes"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search any item or spell…"
            className="w-full rounded-lg border border-slate-700/60 bg-slate-800/60 py-2 pl-8 pr-10 text-sm text-slate-200 placeholder-slate-400"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear refinement search"
              onClick={() => {
                setQuery('')
                searchRef.current?.focus()
              }}
              className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-slate-400 hover:text-slate-200"
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Category pills */}
        {!isSearching && (
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={category === cat.id}
                onClick={() => setCategory(cat.id)}
                className={cn(
                  'px-3 py-1 text-xs font-medium',
                  category === cat.id ? 'junction-button-primary' : 'junction-button',
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Body */}
      {renderBody()}
      </>
      )}
    </div>
  )
}
