import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import masterDataRaw from '../src/data/ff8_master.json'
import { ROUTE_PICKUPS } from '../src/data/companionData'
import {
  CARD_RNG_VERSION_ROWS,
  DISC4_CARD_RECOVERY,
  QUEEN_CARD_CHAIN,
  QUEEN_MOVEMENT_ROWS,
  QUEEN_SPECIAL_RULE_FEE_GIL,
  QUEEN_SPECIAL_RULE_ORDER,
  REGIONAL_RULE_PLAYBOOKS,
  REMASTERED_RULE_STEPS,
  TRADE_RULE_MECHANICS,
} from '../src/data/cardRuleControl'
import {
  ENDGAME_DEFENSE_LOADOUTS,
  JUNCTION_DISC_TIERS,
  type CoreJunctionStat,
} from '../src/data/junctionProgression'
import {
  CALL_SHOP_ENTRIES,
  CALL_SHOP_EXCLUSIONS,
  HAGGLE_DISCOUNT_PERCENT,
} from '../src/data/callShopChecklist'
import type { MasterData } from '../src/types'

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.resolve(THIS_DIR, '../src/data')
const MODULE_FILES = [
  'cardRuleControl.ts',
  'junctionProgression.ts',
  'callShopChecklist.ts',
] as const

const data = masterDataRaw as unknown as MasterData
const chapterIds = new Set(data.chapters.map(chapter => chapter.id))

const CORE_STATS: CoreJunctionStat[] = [
  'HP',
  'Str',
  'Vit',
  'Mag',
  'Spr',
  'Spd',
  'Eva',
  'Hit',
  'Luck',
]

function readDataSources(): Array<{ file: string; text: string }> {
  return MODULE_FILES.map(file => ({
    file,
    text: fs.readFileSync(path.join(DATA_DIR, file), 'utf8'),
  }))
}

