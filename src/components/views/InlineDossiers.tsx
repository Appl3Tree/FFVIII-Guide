import { useId, useMemo, useState } from 'react'
import { CheckCircle2, ChevronDown, CreditCard, Package, Sparkles } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Checkbox } from '../ui/Checkbox'
import { Badge } from '../ui/Badge'
import { SequenceSteps } from '../ui/SequenceSteps'
import { BlueMagicConnections } from '../ui/BlueMagicTracker'
import { isGFAbilityLearned, recommendedGFAbilities } from '../../lib/playerState'
import type { Card, GuardianForce, Item, TrackerState } from '../../types'

export interface ParsedStatusEffect {
  name: string
  hitRate: number | null
  label: string
  immune: boolean
}

/**
 * Parses corrected Status Susceptibility values where 0% / Immune means
 * unaffected (0% hit rate) and 100% means fully vulnerable (100% hit rate).
 */
export function parseStatusEffect(effect: { name: string; chance: string }): ParsedStatusEffect {
  const raw = effect.chance.trim()
  if (/^(?:0%|0|immune|no effect|none)$/i.test(raw)) {
    return { name: effect.name, hitRate: 0, label: 'Immune', immune: true }
  }
  const match = raw.match(/^(\d+(?:\.\d+)?)\s*%?$/)
  if (match) {
    const pct = Math.max(0, Math.min(100, Math.round(Number(match[1]))))
    if (pct === 0) return { name: effect.name, hitRate: 0, label: 'Immune', immune: true }
    return { name: effect.name, hitRate: pct, label: `${pct}%`, immune: false }
  }
  return { name: effect.name, hitRate: null, label: raw, immune: false }
}

export function partitionStatusEffects(effects: Array<{ name: string; chance: string }>) {
  const parsed = effects.map(parseStatusEffect)
  const vulnerable = parsed
    .filter(effect => !effect.immune)
    .sort((a, b) => (b.hitRate ?? -1) - (a.hitRate ?? -1) || a.name.localeCompare(b.name))
  const immune = parsed.filter(effect => effect.immune)
  return { vulnerable, immune }
}

const ELEMENT_VARIANTS: Record<string, 'teal' | 'indigo' | 'amber' | 'emerald' | 'red' | 'violet' | 'slate' | 'sky'> = {
  Lightning: 'amber',
  Ice: 'sky',
  Fire: 'red',
  Wind: 'emerald',
  Earth: 'amber',
  Water: 'teal',
  Holy: 'slate',
  Poison: 'violet',
  '---': 'slate',
  None: 'slate',
}

const CARD_TYPE_VARIANTS: Record<Card['type'], 'slate' | 'amber' | 'indigo' | 'emerald'> = {
  monster: 'slate',
  boss: 'amber',
  gf: 'indigo',
  player: 'emerald',
}

const CARD_TYPE_LABELS: Record<Card['type'], string> = {
  monster: 'Monster',
  boss: 'Boss',
  gf: 'GF',
  player: 'Player',
}

function formatCardRank(value: number) {
  return value === 10 ? 'A' : String(value)
}

function formatCardMod(mod: string): string {
  return mod.replace(/^(.*?)\s*\[(\d+):(\d+)\]$/, (_, item, from, to) => {
    const fromNum = parseInt(from, 10)
    const toNum = parseInt(to, 10)
    return `${fromNum} card${fromNum > 1 ? 's' : ''} → ${toNum}× ${item.trim()}`
  })
}

function cardModSequence(cardName: string, mod: string): string[] | null {
  const ratioMatch = mod.match(/^(.*?)\s*\[(\d+):(\d+)\]$/)
  if (ratioMatch) {
    const [, item, from, to] = ratioMatch
    return [`${from}× ${cardName}`, `${to}× ${item.trim()}`]
  }
  const qtyMatch = mod.match(/^(\d+)\s*x\s+(.+)$/i)
  if (qtyMatch) {
    return [`1× ${cardName}`, `${qtyMatch[1]}× ${qtyMatch[2].trim()}`]
  }
  return [`1× ${cardName}`, mod]
}

