import compactBestiaryUrl from '../data/ff8_bestiary_compact.json?url'
import type { Enemy } from '../types'
import { COMBAT_STAT_KEYS, evaluateCompactStat, type CombatStatFormulas, type EnemyWithCompactStats } from './enemyLevelData'

export const ELEMENT_KEYS = ['fire', 'ice', 'thunder', 'earth', 'poison', 'wind', 'water', 'holy'] as const
type ElementKey = typeof ELEMENT_KEYS[number]
export type CompactAffinity = number | 'Varies' | 'Miss'
export type BestiaryCategory = 'Enemies' | 'Bosses' | 'Chocobo World'
export type CompactBand<T> = [lvMin: number, lvMax: number, value: T]
// A one-element tuple preserves the source's exact numerator out of 256.
export type CompactItemOutcome = [name: string, quantity: number, chance?: number | [weight256: number]]
export type CompactLoot = [chance: number | null, normal: CompactItemOutcome[], rare?: CompactItemOutcome[]]
type CardOutcome = [name: string, chance?: number]
type CompactCards = { outcomes?: CardOutcome[]; drop?: CardOutcome; cannotCard?: true }

export interface CompactBestiaryRecord {
  id: string
  name: string
  category: BestiaryCategory
  guideId?: string
  imageId?: string
  superboss?: true
  debug?: true
  lvMin: number
  lvMax: number
  encounterLvMax?: number
  stats: Partial<CombatStatFormulas>
  ap?: number
  enemyClass?: string
  elements?: Partial<Record<ElementKey, CompactAffinity>>
  gravityVulnerable?: boolean
  statusHitRates?: Record<string, number>
  scan?: string
  locations?: string[]
  notes?: string[]
  versionNote?: string
  draw?: CompactBand<string[]>[]
  abilities?: CompactBand<string[]>[]
  mug?: CompactBand<CompactLoot>[]
  drops?: CompactBand<CompactLoot>[]
  devour?: CompactBand<string>[]
  levelNotes?: CompactBand<string[]>[]
  cards?: CompactCards
}

export type CompactBestiaryData = { enemies: CompactBestiaryRecord[] }

let loadingBestiary: Promise<CompactBestiaryData> | undefined

export function loadCompactBestiary(): Promise<CompactBestiaryData> {
  // Fetch the fingerprinted data asset rather than caching a failed browser module import.
  return loadingBestiary ??= fetch(compactBestiaryUrl).then(response => {
    if (!response.ok) throw new Error(`Could not load the bestiary (${response.status})`)
    return response.json() as Promise<CompactBestiaryData>
  }).catch((error: unknown) => {
    loadingBestiary = undefined
    throw error
  })
}

const guideIndexes = new WeakMap<CompactBestiaryData, Map<string, CompactBestiaryRecord>>()

function guideIndex(data: CompactBestiaryData) {
  let index = guideIndexes.get(data)
  if (!index) {
    index = new Map(data.enemies.map(record => [record.guideId ?? `enemy-${record.id}`, record]))
    guideIndexes.set(data, index)
  }
  return index
}

export function canonicalRecordForEnemy(enemy: Enemy, data: CompactBestiaryData) {
  return guideIndex(data).get(enemy.id) ?? null
}

export function formatCompactOutcome([name, quantity, rate]: CompactItemOutcome) {
  const chance = Array.isArray(rate) ? Math.floor(rate[0] * 10000 / 256) / 100 : rate
  return `${name}${quantity === 1 ? '' : ` x${quantity}`}${chance == null ? '' : ` (${chance}%)`}`
}

function formatCardOutcome([name, chance]: CardOutcome): string {
  return chance == null ? name : `${name} (${chance}%)`
}

function guideCardOutcome(outcome: CardOutcome | undefined) {
  if (!outcome) return undefined
  const [name, chance] = outcome
  return { name, chance: chance == null ? undefined : `${chance}%` }
}

function elementalValue(affinity: CompactAffinity) {
  if (affinity === 'Miss' || affinity === 0) return 'immune'
  if (affinity === 'Varies') return 'varies'
  if (affinity < 0) return 'absorb'
  return affinity === 100 ? 'normal' : `x ${affinity / 100}`
}

function guideLoot(bands: CompactBand<CompactLoot>[] | undefined) {
  return bands?.map(([lvMin, lvMax, [chance, normal, rare]]) => {
    const outcomes = normal.map(formatCompactOutcome).join(' ')
    const value = rare ? `Normal rates: ${outcomes}; Rare Item equipped: ${rare.map(formatCompactOutcome).join(' ')}` : outcomes
    return { lvMin, lvMax, value: value || null, chance: chance == null ? null : `${chance}%` }
  })
}

function hasFullStats(stats: Partial<CombatStatFormulas>): stats is CombatStatFormulas {
  return COMBAT_STAT_KEYS.every(key => stats[key] !== undefined)
}