describe('T3-08 reference guide pure data modules', () => {
  it('keeps all three reference data modules free of runtime imports', () => {
    for (const { file, text } of readDataSources()) {
      expect(text, `${file} should have no import statements`).not.toMatch(/^\s*import\b/m)
      expect(text, `${file} should have no require calls`).not.toMatch(/\brequire\s*\(/)
    }
  })

  it('uses plain 13+ player copy with zero raw /256 or /255 fractions and zero developer jargon', () => {
    const forbiddenJargon =
      /\b(?:canonical|hydration|telemetry|payload|monolith|PONR|DPS|AoE|proc|fallback|GameFAQs|bover_87|JR_cool90|datamined|decompiled|dossier|ledger|compendium)\b/i
    const rawFractions = /\/(?:255|256)\b/

    for (const { file, text } of readDataSources()) {
      expect(text, `${file} contains forbidden jargon`).not.toMatch(forbiddenJargon)
      expect(text, `${file} contains raw /255 or /256 fraction`).not.toMatch(rawFractions)
    }

    // First-time plain-English definition of RNG in cardRuleControl.ts
    const cardControlSource = fs.readFileSync(path.join(DATA_DIR, 'cardRuleControl.ts'), 'utf8')
    expect(cardControlSource).toMatch(/random-number sequence \(RNG\)/i)
  })

  it('enforces exact structural counts for Triple Triad rule control, Queen of Cards, and Disc 4 recovery', () => {
    expect(CARD_RNG_VERSION_ROWS).toHaveLength(4)
    expect(REMASTERED_RULE_STEPS).toHaveLength(5)
    expect(REMASTERED_RULE_STEPS.map(s => s.step)).toEqual([1, 2, 3, 4, 5])

    expect(REGIONAL_RULE_PLAYBOOKS).toHaveLength(8)
    expect(REGIONAL_RULE_PLAYBOOKS.map(r => r.region)).toEqual([
      'Balamb',
      'Dollet',
      'Galbadia',
      'Centra',
      'FH',
      'Trabia',
      'Esthar',
      'Lunar',
    ])

    expect(TRADE_RULE_MECHANICS).toHaveLength(3)

    expect(QUEEN_SPECIAL_RULE_FEE_GIL).toBe(30000)
    expect([...QUEEN_SPECIAL_RULE_ORDER]).toEqual([
      'Open',
      'Same',
      'Plus',
      'Random',
      'Sudden Death',
      'Same Wall',
      'Elemental',
    ])

    expect(QUEEN_MOVEMENT_ROWS).toHaveLength(8)
    for (const row of QUEEN_MOVEMENT_ROWS) {
      const total = row.destinations.reduce((sum, dest) => sum + dest.chancePercent, 0)
      expect(total, `Queen movement percentages from ${row.fromRegion} should sum to 100`).toBeCloseTo(100, 5)
    }

    expect(QUEEN_CARD_CHAIN).toHaveLength(5)
    expect(QUEEN_CARD_CHAIN.map(entry => [entry.loseCard, entry.createdCard])).toEqual([
      ['MiniMog', 'Kiros'],
      ['Sacred', 'Irvine'],
      ['Chicobo', 'Chubby Chocobo'],
      ['Alexander', 'Doomtrain'],
      ['Doomtrain', 'Phoenix'],
    ])

    // Spot-check PuPu non-recoverable warning and Escape Pod Queen vs. Left Diamond
    expect(DISC4_CARD_RECOVERY.leftDiamond.repeatable).toBe(true)
    expect(DISC4_CARD_RECOVERY.escapePodQueen.repeatable).toBe(false)
    expect(DISC4_CARD_RECOVERY.escapePodQueen.tradeRule).toBe('One')
    expect(DISC4_CARD_RECOVERY.pupuWarning.cardName).toBe('PuPu')
    expect(DISC4_CARD_RECOVERY.pupuWarning.cardLevel).toBe(5)
    expect(DISC4_CARD_RECOVERY.pupuWarning.recoverable).toBe(false)
    expect(DISC4_CARD_RECOVERY.pupuWarning.detail).toMatch(/NEVER played by any NPC/i)
  })

  it('covers all 4 discs × 9 core stat slots and 4 endgame defense loadouts with verified stat bonuses', () => {
    expect(JUNCTION_DISC_TIERS).toHaveLength(4)
    expect(JUNCTION_DISC_TIERS.map(tier => tier.disc)).toEqual([1, 2, 3, 4])

    for (const tier of JUNCTION_DISC_TIERS) {
      expect(tier.slots).toHaveLength(9)
      expect(tier.slots.map(slot => slot.stat)).toEqual(CORE_STATS)
      for (const slot of tier.slots) {
        expect(slot.recommendedSpells.length).toBeGreaterThan(0)
        expect(slot.zeroExpRoute.length).toBeGreaterThan(10)
        expect(slot.standardRoute.length).toBeGreaterThan(10)
      }
    }

    expect(ENDGAME_DEFENSE_LOADOUTS).toHaveLength(4)

    // Spot-check verified post-correction 100-stock bonuses
    const d1Vit = JUNCTION_DISC_TIERS[0].slots.find(s => s.stat === 'Vit')!
    expect(d1Vit.recommendedSpells).toContainEqual({ spell: 'Flare', bonus: '+26' })

    const d3Spr = JUNCTION_DISC_TIERS[2].slots.find(s => s.stat === 'Spr')!
    expect(d3Spr.recommendedSpells).toContainEqual({ spell: 'Meteor', bonus: '+34' })

    const d3Eva = JUNCTION_DISC_TIERS[2].slots.find(s => s.stat === 'Eva')!
    expect(d3Eva.recommendedSpells).toContainEqual({ spell: 'Holy', bonus: '+7%' })

    const d1Luck = JUNCTION_DISC_TIERS[0].slots.find(s => s.stat === 'Luck')!
    expect(d1Luck.recommendedSpells).toContainEqual({ spell: 'Float', bonus: '+20' })

    // Spot-check verified AP costs, Mug ownership, Tornado 200%, Dark Matter split, and Omega Weapon scaling
    const junctionSerialized = JSON.stringify({ JUNCTION_DISC_TIERS, ENDGAME_DEFENSE_LOADOUTS })
    expect(junctionSerialized).toMatch(/Supt Mag-RF[^"]*30 AP|Supt Mag-RF \(30 AP\)/)
    expect(junctionSerialized).toMatch(/Elem-Def-Jx4[^"]*180 AP|Elem-Def-Jx4 \(180 AP\)/)
    expect(junctionSerialized).toMatch(/Enc-None[^"]*100 AP/)
    expect(junctionSerialized).toMatch(/Mug \(Diablos or Bahamut — NOT Cactuar\)/)
    expect(junctionSerialized).toMatch(/Tornado \(Wind 200%/)
    expect(junctionSerialized).toMatch(/any Siren level on PC & Remastered.*Lv\. 100 on PS1/i)

    const omega = ENDGAME_DEFENSE_LOADOUTS.find(loadout => loadout.id === 'omega-weapon-chapel')!
    expect(omega.elemAtkRule).toMatch(/EMPTY/i)
    expect(omega.tacticalNote).toMatch(/Defend does NOT block Megiddo Flame/i)
    expect(omega.versionNote).toMatch(/1,161,000 HP.*PS1/i)
    expect(omega.versionNote).toMatch(/PC \(2000\/2013\) and FFVIII Remastered \(2019\).*scales with your average party level/i)
  })

  it('matches all 12 Call Shop routePickupIds and chapterIds 1:1 with companionData and ff8_master', () => {
    expect(CALL_SHOP_ENTRIES).toHaveLength(12)
    expect(CALL_SHOP_EXCLUSIONS).toHaveLength(4)
    expect(HAGGLE_DISCOUNT_PERCENT).toBe(25)

    const companionCallShops = ROUTE_PICKUPS.filter(pickup => pickup.id.startsWith('route-callshop-'))
    const companionIds = companionCallShops.map(pickup => pickup.id)
    const checklistIds = CALL_SHOP_ENTRIES.map(entry => entry.routePickupId)

    expect(new Set(checklistIds).size).toBe(12)
    expect(new Set(checklistIds)).toEqual(new Set(companionIds))

    const companionById = new Map(companionCallShops.map(pickup => [pickup.id, pickup]))
    for (const entry of CALL_SHOP_ENTRIES) {
      expect(chapterIds.has(entry.chapterId), `Invalid chapterId ${entry.chapterId}`).toBe(true)
      expect(entry.chapterId).toBe(companionById.get(entry.routePickupId)?.chapterId)

      for (const item of entry.familiarStock) {
        expect(item.hagglePrice, `${entry.inGameName} -> ${item.item} Haggle price`).toBe(
          Math.floor(item.basePrice * 0.75),
        )
      }
    }

    // Spot-check Johnny's Familiar stock includes Cottage (1,800 / 1,350)
    const johnny = CALL_SHOP_ENTRIES.find(entry => entry.routePickupId === 'route-callshop-johnny')!
    expect(johnny.inGameName).toBe('Esthar Shop!!!')
    expect(johnny.familiarStock).toContainEqual(
      expect.objectContaining({ item: 'Cottage', basePrice: 1800, hagglePrice: 1350 }),
    )
    expect(johnny.familiarStock.map(item => item.item)).toEqual([
      'Cottage',
      'X-Potion',
      'Mega-Potion',
      'Mega Phoenix',
      'Elixir',
    ])

    // Spot-check Rinrin's Stat-J Scrolls note & Karen's Occult Fan I/II at 35,000 Gil
    const rinrin = CALL_SHOP_ENTRIES.find(entry => entry.routePickupId === 'route-callshop-rinrin')!
    expect(rinrin.baseStockNote).toMatch(/Stat-J Scrolls.*BASE stock/i)
    const karen = CALL_SHOP_ENTRIES.find(entry => entry.routePickupId === 'route-callshop-karen')!
    expect(karen.familiarStock).toContainEqual({ item: 'Occult Fan I', basePrice: 35000, hagglePrice: 26250 })
    expect(karen.familiarStock).toContainEqual({ item: 'Occult Fan II', basePrice: 35000, hagglePrice: 26250 })

    // Spot-check Haggle ignores Junk Shops & Man from Garden Disc 4 recovery
    const manFromGarden = CALL_SHOP_ENTRIES.find(entry => entry.routePickupId === 'route-callshop-man-from-garden')!
    expect(manFromGarden.cutoff).toMatch(/Disc 4.*Joker/i)

    const junkExclusion = CALL_SHOP_EXCLUSIONS.find(e => e.id === 'don-juan-and-junk-shops')!
    expect(junkExclusion.detail).toMatch(/Haggle NEVER reduces Junk Shop weapon remodel costs/i)
  })
})
