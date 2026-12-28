import type { MasterData, TrackerState } from '../types'
import { BLUE_MAGIC } from '../data/blueMagic'
import { clampCharacterLevel, MAX_ACTIVE_PARTY_SIZE } from './playerState'
import { defaultProgressionChapterId, validProgressionChapterId } from './progression'

export const BACKUP_SCHEMA_VERSION = 2 as const
export const MAX_IMPORT_BYTES = 1024 * 1024

export const MAX_NOTE_LENGTH = 4000
export const MAX_SPELLS_PER_CHARACTER = 100
export const TRACKER_MAP_LIMITS = {
  completedItems: 1000,
  notes: 200,
  magicCompletedByCharacter: 30,
  learnedGFAbilities: 600,
  learnedBlueMagic: 50,
  characterLevels: 30,
  activeParty: 30,
} as const

const MAP_LIMITS = { ...TRACKER_MAP_LIMITS, checked: TRACKER_MAP_LIMITS.completedItems }
const TRACKER_STATE_KEYS = [...Object.keys(MAP_LIMITS), 'progressionChapterId']
const UNSAFE_KEY_PATTERN = /^__.*__$|[\p{Cc}\p{Cf}]/u

export interface TrackerBackupEnvelope {
  guideSlug: string
  schemaVersion: typeof BACKUP_SCHEMA_VERSION
  exportedAt: string
  state: TrackerState
}

export interface ParsedBackup {
  state: TrackerState
  checkedCount: number
  notesCount: number
}

export class BackupValidationError extends Error {}

export function ownValue<T>(map: Record<string, T> | null | undefined, key: string): T | undefined {
  return map && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined
}

