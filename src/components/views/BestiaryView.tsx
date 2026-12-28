import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { BadgeCheck, BookOpen, ChevronDown, Circle, CircleCheck, MapPin, Search, Shield, Sparkles, Swords } from 'lucide-react'
import { cn } from '../../lib/utils'
import { BlueMagicConnections } from '../ui/BlueMagicTracker'
import { canonicalRecordForEnemy, ELEMENT_KEYS, formatCompactOutcome, loadCompactBestiary, type BestiaryCategory, type CompactAffinity, type CompactBand, type CompactBestiaryData, type CompactBestiaryRecord, type CompactItemOutcome, type CompactLoot } from '../../lib/bestiaryData'
import { COMBAT_STAT_KEYS, evaluateCompactStat, type CombatStatKey, type CompactStatFormula } from '../../lib/enemyLevelData'
import { enemyDefeatedTrackerId } from '../../lib/playerState'
import type { Enemy, Item, TrackerState } from '../../types'

interface Props {
  enemies: Enemy[]
  completedItems: Record<string, boolean>
  onSetItem: (id: string, next: boolean) => void
  items: Item[]
  state: TrackerState
  onToggleBlueMagic: (abilityId: string, next?: boolean) => void
  dataset?: CompactBestiaryData
  targetEnemyId?: string
  onOpenItem?: (name: string) => void
}

type LootProps = Pick<Props, 'items' | 'state' | 'onToggleBlueMagic' | 'onOpenItem'>
type LootTableProps = LootProps & { inventoryNames?: ReadonlyMap<string, string> }
type Category = 'All' | BestiaryCategory
const CATEGORIES: Category[] = ['All', 'Enemies', 'Bosses', 'Chocobo World']
const panel = 'min-w-0 rounded-lg border border-slate-800/70 bg-slate-950/35 p-3.5 sm:p-4'
const caption = 'text-[10px] font-semibold uppercase tracking-wider text-slate-400'
const imageBase = `${import.meta.env.BASE_URL}images/bestiary/`

function levelName(min: number, max: number) {
  return min === max ? `Lv ${min}` : `Lv ${min}–${max}`
}

function searchCorpus(record: CompactBestiaryRecord) {
  const parts = [record.id, record.name, record.category, record.enemyClass, record.scan, record.versionNote]
  parts.push(...record.locations ?? [], ...record.notes ?? [])
  for (const bands of [record.draw, record.abilities, record.levelNotes]) {
    for (const [, , lines] of bands ?? []) parts.push(...lines)
  }
  for (const bands of [record.mug, record.drops]) {
    for (const [, , [, normal, rare]] of bands ?? []) {
      for (const [name] of normal) parts.push(name)
      for (const [name] of rare ?? []) parts.push(name)
    }
  }
  for (const [, , text] of record.devour ?? []) parts.push(text)
  for (const [name] of record.cards?.outcomes ?? []) parts.push(name)
  if (record.cards?.drop) parts.push(record.cards.drop[0])
  if (record.elements) parts.push(...Object.keys(record.elements))
  if (record.statusHitRates) parts.push(...Object.keys(record.statusHitRates))
  return parts.join(' ').toLocaleLowerCase()
}

function SectionTitle({ icon, title, note }: { icon?: ReactNode; title: string; note?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-slate-800/80 pb-2">
      {icon && <span aria-hidden="true" className="text-violet-300/90">{icon}</span>}
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">{title}</h3>
      {note && <span className="ml-auto text-[10px] text-slate-400">{note}</span>}
    </div>
  )
}

