import { useState, useCallback, useEffect, useRef } from 'react'
import type { User } from 'firebase/auth'
import type { Chapter, MasterData, TrackerState } from '../types'
import {
  firebaseAuthErrorMessage,
  firebaseEnabled,
  GUIDE_SLUG,
  loadFirebaseAuth,
  loadFirebaseFirestore,
  type FirebaseAuthServices,
  type FirebaseFirestoreServices,
} from '../lib/firebase'
import { clampCharacterLevel, gfAbilityKey, MAX_ACTIVE_PARTY_SIZE } from '../lib/playerState'
import { BLUE_MAGIC } from '../data/blueMagic'
import { orderedStoryChapters, validProgressionChapterId } from '../lib/progression'
import {
  activeChecked,
  assertValidBackupState,
  BackupValidationError,
  createDefaultTrackerState,
  isSafeRecordKey,
  MAX_NOTE_LENGTH,
  MAX_SPELLS_PER_CHARACTER,
  ownValue,
  parseBackupJson,
  TRACKER_MAP_LIMITS,
  parseTrackerState,
  serializeBackup,
  type ParsedBackup,
} from '../lib/backup'

const STORAGE_KEY = 'ffviii-tracker-v2'
const SYNC_BASELINES_STORAGE_KEY = 'ffviii-tracker-sync-baselines-v1'
const LOCAL_PROVENANCE_STORAGE_KEY = 'ffviii-tracker-local-provenance-v1'
const MAX_STORED_BASELINES = 10
const SYNC_DEBOUNCE_MS = 1000
const SIGN_OUT_FLUSH_MS = 4000

export type AuthStatus = 'disabled' | 'loading' | 'signed-out' | 'signed-in'
export type SyncStatus =
  | 'local'
  | 'loading-cloud'
  | 'syncing'
  | 'saved'
  | 'issue'
  | 'conflict'

export type SyncConflictChoice = 'local' | 'cloud' | 'merge'

export class SyncConflictResolutionError extends Error {}

export interface TrackerAuthControl {
  user: User | null
  authStatus: AuthStatus
  syncStatus: SyncStatus
  authError: string | null
  signInWithEmail: (email: string, password: string) => Promise<void>
  createAccountWithEmail: (email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
}

export interface SyncConflict {
  uid: string
  authGeneration: number
  localState: TrackerState
  cloudState: TrackerState
  mergedState: TrackerState
  localChecked: Record<string, boolean>
  cloudChecked: Record<string, boolean>
  mergedChecked: Record<string, boolean>
  onlyLocal: string[]
  onlyCloud: string[]
  localCount: number
  cloudCount: number
  mergedCount: number
  counts: {
    local: number
    cloud: number
    merge: number
  }
  notesDiffCount: number
  playerStateDiffs: string[]
}

function checkedCount(checked: Record<string, boolean>) {
  return Object.values(checked).filter(Boolean).length
}

function checkedKeys(checked: Record<string, boolean>) {
  return Object.keys(activeChecked(checked)).sort()
}

function sameChecked(left: Record<string, boolean>, right: Record<string, boolean>) {
  if (left === right) return true
  let count = 0
  for (const key in left) {
    if (ownValue(left, key) !== true || !isSafeRecordKey(key)) continue
    if (ownValue(right, key) !== true) return false
    count += 1
  }
  for (const key in right) {
    if (ownValue(right, key) === true && isSafeRecordKey(key)) count -= 1
  }
  return count === 0
}

function normalizeNotes(notes: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(notes)) {
    if (isSafeRecordKey(key) && typeof value === 'string' && value.trim().length > 0) {
      out[key] = value.trim()
    }
  }
  return out
}

function sameNotes(left: Record<string, string>, right: Record<string, string>) {
  if (left === right) return true
  const a = normalizeNotes(left)
  const b = normalizeNotes(right)
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(key => a[key] === ownValue(b, key))
}

function countNotesDiffs(left: Record<string, string>, right: Record<string, string>) {
  const a = normalizeNotes(left)
  const b = normalizeNotes(right)
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  let diffs = 0
  for (const key of keys) {
    if (ownValue(a, key) !== ownValue(b, key)) diffs += 1
  }
  return diffs
}

function sameMagicByCharacter(
  left: Record<string, Record<string, boolean>>,
  right: Record<string, Record<string, boolean>>,
) {
  if (left === right) return true
  const leftChars = Object.entries(left)
    .filter(([key, spells]) => isSafeRecordKey(key) && checkedCount(spells ?? {}) > 0)
    .map(([key]) => key)
    .sort()
  const rightChars = Object.entries(right)
    .filter(([key, spells]) => isSafeRecordKey(key) && checkedCount(spells ?? {}) > 0)
    .map(([key]) => key)
    .sort()
  if (leftChars.length !== rightChars.length) return false
  return leftChars.every((charId, index) =>
    charId === rightChars[index] && sameChecked(left[charId] ?? {}, right[charId] ?? {}),
  )
}

function sameLevels(left: Record<string, number>, right: Record<string, number>) {
  if (left === right) return true
  const keys = new Set([
    ...Object.keys(left).filter(isSafeRecordKey),
    ...Object.keys(right).filter(isSafeRecordKey),
  ])
  for (const key of keys) {
    const leftLevel = clampCharacterLevel(ownValue(left, key) ?? 1)
    const rightLevel = clampCharacterLevel(ownValue(right, key) ?? 1)
    if (leftLevel !== rightLevel) return false
  }
  return true
}

export function sameTrackerState(left: TrackerState, right: TrackerState, chapters?: Chapter[]): boolean {
  if (left === right) return true
  return (
    sameChecked(left.completedItems, right.completedItems) &&
    sameNotes(left.notes, right.notes) &&
    sameMagicByCharacter(left.magicCompletedByCharacter, right.magicCompletedByCharacter) &&
    sameChecked(left.learnedGFAbilities, right.learnedGFAbilities) &&
    sameChecked(left.learnedBlueMagic, right.learnedBlueMagic) &&
    sameLevels(left.characterLevels, right.characterLevels) &&
    sameChecked(left.activeParty, right.activeParty) &&
    (left.progressionChapterId === right.progressionChapterId || (!!chapters &&
      validProgressionChapterId(chapters, left.progressionChapterId) === validProgressionChapterId(chapters, right.progressionChapterId)))
  )
}

