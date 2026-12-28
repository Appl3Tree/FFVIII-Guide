import type { Enemy } from '../types'

export const COMBAT_STAT_KEYS = ['hp', 'str', 'mag', 'vit', 'spr', 'spd', 'eva', 'exp'] as const
export type CombatStatKey = typeof COMBAT_STAT_KEYS[number]

// Coefficients in hundredths (HP) and tenths (STR/MAG) keep floors exact.
export type CompactStatFormula =
  | number
  | [kind: 'p', quadraticHundredths: number, linear: number, constant: number]
  | [kind: 'q', linearTenths: number, levelDivisor: number, squareDivisor: number, constant: number]
  | [kind: 'l', fractionDivisor: number, subtractDivisor: number, linear: number, constant: number]

export type CombatStatFormulas = Record<CombatStatKey, CompactStatFormula>
export type EnemyWithCompactStats = Enemy & { statFormulas?: CombatStatFormulas }

export function evaluateCompactStat(formula: CompactStatFormula, level: number): number {
  if (typeof formula === 'number') return formula
  const lv = clampLevel(Math.floor(level))
  switch (formula[0]) {
    case 'p': {
      const [, quadratic, linear, constant] = formula
      return Math.floor(quadratic * lv * lv / 100) + linear * lv + constant
    }
    case 'q': {
      const [, linear, divisor, squareDivisor, constant] = formula
      const sum = Math.floor(linear * lv / 10) + (divisor ? Math.floor(lv / divisor) : 0)
        - Math.floor(lv * lv / squareDivisor) + constant
      return Math.max(0, Math.min(255, Math.floor(sum / 4)))
    }
    case 'l': {
      const [, divisor, subtractDivisor, linear, constant] = formula
      const sum = (divisor ? Math.floor(lv / divisor) : 0)
        - (subtractDivisor ? Math.floor(lv / subtractDivisor) : 0) + linear * lv + constant
      return Math.max(0, Math.min(255, sum))
    }
  }
}


type SpellBand = NonNullable<Enemy['drawMagicByLevel']>[number]
type ValueBand = NonNullable<Enemy['mugByLevel']>[number]

export interface PartyLevelContext {
  activeCharacterIds: string[]
  activeLevels: number[]
  averageLevel: number
  baseLevel: number
  possibleLevels: number[]
}

export interface EnemyLevelContext extends PartyLevelContext {
  levels: number[]
  levelMin: number
  levelMax: number
  source: 'normal' | 'fixed' | 'capped' | 'zone'
  sourceLabel: string
}

type EnemyScalingZone = 'fire-cavern' | 'closest-islands' | 'deep-sea' | 'castle-random' | 'lunatic-pandora'

interface EnemyLevelOverride {
  lvMin?: number
  lvMax?: number
  area?: string
  zone?: EnemyScalingZone
}

function scalingZoneForArea(area: string | undefined): EnemyScalingZone | undefined {
  if (!area) return undefined
  if (/^Fire Cavern\b/i.test(area)) return 'fire-cavern'
  if (/^Islands? Closest to (?:Heaven|Hell)\b/i.test(area)) return 'closest-islands'
  if (/^Deep Sea (?:Research Center|Deposit)\b/i.test(area)) return 'deep-sea'
  if (/^Ultimecia(?:['’]s)? Castle\b.*\bRandom Encounters\b/i.test(area)) return 'castle-random'
  if (/^Lunatic Pandora final assault\b/i.test(area)) return 'lunatic-pandora'
}

export interface ContextualOption {
  value: string
  levels: number[]
  guaranteed: boolean
}

function overlaps(band: { lvMin: number; lvMax: number }, lvMin: number, lvMax: number) {
  return band.lvMin <= lvMax && band.lvMax >= lvMin
}

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))]
}

function clampLevel(level: number, min = 1, max = 100) {
  return Math.min(max, Math.max(min, level))
}

function uniqueSorted(values: number[]) {
  return [...new Set(values)].sort((a, b) => a - b)
}

function sameSpellList(a: string[], b: string[]) {
  return a.length === b.length && a.every((spell, index) => spell === b[index])
}

/** The game floors the party average before rolling P ± floor(P / 5). */
export function possiblePartyEnemyLevels(levels: number[]) {
  const averageLevel = levels.length
    ? levels.reduce((sum, level) => sum + clampLevel(level), 0) / levels.length
    : 1
  const P = Math.floor(averageLevel)
  const X = Math.floor(P / 5)
  return {
    averageLevel,
    baseLevel: P,
    possibleLevels: X ? [Math.max(1, P - X), Math.min(100, P + X)] : [P],
  }
}

