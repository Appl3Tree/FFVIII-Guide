import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import App from '../src/App'
import masterDataRaw from '../src/data/ff8_master.json'
import compactBestiaryRaw from '../src/data/ff8_bestiary_compact.json'
import type { MasterData, TrackerState } from '../src/types'
import {
  canonicalRecordForEnemy,
  createCanonicalEnemyLookup,
  loadCompactBestiary,
  unresolvedCanonicalEnemyIds,
  type CompactBestiaryData,
} from '../src/lib/bestiaryData'
import {
  bossHeaderLevelRange,
  contextualDrawMagic,
  contextualValue,
  createPartyLevelContext,
  evaluateCompactStat,
  possiblePartyEnemyLevels,
  resolveEnemyLevelContext,
  statsForEnemyLevels,
} from '../src/lib/enemyLevelData'
import { BlueMagicTracker } from '../src/components/ui/BlueMagicTracker'
import { BestiaryView } from '../src/components/views/BestiaryView'
import { GuideView } from '../src/components/views/GuideView'
import { matchCardsForCallout, partitionStatusEffects } from '../src/components/views/InlineDossiers'
import { SIDEQUESTS } from '../src/data/sidequests'

const data = masterDataRaw as unknown as MasterData
const compact = compactBestiaryRaw as unknown as CompactBestiaryData
const enemies = createCanonicalEnemyLookup(data.lookup.enemies, compact)
const byId = new Map(enemies.map(enemy => [enemy.id, enemy]))
const chapters = new Map(data.chapters.map(chapter => [chapter.id, chapter]))