function mergeCheckedMaps(
  localMap: Record<string, boolean>,
  cloudMap: Record<string, boolean>,
  baseMap?: Record<string, boolean>,
): Record<string, boolean> {
  const local = activeChecked(localMap)
  const cloud = activeChecked(cloudMap)
  if (!baseMap) {
    return activeChecked({ ...cloud, ...local })
  }
  const base = activeChecked(baseMap)
  const keys = new Set([...Object.keys(local), ...Object.keys(cloud), ...Object.keys(base)])
  const merged: Record<string, boolean> = {}
  for (const key of keys) {
    if (!isSafeRecordKey(key)) continue
    const inLocal = ownValue(local, key) === true
    const inCloud = ownValue(cloud, key) === true
    const inBase = ownValue(base, key) === true
    if ((inLocal && inCloud) || (inLocal && !inBase) || (inCloud && !inBase)) {
      merged[key] = true
    }
  }
  return merged
}

function mergeNoteText(
  localRaw: string | undefined,
  cloudRaw: string | undefined,
  baseRaw?: string | undefined,
  hasBaseline = false,
): string | null {
  const local = (localRaw ?? '').trim()
  const cloud = (cloudRaw ?? '').trim()
  if (hasBaseline) {
    const base = (baseRaw ?? '').trim()
    if (local === base && cloud !== base) {
      return cloud ? cloudRaw!.trimEnd() : null
    }
    if (cloud === base && local !== base) {
      return local ? localRaw!.trimEnd() : null
    }
  }
  if (!local && !cloud) return null
  if (!local) return cloudRaw!.trimEnd()
  if (!cloud) return localRaw!.trimEnd()
  if (local === cloud) return localRaw!.trimEnd()

  const splitParts = (text: string) =>
    text
      .split(/\r?\n---\r?\n/)
      .map(part => part.trim())
      .filter(Boolean)

  const seen = new Set<string>()
  const uniqueParts: string[] = []
  for (const part of [...splitParts(localRaw!), ...splitParts(cloudRaw!)]) {
    if (!seen.has(part)) {
      seen.add(part)
      uniqueParts.push(part)
    }
  }
  return uniqueParts.join('\n---\n')
}

function mergeActiveParty(
  localParty: Record<string, boolean>,
  cloudParty: Record<string, boolean>,
  baseParty?: Record<string, boolean>,
): Record<string, boolean> {
  const orderedKeys: string[] = []
  const seenKeys = new Set<string>()
  for (const key of [
    ...Object.keys(localParty),
    ...Object.keys(cloudParty),
    ...(baseParty ? Object.keys(baseParty) : []),
  ]) {
    if (isSafeRecordKey(key) && !seenKeys.has(key)) {
      seenKeys.add(key)
      orderedKeys.push(key)
    }
  }

  const localSelected = orderedKeys.filter(key => localParty[key] === true).slice(0, MAX_ACTIVE_PARTY_SIZE)
  const cloudSelected = orderedKeys.filter(key => cloudParty[key] === true).slice(0, MAX_ACTIVE_PARTY_SIZE)
  const defaultSelected = orderedKeys.slice(0, MAX_ACTIVE_PARTY_SIZE)

  const matchesDefault = (selected: string[]) =>
    defaultSelected.length > 0 &&
    selected.length === defaultSelected.length &&
    selected.every((key, index) => key === defaultSelected[index])

  let chosen: string[]
  if (baseParty && localSelected.length > 0 && cloudSelected.length > 0) {
    const localUnchanged = sameChecked(localParty, baseParty)
    const cloudUnchanged = sameChecked(cloudParty, baseParty)
    if (localUnchanged && !cloudUnchanged) {
      chosen = cloudSelected
    } else if (cloudUnchanged && !localUnchanged) {
      chosen = localSelected
    } else {
      chosen = matchesDefault(localSelected) && !matchesDefault(cloudSelected)
        ? cloudSelected
        : localSelected
    }
  } else if (localSelected.length === 0 && cloudSelected.length > 0) {
    chosen = cloudSelected
  } else if (cloudSelected.length === 0 && localSelected.length > 0) {
    chosen = localSelected
  } else if (localSelected.length > 0 && cloudSelected.length > 0) {
    chosen = matchesDefault(localSelected) && !matchesDefault(cloudSelected)
      ? cloudSelected
      : localSelected
  } else {
    chosen = defaultSelected
  }

  const chosenSet = new Set(chosen)
  const merged: Record<string, boolean> = {}
  for (const key of orderedKeys) {
    merged[key] = chosenSet.has(key)
  }
  return merged
}