export function createPartyLevelContext(
  activeCharacterIds: string[],
  characterLevels: Record<string, number>,
): PartyLevelContext {
  const activeLevels = activeCharacterIds.map(id => clampLevel(characterLevels[id] ?? 1))
  const { averageLevel, baseLevel, possibleLevels } = possiblePartyEnemyLevels(activeLevels)
  return { activeCharacterIds, activeLevels, averageLevel, baseLevel, possibleLevels }
}

/**
 * Apply the area rule before the enemy's level cap. Explicit fixed encounters
 * take priority over the zone. The final Pandora visit only fixes regular enemies.
 */
export function resolveEnemyLevelContext(
  enemy: Enemy | null,
  party: PartyLevelContext,
  override?: EnemyLevelOverride,
): EnemyLevelContext {
  const enemyMin = override?.lvMin ?? enemy?.lvMin ?? 1
  const enemyMax = override?.lvMax ?? enemy?.lvMax ?? 100
  const min = Math.min(enemyMin, enemyMax)
  const max = Math.max(enemyMin, enemyMax)

  if (min === max) {
    return {
      ...party,
      levels: [min],
      levelMin: min,
      levelMax: max,
      source: 'fixed',
      sourceLabel: 'Fixed encounter level',
    }
  }

  const zone = override?.zone ?? scalingZoneForArea(override?.area)
  if (zone === 'fire-cavern' || zone === 'closest-islands') {
    const fixedLevel = clampLevel(zone === 'fire-cavern' ? 5 : 100, min, max)
    return {
      ...party,
      levels: [fixedLevel],
      levelMin: fixedLevel,
      levelMax: fixedLevel,
      source: 'fixed',
      sourceLabel: zone === 'fire-cavern' ? 'Fixed level in the Fire Cavern' : 'Fixed level on the Islands Closest to Heaven and Hell',
    }
  }

  if (zone === 'lunatic-pandora' && enemy?.isBoss === false) {
    const level = clampLevel(1, min, max)
    return {
      ...party,
      levels: [level],
      levelMin: level,
      levelMax: level,
      source: 'zone',
      sourceLabel: `Fixed Lv ${level} in Lunatic Pandora (Disc 3 assault)`,
    }
  }

  if (zone === 'castle-random') {
    return {
      ...party,
      levels: Array.from({ length: max - min + 1 }, (_, index) => min + index),
      levelMin: min,
      levelMax: max,
      source: 'zone',
      sourceLabel: `Random level ${min}–${max} in Ultimecia Castle`,
    }
  }

  const offset = zone === 'deep-sea' ? 15 : 0
  const levels = uniqueSorted(party.possibleLevels.map(level => clampLevel(level + offset, min, max)))
  const isCapped = min !== 1 || max !== 100
  return {
    ...party,
    levels,
    levelMin: min,
    levelMax: max,
    source: offset ? 'zone' : isCapped ? 'capped' : 'normal',
    sourceLabel: offset
      ? `Deep Sea party scaling +15${isCapped ? `, capped to ${min}–${max}` : ''}`
      : isCapped ? `Normal scaling, capped to ${min}–${max}` : 'Normal party scaling',
  }
}

export function bossHeaderLevelRange(header: string) {
  const match = header.match(/\([^)]*?\bLv\.?\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*\)/i)
  if (!match) return undefined
  const first = Number(match[1])
  const last = match[2] === undefined ? first : Number(match[2])
  return { lvMin: Math.min(first, last), lvMax: Math.max(first, last) }
}

export function formatPossibleLevels(levels: number[]) {
  if (!levels.length) return 'Unknown'
  if (levels.length === 1) return `${levels[0]}`
  const contiguous = levels.every((level, index) => index === 0 || level === levels[index - 1] + 1)
  return contiguous ? `${levels[0]}–${levels[levels.length - 1]}` : levels.join(' / ')
}

export function mergeDrawLevelBands(bands: SpellBand[] | undefined): SpellBand[] {
  return (bands ?? []).reduce<SpellBand[]>((merged, band) => {
    const prev = merged[merged.length - 1]
    if (prev && prev.lvMax + 1 === band.lvMin && sameSpellList(prev.spells, band.spells)) {
      prev.lvMax = band.lvMax
    } else {
      merged.push({ ...band, spells: [...band.spells] })
    }
    return merged
  }, [])
}

