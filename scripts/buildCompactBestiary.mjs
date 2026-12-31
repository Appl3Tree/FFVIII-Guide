// Node 22+: node --experimental-strip-types scripts/buildCompactBestiary.mjs [--check] [legacy.json]
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { COMBAT_STAT_KEYS, evaluateCompactStat } from '../src/lib/enemyLevelData.ts'

const root = new URL('../', import.meta.url)
const rawPath = new URL('src/data/ff8_bestiary.json', root)
const compactPath = new URL('src/data/ff8_bestiary_compact.json', root)
// Original tracked scrape, pinned so the generator still works after its deletion.
const rawBlob = 'efda9da23e1452b60e1cc26aca838864b5b84412'
const args = process.argv.slice(2)
const check = args.includes('--check')
const [source, ...extra] = args.filter(arg => arg !== '--check')
assert(!source?.startsWith('--') && extra.length === 0, 'Usage: buildCompactBestiary.mjs [--check] [legacy.json]')
const raw = JSON.parse(source || existsSync(rawPath)
  ? readFileSync(source ?? rawPath, 'utf8')
  : execFileSync('git', ['cat-file', 'blob', rawBlob], {
    cwd: fileURLToPath(root), encoding: 'utf8', maxBuffer: 20_000_000,
  }))
const master = JSON.parse(readFileSync(new URL('src/data/ff8_master.json', root), 'utf8'))

const off = /^(?:none|nothing|---|n\/a)(?:\s*\(100%\))?$/i
const artifact = /\[MaxDepth\]|\[(?:note\s+)?\d+\]/gi
const clean = (text = '') => text.replace(artifact, '').replace(/Fishermans Horizon/g, "Fisherman's Horizon")
  .replace(/\bx (\d+),(\d+)\b/g, 'x $1.$2').replace(/\s+/g, ' ').trim()
const lines = value => (Array.isArray(value?.lines) ? value.lines : [value?.text])
  .map(clean).filter(line => line && line !== 'Expand')
const notes = value => lines(value).map(line => line.replace(/^(?:\d+-|-\s*)/, '')).filter(line => !off.test(line))
const entries = names => [...new Set(names.flatMap(name => clean(name).split(/,(?![^()]*\))/))
  .map(name => name.trim().replace(/(?<=\w)\((?=[a-z])/g, ' (')).filter(name => name && !off.test(name)))]
const put = values => values.length ? values : undefined
const field = (fields, key) => fields.find(entry => entry.key === key)?.value
const p = (quadratic, linear, constant) => ['p', Math.round(quadratic * 100), linear, constant]
const q = (linear, divisor, squareDivisor, constant) => ['q', Math.round(linear * 10), divisor, squareDivisor, constant]
const l = (divisor, subtractDivisor, linear, constant) => ['l', divisor, subtractDivisor, linear, constant]

// These are the three formula families in the chart, not a general expression evaluator.
function parseFormula(sourceText, key) {
  const text = sourceText.replace(/\s/g, '')
  if (/^\d+$/.test(text)) return Number(text)
  if (key === 'str' || key === 'mag') {
    const match = text.match(/^\(\[([\d.]*)\(Lv\)\](?:\+\[\(Lv\)\/(\d+)\])?-\[\(Lv\)²\/(\d+)\](?:\+(\d+))?\)\/4$/)
    assert(match, `Unknown ${key} formula: ${sourceText}`)
    return q(Number(match[1] || 1), Number(match[2] ?? 0), Number(match[3]), Number(match[4] ?? 0))
  }
  const terms = text.match(/[+-]?[^+-]+/g)
  assert(terms?.join('') === text, `Unknown ${key} formula: ${sourceText}`)
  let quadratic = 0
  let divisor = 0
  let subtractDivisor = 0
  let linear = 0
  let constant = 0
  for (const term of terms) {
    const level = term.match(/^([+-]?)([\d.]*)\(Lv\)(²)?$/)
    const fraction = term.match(/^\+?\(\(Lv\)\/(\d+)\)$/)
    const subtract = term.match(/^-\[\(Lv\)\/(\d+)\]$/)
    if (level) {
      const coefficient = (level[1] === '-' ? -1 : 1) * Number(level[2] || 1)
      // Fandom prints an erroneous square in nonzero EXP formulas.
      if (level[3] && key !== 'exp') quadratic += coefficient
      else linear += coefficient
    } else if (fraction) divisor = Number(fraction[1])
    else if (subtract) subtractDivisor = Number(subtract[1])
    else {
      assert(/^[+-]?\d+$/.test(term), `Unknown ${key} term: ${term}`)
      constant += Number(term)
    }
  }
  return key === 'hp' || key === 'exp' ? p(quadratic, linear, constant) : l(divisor, subtractDivisor, linear, constant)
}