export function mergeTrackerStates(
  localState: TrackerState,
  cloudState: TrackerState,
  chapters: Chapter[],
  baseline?: TrackerState | null,
): TrackerState {
  const hasBaseline = !!baseline
  const completedItems = mergeCheckedMaps(
    localState.completedItems,
    cloudState.completedItems,
    baseline?.completedItems,
  )

  const magicCompletedByCharacter: Record<string, Record<string, boolean>> = {}
  const magicCharIds = new Set([
    ...Object.keys(cloudState.magicCompletedByCharacter).filter(isSafeRecordKey),
    ...Object.keys(localState.magicCompletedByCharacter).filter(isSafeRecordKey),
    ...(baseline ? Object.keys(baseline.magicCompletedByCharacter).filter(isSafeRecordKey) : []),
  ])
  for (const charId of magicCharIds) {
    const mergedSpells = mergeCheckedMaps(
      ownValue(localState.magicCompletedByCharacter, charId) ?? {},
      ownValue(cloudState.magicCompletedByCharacter, charId) ?? {},
      baseline ? (ownValue(baseline.magicCompletedByCharacter, charId) ?? {}) : undefined,
    )
    if (Object.keys(mergedSpells).length > 0) {
      magicCompletedByCharacter[charId] = mergedSpells
    }
  }

  const learnedGFAbilities = mergeCheckedMaps(
    localState.learnedGFAbilities,
    cloudState.learnedGFAbilities,
    baseline?.learnedGFAbilities,
  )

  const learnedBlueMagic: Record<string, boolean> = { 'laser-eye': true }
  for (const ability of BLUE_MAGIC) {
    if (ability.knownByDefault) learnedBlueMagic[ability.id] = true
  }
  Object.assign(
    learnedBlueMagic,
    mergeCheckedMaps(
      localState.learnedBlueMagic,
      cloudState.learnedBlueMagic,
      baseline?.learnedBlueMagic,
    ),
  )

  const notes: Record<string, string> = {}
  const noteKeys = new Set([
    ...Object.keys(cloudState.notes).filter(isSafeRecordKey),
    ...Object.keys(localState.notes).filter(isSafeRecordKey),
    ...(baseline ? Object.keys(baseline.notes).filter(isSafeRecordKey) : []),
  ])
  for (const key of noteKeys) {
    const mergedNote = mergeNoteText(
      ownValue(localState.notes, key),
      ownValue(cloudState.notes, key),
      ownValue(baseline?.notes, key),
      hasBaseline,
    )
    if (mergedNote !== null) {
      notes[key] = mergedNote
    }
  }

  const characterLevels: Record<string, number> = {}
  const levelKeys = new Set([
    ...Object.keys(cloudState.characterLevels).filter(isSafeRecordKey),
    ...Object.keys(localState.characterLevels).filter(isSafeRecordKey),
    ...(baseline ? Object.keys(baseline.characterLevels).filter(isSafeRecordKey) : []),
  ])
  for (const key of levelKeys) {
    const localVal = clampCharacterLevel(ownValue(localState.characterLevels, key) ?? 1)
    const cloudVal = clampCharacterLevel(ownValue(cloudState.characterLevels, key) ?? 1)
    if (baseline) {
      const baseVal = clampCharacterLevel(ownValue(baseline.characterLevels, key) ?? 1)
      if (localVal === baseVal && cloudVal !== baseVal) {
        characterLevels[key] = cloudVal
        continue
      }
      if (cloudVal === baseVal && localVal !== baseVal) {
        characterLevels[key] = localVal
        continue
      }
    }
    characterLevels[key] = clampCharacterLevel(Math.max(localVal, cloudVal))
  }

  const activeParty = mergeActiveParty(
    localState.activeParty,
    cloudState.activeParty,
    baseline?.activeParty,
  )

  const storyChapters = orderedStoryChapters(chapters)
  const storyIndex = new Map(storyChapters.map((chapter, index) => [chapter.id, index]))
  const validLocalChapter = validProgressionChapterId(chapters, localState.progressionChapterId)
  const validCloudChapter = validProgressionChapterId(chapters, cloudState.progressionChapterId)
  let progressionChapterId: string
  if (baseline) {
    const validBaseChapter = validProgressionChapterId(chapters, baseline.progressionChapterId)
    if (validLocalChapter === validBaseChapter && validCloudChapter !== validBaseChapter) {
      progressionChapterId = validCloudChapter
    } else if (validCloudChapter === validBaseChapter && validLocalChapter !== validBaseChapter) {
      progressionChapterId = validLocalChapter
    } else {
      const localChapterIdx = storyIndex.get(validLocalChapter) ?? 0
      const cloudChapterIdx = storyIndex.get(validCloudChapter) ?? 0
      progressionChapterId = cloudChapterIdx > localChapterIdx ? validCloudChapter : validLocalChapter
    }
  } else {
    const localChapterIdx = storyIndex.get(validLocalChapter) ?? 0
    const cloudChapterIdx = storyIndex.get(validCloudChapter) ?? 0
    progressionChapterId = cloudChapterIdx > localChapterIdx ? validCloudChapter : validLocalChapter
  }

  return {
    completedItems,
    notes,
    magicCompletedByCharacter,
    learnedGFAbilities,
    learnedBlueMagic,
    characterLevels,
    activeParty,
    progressionChapterId,
  }
}

function difference(left: Record<string, boolean>, right: Record<string, boolean>) {
  const rightActive = activeChecked(right)
  return checkedKeys(left).filter(key => !rightActive[key])
}

function countNestedMagic(magicByChar: Record<string, Record<string, boolean>>) {
  let total = 0
  for (const spells of Object.values(magicByChar)) {
    total += checkedCount(spells ?? {})
  }
  return total
}

function buildPlayerStateDiffs(
  localState: TrackerState,
  cloudState: TrackerState,
  data: MasterData,
): string[] {
  const diffs: string[] = []
  const chapterById = new Map(data.chapters.map(chapter => [chapter.id, chapter.title]))
  const charById = new Map((data.lookup.characters ?? []).map(character => [character.id, character.name]))

  if (localState.progressionChapterId !== cloudState.progressionChapterId) {
    const localTitle = chapterById.get(localState.progressionChapterId) ?? localState.progressionChapterId
    const cloudTitle = chapterById.get(cloudState.progressionChapterId) ?? cloudState.progressionChapterId
    diffs.push(`Story progression: Local "${localTitle}" vs Cloud "${cloudTitle}"`)
  }

  if (!sameChecked(localState.activeParty, cloudState.activeParty)) {
    const formatParty = (party: Record<string, boolean>) =>
      checkedKeys(party)
        .map(id => charById.get(id) ?? id)
        .join(', ') || 'None'
    diffs.push(`Active party: Local (${formatParty(localState.activeParty)}) vs Cloud (${formatParty(cloudState.activeParty)})`)
  }

  if (!sameLevels(localState.characterLevels, cloudState.characterLevels)) {
    const levelKeys = new Set([
      ...Object.keys(localState.characterLevels).filter(isSafeRecordKey),
      ...Object.keys(cloudState.characterLevels).filter(isSafeRecordKey),
    ])
    let differing = 0
    for (const key of levelKeys) {
      if (clampCharacterLevel(localState.characterLevels[key] ?? 1) !== clampCharacterLevel(cloudState.characterLevels[key] ?? 1)) {
        differing += 1
      }
    }
    diffs.push(`Character levels differ for ${differing} character${differing === 1 ? '' : 's'}`)
  }

  if (!sameMagicByCharacter(localState.magicCompletedByCharacter, cloudState.magicCompletedByCharacter)) {
    const localSpells = countNestedMagic(localState.magicCompletedByCharacter)
    const cloudSpells = countNestedMagic(cloudState.magicCompletedByCharacter)
    diffs.push(`Magic stock: Local ${localSpells} vs Cloud ${cloudSpells} completed spell slots`)
  }

  if (!sameChecked(localState.learnedGFAbilities, cloudState.learnedGFAbilities)) {
    const localGF = checkedCount(localState.learnedGFAbilities)
    const cloudGF = checkedCount(cloudState.learnedGFAbilities)
    diffs.push(`GF abilities: Local ${localGF} vs Cloud ${cloudGF} learned`)
  }

  if (!sameChecked(localState.learnedBlueMagic, cloudState.learnedBlueMagic)) {
    const localBlue = checkedCount(localState.learnedBlueMagic)
    const cloudBlue = checkedCount(cloudState.learnedBlueMagic)
    diffs.push(`Blue Magic: Local ${localBlue} vs Cloud ${cloudBlue} learned`)
  }

  return diffs
}