export function mergeValueLevelBands(bands: ValueBand[] | undefined): ValueBand[] {
  return (bands ?? []).reduce<ValueBand[]>((merged, band) => {
    const prev = merged[merged.length - 1]
    if (prev && prev.lvMax + 1 === band.lvMin && prev.value === band.value && prev.chance === band.chance) {
      prev.lvMax = band.lvMax
    } else {
      merged.push({ ...band })
    }
    return merged
  }, [])
}

function spellsAtLevel(enemy: Enemy, level: number) {
  const band = enemy.drawMagicByLevel?.find(candidate => level >= candidate.lvMin && level <= candidate.lvMax)
  return band ? band.spells : enemy.drawMagic
}

function valueAtLevel(
  bands: ValueBand[] | undefined,
  fallback: string | null | undefined,
  level: number,
) {
  if (!bands?.length) return fallback ?? null
  const band = bands.find(candidate => level >= candidate.lvMin && level <= candidate.lvMax)
  return band?.value ?? null
}

export function drawMagicForLevel(enemy: Enemy | null, lvMin: number, lvMax: number): string[] {
  if (!enemy) return []
  const matching = (enemy.drawMagicByLevel ?? [])
    .filter((band: SpellBand) => overlaps(band, lvMin, lvMax))
    .flatMap((band: SpellBand) => band.spells)
  return matching.length > 0 ? unique(matching) : enemy.drawMagic
}

export function valueForLevel(
  bands: ValueBand[] | undefined,
  fallback: string | null | undefined,
  lvMin: number,
  lvMax: number,
) {
  if (!bands?.length) return fallback ?? null
  const matching = bands
    .filter((band: ValueBand) => overlaps(band, lvMin, lvMax))
    .map((band: ValueBand) => band.value)
    .filter((value): value is string => Boolean(value && value !== '---' && value !== 'has nothing'))
  return matching.length > 0 ? unique(matching).join('; ') : null
}

export function contextualDrawMagic(enemy: Enemy | null, levels: number[]): ContextualOption[] {
  if (!enemy || !levels.length) return []
  const values = new Map<string, number[]>()
  for (const level of levels) {
    for (const spell of spellsAtLevel(enemy, level)) {
      const knownLevels = values.get(spell) ?? []
      knownLevels.push(level)
      values.set(spell, knownLevels)
    }
  }
  return [...values.entries()].map(([value, optionLevels]) => ({
    value,
    levels: optionLevels,
    guaranteed: optionLevels.length === levels.length,
  }))
}

export function contextualValue(
  bands: ValueBand[] | undefined,
  fallback: string | null | undefined,
  levels: number[],
): ContextualOption[] {
  if (!levels.length) return []
  const values = new Map<string, number[]>()
  for (const level of levels) {
    const value = valueAtLevel(bands, fallback, level)
    if (!value || value === '---' || value === 'has nothing') continue
    const knownLevels = values.get(value) ?? []
    knownLevels.push(level)
    values.set(value, knownLevels)
  }
  return [...values.entries()].map(([value, optionLevels]) => ({
    value,
    levels: optionLevels,
    guaranteed: optionLevels.length === levels.length,
  }))
}

export function contextualEnemyAbilities(enemy: Enemy | null, levels: number[]): ContextualOption[] {
  if (!enemy || !levels.length) return []
  const values = new Map<string, number[]>()
  for (const level of levels) {
    const band = enemy.abilitiesByLevel?.find(candidate => level >= candidate.lvMin && level <= candidate.lvMax)
    const abilities = band?.abilities ?? enemy.abilities ?? []
    for (const ability of abilities) {
      const knownLevels = values.get(ability) ?? []
      knownLevels.push(level)
      values.set(ability, knownLevels)
    }
  }
  return [...values.entries()].map(([value, optionLevels]) => ({
    value,
    levels: optionLevels,
    guaranteed: optionLevels.length === levels.length,
  }))
}

export function statsForEnemyLevels(enemy: EnemyWithCompactStats | null, levels: number[]) {
  if (!enemy) return []
  const stats = enemy.statFormulas
  if (stats) {
    return levels.map(level => ({
      level,
      hp: evaluateCompactStat(stats.hp, level),
      str: evaluateCompactStat(stats.str, level),
      mag: evaluateCompactStat(stats.mag, level),
      vit: evaluateCompactStat(stats.vit, level),
      spr: evaluateCompactStat(stats.spr, level),
      spd: evaluateCompactStat(stats.spd, level),
      eva: evaluateCompactStat(stats.eva, level),
      exp: evaluateCompactStat(stats.exp, level),
    }))
  }
  if (!enemy.statsByLevel?.length) return []
  return levels.flatMap(level => {
    const stat = enemy.statsByLevel?.find(candidate => candidate.level === level)
    return stat ? [stat] : []
  })
}