function BandSection<T>({ title, note, bands, target, render }: {
  title: string
  note?: string
  bands: CompactBand<T>[]
  target: number | null
  render: (value: T) => ReactNode
}) {
  const visible = target == null ? bands : bands.filter(([min, max]) => target >= min && target <= max)
  return (
    <section className={panel}>
      <SectionTitle title={title} note={note} />
      {visible.length ? (
        <div className="divide-y divide-slate-800/70">
          {visible.map(([min, max, value]) => (
            <div key={min} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 py-2 first:pt-0 last:pb-0">
              <span className="pt-0.5 font-mono text-[10px] text-slate-400">{target == null ? levelName(min, max) : `Lv ${target}`}</span>
              <div className="min-w-0 text-xs leading-relaxed text-slate-200">{render(value)}</div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-400">{target == null ? 'No data recorded.' : 'No data recorded at this level.'}</p>
      )}
    </section>
  )
}

function OutcomeList({ outcomes, items, state, onToggleBlueMagic, sourceLabel, inventoryNames, onOpenItem }: LootTableProps & {
  outcomes: CompactItemOutcome[]
  sourceLabel: 'Mug' | 'Drop'
}) {
  if (!outcomes.length) return <p className="text-xs text-slate-400">Nothing</p>
  const lines = outcomes.map(formatCompactOutcome)
  return (
    <>
      <ul className="list-disc space-y-1 pl-4 marker:text-violet-300/70">
        {lines.map((line, index) => {
          const [name] = outcomes[index]
          const itemName = inventoryNames?.get(name.toLowerCase())
          return (
            <li key={`${line}-${index}`}>
              {itemName && onOpenItem ? (
                <><button type="button" onClick={() => onOpenItem(itemName)} className="rounded text-violet-200 underline decoration-violet-300/60 underline-offset-2 hover:text-violet-100 focus-visible:ring-2 focus-visible:ring-violet-300">{name}</button>{line.slice(name.length)}</>
              ) : line}
            </li>
          )
        })}
      </ul>
      <BlueMagicConnections text={lines.join(' ')} items={items} state={state} onToggle={onToggleBlueMagic} sourceLabel={sourceLabel} />
    </>
  )
}

function LootTable({ loot, sourceLabel, ...props }: LootTableProps & { loot: CompactLoot; sourceLabel: 'Mug' | 'Drop' }) {
  const [chance, normal, rare] = loot
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className={caption}>{sourceLabel === 'Mug' ? 'Mug success' : 'Drop chance'}</span>
        <span className="font-medium text-slate-200">{chance == null ? 'Not stated' : `${chance}%`}</span>
      </div>
      {rare && <p className={caption}>Normal table</p>}
      <OutcomeList outcomes={normal} sourceLabel={sourceLabel} {...props} />
      {rare && (
        <details className="rounded-md border border-violet-300/10 bg-violet-300/[0.035] px-2.5 py-2">
          <summary className="flex min-h-7 cursor-pointer list-none items-center gap-2 text-[11px] font-medium text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70">
            <ChevronDown size={13} aria-hidden="true" className="shrink-0" />
            Rare Item ability table
          </summary>
          <div className="pt-1.5"><OutcomeList outcomes={rare} sourceLabel={sourceLabel} {...props} /></div>
        </details>
      )}
    </div>
  )
}

function CardData({ cards }: { cards: NonNullable<CompactBestiaryRecord['cards']> }) {
  if (!cards.cannotCard && !cards.outcomes?.length && !cards.drop) return null
  return (
    <section className={panel}>
      <SectionTitle icon={<BookOpen size={14} />} title="Cards" />
      <dl className="space-y-2 text-xs text-slate-200">
        {cards.cannotCard && <div><dt className={caption}>Card command</dt><dd>Cannot be turned into a card.</dd></div>}
        {cards.outcomes?.map(([name, chance], index) => (
          <div key={`${name}-${index}`}>
            <dt className={caption}>{index === 0 ? 'Common card' : 'Rare card'}</dt>
            <dd>{name}{chance != null && ` (${chance}%)`}</dd>
          </div>
        ))}
        {cards.drop && (
          <div>
            <dt className={caption}>Post-battle card drop</dt>
            <dd>{cards.drop[0]}{cards.drop[1] != null && ` (${cards.drop[1]}%)`}</dd>
          </div>
        )}
      </dl>
    </section>
  )
}

function StatusTable({ hitRates }: { hitRates: Record<string, number> }) {
  return (
    <details className={panel}>
      <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70">
        <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-violet-300" />
        Status Susceptibility (Hit Rate %)
      </summary>
      <p className="mt-2 text-xs text-slate-400">0% = Immune. 1–99% = Partial hit rate. 100% = Vulnerable.</p>
      <dl className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
        {Object.entries(hitRates).map(([name, rate]) => (
          <div key={name} className="flex min-h-9 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-md border border-slate-800/65 bg-black/15 px-2.5 py-1.5 text-[11px]">
            <dt className="text-slate-300">{name}</dt>
            <dd className={cn('font-mono', rate === 0 ? 'text-slate-400' : rate === 100 ? 'text-rose-200' : 'text-amber-200')}>
              {rate === 0 ? '0% · Immune' : `${rate}%`}
              {rate === 100 && <span className="sr-only"> (Vulnerable)</span>}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

function affinityLabel(affinity: CompactAffinity) {
  if (affinity === 'Varies') return ['Varies', '', 'text-slate-300']
  if (affinity === 'Miss') return ['Miss', 'Nullifies', 'text-violet-200']
  const modifier = `${affinity}%`
  if (affinity < 0) return [modifier, 'Absorbs', 'text-emerald-200']
  if (affinity === 0) return [modifier, 'Nullifies', 'text-violet-200']
  if (affinity < 100) return [modifier, 'Resists', 'text-sky-200']
  if (affinity > 100) return [modifier, 'Weak', 'text-rose-200']
  return [modifier, 'Normal', 'text-slate-400']
}

function Affinities({ record }: { record: CompactBestiaryRecord }) {
  return (
    <section className={panel}>
      <SectionTitle icon={<Shield size={14} />} title="Elemental affinity" note="Damage modifier" />
      <dl className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {ELEMENT_KEYS.map(key => {
          const affinity = record.elements?.[key]
          if (affinity == null) return null
          const [modifier, label, color] = affinityLabel(affinity)
          return (
            <div key={key} className={cn('flex min-h-9 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-md border border-slate-800/70 bg-black/15 px-2.5 py-1.5', color)}>
              <dt className="text-[11px] font-medium capitalize">{key}</dt>
              <dd className="text-[10px]"><span className="font-mono">{modifier}</span>{label && ` ${label}`}</dd>
            </div>
          )
        })}
      </dl>
      {record.gravityVulnerable != null && (
        <p className="mt-3 text-xs text-slate-400">{record.gravityVulnerable ? 'Vulnerable to Gravity.' : 'Immune to Gravity.'}</p>
      )}
    </section>
  )
}

type StatSummary = { key: CombatStatKey; formula: CompactStatFormula; range: string }

function statRange(formula: CompactStatFormula, lvMin: number, lvMax: number) {
  if (typeof formula === 'number') return formula.toLocaleString()
  let low = evaluateCompactStat(formula, lvMin)
  let high = low
  for (let level = lvMin + 1; level <= lvMax; level++) {
    const value = evaluateCompactStat(formula, level)
    low = Math.min(low, value)
    high = Math.max(high, value)
  }
  return low === high ? low.toLocaleString() : `${low.toLocaleString()}–${high.toLocaleString()}`
}

function formulaText(formula: CompactStatFormula) {
  if (typeof formula === 'number') return String(formula)
  const term = (value: number, unit: string) => value === 1 ? unit : value ? `${value}×${unit}` : ''
  switch (formula[0]) {
    case 'p': {
      const [, quadratic, linear, constant] = formula
      const text = [term(quadratic / 100, 'Lv²'), term(linear, 'Lv'), constant || ''].filter(Boolean).join(' + ')
      return quadratic ? `⌊${text}⌋` : text
    }
    case 'q': {
      const [, linear, divisor, squareDivisor, constant] = formula
      return `⌊(⌊${term(linear / 10, 'Lv')}⌋${divisor ? ` + ⌊Lv / ${divisor}⌋` : ''} − ⌊Lv² / ${squareDivisor}⌋${constant ? ` + ${constant}` : ''}) / 4⌋`
    }
    case 'l': {
      const [, divisor, subtractDivisor, linear, constant] = formula
      const base = [divisor && `⌊Lv / ${divisor}⌋`, term(linear, 'Lv'), constant].filter(Boolean).join(' + ')
      return subtractDivisor ? `${base} − ⌊Lv / ${subtractDivisor}⌋` : base
    }
  }
}

function FullStats({ stats, values, record, target }: {
  stats: StatSummary[]
  values: string[]
  record: CompactBestiaryRecord
  target: number | null
}) {
  const [tableOpen, setTableOpen] = useState(false)
  const { lvMin, lvMax } = record
  return (
    <section className={panel}>
      <SectionTitle icon={<Swords size={14} />} title="Combat stats" note={target == null ? levelName(lvMin, lvMax) : `Target level ${target}`} />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        {stats.map(({ key }, index) => (
          <div key={key} className="flex items-baseline justify-between gap-2 border-b border-slate-800/60 pb-1.5">
            <dt className={cn(caption, key === 'hp' && 'text-violet-200')}>{key}</dt>
            <dd className={cn('font-mono text-xs text-slate-200', key === 'hp' && 'font-semibold text-violet-100')}>{values[index]}</dd>
          </div>
        ))}
      </dl>
      {lvMin < lvMax && (
        <details className="mt-3 border-t border-slate-800/70 pt-2.5" onToggle={event => setTableOpen(event.currentTarget.open)}>
          <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 text-[11px] text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70">
            <ChevronDown size={13} aria-hidden="true" className="text-violet-300" /> Full level table
          </summary>
          {tableOpen && (
            <div role="region" aria-label="Full level stats" tabIndex={0} className="mt-2 max-h-80 overflow-auto rounded-md border border-slate-800/70 focus-visible:ring-2 focus-visible:ring-violet-300/70">
              <table className="w-full border-collapse text-left text-[10px]">
                <thead className="sticky top-0 bg-slate-900 text-slate-400">
                  <tr>
                    <th scope="col" className="px-2.5 py-2">{record.category === 'Chocobo World' ? 'Boko Lv' : 'Lv'}</th>
                    {stats.map(({ key }) => <th scope="col" key={key} className="px-2.5 py-2 uppercase">{key}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: lvMax - lvMin + 1 }, (_, index) => {
                    const level = lvMin + index
                    return (
                      <tr key={level} className={cn('border-t border-slate-800/60 font-mono text-slate-300', target === level && 'bg-violet-400/10')}>
                        <th scope="row" className="px-2.5 py-1.5 font-normal">{level}</th>
                        {stats.map(({ key, formula }) => <td key={key} className="px-2.5 py-1.5">{evaluateCompactStat(formula, level).toLocaleString()}</td>)}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </details>
      )}
      <details className="mt-3 border-t border-slate-800/70 pt-2.5">
        <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 text-[11px] text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70">
          <ChevronDown size={13} aria-hidden="true" className="text-violet-300" /> Stat formulas
        </summary>
        <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2">
          {stats.map(({ key, formula }) => (
            <div key={key} className="flex gap-2 text-[10px]">
              <dt className="w-9 shrink-0 uppercase text-slate-400">{key}</dt>
              <dd className="font-mono text-slate-300">{formulaText(formula)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  )
}

function EnemyDossier({ record, image, defeated, onSetDefeated, ...lootProps }: LootTableProps & {
  record: CompactBestiaryRecord
  image: string
  defeated: boolean
  onSetDefeated: (next: boolean) => void
}) {
  const [targetText, setTargetText] = useState('')
  const { lvMin, lvMax } = record
  const inputLevel = Number.parseInt(targetText, 10)
  const target = Number.isNaN(inputLevel) ? null : Math.min(lvMax, Math.max(lvMin, inputLevel))
  const pocket = record.category === 'Chocobo World'
  const stats = useMemo(() => COMBAT_STAT_KEYS.flatMap(key => {
    const formula = record.stats[key]
    return formula == null ? [] : [{ key, formula, range: statRange(formula, lvMin, lvMax) }]
  }), [record, lvMin, lvMax])
  const values = stats.map(({ formula, range }) => target == null ? range : evaluateCompactStat(formula, target).toLocaleString())

  return (
    <article className="min-w-0 space-y-3">
      <header className="rounded-xl border border-violet-300/15 bg-gradient-to-br from-violet-950/35 via-slate-950/80 to-slate-950/50 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3.5">
          <img src={image} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-violet-200/15 bg-black/25 object-contain p-1 sm:h-[4.25rem] sm:w-[4.25rem]" loading="lazy" />
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap gap-x-2 gap-y-1 text-[10px] font-semibold uppercase tracking-wider text-violet-200/80">
              <span>{record.debug ? 'Debug / Unused' : record.superboss ? 'Superboss' : record.category === 'Enemies' ? 'Regular enemy' : record.category === 'Bosses' ? 'Boss' : record.category}</span>
              {record.enemyClass && <span className="text-slate-400">· {record.enemyClass}</span>}
            </div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-serif text-2xl font-semibold tracking-wide text-slate-50 sm:text-[1.8rem]">{record.name}</h2>
                {record.scan && <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-300">{record.scan}</p>}
              </div>
              <button type="button" aria-pressed={defeated} onClick={() => onSetDefeated(!defeated)} className={cn(
                'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200',
                defeated ? 'border-emerald-300/25 bg-emerald-400/10 text-emerald-200' : 'border-slate-700/80 bg-slate-950/55 text-slate-300 hover:text-white',
              )}>
                {defeated ? <CircleCheck size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
                {defeated ? 'Defeated' : 'Mark defeated'}
              </button>
            </div>
          </div>
        </div>
        {record.versionNote && <p className="mt-3 rounded-md border border-violet-300/15 bg-violet-300/[0.06] p-2.5 text-xs leading-relaxed text-violet-100">{record.versionNote}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-800/70 pt-3 text-xs">
          <div className="flex items-baseline gap-2">
            <span className={caption}>{pocket ? 'Boko level' : 'Enemy level'}</span>
            <span className="font-mono font-medium text-violet-100">{levelName(lvMin, lvMax)}</span>
            {lvMin === lvMax && <span className="text-[10px] text-slate-400">Fixed</span>}
            {record.encounterLvMax != null && <span className="text-[10px] text-slate-400">Natural cap Lv {record.encounterLvMax}</span>}
          </div>
          {lvMin < lvMax && (
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2">
                <span className={caption}>Target level</span>
                <input
                  type="number" min={lvMin} max={lvMax} inputMode="numeric" value={targetText}
                  onChange={event => setTargetText(event.target.value)}
                  onBlur={() => { if (target != null) setTargetText(String(target)) }}
                  className="h-8 w-[4.25rem] rounded border border-slate-700/80 bg-black/25 px-2 font-mono text-xs text-slate-100 focus:border-violet-300/60 focus:outline-none focus:ring-2 focus:ring-violet-300/20"
                />
              </label>
              <button type="button" onClick={() => setTargetText('')} disabled={!targetText} className="min-h-8 rounded px-2 text-[10px] text-slate-400 underline underline-offset-2 hover:text-slate-100 disabled:cursor-default disabled:opacity-50">All levels</button>
            </div>
          )}
          {stats.map(({ key }, index) => (key === 'hp' || key === 'exp') && (
            <div key={key} className="flex items-baseline gap-2">
              <span className={caption}>{key}</span><span className="font-mono text-slate-100">{values[index]}</span>
            </div>
          ))}
          {record.ap != null && <div className="flex items-baseline gap-2"><span className={caption}>AP</span><span className="font-mono text-amber-200">{record.ap}</span></div>}
        </div>
      </header>

      {record.notes && (
        <section className={panel}>
          <SectionTitle title="Encounter notes" />
          <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-300 marker:text-violet-300/70">
            {record.notes.map((note, index) => <li key={index}>{note}</li>)}
          </ul>
        </section>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {record.elements && <Affinities record={record} />}
        {record.locations && (
          <section className={panel}>
            <SectionTitle icon={<MapPin size={14} />} title="Where found" />
            <ul className="space-y-1.5 border-l border-slate-700/80 pl-3.5 text-xs leading-relaxed text-slate-400">
              {record.locations.map((location, index) => <li key={index}>{location}</li>)}
            </ul>
          </section>
        )}
      </div>

      <FullStats stats={stats} values={values} record={record} target={target} />
      {!pocket && (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            <BandSection title="Draw" note={target == null ? 'All level bands' : 'At target level'} bands={record.draw ?? []} target={target} render={list => list.join(' · ') || 'None'} />
            <BandSection title="Abilities & attacks" bands={record.abilities ?? []} target={target} render={list => list.join(' · ') || 'None'} />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {record.mug && <BandSection title="Mug" bands={record.mug} target={target} render={loot => <LootTable loot={loot} sourceLabel="Mug" {...lootProps} />} />}
            {record.drops && <BandSection title="Drops" bands={record.drops} target={target} render={loot => <LootTable loot={loot} sourceLabel="Drop" {...lootProps} />} />}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {record.cards && <CardData cards={record.cards} />}
            {record.devour && <BandSection title="Devour" bands={record.devour} target={target} render={text => text} />}
          </div>
          {record.levelNotes && <BandSection title="Additional level notes" bands={record.levelNotes} target={target} render={list => list.join(' · ')} />}
          {record.statusHitRates && <StatusTable hitRates={record.statusHitRates} />}
        </>
      )}
    </article>
  )
}

function BestiaryDirectory({ data, enemies, completedItems, onSetItem, targetEnemyId, ...dossierProps }: Omit<Props, 'dataset'> & { data: CompactBestiaryData }) {
  const reduceMotion = useReducedMotion()
  const [category, setCategory] = useState<Category>(targetEnemyId ? 'All' : 'Enemies')
  const [searchText, setSearchText] = useState('')
  const [selectedId, setSelectedId] = useState(targetEnemyId ?? '')
  const { items, onOpenItem } = dossierProps
  const inventoryNames = useMemo(() => onOpenItem ? new Map(items.map(item => [item.name.toLowerCase(), item.name])) : undefined, [items, onOpenItem])
  const records = useMemo(() => {
    const guideIds = new Map<string, string>()
    for (const enemy of enemies) {
      const record = canonicalRecordForEnemy(enemy, data)
      if (record) guideIds.set(record.id, enemy.id)
    }
    return data.enemies.map(record => {
      const guideId = guideIds.get(record.id) ?? record.guideId
      return {
        record,
        guideId,
        trackerId: enemyDefeatedTrackerId(guideId ?? record.id),
        legacyTrackerId: guideId ? enemyDefeatedTrackerId(record.id) : undefined,
        corpus: searchCorpus(record),
        image: `${imageBase}${record.imageId ?? record.id}.webp`,
      }
    }).sort((a, b) => a.record.name.localeCompare(b.record.name))
  }, [data, enemies])
  const filtered = useMemo(() => {
    const query = searchText.trim().toLocaleLowerCase()
    return records.filter(({ record, corpus }) => (category === 'All' || record.category === category) && corpus.includes(query))
  }, [records, category, searchText])
  const selected = filtered.find(({ record, guideId }) => record.id === selectedId || guideId === selectedId) ?? filtered[0]
  const isDefeated = ({ trackerId, legacyTrackerId }: (typeof records)[number]) =>
    Boolean(completedItems[trackerId] || (legacyTrackerId && completedItems[legacyTrackerId]))
  let total = 0
  let defeatedCount = 0
  for (const entry of records) {
    if (entry.record.debug) continue
    total++
    if (isDefeated(entry)) defeatedCount++
  }

  return (
    <>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div role="group" aria-label="Bestiary category" className="flex max-w-full items-center gap-1 overflow-x-auto rounded-md border border-slate-800/70 bg-slate-950/45 p-1">
          {CATEGORIES.map(item => (
            <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={cn(
              'min-h-8 shrink-0 rounded px-2.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70',
              category === item ? 'bg-violet-300/15 text-violet-100' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200',
            )}>{item}</button>
          ))}
        </div>
        <label className="relative block w-full sm:max-w-[21rem]">
          <Search size={14} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="search" value={searchText} onChange={event => setSearchText(event.target.value)} placeholder="Search names, magic, items, abilities…" aria-label="Search bestiary"
            className="h-10 w-full rounded-md border border-slate-800/80 bg-slate-950/65 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-400 focus:border-violet-300/45 focus-visible:ring-2 focus-visible:ring-violet-300" />
        </label>
        <div className="inline-flex items-center gap-2 text-[11px] text-slate-400">
          <BadgeCheck size={14} aria-hidden="true" className="text-emerald-300/80" />
          <span><span className="font-mono text-slate-100">{defeatedCount}</span> / {total} defeated</span>
        </div>
      </div>

      {!selected ? (
        <div className="rounded-lg border border-slate-800/70 bg-slate-950/30 p-8 text-center text-sm text-slate-400">No enemies match this search.</div>
      ) : (
        <>
          <label className="mb-3 block lg:hidden">
            <span className={cn(caption, 'mb-1 block')}>Selected enemy</span>
            <select value={selected.record.id} onChange={event => setSelectedId(event.target.value)}
              className="h-10 w-full rounded-md border border-slate-800/80 bg-slate-950/75 px-3 text-xs text-slate-100 focus:border-violet-300/45 focus:outline-none focus:ring-2 focus:ring-violet-300/20">
              {filtered.map(({ record }) => <option key={record.id} value={record.id}>{record.name} · {levelName(record.lvMin, record.lvMax)}</option>)}
            </select>
          </label>
          <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)]">
            <aside className="sticky top-2 hidden max-h-[calc(100vh-13rem)] min-w-0 overflow-hidden rounded-lg border border-slate-800/70 bg-slate-950/45 lg:block">
              <div className={cn(caption, 'border-b border-slate-800/80 px-3 py-2.5')}>Enemy index</div>
              <nav aria-label="Enemy records" className="max-h-[calc(100vh-16.2rem)] overflow-y-auto p-1">
                {filtered.map(entry => {
                  const { record, image } = entry
                  const current = record.id === selected.record.id
                  const defeated = isDefeated(entry)
                  return (
                    <button key={record.id} type="button" onClick={() => setSelectedId(record.id)} aria-current={current ? 'true' : undefined} className={cn(
                      'flex min-h-11 w-full items-center gap-2 rounded px-2.5 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-300/70',
                      current ? 'bg-violet-300/[0.11] text-white' : 'text-slate-400 hover:bg-slate-900/85 hover:text-slate-200',
                    )}>
                      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-800 bg-black/25">
                        <img src={image} alt="" className="h-full w-full object-contain p-0.5" loading="lazy" />
                        <span className="absolute -bottom-px -right-px rounded-tl bg-slate-950/90 p-0.5">
                          {defeated ? <CircleCheck size={10} aria-hidden="true" className="text-emerald-300" /> : <Circle size={10} aria-hidden="true" className="text-slate-400" />}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[11px]">{record.name}</span>
                      <span className="shrink-0 font-mono text-[9px] text-slate-400">{levelName(record.lvMin, record.lvMax)}</span>
                      {defeated && <span className="sr-only">Defeated</span>}
                    </button>
                  )
                })}
              </nav>
            </aside>
            <motion.div key={selected.record.id} className="min-w-0" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.16, ease: 'easeOut' }}>
              <EnemyDossier
                record={selected.record}
                image={selected.image}
                defeated={isDefeated(selected)}
                onSetDefeated={next => {
                  // Old compact IDs are read for compatibility; new completions use the Guide ID.
                  if (!next && selected.legacyTrackerId && completedItems[selected.legacyTrackerId]) {
                    onSetItem(selected.legacyTrackerId, false)
                  }
                  if (next || completedItems[selected.trackerId]) onSetItem(selected.trackerId, next)
                }}
                inventoryNames={inventoryNames}
                {...dossierProps}
              />
            </motion.div>
          </div>
        </>
      )}
    </>
  )
}

export function BestiaryView({ dataset, ...props }: Props) {
  const [localData, setLocalData] = useState<CompactBestiaryData | 'error'>()
  const [attempt, setAttempt] = useState(0)
  const data = dataset ?? localData
  useEffect(() => {
    if (dataset) return
    let active = true
    loadCompactBestiary().then(
      result => { if (active) setLocalData(result) },
      () => { if (active) setLocalData('error') },
    )
    return () => { active = false }
  }, [dataset, attempt])

  return (
    <div className="mx-auto w-full max-w-[78rem] px-3 pb-8 pt-4 sm:px-5 lg:px-6">
      <header className="mb-4 border-b border-slate-800/70 pb-4">
        <div className="mb-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-violet-300/80">
          <Sparkles size={12} aria-hidden="true" /> Field guide · Reference archive
        </div>
        <h1 className="font-serif text-2xl font-semibold tracking-wide text-slate-50 sm:text-[1.8rem]">Bestiary</h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">Explore enemy stats, Draw, Mug and drops at any recorded level.</p>
      </header>
      {data === 'error' ? (
        <div className={cn(panel, 'space-y-2 text-sm text-rose-200')}>
          <p role="alert">Could not load the bestiary.</p>
          <button type="button" className="min-h-8 rounded text-violet-200 underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-violet-300" onClick={() => {
            setLocalData(undefined)
            setAttempt(value => value + 1)
          }}>Try again</button>
        </div>
      ) : data ? (
        <BestiaryDirectory key={props.targetEnemyId} data={data} {...props} />
      ) : (
        <p role="status" className={cn(panel, 'text-sm text-slate-300')}>Loading bestiary…</p>
      )}
    </div>
  )
}