function toConflict(
  localState: TrackerState,
  cloudState: TrackerState,
  data: MasterData,
  uid: string,
  authGeneration: number,
  baseline?: TrackerState | null,
): SyncConflict {
  const mergedState = mergeTrackerStates(localState, cloudState, data.chapters, baseline)
  const localChecked = activeChecked(localState.completedItems)
  const cloudChecked = activeChecked(cloudState.completedItems)
  const mergedChecked = activeChecked(mergedState.completedItems)
  const localCount = checkedCount(localChecked)
  const cloudCount = checkedCount(cloudChecked)
  const mergedCount = checkedCount(mergedChecked)

  return {
    uid,
    authGeneration,
    localState,
    cloudState,
    mergedState,
    localChecked,
    cloudChecked,
    mergedChecked,
    onlyLocal: difference(localChecked, cloudChecked),
    onlyCloud: difference(cloudChecked, localChecked),
    localCount,
    cloudCount,
    mergedCount,
    counts: {
      local: localCount,
      cloud: cloudCount,
      merge: mergedCount,
    },
    notesDiffCount: countNotesDiffs(localState.notes, cloudState.notes),
    playerStateDiffs: buildPlayerStateDiffs(localState, cloudState, data),
  }
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function loadState(data: MasterData): TrackerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultTrackerState(data)
    return parseTrackerState(JSON.parse(raw), data)
  } catch {
    return createDefaultTrackerState(data)
  }
}

interface SyncMetadataStore {
  baselines: Record<string, unknown>
  localProvenance: {
    ownerUid: string
    snapshot: unknown
  } | null
}

export interface LocalProvenance {
  ownerUid: string
  snapshot: TrackerState
}

export type CloudReconciliationAction =
  | { kind: 'matched' }
  | { kind: 'upload-local' }
  | { kind: 'hydrate-cloud' }
  | { kind: 'conflict'; baseline: TrackerState | null }

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function readSyncMetadataStore(): SyncMetadataStore {
  const baselines: Record<string, unknown> = Object.create(null)
  try {
    const raw = localStorage.getItem(SYNC_BASELINES_STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isRecordObject(parsed)) {
        if (isRecordObject(parsed.baselines)) Object.assign(baselines, parsed.baselines)
        return { baselines, localProvenance: readProvenance(parsed.localProvenance) }
      }
    }
  } catch {
    // Restricted storage or a corrupt baseline cannot establish ownership.
  }
  return { baselines, localProvenance: null }
}

function readProvenance(value: unknown): SyncMetadataStore['localProvenance'] {
  if (isRecordObject(value) && typeof value.ownerUid === 'string' && value.ownerUid && isRecordObject(value.snapshot)) {
    return { ownerUid: value.ownerUid, snapshot: value.snapshot }
  }
  return null
}

function writeSyncMetadataStore(store: SyncMetadataStore) {
  try {
    localStorage.setItem(SYNC_BASELINES_STORAGE_KEY, JSON.stringify(store))
  } catch (error) {
    console.warn('Unable to store sync metadata:', errorMessage(error, 'Storage unavailable.'))
  }
}

function loadLocalProvenance(data: MasterData, metadata?: SyncMetadataStore): LocalProvenance | null {
  try {
    const raw = localStorage.getItem(LOCAL_PROVENANCE_STORAGE_KEY)
    const stored = raw === null
      ? (metadata ?? readSyncMetadataStore()).localProvenance
      : readProvenance(JSON.parse(raw))
    return stored ? { ownerUid: stored.ownerUid, snapshot: parseTrackerState(stored.snapshot, data) } : null
  } catch {
    return null
  }
}

function loadInitialTrackerState(data: MasterData): { state: TrackerState; ownerUid: string | null } {
  const state = loadState(data)
  const provenance = loadLocalProvenance(data)
  const ownerUid =
    provenance && sameTrackerState(provenance.snapshot, state, data.chapters)
      ? provenance.ownerUid
      : null
  return { state, ownerUid }
}

function persistLocalState(state: TrackerState, ownerUid: string | null) {
  try {
    const snapshot = JSON.stringify(state)
    localStorage.setItem(STORAGE_KEY, snapshot)
    // Provenance binds ownership to this local snapshot, not to the last cloud acknowledgement.
    // Keep it separate so typing a note never parses or re-serializes every account's baseline.
    if (ownerUid) {
      localStorage.setItem(LOCAL_PROVENANCE_STORAGE_KEY, `{"ownerUid":${JSON.stringify(ownerUid)},"snapshot":${snapshot}}`)
    } else if (localStorage.getItem(LOCAL_PROVENANCE_STORAGE_KEY) !== 'null') {
      localStorage.setItem(LOCAL_PROVENANCE_STORAGE_KEY, 'null')
    }
  } catch (error) {
    console.warn('Unable to write local progress:', errorMessage(error, 'Storage unavailable.'))
  }
}

function saveSyncedBaseline(uid: string, state: TrackerState) {
  const store = readSyncMetadataStore()
  delete store.baselines[uid]
  const keys = Object.keys(store.baselines)
  while (keys.length >= MAX_STORED_BASELINES) {
    const oldest = keys.shift()
    if (oldest) delete store.baselines[oldest]
  }
  store.baselines[uid] = state
  writeSyncMetadataStore(store)
}