function MiniCardFace({ top, left, right, bottom }: { top: number; left: number; right: number; bottom: number }) {
  return (
    <div
      className="relative flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md border border-teal-500/40 bg-gradient-to-br from-slate-700/80 to-slate-900 font-mono text-xs"
      aria-label={`Card ranks: top ${formatCardRank(top)}, left ${formatCardRank(left)}, right ${formatCardRank(right)}, bottom ${formatCardRank(bottom)}`}
    >
      <span className="absolute left-1/2 top-0.5 -translate-x-1/2 leading-none text-teal-300">{formatCardRank(top)}</span>
      <span className="absolute left-1 top-1/2 -translate-y-1/2 leading-none text-teal-300">{formatCardRank(left)}</span>
      <span className="absolute right-1 top-1/2 -translate-y-1/2 leading-none text-teal-300">{formatCardRank(right)}</span>
      <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 leading-none text-teal-300">{formatCardRank(bottom)}</span>
    </div>
  )
}

export interface InlineGFDossierProps {
  gf: GuardianForce
  obtained: boolean
  onToggleObtained: (id: string) => void
  learnedGFAbilities?: Record<string, boolean>
  onToggleGFAbility?: (gfId: string, ability: string) => void
}

export function InlineGFDossier({
  gf,
  obtained,
  onToggleObtained,
  learnedGFAbilities = {},
  onToggleGFAbility,
}: InlineGFDossierProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const elemVariant = ELEMENT_VARIANTS[gf.element] ?? 'slate'
  const showElement = gf.element && gf.element !== '---' && gf.element !== 'None' && gf.element !== '—'
  const abilities = recommendedGFAbilities(gf)
  const learnedCount = abilities.filter(ab => isGFAbilityLearned({ learnedGFAbilities }, gf.id, ab.name)).length

  return (
    <div className={cn(
      'rounded-lg border bg-slate-950/45 transition-colors',
      obtained ? 'border-emerald-700/40' : 'border-violet-800/40',
    )}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
        className="flex min-h-9 w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          <Sparkles size={12} className="shrink-0 text-violet-300" aria-hidden="true" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">GF Dossier</span>
          <span className="font-semibold text-slate-100">{gf.name}</span>
          {showElement && <Badge variant={elemVariant}>{gf.element}</Badge>}
          {obtained && <Badge variant="emerald">Obtained</Badge>}
          {abilities.length > 0 && (
            <span className="text-[11px] text-slate-400">
              {learnedCount}/{abilities.length} abilities
            </span>
          )}
        </span>
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={cn('shrink-0 text-slate-400 transition-transform duration-150', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div id={panelId} className="space-y-3 border-t border-slate-800/70 px-3 py-3 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <Checkbox
              checked={obtained}
              onChange={() => onToggleObtained(gf.id)}
              label={obtained ? `${gf.name} obtained` : `Mark ${gf.name} obtained`}
            />
            <span className="text-[11px] text-slate-400">
              Element: <span className="text-slate-200">{showElement ? gf.element : 'Non-elemental'}</span>
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-slate-300 break-words [overflow-wrap:anywhere]">
              <span className="font-medium text-slate-400">Attack: </span>
              {gf.attack}
            </p>
            <p className="leading-relaxed text-slate-300 break-words [overflow-wrap:anywhere]">
              <span className="font-medium text-slate-400">Location & Mechanic: </span>
              {gf.location.replace(/^\d+[.)]\s*/, '').trim()}
            </p>
          </div>

          {gf.learningOrder && gf.learningOrder.length > 0 && (
            <div>
              <p className="mb-1 text-[11px] font-medium text-slate-400">Suggested learning order</p>
              <SequenceSteps items={gf.learningOrder} className="gap-y-1.5" />
            </div>
          )}

          {abilities.length > 0 ? (
            <div>
              <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                Abilities {onToggleGFAbility ? '(click to toggle learned)' : ''}
              </p>
              <div className="grid max-h-52 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
                {abilities.map(ab => {
                  const learned = isGFAbilityLearned({ learnedGFAbilities }, gf.id, ab.name)
                  if (!onToggleGFAbility) {
                    return (
                      <div
                        key={ab.name}
                        className="flex items-center justify-between gap-2 rounded border border-slate-800/70 bg-slate-900/50 px-2.5 py-1.5"
                      >
                        <span className={cn('text-slate-200', learned && 'text-slate-400 line-through')}>
                          {ab.name}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-slate-400">
                          {ab.ap > 0 ? `${ab.ap} AP` : 'Pre-learned'}
                        </span>
                      </div>
                    )
                  }
                  return (
                    <button
                      key={ab.name}
                      type="button"
                      role="checkbox"
                      aria-checked={learned}
                      onClick={() => onToggleGFAbility(gf.id, ab.name)}
                      className={cn(
                        'flex min-h-8 w-full items-center justify-between gap-2 rounded border px-2.5 py-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300',
                        learned
                          ? 'border-emerald-700/40 bg-emerald-950/25 text-slate-400 line-through'
                          : 'border-slate-800/70 bg-slate-900/50 text-slate-200 hover:border-violet-600/50 hover:bg-slate-800/70',
                      )}
                    >
                      <span className="min-w-0 truncate">
                        {learned && <CheckCircle2 size={11} className="mr-1 inline text-emerald-400" aria-hidden="true" />}
                        {ab.name}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-400">
                        {ab.ap > 0 ? `${ab.ap} AP` : 'Pre-learned'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <p className="rounded border border-slate-800/70 bg-slate-900/40 px-2.5 py-1.5 text-[11px] text-slate-400">
              Non-junctionable GF — appears automatically in battle with no learnable ability list.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export interface InlineCardDossierProps {
  card: Card
  obtained: boolean
  onToggleObtained: (id: string) => void
  items?: Item[]
  learnedBlueMagic?: TrackerState['learnedBlueMagic']
  onToggleBlueMagic?: (abilityId: string, next?: boolean) => void
}

export function InlineCardDossier({
  card,
  obtained,
  onToggleObtained,
  items = [],
  learnedBlueMagic,
  onToggleBlueMagic,
}: InlineCardDossierProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const cardModPath = card.cardMod ? cardModSequence(card.name, card.cardMod) : null
  const locationText = card.location?.trim()
    || (card.howToGet && !/^\[?\d+:\d+\]?/.test(card.howToGet.trim()) ? card.howToGet.trim() : null)

  return (
    <div className={cn(
      'rounded-lg border bg-slate-950/45 transition-colors',
      obtained ? 'border-emerald-700/40' : 'border-indigo-800/40',
    )}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
        className="flex min-h-9 w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          <CreditCard size={12} className="shrink-0 text-indigo-300" aria-hidden="true" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">Card Dossier</span>
          <span className="font-semibold text-slate-100">{card.name}</span>
          <Badge variant={CARD_TYPE_VARIANTS[card.type]}>L{card.level} {CARD_TYPE_LABELS[card.type]}</Badge>
          <span className="font-mono text-[10px] text-teal-300">
            {formatCardRank(card.top)}/{formatCardRank(card.left)}/{formatCardRank(card.right)}/{formatCardRank(card.bottom)}
          </span>
          {obtained && <Badge variant="emerald">Collected</Badge>}
        </span>
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={cn('shrink-0 text-slate-400 transition-transform duration-150', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div id={panelId} className="space-y-3 border-t border-slate-800/70 px-3 py-3 text-xs">
          <div className="flex items-start gap-3">
            {card.image ? (
              <img
                src={`${import.meta.env.BASE_URL}${card.image.replace(/^\/+/, '')}`}
                alt={`${card.name} Triple Triad card`}
                width={card.imageWidth ?? 54}
                height={card.imageHeight ?? 56}
                loading="lazy"
                className="h-14 w-auto shrink-0 rounded border border-slate-700/60 object-contain"
              />
            ) : (
              <MiniCardFace top={card.top} left={card.left} right={card.right} bottom={card.bottom} />
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Checkbox
                  checked={obtained}
                  onChange={() => onToggleObtained(card.id)}
                  label={obtained ? `${card.name} Card collected` : `Mark ${card.name} Card collected`}
                />
                {card.elemental && <Badge variant="sky">{card.elemental}</Badge>}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                <span>
                  Ranks (T/L/R/B): <strong className="font-mono text-teal-300">{formatCardRank(card.top)} / {formatCardRank(card.left)} / {formatCardRank(card.right)} / {formatCardRank(card.bottom)}</strong>
                </span>
              </div>
              {locationText && (
                <p className="leading-relaxed text-slate-300 break-words [overflow-wrap:anywhere]">
                  <span className="font-medium text-slate-400">How to obtain: </span>
                  {locationText}
                </p>
              )}
              {card.cardMod && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="font-medium text-slate-400">Card Mod:</span>
                  {cardModPath
                    ? <SequenceSteps items={cardModPath} className="gap-x-1 gap-y-1" />
                    : <span className="text-slate-200">{formatCardMod(card.cardMod)}</span>}
                </div>
              )}
            </div>
          </div>

          {card.cardMod && items.length > 0 && learnedBlueMagic && onToggleBlueMagic && (
            <BlueMagicConnections
              text={card.cardMod}
              items={items}
              state={{ learnedBlueMagic }}
              onToggle={onToggleBlueMagic}
              sourceLabel="Card Mod"
            />
          )}
        </div>
      )}
    </div>
  )
}

export interface InlineItemDossierProps {
  item: Item
  allItems?: Item[]
  learnedBlueMagic?: TrackerState['learnedBlueMagic']
  onToggleBlueMagic?: (abilityId: string, next?: boolean) => void
}

export function InlineItemDossier({
  item,
  allItems = [],
  learnedBlueMagic,
  onToggleBlueMagic,
}: InlineItemDossierProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <div className="rounded-lg border border-emerald-800/40 bg-slate-950/45 transition-colors">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
        className="flex min-h-9 w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          <Package size={12} className="shrink-0 text-emerald-300" aria-hidden="true" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">Item Dossier</span>
          <span className="font-semibold text-slate-100">{item.name}</span>
          {item.section && <Badge variant="slate">{item.section}</Badge>}
          {item.buy != null && (
            <span className="font-mono text-[10px] text-emerald-300">{item.buy.toLocaleString()}g</span>
          )}
        </span>
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={cn('shrink-0 text-slate-400 transition-transform duration-150', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div id={panelId} className="space-y-2 border-t border-slate-800/70 px-3 py-3 text-xs">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
            <span>Buy: <strong className="font-mono text-slate-200">{item.buy != null ? `${item.buy.toLocaleString()}g` : 'Not sold'}</strong></span>
            <span>Sell: <strong className="font-mono text-slate-200">{item.sell != null ? `${item.sell.toLocaleString()}g` : 'N/A'}</strong></span>
          </div>
          {item.useDesc && (
            <p className="leading-relaxed text-slate-300 break-words [overflow-wrap:anywhere]">
              <span className="font-medium text-slate-400">Effect: </span>
              {item.useDesc}
            </p>
          )}
          {item.obtain && (
            <p className="leading-relaxed text-slate-300 break-words [overflow-wrap:anywhere]">
              <span className="font-medium text-slate-400">Obtain: </span>
              {item.obtain}
            </p>
          )}
          {item.refineFrom.length > 0 && (
            <p className="leading-relaxed text-slate-300 break-words [overflow-wrap:anywhere]">
              <span className="font-medium text-slate-400">Refine from: </span>
              {item.refineFrom.join(' · ')}
            </p>
          )}
          {item.refineTo.length > 0 && (
            <p className="leading-relaxed text-slate-300 break-words [overflow-wrap:anywhere]">
              <span className="font-medium text-slate-400">Refine into: </span>
              {item.refineTo.join(' · ')}
            </p>
          )}
          {allItems.length > 0 && learnedBlueMagic && onToggleBlueMagic && (
            <BlueMagicConnections
              text={item.name}
              items={allItems}
              state={{ learnedBlueMagic }}
              onToggle={onToggleBlueMagic}
              sourceLabel="Item"
            />
          )}
        </div>
      )}
    </div>
  )
}

// ─── Callout entity matchers ──────────────────────────────────────────────────

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasWholeWord(text: string, term: string) {
  return new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}(?:$|[^a-z0-9])`, 'i').test(text)
}

export function matchGFsForCallout(title: string, body: string, gfs: GuardianForce[]): GuardianForce[] {
  const inTitle = gfs.filter(gf => hasWholeWord(title, gf.name))
  if (inTitle.length > 0 && /\b(?:setup|ability|priority|order)\b/i.test(title)) {
    return inTitle.slice(0, 4)
  }
  const seen = new Set(inTitle.map(gf => gf.id))
  const inBody = gfs.filter(gf => !seen.has(gf.id) && hasWholeWord(body, gf.name))
  return [...inTitle, ...inBody].slice(0, 6)
}

export function matchCardsForCallout(title: string, body: string, cards: Card[]): Card[] {
  const matches: Card[] = []
  const seen = new Set<string>()
  const add = (card: Card) => {
    if (!seen.has(card.id)) {
      seen.add(card.id)
      matches.push(card)
    }
  }
  const combined = `${title}\n${body}`

  // 1. Explicit "<Name> Card(s)" anywhere in title or body
  for (const card of cards) {
    if (new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(card.name)}\\s+cards?(?:$|[^a-z0-9])`, 'i').test(combined)) {
      add(card)
    }
  }
  // 2. Card name mentioned directly in the callout title
  for (const card of cards) {
    if (card.name.length >= 4 && hasWholeWord(title, card.name)) {
      add(card)
    }
  }
  // 3. Numbered card lists like "5 Geezard, 4 Red Bat, 3 Buel..."
  for (const card of cards) {
    if (new RegExp(`\\b\\d+\\s*x?\\s+${escapeRegExp(card.name)}(?:$|[^a-z0-9])`, 'i').test(body)) {
      add(card)
    }
  }
  // A bare GF name needs an actual card action, not a story reference such as “after Ifrit”.
  for (const card of cards) {
    if (seen.has(card.id) || card.level < 8 || card.type !== 'gf') continue
    const action = new RegExp(`\\b(?:win|lose|recover|reclaim|trade|refine|mod|play)\\s+(?:back\\s+)?(?:the\\s+)?\\*{0,2}${escapeRegExp(card.name)}(?![a-z0-9])`, 'i')
    if (action.test(body)) add(card)
  }

  return matches.slice(0, 6)
}

export function matchItemsForCallout(title: string, body: string, items: Item[]): Item[] {
  const sorted = [...items].sort((a, b) => b.name.length - a.name.length)
  const found: Item[] = []
  let remaining = `${title}\n${body}`
  for (const item of sorted) {
    if (item.name.length < 4) continue
    if (hasWholeWord(remaining, item.name)) {
      found.push(item)
      remaining = remaining.replace(new RegExp(escapeRegExp(item.name), 'gi'), ' ')
    }
  }
  return found.slice(0, 6)
}

export interface InlineCalloutDossiersProps {
  kind: string
  title: string
  body: string
  chapterId: string
  gfs: GuardianForce[]
  cards: Card[]
  items: Item[]
  completedItems: Record<string, boolean>
  onToggleItem: (id: string) => void
  learnedGFAbilities?: Record<string, boolean>
  onToggleGFAbility?: (gfId: string, ability: string) => void
  learnedBlueMagic: TrackerState['learnedBlueMagic']
  onToggleBlueMagic: (abilityId: string, next?: boolean) => void
}

export function InlineCalloutDossiers({
  kind,
  title,
  body,
  chapterId,
  gfs,
  cards,
  items,
  completedItems,
  onToggleItem,
  learnedGFAbilities,
  onToggleGFAbility,
  learnedBlueMagic,
  onToggleBlueMagic,
}: InlineCalloutDossiersProps) {
  const inlineKind = chapterId.startsWith('r0-') ? null : kind
  const matchedGFs = useMemo(() => inlineKind === 'gf' ? matchGFsForCallout(title, body, gfs) : [], [inlineKind, title, body, gfs])
  const matchedCards = useMemo(() => inlineKind === 'card' ? matchCardsForCallout(title, body, cards) : [], [inlineKind, title, body, cards])
  const matchedItems = useMemo(() => inlineKind === 'item' ? matchItemsForCallout(title, body, items) : [], [inlineKind, title, body, items])

  if (matchedGFs.length) {
    return (
      <div className="space-y-1.5" aria-label="Inline GF dossiers">
        {matchedGFs.map(gf => (
          <InlineGFDossier
            key={gf.id}
            gf={gf}
            obtained={Boolean(completedItems[gf.id])}
            onToggleObtained={onToggleItem}
            learnedGFAbilities={learnedGFAbilities}
            onToggleGFAbility={onToggleGFAbility}
          />
        ))}
      </div>
    )
  }

  if (matchedCards.length) {
    return (
      <div className="space-y-1.5" aria-label="Inline Triple Triad card dossiers">
        {matchedCards.map(card => (
          <InlineCardDossier
            key={card.id}
            card={card}
            obtained={Boolean(completedItems[card.id])}
            onToggleObtained={onToggleItem}
            items={items}
            learnedBlueMagic={learnedBlueMagic}
            onToggleBlueMagic={onToggleBlueMagic}
          />
        ))}
      </div>
    )
  }

  if (matchedItems.length) {
    return (
      <div className="space-y-1.5" aria-label="Inline item dossiers">
        {matchedItems.map(item => (
          <InlineItemDossier
            key={item.id}
            item={item}
            allItems={items}
            learnedBlueMagic={learnedBlueMagic}
            onToggleBlueMagic={onToggleBlueMagic}
          />
        ))}
      </div>
    )
  }

  return null
}
