import { describe, expect, it } from 'vitest'
import masterDataRaw from '../src/data/ff8_master.json'
import type { MasterData } from '../src/types'
import {
  BACKUP_SCHEMA_VERSION,
  MAX_IMPORT_BYTES,
  createDefaultTrackerState,
  parseBackupJson,
  parseTrackerState,
  serializeBackup,
} from '../src/lib/backup'
import { resolveFirebaseAuthOrigin } from '../src/lib/firebaseAuthDomain'

const data = masterDataRaw as unknown as MasterData

describe('FFVIII backup & backwards-compatible state parsing', () => {
  it('round-trips a v2 backup envelope preserving all player state fields', () => {
    const base = createDefaultTrackerState(data)
    base.completedItems['ach-ifrit'] = true
    base.completedItems['card-ifrit'] = true
    base.notes['global:priorities'] = 'Draw Siren from Elvoret'
    base.notes['chapter:d1-the-seed-exam'] = 'Beat X-ATM092 5 times'
    base.learnedGFAbilities['gf-quezacotl:Card Mod'] = true
    base.learnedBlueMagic['degenerator'] = true
    base.characterLevels['character-squall-leonheart'] = 28
    base.progressionChapterId = 'd2-battle-of-the-gardens'

    const json = serializeBackup(base, 'ff8')
    const parsedEnvelope = JSON.parse(json)
    expect(parsedEnvelope.guideSlug).toBe('ff8')
    expect(parsedEnvelope.schemaVersion).toBe(BACKUP_SCHEMA_VERSION)

    const restored = parseBackupJson(json, data, 'ff8')
    expect(restored.checkedCount).toBe(2)
    expect(restored.notesCount).toBe(2)
    expect(restored.state.completedItems['ach-ifrit']).toBe(true)
    expect(restored.state.notes['global:priorities']).toBe('Draw Siren from Elvoret')
    expect(restored.state.learnedGFAbilities['gf-quezacotl:Card Mod']).toBe(true)
    expect(restored.state.learnedBlueMagic['laser-eye']).toBe(true)
    expect(restored.state.learnedBlueMagic['degenerator']).toBe(true)
    expect(restored.state.characterLevels['character-squall-leonheart']).toBe(28)
    expect(restored.state.progressionChapterId).toBe('d2-battle-of-the-gardens')
  })

  it('parses legacy v1 Firestore/backup payloads with only checked map', () => {
    const legacy = JSON.stringify({
      checked: { 'ach-siren': true, 'miss-siren-elvoret': true },
      guideSlug: 'ff8',
      schemaVersion: 1,
    })
    const restored = parseBackupJson(legacy, data, 'ff8')
    expect(restored.checkedCount).toBe(2)
    expect(restored.state.completedItems['ach-siren']).toBe(true)
    expect(restored.state.completedItems['miss-siren-elvoret']).toBe(true)
    expect(restored.state.learnedBlueMagic['laser-eye']).toBe(true)
  })

  it('accepts raw legacy state without envelope metadata', () => {
    const restored = parseBackupJson('{"checked":{"ach-ifrit":true,"ach-siren":false},"notes":{"global:priorities":"Draw Siren"}}', data)
    expect(restored.state.completedItems).toEqual({ 'ach-ifrit': true })
    expect(restored.state.notes).toEqual({ 'global:priorities': 'Draw Siren' })
  })

  it.each([
    { state: { foo: 1 } },
    { guideSlug: 'ff8', schemaVersion: 2, state: { foo: 1 } },
    { guideSlug: 'ff8', schemaVersion: 2, state: {} },
    { guideSlug: 'ff8', schemaVersion: 2, state: [] },
    { guideSlug: 'ff8', schemaVersion: 2, checked: { 'ach-ifrit': true } },
    { guideSlug: 'ff8', schemaVersion: 1, state: { completedItems: {} } },
    { schemaVersion: 2, state: { completedItems: {} } },
    { guideSlug: 'ff8', state: { completedItems: {} } },
    { foo: 1 },
    { checked: { 'ach-ifrit': 'true' } },
    { notes: { 'global:priorities': [] } },
    { magicCompletedByCharacter: { 'character-squall-leonheart': true } },
  ])('rejects unrelated or malformed progress: %j', payload => {
    expect(() => parseBackupJson(JSON.stringify(payload), data)).toThrow()
  })

  it('does not echo untrusted guide or version metadata', () => {
    const state = { completedItems: {} }
    const suffix = 'untrusted alert text\u202e'.repeat(200)
    expect(() => parseBackupJson(JSON.stringify({ guideSlug: suffix, schemaVersion: 2, state }), data))
      .toThrow(/^This backup is not for this guide\.$/)
    expect(() => parseBackupJson(JSON.stringify({ guideSlug: 'ff8', schemaVersion: [suffix], state }), data))
      .toThrow(/^Unsupported backup schema version\.$/)
  })

  it('caps both text length and UTF-8 byte length', () => {
    expect(() => parseBackupJson('x'.repeat(MAX_IMPORT_BYTES + 1), data)).toThrow(/maximum 1 MB/)
    const multibyte = JSON.stringify({ notes: { 'global:priorities': 'é'.repeat(MAX_IMPORT_BYTES / 2) } })
    expect(multibyte.length).toBeLessThan(MAX_IMPORT_BYTES)
    expect(() => parseBackupJson(multibyte, data)).toThrow(/maximum 1 MB/)
  })

  it.each(['__proto__', '__reserved__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty', 'bad\u0000id', 'bad\u0085id'])('rejects an unsafe key (%j) in an import and drops it when reading old saves', key => {
    const raw = { completedItems: { [key]: true, 'ach-ifrit': true }, notes: { [key]: 'bad', 'global:priorities': 'safe' } }
    expect(() => parseBackupJson(JSON.stringify(raw), data)).toThrow(/invalid key/i)
    const tolerated = parseTrackerState(raw, data)
    expect(tolerated.completedItems).toEqual({ 'ach-ifrit': true })
    expect(tolerated.notes).toEqual({ 'global:priorities': 'safe' })
  })

  it('accepts but does not exceed key and note length limits', () => {
    const id = 'n'.repeat(128)
    const note = 'é'.repeat(4000)
    expect(parseBackupJson(JSON.stringify({ notes: { [id]: note } }), data).state.notes[id]).toBe(note)
    expect(() => parseBackupJson(JSON.stringify({ notes: { [`${id}n`]: note } }), data)).toThrow(/invalid key/i)
    expect(() => parseBackupJson(JSON.stringify({ notes: { [id]: `${note}x` } }), data)).toThrow(/4,000/)
  })

  it.each([
    ['completedItems', 1000, true],
    ['checked', 1000, true],
    ['notes', 200, 'note'],
    ['learnedGFAbilities', 600, true],
    ['learnedBlueMagic', 50, true],
    ['characterLevels', 30, 20],
    ['activeParty', 30, true],
    ['magicCompletedByCharacter', 30, { fire: true }],
  ] as const)('rejects too many %s entries', (field, cap, value) => {
    const map = Object.fromEntries(Array.from({ length: cap + 1 }, (_, i) => [`id-${i}`, value]))
    expect(() => parseBackupJson(JSON.stringify({ [field]: map }), data)).toThrow(/too many/i)
  })

  it('checks spell count and key safety within each character', () => {
    const spells = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`spell-${i}`, true]))
    const withSpells = (value: object) => JSON.stringify({ magicCompletedByCharacter: { 'character-squall-leonheart': value } })
    expect(parseBackupJson(withSpells(spells), data).state.magicCompletedByCharacter['character-squall-leonheart'])
      .toEqual(spells)
    expect(() => parseBackupJson(withSpells({ ...spells, extra: true }), data)).toThrow(/too many/i)
    expect(() => parseBackupJson(withSpells({ valueOf: true }), data)).toThrow(/invalid key/i)
  })

  it('validates Firebase authDomain strictly for CSP frame-src', () => {
    expect(resolveFirebaseAuthOrigin('ff-guides.firebaseapp.com')).toBe('https://ff-guides.firebaseapp.com')
    expect(resolveFirebaseAuthOrigin('https://ff-guides.firebaseapp.com')).toBeNull()
    expect(resolveFirebaseAuthOrigin('evil.com; script-src *')).toBeNull()
    expect(resolveFirebaseAuthOrigin('')).toBeNull()
  })
})