export function reconcileCloudState(params: {
  uid: string
  localState: TrackerState
  cloudState: TrackerState
  hasCloudStateField: boolean
  baseline: TrackerState | null
  localOwnerUid: string | null
  persistedProvenance: LocalProvenance | null
  data: MasterData
}): CloudReconciliationAction {
  const {
    uid,
    localState,
    cloudState,
    hasCloudStateField,
    baseline,
    localOwnerUid,
    persistedProvenance,
    data,
  } = params

  const localDescendsFromUid =
    localOwnerUid === uid &&
    persistedProvenance !== null &&
    persistedProvenance.ownerUid === uid &&
    sameTrackerState(persistedProvenance.snapshot, localState, data.chapters)

  const effectiveBaseline = localDescendsFromUid ? baseline : null
  if (sameTrackerState(localState, cloudState, data.chapters)) return { kind: 'matched' }
  if (effectiveBaseline) {
    if (sameTrackerState(cloudState, effectiveBaseline, data.chapters)) return { kind: 'upload-local' }
    if (sameTrackerState(localState, effectiveBaseline, data.chapters)) return { kind: 'hydrate-cloud' }
    // An empty save may mean one device intentionally reset, not that it has never played.
    return { kind: 'conflict', baseline: effectiveBaseline }
  }

  const defaults = createDefaultTrackerState(data)
  const localHasProgress = !sameTrackerState(localState, defaults, data.chapters)
  const cloudHasProgress = !sameTrackerState(cloudState, defaults, data.chapters)
  const localBelongsToOtherUser =
    (localOwnerUid !== null && localOwnerUid !== uid) ||
    (persistedProvenance !== null &&
      persistedProvenance.ownerUid !== uid &&
      sameTrackerState(persistedProvenance.snapshot, localState, data.chapters))

  if (!localHasProgress && cloudHasProgress) {
    return { kind: 'hydrate-cloud' }
  }
  if (localHasProgress && !cloudHasProgress && !localBelongsToOtherUser) {
    return { kind: 'upload-local' }
  }
  if (
    !hasCloudStateField &&
    sameChecked(localState.completedItems, cloudState.completedItems) &&
    !localBelongsToOtherUser
  ) {
    return { kind: 'upload-local' }
  }
  return { kind: 'conflict', baseline: null }
}

interface CloudSession {
  uid: string
  firestore: FirebaseFirestoreServices | null
  baseline: TrackerState | null
  dirty: boolean
  leaving: boolean
  resolving: boolean
}