export function isSafeRecordKey(key: string): boolean {
  return key.length > 0 && key.length <= 128 && key !== 'prototype' &&
    !Object.prototype.hasOwnProperty.call(Object.prototype, key) && !UNSAFE_KEY_PATTERN.test(key)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function parseMap<T>(value: unknown, limit: number, parseEntry: (item: unknown) => T | undefined): Record<string, T> {
  const result: Record<string, T> = {}
  if (!isPlainObject(value)) return result
  let count = 0
  for (const key in value) {
    if (!isSafeRecordKey(key)) continue
    const parsed = parseEntry(ownValue(value, key))
    if (parsed === undefined) continue
    result[key] = parsed
    if (++count === limit) break
  }
  return result
}

function parseChecked(value: unknown, limit: number): Record<string, boolean> {
  return parseMap(value, limit, item => item === true ? true : undefined)
}

export function activeChecked(checked: Record<string, boolean>): Record<string, boolean> {
  return parseChecked(checked, Infinity)
}

function parseNotes(value: unknown): Record<string, string> {
  return parseMap(value, TRACKER_MAP_LIMITS.notes, item => {
    if (typeof item !== 'string') return undefined
    const bounded = item.slice(0, MAX_NOTE_LENGTH)
    return bounded.trim() ? bounded : undefined
  })
}

function parseNestedChecked(value: unknown): Record<string, Record<string, boolean>> {
  return parseMap(value, TRACKER_MAP_LIMITS.magicCompletedByCharacter, item => {
    const spells = parseChecked(item, MAX_SPELLS_PER_CHARACTER)
    return Object.keys(spells).length ? spells : undefined
  })
}

function parseNumbers(value: unknown): Record<string, number> {
  return parseMap(value, TRACKER_MAP_LIMITS.characterLevels, item =>
    typeof item === 'number' && Number.isFinite(item) ? clampCharacterLevel(item) : undefined,
  )
}

function normalizeActiveParty(data: MasterData, requested: Record<string, boolean>): Record<string, boolean> {
  const characters = data.lookup.characters ?? []
  const selectedIds = characters
    .filter(character => ownValue(requested, character.id) === true)
    .slice(0, MAX_ACTIVE_PARTY_SIZE)
    .map(character => character.id)
  const ids = selectedIds.length > 0
    ? selectedIds
    : characters.slice(0, MAX_ACTIVE_PARTY_SIZE).map(character => character.id)
  const result: Record<string, boolean> = {}
  for (const character of characters) {
    result[character.id] = ids.includes(character.id)
  }
  return result
}

export function createDefaultTrackerState(data: MasterData): TrackerState {
  const characters = data.lookup.characters ?? []
  const learnedBlueMagic: Record<string, boolean> = { 'laser-eye': true }
  for (const ability of BLUE_MAGIC) {
    if (ability.knownByDefault) learnedBlueMagic[ability.id] = true
  }
  const characterLevels: Record<string, number> = {}
  const activeParty: Record<string, boolean> = {}
  characters.forEach((character, index) => {
    characterLevels[character.id] = 1
    activeParty[character.id] = index < MAX_ACTIVE_PARTY_SIZE
  })
  return {
    completedItems: {},
    notes: {},
    magicCompletedByCharacter: {},
    learnedGFAbilities: {},
    learnedBlueMagic,
    characterLevels,
    activeParty,
    progressionChapterId: defaultProgressionChapterId(data.chapters),
  }
}

export function parseTrackerState(value: unknown, data: MasterData): TrackerState {
  const parsed = isPlainObject(value) ? value : {}
  const defaults = createDefaultTrackerState(data)
  const raw = (field: string) => ownValue(parsed, field)
  const activeParty = raw('activeParty')
  const levels = raw('characterLevels')
  const blueMagic = raw('learnedBlueMagic')
  const characterLevels = defaults.characterLevels
  const learnedBlueMagic = defaults.learnedBlueMagic

  if (isPlainObject(levels)) {
    for (const id of Object.keys(characterLevels)) {
      const level = ownValue(levels, id)
      if (typeof level === 'number' && Number.isFinite(level)) characterLevels[id] = clampCharacterLevel(level)
    }
  }
  if (isPlainObject(blueMagic)) {
    for (const { id } of BLUE_MAGIC) {
      if (ownValue(blueMagic, id) === true) learnedBlueMagic[id] = true
    }
  }

  return {
    completedItems: parseChecked(raw('completedItems') ?? raw('checked'), TRACKER_MAP_LIMITS.completedItems),
    notes: parseNotes(raw('notes')),
    magicCompletedByCharacter: parseNestedChecked(raw('magicCompletedByCharacter')),
    learnedGFAbilities: parseChecked(raw('learnedGFAbilities'), TRACKER_MAP_LIMITS.learnedGFAbilities),
    learnedBlueMagic,
    characterLevels,
    activeParty: isPlainObject(activeParty)
      ? normalizeActiveParty(data, parseChecked(activeParty, TRACKER_MAP_LIMITS.activeParty))
      : defaults.activeParty,
    progressionChapterId: validProgressionChapterId(data.chapters, raw('progressionChapterId')),
  }
}

export function createBackupEnvelope(state: TrackerState, guideSlug = 'ff8'): TrackerBackupEnvelope {
  return {
    guideSlug,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state: {
      completedItems: activeChecked(state.completedItems),
      notes: parseNotes(state.notes),
      magicCompletedByCharacter: parseNestedChecked(state.magicCompletedByCharacter),
      learnedGFAbilities: activeChecked(state.learnedGFAbilities),
      learnedBlueMagic: {
        'laser-eye': true,
        ...activeChecked(state.learnedBlueMagic),
      },
      characterLevels: parseNumbers(state.characterLevels),
      activeParty: parseMap(state.activeParty, TRACKER_MAP_LIMITS.activeParty, item => typeof item === 'boolean' ? item : undefined),
      progressionChapterId: typeof state.progressionChapterId === 'string' ? state.progressionChapterId : '',
    },
  }
}

export function serializeBackup(state: TrackerState, guideSlug = 'ff8'): string {
  return JSON.stringify(createBackupEnvelope(state, guideSlug), null, 2)
}

function validateMap(
  value: unknown,
  label: string,
  limit: number,
  validateEntry: (entry: unknown) => void,
) {
  if (!isPlainObject(value)) throw new BackupValidationError(`Invalid "${label}" field in backup file.`)
  let count = 0
  for (const key in value) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) continue
    if (++count > limit) throw new BackupValidationError(`Too many entries in "${label}" (maximum ${limit}).`)
    if (!isSafeRecordKey(key)) throw new BackupValidationError(`Invalid key in "${label}" in backup file.`)
    validateEntry(value[key])
  }
}