function mergeCanonicalEnemy(id: string, record: CompactBestiaryRecord, enemy?: Enemy): EnemyWithCompactStats {
  const lvMin = record.lvMin
  const lvMax = record.encounterLvMax ?? record.lvMax
  const { hp, exp } = record.stats
  const hpMin = hp === undefined ? enemy?.hpMin : evaluateCompactStat(hp, lvMin)
  const hpMax = hp === undefined ? enemy?.hpMax : evaluateCompactStat(hp, lvMax)
  const ap = record.ap ?? enemy?.ap
  const baseExp = exp === undefined ? enemy?.exp : evaluateCompactStat(exp, lvMin)
  if (hpMin === undefined || hpMax === undefined || ap === undefined || baseExp === undefined) {
    throw new Error(`Incomplete combat stats for Guide encounter: ${id}`)
  }
  // The bestiary shows Draw qualifications; Guide acquisition matches the spell/GF name.
  const draw = record.draw?.map(([lvMin, lvMax, spells]) => ({
    lvMin, lvMax, spells: spells.map(spell => spell.replace(/\s*\(.*\)$/, '')),
  }))
  const abilities = record.abilities?.map(([lvMin, lvMax, abilities]) => ({ lvMin, lvMax, abilities }))
  const mug = guideLoot(record.mug)
  // The single Guide encounter covers all four colors, not only the Purple dossier.
  const drops = id === 'enemy-propagator' ? undefined : guideLoot(record.drops)
  const devour = record.devour?.map(([lvMin, lvMax, text]) => ({
    lvMin, lvMax, value: /couldn.t devour/i.test(text) ? null : text,
  }))
  const statusEffects = record.statusHitRates && Object.entries(record.statusHitRates).map(([name, hitRate]) => ({
    name, chance: hitRate === 0 ? 'Immune' : `${hitRate}%`,
  }))
  const statusNote = statusEffects?.filter(effect => effect.chance !== 'Immune').slice(0, 8)
    .map(effect => `${effect.name}: ${effect.chance}`).join(' · ')
  const elementals = { ...enemy?.elementals }
  const weak: string[] = []
  const resist: string[] = []
  for (const key of ELEMENT_KEYS) {
    const affinity = record.elements?.[key]
    if (affinity === undefined) continue
    const value = elementalValue(affinity)
    elementals[key] = value
    if (typeof affinity === 'number' && affinity > 100) weak.push(key)
    else if (affinity === 'Miss' || (typeof affinity === 'number' && affinity < 100)) resist.push(key)
  }

  const cards = record.cards
  const [common, rare] = cards?.outcomes ?? []
  const cardResults = cards && { common: guideCardOutcome(common), rare: guideCardOutcome(rare), drop: guideCardOutcome(cards.drop) }

  return {
    ...enemy,
    id,
    name: enemy?.name ?? record.name,
    bestiaryId: record.id,
    isBoss: record.category === 'Bosses',
    lvMin,
    lvMax,
    hpMin,
    hpMax,
    ap,
    exp: baseExp,
    lvUp: enemy?.lvUp ?? Boolean(record.statusHitRates?.['LV Up']),
    statFormulas: hasFullStats(record.stats) ? record.stats : undefined,
    elementals,
    elementalWeaknesses: weak.length ? weak.join(', ') : enemy?.elementalWeaknesses,
    elementalResistances: resist.length ? resist.join(', ') : enemy?.elementalResistances,
    gravityVulnerable: record.gravityVulnerable ?? enemy?.gravityVulnerable,
    undead: record.enemyClass?.includes('Undead') || enemy?.undead,
    statusEffects: statusEffects ?? enemy?.statusEffects,
    statusVulnerabilitiesNote: statusEffects ? statusNote : enemy?.statusVulnerabilitiesNote,
    versionNote: record.versionNote ?? enemy?.versionNote,
    whereFound: enemy?.whereFound || record.locations?.join(' · '),
    scan: record.scan ?? enemy?.scan ?? '',
    drawMagic: draw ? [...new Set(draw.flatMap(band => band.spells))] : enemy?.drawMagic ?? [],
    drawMagicByLevel: draw ?? enemy?.drawMagicByLevel,
    abilities: abilities ? [...new Set(abilities.flatMap(band => band.abilities))] : enemy?.abilities,
    abilitiesByLevel: abilities ?? enemy?.abilitiesByLevel,
    mug: mug ? (mug[0]?.value ?? null) : enemy?.mug ?? null,
    mugByLevel: mug ?? enemy?.mugByLevel,
    mugChance: mug ? (mug[0]?.chance ?? null) : enemy?.mugChance,
    drop: drops ? (drops[0]?.value ?? null) : enemy?.drop ?? null,
    dropByLevel: drops ?? enemy?.dropByLevel,
    dropChance: drops ? (drops[0]?.chance ?? null) : enemy?.dropChance,
    devour: devour ? (devour[0]?.value ?? null) : enemy?.devour,
    devourByLevel: devour ?? enemy?.devourByLevel,
    cards: cards ? { common: common ? formatCardOutcome(common) : null, rare: rare ? formatCardOutcome(rare) : null } : enemy?.cards ?? { common: null, rare: null },
    cardDrop: cards ? (cards.drop ? formatCardOutcome(cards.drop) : null) : enemy?.cardDrop ?? null,
    cardResults: cardResults ?? enemy?.cardResults,
  }
}

/** Preserve existing IDs and register compact-only records with explicit Guide IDs. */
export function createCanonicalEnemyLookup(enemies: Enemy[], data: CompactBestiaryData): EnemyWithCompactStats[] {
  const index = guideIndex(data)
  const existing = new Set<string>()
  const merged = enemies.map(enemy => {
    existing.add(enemy.id)
    const record = index.get(enemy.id)
    return record ? mergeCanonicalEnemy(enemy.id, record, enemy) : enemy
  })
  for (const record of data.enemies) {
    if (record.guideId && !existing.has(record.guideId)) merged.push(mergeCanonicalEnemy(record.guideId, record))
  }
  return merged
}

export function unresolvedCanonicalEnemyIds(enemies: Enemy[], data: CompactBestiaryData) {
  const index = guideIndex(data)
  return enemies.filter(enemy => !index.has(enemy.id)).map(enemy => enemy.id)
}