export function useTracker(data: MasterData) {
  const [initialLoad] = useState(() => loadInitialTrackerState(data))
  const [state, setState] = useState<TrackerState>(initialLoad.state)
  const [user, setUser] = useState<User | null>(null)
  const [authStatus, setAuthStatus] = useState<AuthStatus>(firebaseEnabled ? 'loading' : 'disabled')
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local')
  const [authError, setAuthError] = useState<string | null>(null)
  const [syncConflict, setSyncConflict] = useState<SyncConflict | null>(null)
  const [authGeneration, setAuthGeneration] = useState(0)

  const dataRef = useRef(data)
  dataRef.current = data
  const stateRef = useRef(state)
  const localOwnerUidRef = useRef<string | null>(initialLoad.ownerUid)
  const sessionRef = useRef<CloudSession | null>(null)
  const syncStatusRef = useRef<SyncStatus>(syncStatus)
  const syncBlockedRef = useRef(true)
  const conflictRef = useRef<SyncConflict | null>(null)
  const authReadyRef = useRef(!firebaseEnabled)
  const authGenRef = useRef(0)
  const signingOutRef = useRef(false)
  const inFlightSaveRef = useRef<Map<string, Promise<void>> | null>(null)
  const debounceRef = useRef<number | null>(null)

  const updateSyncStatus = useCallback((next: SyncStatus) => {
    syncStatusRef.current = next
    setSyncStatus(next)
  }, [])

  const updateConflict = useCallback((next: SyncConflict | null) => {
    conflictRef.current = next
    setSyncConflict(next)
  }, [])

  const clearDebounce = useCallback(() => {
    if (debounceRef.current === null) return
    window.clearTimeout(debounceRef.current)
    debounceRef.current = null
  }, [])

  const applyLocalState = useCallback((nextState: TrackerState, ownerUid = localOwnerUidRef.current) => {
    const changed = stateRef.current !== nextState
    if (!changed && localOwnerUidRef.current === ownerUid) return
    stateRef.current = nextState
    localOwnerUidRef.current = ownerUid
    persistLocalState(nextState, ownerUid)
    if (changed) setState(nextState)
  }, [])

  const applySyncedState = useCallback((session: CloudSession, snapshot: TrackerState, localState = snapshot) => {
    session.baseline = snapshot
    session.dirty = false
    applyLocalState(localState, session.uid)
    saveSyncedBaseline(session.uid, snapshot)
    syncBlockedRef.current = false
    updateConflict(null)
    updateSyncStatus('saved')
  }, [applyLocalState, updateConflict, updateSyncStatus])

  const runCloudWrite = useCallback(async (session: CloudSession, write: () => Promise<void>) => {
    // A signed-out user's offline write may not settle until that same user signs in again.
    // Serialize writes and their acknowledgement updates per guide document, not across accounts.
    const writes = inFlightSaveRef.current ??= new Map()
    for (let pending = writes.get(session.uid); pending; pending = writes.get(session.uid)) {
      await pending.catch(() => undefined)
    }
    if (sessionRef.current !== session || session.leaving) return
    const promise = write()
    writes.set(session.uid, promise)
    try {
      await promise
    } finally {
      writes.delete(session.uid)
    }
  }, [])

  const flushPendingCloudSave = useCallback(async (session: CloudSession) => {
    if (sessionRef.current !== session) return
    clearDebounce()
    await runCloudWrite(session, async () => {
      if (!session.dirty || syncBlockedRef.current || !session.firestore) return
      const snapshot = stateRef.current
      if (session.baseline && sameTrackerState(snapshot, session.baseline, dataRef.current.chapters)) {
        session.dirty = false
        updateSyncStatus('saved')
        return
      }

      updateSyncStatus('syncing')
      try {
        await session.firestore.writeState(session.uid, snapshot)
      } catch (error) {
        if (sessionRef.current === session) updateSyncStatus('issue')
        throw error
      }
      if (sessionRef.current !== session) return
      session.baseline = snapshot
      saveSyncedBaseline(session.uid, snapshot)
      session.dirty = stateRef.current !== snapshot
      if (!session.dirty) updateSyncStatus('saved')
    })
  }, [clearDebounce, runCloudWrite, updateSyncStatus])

  const editLocalState = useCallback((edit: (current: TrackerState) => TrackerState) => {
    // The conflict preview and its pending write must use the same local snapshot.
    if (conflictRef.current) return false
    const current = stateRef.current
    const next = edit(current)
    if (next === current) return false
    applyLocalState(next)

    const session = sessionRef.current
    if (session && !syncBlockedRef.current) {
      session.dirty = true
      if (!session.leaving) {
        updateSyncStatus('syncing')
        clearDebounce()
        debounceRef.current = window.setTimeout(() => {
          void flushPendingCloudSave(session).catch(error => {
            console.error('Cloud progress save failed:', errorMessage(error, 'Unknown Firebase error.'))
          })
        }, SYNC_DEBOUNCE_MS)
      }
    }
    return true
  }, [applyLocalState, clearDebounce, flushPendingCloudSave, updateSyncStatus])

  useEffect(() => {
    if (!firebaseEnabled) return
    let active = true
    let unsubscribe: (() => void) | undefined

    async function loadSession(nextUser: User | null) {
      const gen = ++authGenRef.current
      authReadyRef.current = true
      syncBlockedRef.current = true
      const session: CloudSession | null = nextUser
        ? { uid: nextUser.uid, firestore: null, baseline: null, dirty: false, leaving: false, resolving: false }
        : null
      sessionRef.current = session
      clearDebounce()
      setAuthGeneration(gen)
      setUser(nextUser)
      setAuthError(null)
      updateConflict(null)
      setAuthStatus(session ? 'signed-in' : 'signed-out')
      updateSyncStatus(session ? 'loading-cloud' : 'local')
      if (!session) return

      try {
        const firestore = await loadFirebaseFirestore()
        const inFlight = inFlightSaveRef.current?.get(session.uid)
        if (inFlight) await inFlight.catch(() => undefined)
        if (sessionRef.current !== session) return
        const snapshot = await firestore.readState(session.uid)
        if (sessionRef.current !== session) return
        if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
          throw new Error('Cloud progress could not be confirmed by the server.')
        }
        session.firestore = firestore

        const currentData = dataRef.current
        const cloudData = snapshot.data() ?? {}
        const rawCloudState: unknown = ownValue(cloudData, 'state')
        const hasCloudStateField = isRecordObject(rawCloudState)
        const cloudState = parseTrackerState(hasCloudStateField ? rawCloudState : cloudData, currentData)
        const localState = stateRef.current
        const metadata = readSyncMetadataStore()
        const rawBaseline = ownValue(metadata.baselines, session.uid)
        const baseline = isRecordObject(rawBaseline) ? parseTrackerState(rawBaseline, currentData) : null
        const action = reconcileCloudState({
          uid: session.uid,
          localState,
          cloudState,
          hasCloudStateField,
          baseline,
          localOwnerUid: localOwnerUidRef.current,
          persistedProvenance: loadLocalProvenance(currentData, metadata),
          data: currentData,
        })

        if (action.kind === 'matched' || action.kind === 'hydrate-cloud') {
          applySyncedState(session, cloudState, action.kind === 'matched' ? localState : cloudState)
        } else if (action.kind === 'upload-local') {
          session.baseline = cloudState
          session.dirty = true
          applyLocalState(localState, session.uid)
          saveSyncedBaseline(session.uid, cloudState)
          syncBlockedRef.current = false
          updateSyncStatus('syncing')
          void flushPendingCloudSave(session).catch(error => {
            console.error('Initial cloud progress save failed:', errorMessage(error, 'Unknown Firebase error.'))
          })
        } else {
          updateConflict(toConflict(localState, cloudState, currentData, session.uid, gen, action.baseline))
          updateSyncStatus('conflict')
        }
      } catch (error) {
        if (sessionRef.current !== session) return
        syncBlockedRef.current = true
        console.error('Cloud progress load failed:', errorMessage(error, 'Unknown Firebase error.'))
        updateSyncStatus('issue')
      }
    }

    void loadFirebaseAuth().then(services => {
      if (active) unsubscribe = services.subscribe(nextUser => {
        if (active) void loadSession(nextUser)
      })
    }).catch(error => {
      if (!active) return
      authReadyRef.current = true
      setAuthStatus('signed-out')
      setAuthError('Cloud sign-in could not start. Reload the page to try again.')
      console.error('Cloud sign-in could not start:', errorMessage(error, 'Unknown Firebase error.'))
    })

    return () => {
      active = false
      authGenRef.current += 1
      sessionRef.current = null
      clearDebounce()
      unsubscribe?.()
    }
  }, [applyLocalState, applySyncedState, clearDebounce, flushPendingCloudSave, updateConflict, updateSyncStatus])

  useEffect(() => {
    if (!firebaseEnabled) return

    const flushOnLeave = () => {
      const session = sessionRef.current
      if (!session?.dirty) return
      void flushPendingCloudSave(session).catch(error => {
        console.error('Cloud progress flush failed:', errorMessage(error, 'Unknown Firebase error.'))
      })
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushOnLeave()
    }
    window.addEventListener('pagehide', flushOnLeave)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('pagehide', flushOnLeave)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [flushPendingCloudSave])

  const setCheck = useCallback((key: string, next?: boolean) => {
    if (!isSafeRecordKey(key)) return
    editLocalState(current => {
      const currentlyChecked = ownValue(current.completedItems, key) === true
      const nextChecked = next ?? !currentlyChecked
      if (nextChecked === currentlyChecked || (nextChecked && Object.keys(current.completedItems).length >= TRACKER_MAP_LIMITS.completedItems)) return current
      const completedItems = { ...current.completedItems }
      if (nextChecked) completedItems[key] = true
      else delete completedItems[key]
      return { ...current, completedItems }
    })
  }, [editLocalState])

  const toggleItem = useCallback((id: string) => {
    setCheck(id)
  }, [setCheck])

  const isCompleted = useCallback((id: string) => {
    return ownValue(state.completedItems, id) === true
  }, [state.completedItems])

  const setMagicCompleted = useCallback((characterId: string, spellId: string, next?: boolean) => {
    if (!isSafeRecordKey(characterId) || !isSafeRecordKey(spellId)) return
    editLocalState(current => {
      const currentCharacter = ownValue(current.magicCompletedByCharacter, characterId)
      const completed = ownValue(currentCharacter, spellId) === true
      const nextCompleted = next ?? !completed
      if (nextCompleted === completed || (nextCompleted && (currentCharacter
        ? Object.keys(currentCharacter).length >= MAX_SPELLS_PER_CHARACTER
        : Object.keys(current.magicCompletedByCharacter).length >= TRACKER_MAP_LIMITS.magicCompletedByCharacter))) return current
      const characterCompleted = { ...currentCharacter }
      if (nextCompleted) characterCompleted[spellId] = true
      else delete characterCompleted[spellId]
      const nextMagic = { ...current.magicCompletedByCharacter }
      if (Object.keys(characterCompleted).length > 0) {
        nextMagic[characterId] = characterCompleted
      } else {
        delete nextMagic[characterId]
      }
      return {
        ...current,
        magicCompletedByCharacter: nextMagic,
      }
    })
  }, [editLocalState])

  const setGFAbilityLearned = useCallback((gfId: string, abilityName: string, next?: boolean) => {
    const key = gfAbilityKey(gfId, abilityName)
    if (!isSafeRecordKey(key)) return
    editLocalState(current => {
      const learned = ownValue(current.learnedGFAbilities, key) === true
      const nextLearned = next ?? !learned
      if (nextLearned === learned || (nextLearned && Object.keys(current.learnedGFAbilities).length >= TRACKER_MAP_LIMITS.learnedGFAbilities)) return current
      const learnedGFAbilities = { ...current.learnedGFAbilities }
      if (nextLearned) learnedGFAbilities[key] = true
      else delete learnedGFAbilities[key]
      return { ...current, learnedGFAbilities }
    })
  }, [editLocalState])

  const setBlueMagicLearned = useCallback((abilityId: string, next?: boolean) => {
    const ability = BLUE_MAGIC.find(candidate => candidate.id === abilityId)
    if (!ability || ability.knownByDefault) return
    editLocalState(current => {
      const learned = ownValue(current.learnedBlueMagic, abilityId) === true
      const nextLearned = next ?? !learned
      if (learned === nextLearned) return current
      const learnedBlueMagic = { ...current.learnedBlueMagic }
      if (nextLearned) learnedBlueMagic[abilityId] = true
      else delete learnedBlueMagic[abilityId]
      return { ...current, learnedBlueMagic }
    })
  }, [editLocalState])

  const setCharacterLevel = useCallback((characterId: string, level: number) => {
    editLocalState(current => {
      const existingLevel = ownValue(current.characterLevels, characterId)
      const nextLevel = clampCharacterLevel(level)
      if (existingLevel === undefined || existingLevel === nextLevel) return current
      return { ...current, characterLevels: { ...current.characterLevels, [characterId]: nextLevel } }
    })
  }, [editLocalState])

  const setActiveCharacter = useCallback((characterId: string, next?: boolean) => {
    return editLocalState(current => {
      const active = ownValue(current.activeParty, characterId)
      if (active === undefined) return current
      const nextActive = next ?? !active
      if (nextActive === active) return current
      const activeCount = Object.values(current.activeParty).filter(Boolean).length
      if ((nextActive && activeCount >= MAX_ACTIVE_PARTY_SIZE) || (!nextActive && activeCount <= 1)) return current
      return { ...current, activeParty: { ...current.activeParty, [characterId]: nextActive } }
    })
  }, [editLocalState])

  const setProgressionChapter = useCallback((chapterId: string) => {
    const validId = validProgressionChapterId(dataRef.current.chapters, chapterId)
    editLocalState(current => current.progressionChapterId === validId ? current : { ...current, progressionChapterId: validId })
  }, [editLocalState])

  const updateNote = useCallback((id: string, value: string) => {
    if (!isSafeRecordKey(id)) return
    const boundedValue = value.slice(0, MAX_NOTE_LENGTH)
    editLocalState(current => {
      const prior = ownValue(current.notes, id)
      if ((prior ?? '') === boundedValue || (prior === undefined && Object.keys(current.notes).length >= TRACKER_MAP_LIMITS.notes)) return current
      const notes = { ...current.notes }
      if (boundedValue) notes[id] = boundedValue
      else delete notes[id]
      return { ...current, notes }
    })
  }, [editLocalState])

  const deleteNote = useCallback((id: string) => {
    updateNote(id, '')
  }, [updateNote])

  const getProgress = useCallback((
    category: 'achievements' | 'missables' | 'gfs' | 'cards' | 'chapter',
    masterData: MasterData,
    chapterId?: string,
  ): number => {
    let ids: string[] = []

    if (category === 'achievements') {
      ids = masterData.chapters
        .flatMap(ch => ch.checkpoints)
        .filter(cp => cp.type === 'achievement')
        .map(cp => cp.id)
    } else if (category === 'missables') {
      ids = masterData.chapters
        .flatMap(ch => ch.checkpoints)
        .filter(cp => cp.type === 'missable')
        .map(cp => cp.id)
    } else if (category === 'gfs') {
      ids = masterData.lookup.gfs.map(g => g.id)
    } else if (category === 'cards') {
      ids = masterData.lookup.cards.map(c => c.id)
    } else if (category === 'chapter' && chapterId) {
      const ch = masterData.chapters.find(c => c.id === chapterId)
      ids = ch?.checkpoints.map(cp => cp.id) ?? []
    }

    if (!ids.length) return 0
    const done = ids.filter(id => state.completedItems[id]).length
    return Math.round((done / ids.length) * 100)
  }, [state.completedItems])

  const exportBackupJson = useCallback(() => {
    return serializeBackup(stateRef.current, GUIDE_SLUG)
  }, [])

  const checkRestoreAllowed = useCallback((expectedAuthGen?: number) => {
    if (expectedAuthGen !== undefined && expectedAuthGen !== authGenRef.current) return false
    if (!authReadyRef.current || syncStatusRef.current === 'loading-cloud') {
      throw new BackupValidationError('Cloud progress is still loading. Try again in a moment.')
    }
    if (conflictRef.current) {
      throw new BackupValidationError('Choose which progress to keep before restoring or resetting progress.')
    }
    if (signingOutRef.current || sessionRef.current?.leaving) {
      throw new BackupValidationError('Sign-out is still in progress. Try again in a moment.')
    }
    return true
  }, [])

  const importBackupJson = useCallback((rawText: string, expectedAuthGen?: number): ParsedBackup | null => {
    if (!checkRestoreAllowed(expectedAuthGen)) return null
    const parsed = parseBackupJson(rawText, dataRef.current, GUIDE_SLUG)
    editLocalState(() => parsed.state)
    return parsed
  }, [checkRestoreAllowed, editLocalState])

  const resetAllProgress = useCallback((expectedAuthGen?: number): boolean => {
    if (!checkRestoreAllowed(expectedAuthGen)) return false
    editLocalState(() => createDefaultTrackerState(dataRef.current))
    return true
  }, [checkRestoreAllowed, editLocalState])

  const resetAll = useCallback(() => {
    resetAllProgress()
  }, [resetAllProgress])

  const runAuthAction = useCallback(async (run: (services: FirebaseAuthServices) => Promise<unknown>, fallback: string) => {
    const gen = authGenRef.current
    setAuthError(null)
    try {
      if (!firebaseEnabled) throw new Error('Cloud sync is not configured.')
      await run(await loadFirebaseAuth())
    } catch (error) {
      const message = firebaseAuthErrorMessage(error, fallback)
      if (gen === authGenRef.current) setAuthError(message)
      throw new Error(message)
    }
  }, [])

  const signInWithEmail = useCallback((email: string, password: string) => {
    return runAuthAction(services => services.signInWithEmail(email.trim(), password), 'Unable to sign in. Try again.')
  }, [runAuthAction])

  const createAccountWithEmail = useCallback((email: string, password: string) => {
    return runAuthAction(services => services.createAccount(email.trim(), password), 'Unable to create your account. Try again.')
  }, [runAuthAction])

  const resetPassword = useCallback((email: string) => {
    return runAuthAction(services => services.resetPassword(email.trim()), 'Unable to send a reset email. Try again.')
  }, [runAuthAction])

  const signInWithGoogle = useCallback(() => {
    return runAuthAction(services => services.signInWithGoogle(), 'Unable to continue with Google. Try again.')
  }, [runAuthAction])

  const signOut = useCallback(async () => {
    const session = sessionRef.current
    if (!session || session.leaving || signingOutRef.current) return
    signingOutRef.current = true
    let timeout: number | undefined
    try {
      const flush = async () => {
        do {
          await flushPendingCloudSave(session)
        } while (sessionRef.current === session && session.dirty && !session.leaving && !syncBlockedRef.current)
      }
      try {
        await Promise.race([
          flush(),
          new Promise<void>(resolve => { timeout = window.setTimeout(resolve, SIGN_OUT_FLUSH_MS) }),
        ])
      } catch (error) {
        console.error('Could not save to the cloud before signing out:', errorMessage(error, 'Unknown Firebase error.'))
      } finally {
        window.clearTimeout(timeout)
      }
      if (sessionRef.current !== session) return
      // Firestore may still be waiting for an acknowledgement while offline. Local edits are already persisted.
      session.leaving = true
      clearDebounce()
      await runAuthAction(services => services.signOut(), 'Unable to sign out. Try again.')
    } catch (error) {
      session.leaving = false
      throw error
    } finally {
      signingOutRef.current = false
    }
  }, [clearDebounce, flushPendingCloudSave, runAuthAction])

  const resolveSyncConflict = useCallback(async (choice: SyncConflictChoice) => {
    const session = sessionRef.current
    const conflict = conflictRef.current
    if (!session || !conflict || session.resolving || session.leaving) return
    session.resolving = true
    try {
      const nextState = choice === 'cloud' ? conflict.cloudState : choice === 'local' ? conflict.localState : conflict.mergedState
      if (choice === 'cloud') {
        applySyncedState(session, nextState)
        return
      }
      await runCloudWrite(session, async () => {
        if (!session.firestore) return
        try {
          assertValidBackupState(nextState)
        } catch (error) {
          if (error instanceof BackupValidationError) {
            throw new SyncConflictResolutionError('The combined save exceeds the guide’s progress limits. Choose Keep Local or Keep Cloud.')
          }
          throw error
        }
        updateSyncStatus('syncing')
        try {
          await session.firestore.writeState(session.uid, nextState)
        } catch (error) {
          if (sessionRef.current !== session) return
          console.error('Could not apply cloud progress choice:', errorMessage(error, 'Unknown Firebase error.'))
          updateSyncStatus('conflict')
          throw new SyncConflictResolutionError('Could not save your choice to the cloud. Your progress has not changed. Try again.')
        }
        if (sessionRef.current === session) applySyncedState(session, nextState)
      })
    } finally {
      session.resolving = false
    }
  }, [applySyncedState, runCloudWrite, updateSyncStatus])

  return {
    state,
    checked: state.completedItems,
    setCheck,
    toggleItem,
    isCompleted,
    setMagicCompleted,
    setGFAbilityLearned,
    setBlueMagicLearned,
    setCharacterLevel,
    setActiveCharacter,
    setProgressionChapter,
    getProgress,
    updateNote,
    deleteNote,
    resetAll,
    exportBackupJson,
    importBackupJson,
    resetAllProgress,
    authGeneration,
    user,
    authStatus,
    syncStatus,
    authError,
    syncConflict,
    signInWithEmail,
    createAccountWithEmail,
    resetPassword,
    signInWithGoogle,
    signOut,
    resolveSyncConflict,
  }
}