describe('FFVIII compact bestiary & enemy level scaling verification', () => {
  it('resolves all master and chapter encounter IDs and preserves distinct multi-encounter bosses', () => {
    const encounterIds = new Set(data.chapters.flatMap(chapter =>
      (chapter.encounters ?? []).flatMap(area => area.enemies.map(enemy => enemy.id)),
    ))
    expect([...encounterIds].filter(id => !byId.has(id))).toEqual([])
    expect(unresolvedCanonicalEnemyIds(enemies, compact)).toEqual([])

    // Disc 2 Edea must preserve Alexander draw!
    const edea2 = byId.get('enemy-edea-2')
    expect(edea2?.drawMagic).toContain('Alexander')
    expect(byId.get('enemy-edea-1')?.drawMagic).not.toContain('Alexander')

    // Ultimecia final lower appendage must preserve Apocalypse draw!
    const ultLower = byId.get('enemy-ultimecia-final-lower')
    expect(ultLower?.drawMagic).toContain('Apocalypse')

    // Elnoyle Lv. 100 HP must equal verified 159,000
    const elnoyle = compact.enemies.find(e => e.id === 'elnoyle')
    expect(elnoyle?.stats.hp).toBeDefined()
    expect(evaluateCompactStat(elnoyle!.stats.hp!, 100)).toBe(159000)

    // Tiamat Slow hit rate must be 20% (not inverted 80%), and The End must be 100% vulnerable (not Immune)
    const tiamat = compact.enemies.find(e => e.id === 'tiamat')
    expect(tiamat?.statusHitRates?.['Slow']).toBe(20)
    const omega = compact.enemies.find(e => e.id === 'omega-weapon')
    expect(omega?.statusHitRates?.['The End']).toBe(100)
    expect(omega?.versionNote).toMatch(/PS1/i)
    expect(omega?.versionNote).toMatch(/Remastered/i)

    // InlineDossiers partitionStatusEffects treats 100% as vulnerable and Immune/0% as immune
    const { vulnerable, immune } = partitionStatusEffects([
      { name: 'The End', chance: '100%' },
      { name: 'Slow', chance: '20%' },
      { name: 'Death', chance: 'Immune' },
    ])
    expect(vulnerable.map(v => v.name)).toEqual(['The End', 'Slow'])
    expect(immune.map(i => i.name)).toEqual(['Death'])
  })

  it('uses exact FFVIII integer rounding P = floor(avg); P +/- floor(P / 5) and zone overrides', () => {
    // Party [14, 15, 15] -> avg 14.67 -> P = 14, X = floor(14 / 5) = 2 -> [12, 16] (NOT [11, 17])
    expect(possiblePartyEnemyLevels([14, 15, 15]).possibleLevels).toEqual([12, 16])

    const party = createPartyLevelContext(['a', 'b', 'c'], { a: 14, b: 15, c: 15 })
    const ruby = byId.get('enemy-ruby-dragon')!

    const ictH = resolveEnemyLevelContext(ruby, party, { area: 'Island Closest to Hell' })
    expect(ictH.levels).toEqual([100])

    const dsrc = resolveEnemyLevelContext(ruby, party, { area: 'Deep Sea Research Center' })
    expect(dsrc.levels).toEqual([27, 31])
  })

  it('fixes only regular enemies on Squall’s final Pandora visit at level 1, within the encounter cap', () => {
    const party = createPartyLevelContext(['squall'], { squall: 50 })
    const assault = chapters.get('d3-the-final-mission')!.encounters![0]
    const interior = chapters.get('d3-siege-of-esthar')!.encounters!.find(area => area.area === 'Lunatic Pandora interior')!
    for (const { id, lvMin, lvMax } of assault.enemies) {
      expect(resolveEnemyLevelContext(byId.get(id)!, party, { area: assault.area, lvMin, lvMax })).toMatchObject({
        levels: [1], levelMin: 1, levelMax: 1, source: 'zone', sourceLabel: expect.stringContaining('Lunatic Pandora'),
      })
    }
    expect(resolveEnemyLevelContext(byId.get(interior.enemies[0].id)!, party, { area: interior.area }).levels).toEqual([40, 60])
    expect(resolveEnemyLevelContext(byId.get('enemy-fujin-2')!, party, { area: assault.area }).levels).toEqual([40, 44])
    const elnoyle = byId.get('enemy-elnoyle')!
    expect(resolveEnemyLevelContext(elnoyle, party, { area: assault.area, lvMin: 5, lvMax: 50 }).levels).toEqual([5])
    const { levels } = resolveEnemyLevelContext(elnoyle, party, { area: assault.area })
    expect(statsForEnemyLevels(elnoyle, levels).map(stat => stat.hp)).toEqual([30_968])
    expect(contextualDrawMagic(elnoyle, levels).map(draw => draw.value)).not.toContain('Holy')
    expect(contextualValue(elnoyle.dropByLevel, elnoyle.drop, levels).map(drop => drop.value).join(' ')).not.toContain('Energy Crystal')
  })

  it('loads the three distinct Sorceress encounters from their canonical records', () => {
    const variants = [
      ['enemy-sorceress-a', 'sorceress-a', 3_390, ['Firaga', 'Thundaga', 'Blizzaga']],
      ['enemy-sorceress-b', 'sorceress-b', 4_496, ['Haste', 'Double']],
      ['enemy-sorceress-c', 'sorceress-c', 34_120, ['Flare', 'Holy']],
    ] as const
    expect(chapters.get('d4-commencement-room')!.encounters![0].enemies.map(enemy => enemy.id)).toEqual(variants.map(([id]) => id))
    for (const [id, recordId, hp, draws] of variants) {
      const enemy = byId.get(id)!
      expect(canonicalRecordForEnemy(enemy, compact)?.id).toBe(recordId)
      expect(statsForEnemyLevels(enemy, [45])[0]).toMatchObject({ level: 45, hp, exp: 0 })
      expect(contextualDrawMagic(enemy, [45]).map(draw => draw.value)).toEqual(expect.arrayContaining(draws))
      expect(enemy.mug).toContain('Meteor Stone')
      expect(enemy.drop).toContain('Flare Stone')
    }
    expect(byId.get('enemy-sorceress-b')?.versionNote).toMatch(/PS1.*Remastered.*45/i)
    expect(byId.get('enemy-sorceress-c')?.abilities).toContain('Ultima')
  })

  it('recognizes Training Center boss caps even with the fixed-encounter prefix', () => {
    const party = createPartyLevelContext(['squall'], { squall: 50 })
    const chapter = chapters.get('d1-after-the-exam')!
    for (const name of ['Granaldo', 'Raldo']) {
      const header = chapter.content.split('\n').find(line => line.startsWith(`**Boss: ${name}**`))!
      const override = bossHeaderLevelRange(header)
      expect(override).toEqual({ lvMin: 1, lvMax: 11 })
      expect(resolveEnemyLevelContext(byId.get(`enemy-${name.toLowerCase()}`)!, party, override).levels).toEqual([11])
    }
    expect(bossHeaderLevelRange('**Boss: Raldo** (fixed encounter Lv1–11)')).toEqual({ lvMin: 1, lvMax: 11 })
  })

  it('shows card details for explicit card trades but not a mention of beating that boss', () => {
    const cards = data.lookup.cards
    expect(matchCardsForCallout('Meet the Queen of Cards', 'Go to Balamb Town after beating Ifrit.', cards).map(card => card.name)).not.toContain('Ifrit')
    expect(matchCardsForCallout('Rare cards available now', 'Take the Ifrit Card after the boss.', cards).map(card => card.name)).toContain('Ifrit')
    expect(matchCardsForCallout('Queen of Cards', 'Lose **Chicobo** to the Queen.', cards).map(card => card.name)).toContain('Chicobo')
  })

  it('enforces verified ff8_master.json factual fixes (meta counts, Squall Leonhart, Gilgamesh, Phoenix, guest weapons)', () => {
    expect(data.meta.chapterCount).toBe(data.chapters.length)
    expect(data.meta.missableCount).toBe(data.checklists.missables.length)
    expect(data.lookup.characters?.[0]?.id).toBe('character-squall-leonheart')
    expect(data.lookup.characters?.[0]?.name).toBe('Squall Leonhart')
    expect(data.lookup.gfs.some(gf => gf.id === 'gf-gilgamesh')).toBe(true)
    const phoenix = data.lookup.gfs.find(gf => gf.name === 'Phoenix')
    expect(phoenix?.location).toBeTruthy()
    expect(phoenix?.location).not.toMatch(/Ragnarok Item Machine/i)
    expect(phoenix?.abilities).toEqual([])
    expect(data.lookup.gfs.find(gf => gf.id === 'odin')?.abilities).toEqual([])

    const hyperion = data.lookup.weapons.find(w => w.name === 'Hyperion')
    expect(hyperion?.character).toBe('Seifer')
  })

  it('can retry a failed bestiary asset request without requesting it twice in parallel', async () => {
    const fetchAsset = vi.fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('Network unavailable'))
      .mockResolvedValueOnce(new Response(JSON.stringify(compact)))
    vi.stubGlobal('fetch', fetchAsset)
    try {
      await expect(loadCompactBestiary()).rejects.toThrow('Network unavailable')
      const results = await Promise.all([loadCompactBestiary(), loadCompactBestiary()])
      expect(results[0].enemies.find(enemy => enemy.id === 'edea-2')?.draw?.[0][2]).toContain('Alexander')
      expect(results[1]).toBe(results[0])
      expect(fetchAsset).toHaveBeenCalledTimes(2)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('Bestiary and walkthrough dossiers', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  function viewGuide(chapterId: string) {
    act(() => root.render(createElement(GuideView, {
      chapter: chapters.get(chapterId)!,
      completedItems: {},
      onToggleItem: vi.fn(),
      enemies,
      items: data.lookup.items,
      refinement: data.lookup.refinement,
      sidequests: SIDEQUESTS,
      learnedBlueMagic: {},
      availableBlueMagicIds: new Set<string>(),
      onToggleBlueMagic: vi.fn(),
      activePartyIds: ['squall'],
      characterLevels: { squall: 50 },
    })))
  }

  it('opens a distinct Disc 2 Edea dossier with Alexander and a warning before the fight', () => {
    viewGuide('d2-battle-of-the-gardens')
    const dossier = [...container.querySelectorAll<HTMLButtonElement>('button')].find(button => button.getAttribute('aria-label') === 'Mark Edea defeated')!.parentElement!.parentElement!
    const warning = [...container.querySelectorAll('p')].find(paragraph => paragraph.textContent?.includes('Draw Alexander from Edea before defeating her'))!
    expect(warning.compareDocumentPosition(dossier) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(dossier.textContent).toContain('Alexander')
    const disclosure = dossier.querySelector<HTMLButtonElement>('button[aria-expanded]')!
    act(() => disclosure.click())
    expect(dossier.textContent).toContain('Royal Crown')
    expect(dossier.textContent).toContain('Force Armlet')
  })

  it('does not show unreachable high-level draw spells in the Training Center boss dossier', () => {
    viewGuide('d1-after-the-exam')
    for (const name of ['Granaldo', 'Raldo']) {
      const dossier = container.querySelector<HTMLButtonElement>(`button[aria-label="Mark ${name} defeated"]`)!.parentElement!.parentElement!
      act(() => dossier.querySelector<HTMLButtonElement>('button[aria-expanded]')!.click())
      const draw = [...dossier.querySelectorAll('h4')].find(heading => heading.textContent === 'Draw by Level')!.parentElement!
      expect(draw.textContent).toContain('Lv 1–11')
      expect(draw.textContent).not.toMatch(/Pain|Confuse|Firaga|Thundaga/)
    }
  })

  it('keeps the default welcome page spoiler-safe and introduces systems on the first walkthrough stop', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(compact))))
    const startUrl = window.location.href
    try {
      await act(async () => root.render(createElement(App)))
      const main = container.querySelector('main')!
      expect(main.querySelector('h1')?.textContent).toBe('About This Guide')
      expect(main.textContent).not.toMatch(/Triple Triad|Chocobo Forest|Chocobo World|Queen of Cards|Card Mod|Obel Lake|Limit Break|Guardian Force/)

      const firstChapter = [...container.querySelectorAll<HTMLButtonElement>('nav[aria-label="Guide chapters"] button')]
        .find(button => button.textContent?.includes('Preparing for the Exam'))!
      await act(async () => firstChapter.click())
      expect(main.querySelector('h1')?.textContent).toBe('Preparing for the Exam')
      expect(main.textContent).toContain('Triple Triad is an optional card game')
      expect(main.textContent).not.toMatch(/Chocobo Forest|Chocobo World|Obel Lake/)
    } finally {
      window.history.replaceState(null, '', startUrl)
    }
  })

  it('introduces cards before the first match and keeps locked commands out of the early enemy details', () => {
    viewGuide('d1-preparing-for-the-exam')
    const text = container.textContent!
    const firstGF = text.indexOf('your first two Guardian Forces (GFs)')
    const cards = text.indexOf('Triple Triad is an optional card game')
    const queen = text.indexOf('Meet the Queen of Cards')
    const cardMod = text.indexOf('Quezacotl can learn Card Mod')
    expect(firstGF).toBeGreaterThanOrEqual(0)
    expect(cards).toBeGreaterThan(firstGF)
    expect(queen).toBeGreaterThan(cards)
    expect(cardMod).toBeGreaterThan(queen)

    function area(name: string) {
      return [...container.querySelectorAll('section')].find(section => section.querySelector('h2')?.textContent?.includes(name))!
    }

    const first = area('Fields & Forest near Balamb Garden')
    expect(first.querySelector('[aria-label="Draw magic"]')?.textContent).toContain('Scan')
    const earlyCards = first.querySelector('[aria-label="Card information"]')?.textContent
    expect(earlyCards).toContain('Post-battle card drop: Bite Bug')
    expect(earlyCards).not.toMatch(/Common result|Rare result/)
    expect(first.textContent).not.toMatch(/\bMug\b|Devour|Rare Item|LV Up|LV Down|The End/)
    const beach = area('Balamb Beach (coast south of Balamb Town)')
    expect(beach.querySelector('[aria-label="Card information"]')?.textContent).toContain('Common result')
  })

  it('shows the Obel Lake hunt only once the walkthrough reaches its full route', () => {
    viewGuide('d1-dollet-exploration')
    expect(container.textContent).not.toMatch(/Obel Lake|Mr\. Monkey|Ragnarok/)
    viewGuide('d3-back-on-earth')
    expect(container.textContent).toContain('a treasure hunt that starts with a talking shadow')
    expect(container.querySelector('img[alt="Obel Lake shadow starting location"]')).not.toBeNull()
  })

  it('shows all six forest rewards on the walkthrough’s first mobile-Garden stop', () => {
    viewGuide('d2-exploring-the-world')
    const forest = [...container.querySelectorAll('section')].find(section => section.textContent?.includes('Chocobo Forests: all six locations and rewards'))!
    const disclosure = [...forest.querySelectorAll('button')].find(button => button.textContent?.includes('Show full sidequest route'))!
    act(() => disclosure.click())
    const expected = [
      ['Winter Island', 'Aura Stone'], ['Sorbald Snowfield', 'Flare Stone'], ['Bika Snowfield', 'Shell Stone', 'Holy Stone'],
      ['Nectar Peninsula', 'Protect Stone', 'Meteor Stone'], ['Lenown Plains', 'Meteor Stone', 'Flare Stone', 'Ultima Stone'],
      ['Talle Mountains', 'Meteor Stone', 'Holy Stone', 'Ultima Stone'],
    ]
    const steps = [...forest.querySelectorAll('li')].map(step => step.textContent!)
    for (const terms of expected) expect(steps).toContainEqual(expect.stringMatching(terms.join('.*')))
  })

  it('shows Card Mod recipes and Disc 2 enemy alternatives beside the Blue Magic learning controls', () => {
    act(() => root.render(createElement(BlueMagicTracker, {
      items: data.lookup.items,
      state: { learnedBlueMagic: {} },
      onToggle: vi.fn(),
      availableAbilityIds: new Set(['lv-death', 'acid']),
      variant: 'compact',
    })))
    expect(container.textContent).toContain('1× Tri-Face Card → 1× Curse Spike')
    expect(container.textContent).toContain('Lv. 20+ Forbidden')
    expect(container.textContent).toContain('On Disc 2, Mug or defeat Tri-Face in Balamb Garden’s MD Level')
    expect(container.textContent).toContain('1× Gayla Card → 1× Mystery Fluid')
    expect(container.textContent).toContain('the Trabia snowfields')
  })

  it('opens the exact bestiary boss regardless of category and preserves completed legacy IDs', () => {
    const state: TrackerState = {
      completedItems: {}, notes: {}, magicCompletedByCharacter: {}, learnedGFAbilities: {},
      learnedBlueMagic: {}, characterLevels: {}, activeParty: {}, progressionChapterId: '',
    }
    const onSetItem = vi.fn()
    const onOpenItem = vi.fn()
    const props = { dataset: compact, enemies, items: data.lookup.items, state, onSetItem, onOpenItem, onToggleBlueMagic: vi.fn() }
    const oldId = 'enemy-defeated:sorceress-b'
    const newId = 'enemy-defeated:enemy-sorceress-b'
    act(() => root.render(createElement(BestiaryView, { ...props, targetEnemyId: 'enemy-sorceress-b', completedItems: { [oldId]: true } })))
    let article = container.querySelector('article')!
    expect(article.querySelector('h2')?.textContent).toBe('Sorceress (#2)')
    expect(article.textContent).toContain('4,496')
    act(() => article.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')!.click())
    expect(onSetItem).toHaveBeenLastCalledWith(oldId, false)
    act(() => root.render(createElement(BestiaryView, { ...props, targetEnemyId: 'enemy-sorceress-b', completedItems: {} })))
    act(() => article.querySelector<HTMLButtonElement>('button[aria-pressed="false"]')!.click())
    expect(onSetItem).toHaveBeenLastCalledWith(newId, true)
    act(() => root.render(createElement(BestiaryView, { ...props, targetEnemyId: 'edea-2', completedItems: {} })))
    article = container.querySelector('article')!
    expect(article.querySelector('h2')?.textContent).toBe('Edea (Disc 2)')
    const lootButton = [...article.querySelectorAll('button')].find(button => button.textContent === 'Royal Crown')!
    act(() => lootButton.click())
    expect(onOpenItem).toHaveBeenCalledWith('Royal Crown')
  })
})
