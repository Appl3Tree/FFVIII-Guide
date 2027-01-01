import { Suspense, lazy, useMemo, useRef, useState } from 'react'
import { Search, Shuffle, X } from 'lucide-react'

const CardRuleControlPanel = lazy(() =>
  import('./CardRuleControlPanel').then(m => ({ default: m.CardRuleControlPanel })),
)
import { cn } from '../../lib/utils'
import { Checkbox } from '../ui/Checkbox'
import { TripleTriadCardIcon } from '../ui/GameIcons'
import { Badge } from '../ui/Badge'
import { ProgressBar } from '../ui/ProgressBar'
import { SequenceSteps } from '../ui/SequenceSteps'
import { BlueMagicConnections } from '../ui/BlueMagicTracker'
import type { Card, Item, TrackerState } from '../../types'

interface Props {
  cards: Card[]
  completedItems: Record<string, boolean>
  onToggleItem: (id: string) => void
  items: Item[]
  state: TrackerState
  onToggleBlueMagic: (abilityId: string, next?: boolean) => void
}

type FilterLevel = 'all' | string

const TYPE_VARIANTS: Record<Card['type'], 'slate' | 'amber' | 'indigo' | 'emerald'> = {
  monster: 'slate', boss: 'amber', gf: 'indigo', player: 'emerald',
}
const TYPE_LABELS: Record<string, string> = { all: 'All', monster: 'Monster', boss: 'Boss', gf: 'GF', player: 'Player' }
const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`

function formatCardMod(mod: string): string {
  return mod.replace(/^(.*?)\s*\[(\d+):(\d+)\]$/, (_, item, from, to) => {
    const fromNum = parseInt(from)
    const toNum = parseInt(to)
    return `${fromNum} card${fromNum > 1 ? 's' : ''} → ${toNum}× ${item.trim()}`
  })
}

function cardModSequence(cardName: string, mod: string): string[] | null {
  const match = mod.match(/^(.*?)\s*\[(\d+):(\d+)\]$/)
  if (!match) return null
  const [, item, from, to] = match
  return [`${from}× ${cardName}`, `${to}× ${item.trim()}`]
}

function CardFace({ top, left, right, bottom }: { top: number; left: number; right: number; bottom: number }) {
  const fmt = (n: number) => n === 10 ? 'A' : String(n)
  return (
    <div className="w-12 h-12 bg-gradient-to-br from-slate-800/80 to-slate-900 border border-teal-500/40 rounded-md flex flex-col items-center justify-center text-sm font-mono text-teal-300 relative shrink-0">
      <span className="absolute top-0.5 left-1/2 -translate-x-1/2 leading-none">{fmt(top)}</span>
      <span className="absolute left-1 top-1/2 -translate-y-1/2 leading-none">{fmt(left)}</span>
      <span className="absolute right-1 top-1/2 -translate-y-1/2 leading-none">{fmt(right)}</span>
      <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 leading-none">{fmt(bottom)}</span>
    </div>
  )
}

type CardTab = 'collection' | 'rules'

export function CardView({ cards, completedItems, onToggleItem, items, state, onToggleBlueMagic }: Props) {
  const [activeTab, setActiveTab] = useState<CardTab>('collection')
  const [filterLevel, setFilterLevel] = useState<FilterLevel>('all')
  const [filterType, setFilterType] = useState<'all' | Card['type']>('all')
  const [hideObtained, setHideObtained] = useState(false)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  const obtained = cards.filter(c => completedItems[c.id]).length
  const levels = [...new Set(cards.map(c => c.level))].sort((a, b) => a - b)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return cards.filter(c => {
      if (filterLevel !== 'all' && c.level !== parseInt(filterLevel)) return false
      if (filterType !== 'all' && c.type !== filterType) return false
      if (hideObtained && completedItems[c.id]) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q) ||
        (c.elemental?.toLowerCase().includes(q) ?? false) ||
        (c.location?.toLowerCase().includes(q) ?? false) ||
        (c.cardMod?.toLowerCase().includes(q) ?? false) ||
        (c.howToGet?.toLowerCase().includes(q) ?? false)
      )
    }).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
  }, [cards, completedItems, filterLevel, filterType, hideObtained, query])

  const filterBtn = (active: boolean) => cn(
    'px-2 py-1 rounded-md text-xs border transition-colors',
    active
      ? 'bg-indigo-900/60 border-indigo-600/60 text-indigo-200'
      : 'bg-slate-800/40 border-slate-700/40 text-slate-500 hover:border-slate-600 hover:text-slate-300'
  )

  return (
    <div className="space-y-3 pb-6 w-full">
      <div className="junction-window overflow-hidden">
        <div className="junction-titlebar flex flex-wrap items-center justify-between gap-2 pl-4 pr-4 py-2.5">
          <div className="flex items-center gap-2">
            <TripleTriadCardIcon size={16} className="text-amber-300" />
            <h1 className="dossier-title text-base sm:text-lg">Triple Triad Cards</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Triple Triad sections">
              <button
                type="button"
                aria-pressed={activeTab === 'collection'}
                onClick={() => setActiveTab('collection')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium',
                  activeTab === 'collection' ? 'junction-button-primary' : 'junction-button',
                )}
              >
                <TripleTriadCardIcon size={12} />
                <span>Cards ({obtained}/{cards.length})</span>
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'rules'}
                onClick={() => setActiveTab('rules')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium',
                  activeTab === 'rules' ? 'junction-button-primary' : 'junction-button',
                )}
              >
                <Shuffle size={12} aria-hidden="true" />
                <span>Remastered Rule Control</span>
              </button>
            </div>
          </div>
        </div>
        {activeTab === 'collection' && (
          <div className="p-4">
            <ProgressBar value={cards.length ? Math.round((obtained / cards.length) * 100) : 0} color="indigo" />
          </div>
        )}
      </div>

      {activeTab === 'rules' ? (
        <Suspense fallback={<div className="junction-window p-6 text-sm text-slate-400">Loading Remastered Rule Control…</div>}>
          <CardRuleControlPanel />
        </Suspense>
      ) : (
      <>
      <div className="junction-window p-3 space-y-2.5">
        <div className="relative">
          <Search size={13} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchRef}
            type="text"
            aria-label="Search cards"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search card, player, location, or Card Mod result..."
            className="w-full rounded-lg border border-slate-700/60 bg-slate-800/60 py-2 pl-8 pr-10 text-sm text-slate-200 placeholder-slate-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                searchRef.current?.focus()
              }}
              className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-slate-400 hover:text-slate-200"
              aria-label="Clear card search"
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="space-y-1.5">
          <p className="text-xs text-slate-600">Level</p>
          <div className="flex flex-wrap gap-1">
            <button type="button" aria-pressed={filterLevel === 'all'} onClick={() => setFilterLevel('all')} className={filterBtn(filterLevel === 'all')}>All</button>
            {levels.map(l => (
              <button key={l} type="button" aria-pressed={filterLevel === String(l)} onClick={() => setFilterLevel(String(l))} className={filterBtn(filterLevel === String(l))}>
                L{l}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs text-slate-600">Type</p>
          <div className="flex flex-wrap gap-1">
            {(['all', 'monster', 'boss', 'gf', 'player'] as const).map(t => (
              <button key={t} type="button" aria-pressed={filterType === t} onClick={() => setFilterType(t)} className={filterBtn(filterType === t)}>
                {TYPE_LABELS[t] ?? t}
              </button>
            ))}
          </div>
        </div>
        <Checkbox
          checked={hideObtained}
          onChange={() => setHideObtained(value => !value)}
          label={`Hide obtained (${obtained})`}
          strikeThrough={false}
          className="w-fit py-1"
        />
      </div>

      <div className="junction-window overflow-hidden">
        {filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-400 [overflow-wrap:anywhere]">No cards match "{query}"</p>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2">
            {filtered.map((c) => {
            const cardModPath = c.cardMod ? cardModSequence(c.name, c.cardMod) : null
            return (
            <div key={c.id} className={cn(
              'min-w-0 px-4 py-2.5 flex items-start gap-2 sm:gap-3 border-b border-slate-800/50',
              'xl:[&:nth-child(odd)]:border-r xl:[&:nth-child(odd)]:border-slate-800/40'
            )}>
              <Checkbox checked={!!completedItems[c.id]} onChange={() => onToggleItem(c.id)} ariaLabel={`${c.name} card obtained`} />
              {c.image ? (
                <div className="flex flex-col items-center shrink-0">
                  <img
                    src={asset(c.image)}
                    alt={`${c.name} card`}
                    width={c.imageWidth ?? 216}
                    height={c.imageHeight ?? 222}
                    loading="lazy"
                    className="w-14 h-14 object-contain rounded-md border border-slate-700/60 bg-slate-950/60"
                  />
                  <div className="flex gap-1 mt-1 text-[9px] font-mono text-teal-300 justify-center">
                    <span title="Top">{c.top === 10 ? 'A' : c.top}</span>
                    <span className="text-slate-600">/</span>
                    <span title="Left">{c.left === 10 ? 'A' : c.left}</span>
                    <span className="text-slate-600">/</span>
                    <span title="Right">{c.right === 10 ? 'A' : c.right}</span>
                    <span className="text-slate-600">/</span>
                    <span title="Bottom">{c.bottom === 10 ? 'A' : c.bottom}</span>
                  </div>
                </div>
              ) : (
                <CardFace top={c.top} left={c.left} right={c.right} bottom={c.bottom} />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={cn('text-sm font-medium [overflow-wrap:anywhere]', completedItems[c.id] ? 'line-through text-slate-400' : 'text-slate-100')}>
                    {c.name}
                  </span>
                  <Badge variant={TYPE_VARIANTS[c.type]}>{c.type}</Badge>
                  {c.elemental && <Badge variant="amber">{c.elemental}</Badge>}
                </div>
                <div className="mt-0.5 space-y-0.5">
                  {c.location && (
                    <p className="text-xs text-slate-500 leading-relaxed break-words [overflow-wrap:anywhere]">
                      <span className="text-slate-600">Win from:</span> {c.location}
                    </p>
                  )}
                  {c.cardMod && (
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed">
                      <span className="shrink-0 text-slate-600">Card Mod:</span>
                      {cardModPath ? (
                        <SequenceSteps items={cardModPath} className="gap-x-0.5 gap-y-1" />
                      ) : (
                        <span className="break-words text-slate-500 [overflow-wrap:anywhere]">{formatCardMod(c.cardMod)}</span>
                      )}
                    </div>
                  )}
                  {c.cardMod && (
                    <BlueMagicConnections
                      text={c.cardMod}
                      items={items}
                      state={state}
                      onToggle={onToggleBlueMagic}
                    />
                  )}
                  {!c.location && !c.cardMod && c.howToGet && (
                    <p className="text-xs text-slate-500 leading-relaxed break-words [overflow-wrap:anywhere]">
                      <span className="text-slate-600">How to get:</span> {c.howToGet}
                    </p>
                  )}
                </div>
              </div>
              <span className="text-xs text-slate-700 shrink-0 font-mono">L{c.level}</span>
            </div>
            )
            })}
          </div>
        )}
      </div>
      </>
      )}
    </div>
  )
}