export function assertValidBackupState(rawState: unknown) {
  if (!isPlainObject(rawState) || !TRACKER_STATE_KEYS.some(key => Object.prototype.hasOwnProperty.call(rawState, key))) {
    throw new BackupValidationError('Unrecognized progress data. Select an FFVIII Guide backup or legacy tracker state.')
  }
  if (Object.keys(rawState).some(key => !isSafeRecordKey(key))) {
    throw new BackupValidationError('Invalid key in backup progress data.')
  }

  for (const [field, limit] of Object.entries(MAP_LIMITS)) {
    const value = ownValue(rawState, field)
    if (value === undefined) continue
    validateMap(value, field, limit, item => {
      if (field === 'magicCompletedByCharacter') {
        validateMap(item, 'spells per character', MAX_SPELLS_PER_CHARACTER, spell => {
          if (typeof spell !== 'boolean') throw new BackupValidationError('Invalid magic completion entry in backup file.')
        })
        return
      }
      if (field === 'notes') {
        if (typeof item !== 'string') throw new BackupValidationError('Invalid note in backup file.')
        if (item.length > MAX_NOTE_LENGTH) throw new BackupValidationError('Notes cannot exceed 4,000 characters.')
        return
      }
      if (field === 'characterLevels' ? typeof item !== 'number' || !Number.isFinite(item) : typeof item !== 'boolean') {
        throw new BackupValidationError(`Invalid entry in "${field}" in backup file.`)
      }
    })
  }

  const chapter = ownValue(rawState, 'progressionChapterId')
  if (chapter !== undefined && (typeof chapter !== 'string' || chapter.length > 120)) {
    throw new BackupValidationError('Invalid "progressionChapterId" field in backup file.')
  }
}

export function parseBackupJson(
  rawText: string,
  data: MasterData,
  expectedGuideSlug = 'ff8',
): ParsedBackup {
  if (typeof rawText !== 'string' || rawText.length === 0) {
    throw new BackupValidationError('Backup data is empty. Upload or paste a valid FFVIII Guide backup JSON.')
  }
  if (rawText.length > MAX_IMPORT_BYTES || new TextEncoder().encode(rawText).byteLength > MAX_IMPORT_BYTES) {
    throw new BackupValidationError('Backup file is too large (maximum 1 MB).')
  }
  if (!rawText.trim()) {
    throw new BackupValidationError('Backup data is empty. Upload or paste a valid FFVIII Guide backup JSON.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    throw new BackupValidationError('Invalid JSON. Make sure you selected an unmodified FFVIII Guide backup file.')
  }
  if (!isPlainObject(parsed)) throw new BackupValidationError('Backup file must contain a JSON object.')
  if (Object.keys(parsed).some(key => !isSafeRecordKey(key))) {
    throw new BackupValidationError('Invalid key in backup file.')
  }

  const stateField = ownValue(parsed, 'state')
  const version = ownValue(parsed, 'schemaVersion')
  const slug = ownValue(parsed, 'guideSlug')
  let rawState: unknown = parsed
  if (stateField !== undefined || version !== undefined || slug !== undefined || ownValue(parsed, 'exportedAt') !== undefined) {
    if (slug !== expectedGuideSlug) throw new BackupValidationError('This backup is not for this guide.')
    if (version === BACKUP_SCHEMA_VERSION) {
      if (!isPlainObject(stateField)) throw new BackupValidationError('Backup "state" field is missing or invalid.')
      rawState = stateField
    } else if (version !== 1 || stateField !== undefined || ownValue(parsed, 'checked') === undefined) {
      throw new BackupValidationError('Unsupported backup schema version.')
    }
  }

  assertValidBackupState(rawState)
  const state = parseTrackerState(rawState, data)
  return {
    state,
    checkedCount: Object.keys(state.completedItems).length,
    notesCount: Object.keys(state.notes).length,
  }
}