let chartEnemies = 0
let chartRows = 0
let expCorrections = 0
function verifiedStats(enemy) {
  const stats = Object.fromEntries(COMBAT_STAT_KEYS.map(key => [key, parseFormula(enemy.formulas[key].source_text, key)]))
  if (enemy.formulas.exp.source_text.includes('²')) expCorrections++
  for (const { values } of enemy.stats.rows) {
    for (const key of COMBAT_STAT_KEYS) {
      assert.equal(evaluateCompactStat(stats[key], values.Lv), values[key.toUpperCase()], `${enemy.id} Lv ${values.Lv} ${key}`)
    }
    chartRows++
  }
  chartEnemies++
  return stats
}

function hitRate(value) {
  if (value === 'Immune') return 0
  assert(/^\d+%$/.test(value), `Invalid status resistance: ${value}`)
  return Math.max(0, Math.min(100, 100 - Number.parseInt(value, 10)))
}

function affinity(text) {
  if (text === 'Miss' || text === 'Varies') return text
  assert(/^-?\d+%?(?: \(Absorbs\))?$/.test(text), `Invalid elemental affinity: ${text}`)
  return Number.parseInt(text, 10)
}

function mergeBands(bands) {
  const merged = []
  for (const band of bands) {
    const previous = merged.at(-1)
    if (previous && previous[1] + 1 === band[0] && JSON.stringify(previous[2]) === JSON.stringify(band[2])) {
      previous[1] = band[1]
    } else merged.push(band)
  }
  return put(merged)
}

function compactBands(bands, value) {
  return mergeBands(bands.flatMap(band => {
    const result = value(band)
    return result === undefined ? [] : [[band.min_level, band.max_level, result]]
  }))
}

function outcomes(text, weights) {
  return clean(text).split(/;\s*|(?<=%\))(?=[A-Z0-9"'])/).flatMap(line => {
    if (!line || off.test(line)) return []
    const rate = line.match(/^(.*?)\s*\((\d+(?:\.\d+)?%)\)$/)
    const description = (rate?.[1] ?? line).replace(/^Wizard Stone 12$/, 'Wizard Stone x12')
    const prefix = description.match(/^(\d+)\s*[x×]\s*(.+)$/)
    const suffix = description.match(/^(.+?)\s+[x×]\s*(\d+)$/)
    const item = [prefix?.[2] ?? suffix?.[1] ?? description, Number(prefix?.[1] ?? suffix?.[2] ?? 1)]
    if (rate && weights) {
      const fraction = weights.get(rate[2])?.match(/^(\d+)\/256$/)
      assert(fraction, `Missing item probability fraction: ${line}`)
      item.push([Number(fraction[1])])
    } else if (rate) item.push(Number.parseFloat(rate[2]))
    return [item]
  })
}

function lootField(fields, label) {
  const item = fields.find(entry => entry.label.startsWith(label))
  if (!item) return undefined
  const { value, percent } = item
  const weights = new Map(value.abbreviations.map(({ title, text }) => [text, title]))
  const normal = value.collapsibles.find(table => table.label === 'Normal rates:')
  const rare = value.collapsibles.find(table => table.label === 'Rare Item equipped:')
  const result = [percent, outcomes(normal?.text ?? lines(value).join('; '), weights)]
  if (rare) result.push(outcomes(rare.text, weights))
  return result
}

function compactCards(fields) {
  const card = lines(field(fields, 'card'))
  const cannotCard = card.some(line => /can't turn into a card/i.test(line))
  const cardOutcomes = cannotCard ? undefined : put(card.filter(line => !off.test(line)).map(line => {
    const match = line.match(/^(.*?)\s*\((\d+(?:\.\d+)?)%\)$/)
    return match ? [match[1], Number(match[2])] : [line]
  }))
  const dropField = fields.find(entry => entry.key.startsWith('card_drop_'))
  const dropName = lines(dropField?.value).join(' ')
  const drop = dropName && !off.test(dropName) && dropField.percent !== 0 ? [dropName, dropField.percent] : undefined
  return { outcomes: cardOutcomes, drop, cannotCard: cannotCard || undefined }
}

// Retain both legacy bestiary IDs (including image IDs) and the Guide's saved encounter IDs.
const guideAliases = {
  'bgh251f2-from-missile-base': 'enemy-bgh251f2-1',
  'bgh251f2-from-fishermans-horizon': 'enemy-bgh251f2-2',
  biggs: 'enemy-biggs-1',
  'droma-assists-trauma': 'enemy-droma',
  edea: 'enemy-edea-1',
  'esthar-soldier-1': 'enemy-esthar-soldier-cyborg',
  'helix-assists-ultimecia': 'enemy-helix',
  'left-orb-part-of-norg-pod': 'enemy-left-orb',
  'left-probe-part-of-mobile-type-8': 'enemy-left-probe',
  'norg-pod-assists-norg': 'enemy-norg-pod',
  'propagator-purple': 'enemy-propagator',
  raijin: 'enemy-raijin-1',
  'raldo-assists-granaldo': 'enemy-raldo',
  'right-orb-part-of-norg-pod': 'enemy-right-orb',
  'right-probe-part-of-mobile-type-8': 'enemy-right-probe',
  'rinoa-hostage-of-adel': 'enemy-rinoa',
  seifer: 'enemy-seifer-1',
  'sorceress-a': 'enemy-sorceress-a',
  'sorceress-b': 'enemy-sorceress-b',
  'sorceress-c': 'enemy-sorceress-c',
  ultimecia: 'enemy-ultimecia-1',
  'ultimecia-griver-form-a': 'enemy-ultimecia-griever',
  'ultimecia-final-boss': 'enemy-ultimecia-final',
  wedge: 'enemy-wedge-1',
}
const guideEnemyById = new Map(master.lookup.enemies.map(enemy => [enemy.id, enemy]))
const guideIdFor = record => record.guideId ?? `enemy-${record.id}`
const titleOverrides = {
  'bgh251f2-from-missile-base': 'BGH251F2 (Missile Base)', biggs: 'Biggs (Dollet)',
  edea: 'Edea (Disc 1)', fujin: 'Fujin (Balamb)', 'esthar-soldier-1': 'Esthar Soldier (Terminator)',
  raijin: 'Raijin (Balamb solo)', seifer: 'Seifer (Deling City)', wedge: 'Wedge (Dollet)',
  'ultimecia-griver-form-a': 'Ultimecia (Griever form A)', 'sorceress-a': 'Sorceress (#1)',
}
const extraNotes = {
  dummy: ['Unused debug enemy. It does not appear in normal gameplay.'],
  elnoyle: ['After the Lunar Cry, speak to the dark figure on the Esthar City overpass to fight a fixed encounter. Leave and re-enter the screen to repeat it. Defeat Elnoyle without Mug at Lv. 40+ to farm Energy Crystals.'],
  catoblepas: ['Natural encounter cap: Lv. 57 (38,500 HP). Levels 58–100 are theoretical stat values.'],
  'bgh251f2-from-missile-base': ['Earn 20 AP from the machine only if you reduce it to 0 HP before it self-destructs.'], fujin: ['Fujin only uses Aero and Tornado before Pandemona is drawn.'],
  minotaur: ['Mad Cow Special is used only while both Sacred and Minotaur are alive.'],
  sacred: ['Mad Cow Special is used only while both Sacred and Minotaur are alive.'],
  thrustaevis: ['Weak to Wind at Lv. 1–19, immune at Lv. 20–29, and absorbs Wind (−100% damage) at Lv. 30+.'],
  'tri-point': ['Fire and Ice are alternating weaknesses; attacking with one changes which element is weak.'],
}
const omegaVersion = 'PS1: fixed at Lv. 100 (1,161,000 HP). PC (2000/2013) & Remastered (2019): scales with average party level (Lv. 1–100, HP 111,105–1,161,000).'
const sorceressVersion = 'PS1: reported to scale with party level. PC (2000/2013) and Remastered: fixed at Lv. 45. Only Lv. 45 is charted here.'

function gravityFlag(enemy) {
  const gravity = enemy?.elementals?.gravity
  return enemy?.gravityVulnerable ?? (gravity === 'yes' ? true : gravity === 'no' ? false : undefined)
}

function compactEnemy(enemy, stats) {
  const { id } = enemy
  const guideId = guideAliases[id]
  const guideEnemy = guideEnemyById.get(guideId ?? `enemy-${id}`)
  const classification = enemy.classification.fields
  const itemBands = enemy.items.level_bands
  const devour = Array.isArray(enemy.devour) ? enemy.devour : []
  const noteLines = notes(field(classification, 'info'))
    .map(note => note.replace('Griever (Griever form)', 'Ultimecia (Griever form)'))
    .filter(note =>
      !(id === 'omega-weapon' && note.includes('PlayStation version')) &&
      !(id === 'sorceress-a' && note.includes('PSX version')),
    )
  noteLines.push(...(extraNotes[id] ?? []))
  const readEntries = (band, isDraw = false) => entries(band.entries.map(({ name }) =>
    isDraw && name === 'Pandemona[note 1]' ? 'Pandemona (only once)' : name,
  ).filter(name => !name.startsWith('Note:')))
  const levelNotes = compactBands(itemBands, band => {
    const ability = enemy.abilities.find(entry => entry.min_level === band.min_level)
    return put([
      ...notes(band.fields.find(entry => entry.label === 'Other information')?.value),
      ...(ability?.entries ?? []).filter(entry => entry.name.startsWith('Note:')).map(entry => clean(entry.name.slice(5))),
    ])
  })
  return {
    id,
    name: titleOverrides[id] ?? clean(enemy.name),
    category: enemy.roster_section === 'Bosses' ? 'Bosses' : 'Enemies',
    guideId,
    superboss: enemy.page_type === 'Type Superboss' || undefined,
    debug: id === 'dummy' || undefined,
    lvMin: enemy.level.min,
    lvMax: enemy.level.max,
    encounterLvMax: id === 'catoblepas' ? 57 : undefined,
    stats: id === 'elnoyle' ? { ...stats, hp: p(3.25, 965, 30_000) } : stats,
    ap: Number(lines(field(classification, 'ap'))[0] ?? enemy.rewards.ap),
    enemyClass: notes(field(classification, 'class'))[0],
    elements: Object.fromEntries(enemy.elements.entries.map(entry => [
      entry.key, id === 'thrustaevis' && entry.key === 'wind' ? 'Varies' : affinity(lines(entry.value)[0]),
    ])),
    gravityVulnerable: gravityFlag(guideEnemy),
    statusHitRates: Object.fromEntries(enemy.statuses.entries.map(entry => [entry.label, hitRate(lines(entry.value)[0])])),
    scan: notes(field(classification, 'scan')).join(' ') || undefined,
    locations: put(notes(field(classification, 'location'))),
    notes: put(noteLines),
    versionNote: id === 'omega-weapon' ? omegaVersion : id === 'sorceress-a' ? sorceressVersion : undefined,
    draw: compactBands(enemy.draw, band => readEntries(band, true)),
    abilities: compactBands(enemy.abilities, band => readEntries(band)),
    mug: compactBands(itemBands, band => lootField(band.fields, 'Mug')),
    drops: compactBands(itemBands, band => lootField(band.fields, 'Item drop')),
    devour: devour.length ? compactBands(devour, band => clean(band.result_text)) :
      [[enemy.level.min, enemy.level.max, clean(enemy.devour.result_text)]],
    levelNotes,
    cards: compactCards(enemy.cards.fields),
  }
}

const fullStats = (...stats) => Object.fromEntries(COMBAT_STAT_KEYS.map((key, index) => [key, stats[index] ?? 0]))
const statusKeys = ['Sudden Death', 'Poison', 'Petrify', 'Darkness', 'Silence', 'Berserk', 'Zombie', 'Sleep', 'Haste', 'Slow', 'Stop', 'Regen', 'Reflect', 'Doom', 'Petrifying', 'Float', 'Drain', 'Confuse', 'Eject', 'Card', 'LV Up', 'LV Down', 'The End']
function statuses(hitRates) {
  assert.equal(hitRates.length, statusKeys.length)
  return Object.fromEntries(statusKeys.map((key, i) => [key, hitRates[i]]))
}
const normalElements = { fire: 100, ice: 100, thunder: 100, earth: 100, poison: 100, wind: 100, water: 100, holy: 100 }
const prisonStatuses = [0, 80, 0, 80, 80, 0, 70, 0, 100, 90, 0, 100, 100, 0, 0, 100, 100, 60, 0, 0, 0, 0, 100]
const pandoraStatuses = [0, 0, 0, 40, 0, 0, 0, 50, 100, 40, 0, 100, 10, 0, 0, 0, 70, 0, 0, 0, 0, 0, 100]
const heroRare = [['Hero', 1, [242]], ['Holy War', 1, [14]]]
const strUpRare = [['Str Up', 3, [128]], ['Str Up', 4, [114]], ['Str Up', 5, [14]]]

// The scrape only captured the first stat block on rematch pages. Use the Guide's
// encounter ranges, draw and rewards; add formulas from the corresponding FF Wiki
// stat charts (#081 Edea, #066 BGH251F2, #079/#080/#097 Seifer, #093 Fujin,
// #067/#092 Raijin, #054 Biggs, #055 Wedge, and Ultimecia's lower appendage).
const rematches = {
  'edea-2': {
    name: 'Edea (Disc 2)', imageId: 'edea', location: 'Galbadia Garden',
    stats: fullStats(p(0, 500, 0), q(1, 5, 260, 20), q(7, 10, 500, 250), l(12, 4, 1, 40), l(4, 2, 1, 150), l(4, 8, 0, 20), l(2, 4, 0, 0)),
    statusHitRates: statuses([0, 0, 0, 80, 0, 0, 0, 80, 100, 90, 0, 100, 100, 0, 0, 0, 100, 0, 0, 0, 0, 0, 100]),
    attacks: ['Blizzaga', 'Death', 'Dispel', 'Fira', 'Maelstrom', 'Reflect', 'Silence', 'Slow', 'Thundara'],
    notes: ['Draw Alexander before ending the fight. This GF can only be drawn once.'],
  },
  'bgh251f2-2': {
    id: 'bgh251f2-from-fishermans-horizon', location: "Fisherman's Horizon",
    stats: fullStats(p(0, 100, 5_000), q(9, 60, 260, 100), q(9, 100, 200, 50), l(25, 2, 2, 50), l(8, 0, 0, 130), l(5, 10, 0, 20), l(4, 8, 0, 0)),
    elements: { thunder: 150, water: 200, earth: 150, poison: 0 }, gravityVulnerable: false,
    statusHitRates: statuses([0, 0, 0, 50, 0, 0, 0, 0, 100, 90, 0, 100, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100]),
    attacks: ['Chaingun', 'Beam Cannon'], rareDrops: [['Running Fire', 8, [128]], ['Missile', 8, [128]]],
  },
  'ultimecia-final-lower': {
    name: 'Ultimecia (Final Lower)', imageId: 'ultimecia-final-boss', location: 'Ultimecia Castle',
    stats: fullStats(p(0, 300, 2_000), q(6, 0, 360, 190), q(18, 2, 12, 200), l(0, 0, 1, 1), l(50, 2, 1, 3), l(4, 16, 0, 26), l(10, 20, 0, 0)),
    gravityVulnerable: false, statusHitRates: statuses([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100]),
    notes: ['Always has Float. You do not have to defeat this part to win the battle.'],
  },
  'seifer-2': {
    imageId: 'seifer', location: 'Galbadia Garden', elements: { poison: 150 }, gravityVulnerable: true,
    stats: fullStats(p(0, 300, 1_000), q(7.5, 0, 100, 120), q(8.5, 80, 300, 100), l(0, 0, 2, 12), l(5, 4, 1, 135), l(0, 10, 1, 30), l(8, 24, 0, 2)),
    statusHitRates: statuses([0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 100, 100, 0, 0, 0, 100, 0, 0, 0, 0, 0, 100]),
    attacks: ['Gunblade', 'Demon Slice', 'Fira', 'Firaga', 'Hi-Potion', 'Remedy'],
  },
  'seifer-3': {
    imageId: 'seifer', location: 'Galbadia Garden', elements: { poison: 150 }, gravityVulnerable: true,
    stats: fullStats(p(0, 200, 1_000), q(7.5, 5, 80, 60), q(8.8, 80, 300, 100), l(20, 0, 1, 80), l(6, 4, 1, 130), l(0, 24, 1, 8), l(6, 18, 0, 4)),
    statusHitRates: statuses([0, 0, 0, 0, 0, 0, 0, 1, 100, 90, 0, 100, 100, 0, 0, 0, 100, 0, 0, 0, 0, 0, 100]),
    attacks: ['Gunblade', 'Fira'], rareDrops: heroRare,
  },
  'seifer-4': {
    imageId: 'seifer', location: 'Lunatic Pandora', elements: { poison: 150 }, gravityVulnerable: false,
    stats: fullStats(p(0, 700, 3_000), q(8, 5, 120, 145), q(20, 0, 10, 19), l(20, 2, 1, 100), l(20, 2, 1, 120), l(4, 16, 0, 46), l(10, 20, 0, 0)),
    statusHitRates: statuses([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100, 0, 0, 0, 0, 0, 100]),
    attacks: ['Gunblade', 'Bloodfest', 'Firaga', 'Flare'], rareDrops: heroRare,
  },
  'fujin-2': {
    imageId: 'fujin', location: 'Lunatic Pandora', elements: { poison: 150, wind: -100 },
    stats: fullStats(p(0, 300, 5_000), q(6.5, 5, 260, 60), q(8, 2, 500, 25), l(40, 3, 1, 30), l(3, 2, 1, 120), l(2, 4, 0, 30), l(6, 18, 0, 10)),
    statusHitRates: statuses(pandoraStatuses), attacks: ['Blind', 'Confuse', 'Esuna', 'Haste', 'Meteor', 'Metsu', 'Pain', 'Regen', 'Sai', 'Slow', 'Tornado', 'Zan'],
  },
  'raijin-2': {
    imageId: 'raijin', location: 'Balamb Hotel', elements: { poison: 150, thunder: -100 },
    stats: fullStats(p(0, 400, 0), q(8, 5, 260, 110), q(4.5, 10, 400, 8), l(4, 2, 2, 40), l(4, 0, 0, 1), l(3, 10, 0, 6), l(10, 20, 0, 2)),
    statusHitRates: statuses([0, 0, 0, 60, 20, 0, 0, 60, 100, 60, 0, 100, 100, 0, 0, 0, 40, 0, 0, 0, 0, 0, 100]),
    attacks: ['Strike', 'Raijin Special', 'Hi-Potion'], notes: ['Fujin drops Combat King 002, awarded at the end of the battle.'],
  },
  'raijin-3': {
    imageId: 'raijin', location: 'Lunatic Pandora', elements: { poison: 150, thunder: -100 },
    stats: fullStats(p(0, 400, 5_000), q(8, 5, 260, 110), q(4.5, 10, 400, 8), l(5, 3, 2, 50), l(4, 0, 0, 1), l(3, 6, 0, 30), l(10, 20, 0, 2)),
    statusHitRates: statuses(pandoraStatuses), attacks: ['Strike', 'Fist', 'Raijin Special', 'Aura'], rareDrops: strUpRare,
  },
  'biggs-2': {
    imageId: 'biggs', location: 'D-District Prison', elements: { thunder: 200 },
    stats: fullStats(p(0.85, 17, 1_450), q(6.5, 5, 260, 21), q(6.5, 4, 400, 30), l(30, 3, 1, 30), l(30, 2, 1, 44), l(7, 14, 0, 6), l(6, 12, 0, 2)),
    statusHitRates: statuses(prisonStatuses), attacks: ['Cure', 'Haste', 'Regen', 'Slow', 'Thundara', 'Machine Gun'],
  },
  'wedge-2': {
    imageId: 'wedge', location: 'D-District Prison',
    // The rematch wiki chart shifts VIT, SPR and SPD; use the game data's stat columns.
    stats: fullStats(p(0.8, 16, 1_400), q(4.5, 5, 260, 27), q(4.5, 5, 400, 12), l(30, 3, 1, 22), l(30, 2, 1, 32), l(7, 14, 0, 5), l(7, 14, 0, 1)),
    statusHitRates: statuses(prisonStatuses), attacks: ['Sword Slash', 'Fire', 'Wedge is pissed!'],
  },
}

function fromMaster(id, details) {
  const guideId = `enemy-${id}`
  const enemy = guideEnemyById.get(guideId)
  assert(enemy, `No Guide encounter for ${id}`)
  const { lvMin, lvMax } = enemy
  assert.equal(evaluateCompactStat(details.stats.hp, lvMin), enemy.hpMin, `${id} minimum HP`)
  assert.equal(evaluateCompactStat(details.stats.hp, lvMax), enemy.hpMax, `${id} maximum HP`)
  const loot = (bandKey, valueKey, chanceKey, rare) => mergeBands(
    (enemy[bandKey] ?? [{ lvMin, lvMax, value: enemy[valueKey] }]).map(band => {
      const chance = band.chance ?? enemy[chanceKey]
      const table = [chance == null ? null : Number.parseFloat(chance), outcomes(band.value ?? '')]
      if (rare) table.push(rare)
      return [band.lvMin, band.lvMax, table]
    }),
  )
  return {
    id: details.id ?? id,
    name: details.name ?? clean(enemy.name),
    category: 'Bosses',
    guideId: details.id ? guideId : undefined,
    imageId: details.imageId,
    lvMin, lvMax,
    stats: details.stats,
    ap: enemy.ap,
    elements: { ...normalElements, ...details.elements },
    gravityVulnerable: details.gravityVulnerable ?? gravityFlag(enemy),
    statusHitRates: details.statusHitRates,
    scan: clean(enemy.scan),
    locations: [details.location],
    notes: details.notes,
    draw: mergeBands(enemy.drawMagicByLevel.map(band => [band.lvMin, band.lvMax, entries(band.spells)])),
    abilities: details.attacks ? [[lvMin, lvMax, details.attacks]] : undefined,
    mug: loot('mugByLevel', 'mug', 'mugChance'),
    drops: loot('dropByLevel', 'drop', 'dropChance', details.rareDrops),
    devour: [[lvMin, lvMax, "Couldn't Devour!"]],
    cards: { cannotCard: true },
  }
}

const colorDrops = {
  green: ['Death Stone', 'Holy Stone', 'Ultima Stone'],
  gold: ['Flare Stone', 'Meteor Stone', 'Ultima Stone'],
  red: ['Aura Stone', 'Death Stone', 'Ultima Stone'],
}
function propagator(record) {
  const color = record.id.slice('propagator-'.length)
  const guide = guideEnemyById.get('enemy-propagator')
  const { lvMin, lvMax } = guide
  const names = colorDrops[color]
  const weighted = weights => names.map((name, i) => [name, 1, [weights[i]]])
  const limit = bands => bands.map(([min, max, value]) => [min, Math.min(max, lvMax), value])
  return {
    ...record, lvMin, lvMax,
    gravityVulnerable: gravityFlag(guide),
    draw: limit(record.draw), abilities: limit(record.abilities), mug: limit(record.mug), devour: limit(record.devour),
    drops: names ? [[lvMin, lvMax, [75, weighted([178, 51, 27]), weighted([128, 114, 14])]]] : limit(record.drops),
    notes: ['Defeat both Propagators of the same color back-to-back to prevent them from respawning.'],
  }
}

const sorceressVariants = {
  'sorceress-b': {
    name: 'Sorceress (#2)',
    stats: fullStats(p(0.85, 17, 2_010), q(7, 4, 500, 70), q(19, 3, 12, 5), 10, 1, 40, l(10, 20, 0, 0)),
    spells: ['Haste', 'Double'], attacks: ['Telekinesis', 'Double (first and fourth)', 'Thundaga (first)', 'Meltdown (second)', 'Quake (second)', 'Meteor (third)', 'Flare (fourth)'],
    statusHitRates: statuses([80, 80, 0, 80, 40, 0, 70, 80, 100, 0, 0, 100, 100, 80, 0, 0, 100, 0, 0, 0, 0, 0, 100]),
    note: 'Four sorceresses of this type appear during time compression.',
  },
  'sorceress-c': {
    name: 'Sorceress (#3)',
    stats: fullStats(p(0.8, 500, 10_000), q(9, 4, 500, 90), q(21, 0, 16, 250), l(14, 5, 1, 80), 30, 50, l(10, 20, 0, 0)),
    spells: ['Flare', 'Holy'], attacks: ['Countdown', 'Ultima', 'Creepy Touch'],
    statusHitRates: statuses([...Array(22).fill(0), 100]),
    note: 'The final sorceress counts down before casting Ultima. Renzokuken always hits seven times.',
  },
}

// PocketStation: the regular enemy's level is floor(Boko's level / 5).
// The separate Demon King fight unlocks at Lv. 100 after Koko is kidnapped.
const chocoboEnemies = {
  'creeps-chocobo-world': [1, 6], 'red-bat-chocobo-world': [10, 8],
  'blobra-chocobo-world': [30, 10], 'wendigo-chocobo-world': [70, 16],
  'demon-king-chocobo-world': [100, null],
}
function chocoboRecord({ id, name }) {
  const [lvMin, hpOffset] = chocoboEnemies[id]
  return {
    id, name, category: 'Chocobo World', lvMin, lvMax: 100,
    stats: { hp: hpOffset == null ? 99 : l(5, 0, 0, hpOffset) },
    locations: ['Chocobo World (PS1 with PocketStation and PC 2000/2013)'],
    notes: [hpOffset == null ? 'At Boko Lv. 100, rescue Koko from the Demon King. This boss has 99 HP.' :
      `HP is enemy Lv + ${hpOffset}, where enemy Lv is Boko’s level divided by 5 and rounded down.`],
  }
}

const enemies = raw.enemies.map(enemy => {
  const stats = enemy.stats ? verifiedStats(enemy) : undefined
  if (enemy.roster_section === 'Chocobo World') return chocoboRecord(enemy)
  if (enemy.id === 'bgh251f2-from-fishermans-horizon') return fromMaster('bgh251f2-2', rematches['bgh251f2-2'])
  const record = compactEnemy(enemy, stats)
  if (record.id.startsWith('propagator-')) return propagator(record)
  const variant = sorceressVariants[record.id]
  if (!variant) return record
  return {
    ...record, name: variant.name, stats: variant.stats, statusHitRates: variant.statusHitRates,
    draw: [[45, 45, variant.spells]], abilities: [[45, 45, variant.attacks]],
    notes: [variant.note], versionNote: record.id === 'sorceress-b' ? sorceressVersion : undefined,
  }
})
for (const [id, details] of Object.entries(rematches)) {
  if (!details.id) enemies.push(fromMaster(id, details))
}

assert.equal(chartEnemies, 132, 'Expected all 132 original charts to be checked')
assert.equal(chartRows, 10_340, 'Expected all original chart rows to be checked')
assert.equal(expCorrections, 73, 'Expected to correct all 73 EXP curves')
const byId = new Map(enemies.map(enemy => [enemy.id, enemy]))
const byGuideId = new Map(enemies.map(enemy => [guideIdFor(enemy), enemy]))
assert.equal(byId.size, enemies.length, 'Duplicate compact record IDs')
assert.equal(byGuideId.size, enemies.length, 'Duplicate Guide mapping')
const guideIds = new Set(guideEnemyById.keys())
for (const chapter of master.chapters) {
  for (const area of chapter.encounters ?? []) {
    for (const { id } of area.enemies) {
      const record = byGuideId.get(id)
      assert(record, `Missing compact encounter: ${chapter.id}/${id}`)
      if (!guideEnemyById.has(id)) {
        assert.equal(record.guideId, id, `Compact-only Guide encounter needs explicit mapping: ${id}`)
        assert(record.ap != null && COMBAT_STAT_KEYS.every(key => record.stats[key] != null), `Incomplete compact-only Guide encounter: ${id}`)
      }
      guideIds.add(id)
    }
  }
}
for (const id of guideIds) assert(byGuideId.has(id), `Missing compact encounter: ${id}`)
for (const enemy of enemies) {
  assert(enemy.lvMin >= 1 && enemy.lvMax <= 100 && enemy.lvMin <= enemy.lvMax, `${enemy.id} level range`)
  assert(existsSync(new URL(`public/images/bestiary/${enemy.imageId ?? enemy.id}.webp`, root)), `${enemy.id} image`)
}
const draws = id => byGuideId.get(id).draw.flatMap(band => band[2])
assert(draws('enemy-edea-2').includes('Alexander'))
assert(draws('enemy-ultimecia-final-lower').includes('Apocalypse'))
assert.equal(byId.get('ruby-dragon').category, 'Enemies')
assert.equal(byId.get('gim52a').category, 'Enemies')
assert.equal(byId.get('dummy').debug, true)
assert.equal(byId.get('ultimecia-griver-form-a').name, 'Ultimecia (Griever form A)')
assert.equal(byId.get('bgh251f2-from-fishermans-horizon').locations[0], "Fisherman's Horizon")
assert.equal(enemies.filter(enemy => enemy.category === 'Chocobo World').length, 5)
assert.equal(evaluateCompactStat(byId.get('elnoyle').stats.hp, 1), 30_968)
assert.equal(evaluateCompactStat(byId.get('elnoyle').stats.hp, 100), 159_000)
assert.equal(evaluateCompactStat(byId.get('sorceress-a').stats.hp, 45), 3_390)
assert.equal(evaluateCompactStat(byId.get('sorceress-b').stats.hp, 45), 4_496)
assert.equal(evaluateCompactStat(byId.get('sorceress-c').stats.hp, 45), 34_120)
const wedgeRematch = byId.get('wedge-2').stats
assert.deepEqual(COMBAT_STAT_KEYS.map(key => evaluateCompactStat(wedgeRematch[key], 1)), [1_416, 7, 4, 23, 33, 5, 1, 0])
assert.deepEqual(COMBAT_STAT_KEYS.map(key => evaluateCompactStat(wedgeRematch[key], 22)), [2_139, 32, 28, 37, 43, 7, 3, 0])
assert.equal(evaluateCompactStat(byId.get('catoblepas').stats.hp, 57), 38_500)
assert.equal(evaluateCompactStat(byId.get('omega-weapon').stats.hp, 100), 1_161_000)
assert.equal(byId.get('tiamat').statusHitRates.Slow, 20)
for (const status of ['The End', 'Card', 'LV Up', 'LV Down', 'Drain']) assert.equal(byId.get('abyss-worm').statusHitRates[status], 100)
const json = JSON.stringify({ enemies }, (key, value) => {
  assert(!/^(?:links|abbreviations|formula_validation|roster|processing_status)$/.test(key), `Scraped metadata: ${key}`)
  if (typeof value === 'string') assert(!/\[MaxDepth\]|\[(?:note\s+)?\d+\]|fandom\.com|\bExpand\b/.test(value), `Scraped text: ${value}`)
  return value
})
const bytes = Buffer.byteLength(json)
assert(bytes <= 250_000, `Compact bestiary exceeds 250 KB (${bytes} B)`)
if (check) assert(readFileSync(compactPath, 'utf8') === json, 'Compact bestiary is stale; rebuild it')
else writeFileSync(compactPath, json)
console.log(`${enemies.length} records, ${bytes} bytes; all ${guideIds.size} Guide IDs mapped. Verified ${chartRows} rows (${chartRows * COMBAT_STAT_KEYS.length} stat cells) across ${chartEnemies} charts; ${expCorrections} EXP formulas corrected, 0 mismatches.`)
