// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { User } from 'firebase/auth'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import masterDataRaw from '../src/data/ff8_master.json'
import type { MasterData, TrackerState } from '../src/types'
import { createDefaultTrackerState, parseBackupJson } from '../src/lib/backup'
import { firebaseAuthErrorMessage } from '../src/lib/firebase'
import type * as FirebaseModule from '../src/lib/firebase'
import { mergeTrackerStates, reconcileCloudState, sameTrackerState, useTracker } from '../src/hooks/useTracker'
import { AuthControl } from '../src/components/ui/AuthControl'
import { BackupModal, type BackupModalProps } from '../src/components/ui/BackupModal'
import { SyncConflictModal } from '../src/components/ui/SyncConflictModal'

const firebase = vi.hoisted(() => ({
  subscribe: vi.fn(),
  readState: vi.fn(),
  writeState: vi.fn(),
  signInWithEmail: vi.fn(),
  signInWithGoogle: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('../src/lib/firebase', async importOriginal => ({
  ...(await importOriginal<typeof FirebaseModule>()),
  firebaseEnabled: true,
  GUIDE_SLUG: 'ff8',
  loadFirebaseAuth: async () => firebase,
  loadFirebaseFirestore: async () => firebase,
}))

const data = masterDataRaw as unknown as MasterData
const squall = 'character-squall-leonheart'
const localKey = 'ffviii-tracker-v2'
const baselineKey = 'ffviii-tracker-sync-baselines-v1'
const account = { uid: 'player-one', email: 'one@example.test' } as User
const otherAccount = { uid: 'player-two', email: 'two@example.test' } as User

describe('FFVIII full-state sync merge & 3-way baseline conflict resolution', () => {
  it('merges all player-state fields', () => {
    const local = createDefaultTrackerState(data)
    local.completedItems['ach-ifrit'] = true
    local.notes['global:priorities'] = 'Farm Dino Bones'
    local.magicCompletedByCharacter[squall] = { 'spell-fire': true }
    const [leader, , , reserve] = data.lookup.characters!
    local.activeParty[leader.id] = false
    local.activeParty[reserve.id] = true
    local.learnedGFAbilities['gf-ifrit:Ammo-RF'] = true
    local.learnedBlueMagic['acid'] = true
    local.characterLevels['character-squall-leonheart'] = 18
    local.progressionChapterId = 'd1-the-timber-mission'

    const cloud = createDefaultTrackerState(data)
    cloud.completedItems['ach-siren'] = true
    cloud.notes['global:priorities'] = 'Win Quistis card'
    cloud.notes['chapter:d2-battle-of-the-gardens'] = 'Draw Alexander from Edea'
    cloud.magicCompletedByCharacter[squall] = { 'spell-blizzard': true }
    cloud.learnedGFAbilities['gf-siren:L Mag-RF'] = true
    cloud.learnedBlueMagic['degenerator'] = true
    cloud.characterLevels['character-squall-leonheart'] = 32
    cloud.progressionChapterId = 'd2-battle-of-the-gardens'

    expect(sameTrackerState(local, cloud, data.chapters)).toBe(false)

    const merged = mergeTrackerStates(local, cloud, data.chapters)
    expect(merged.completedItems['ach-ifrit']).toBe(true)
    expect(merged.completedItems['ach-siren']).toBe(true)
    expect(merged.notes['global:priorities']).toContain('Farm Dino Bones')
    expect(merged.notes['global:priorities']).toContain('Win Quistis card')
    expect(merged.notes['chapter:d2-battle-of-the-gardens']).toBe('Draw Alexander from Edea')
    expect(merged.magicCompletedByCharacter[squall]).toEqual({ 'spell-fire': true, 'spell-blizzard': true })
    expect(merged.activeParty).toEqual(local.activeParty)
    expect(merged.learnedGFAbilities['gf-ifrit:Ammo-RF']).toBe(true)
    expect(merged.learnedGFAbilities['gf-siren:L Mag-RF']).toBe(true)
    expect(merged.learnedBlueMagic['acid']).toBe(true)
    expect(merged.learnedBlueMagic['degenerator']).toBe(true)
    expect(merged.characterLevels['character-squall-leonheart']).toBe(32)
    expect(merged.progressionChapterId).toBe('d2-battle-of-the-gardens')
  })

  it('honors offline removals via 3-way baseline without resurrecting unchecked items', () => {
    const baseline = createDefaultTrackerState(data)
    baseline.completedItems['ach-ifrit'] = true
    baseline.completedItems['ach-siren'] = true

    // User signed out and unchecked ach-siren locally
    const local = createDefaultTrackerState(data)
    local.completedItems['ach-ifrit'] = true

    // Another device checked ach-diablos while keeping ach-siren
    const cloud = createDefaultTrackerState(data)
    cloud.completedItems['ach-ifrit'] = true
    cloud.completedItems['ach-siren'] = true
    cloud.completedItems['ach-diablos'] = true

    const merged = mergeTrackerStates(local, cloud, data.chapters, baseline)
    expect(merged.completedItems['ach-ifrit']).toBe(true)
    expect(merged.completedItems['ach-diablos']).toBe(true)
    expect(merged.completedItems['ach-siren']).toBeFalsy()
  })

  it.each(['local', 'cloud'] as const)('compares the %s full reset with both saves before empty-save shortcuts', resetSide => {
    const baseline = createDefaultTrackerState(data)
    baseline.completedItems['ach-ifrit'] = true
    baseline.notes['global:priorities'] = 'Find all GF cards'
    baseline.characterLevels[squall] = 16
    const reset = createDefaultTrackerState(data)
    const edited = { ...baseline, notes: { ...baseline.notes, 'chapter:d1-the-seed-exam': 'Draw Siren' } }
    const [localState, cloudState] = resetSide === 'local' ? [reset, edited] : [edited, reset]
    const params = {
      uid: account.uid, localState, cloudState, data, baseline, hasCloudStateField: true,
      localOwnerUid: account.uid, persistedProvenance: { ownerUid: account.uid, snapshot: localState },
    }
    expect(reconcileCloudState(params)).toEqual({ kind: 'conflict', baseline })
    const merged = mergeTrackerStates(localState, cloudState, data.chapters, baseline)
    expect(merged.completedItems).toEqual({})
    expect(merged.notes).toEqual({ 'chapter:d1-the-seed-exam': 'Draw Siren' })
    expect(merged.characterLevels[squall]).toBe(1)

    const unchangedOther = resetSide === 'local' ? { cloudState: baseline } : { localState: baseline }
    expect(reconcileCloudState({
      ...params, ...unchangedOther,
      persistedProvenance: { ownerUid: account.uid, snapshot: unchangedOther.localState ?? localState },
    })).toEqual({ kind: resetSide === 'local' ? 'upload-local' : 'hydrate-cloud' })
  })

  it('compares maps by content, not insertion order', () => {
    const local = createDefaultTrackerState(data)
    local.completedItems = { 'ach-ifrit': true, 'ach-siren': true }
    local.notes = { 'global:priorities': 'Win cards', 'chapter:d1-the-seed-exam': 'Draw Siren' }
    local.magicCompletedByCharacter[squall] = { 'spell-fire': true, 'spell-blizzard': true }
    const reverse = <T>(map: Record<string, T>) => Object.fromEntries(Object.entries(map).reverse())
    const cloud = {
      ...local,
      completedItems: reverse(local.completedItems), notes: reverse(local.notes),
      activeParty: reverse(local.activeParty), characterLevels: reverse(local.characterLevels),
      magicCompletedByCharacter: { [squall]: reverse(local.magicCompletedByCharacter[squall]) },
    }
    expect(sameTrackerState(local, cloud, data.chapters)).toBe(true)
    delete cloud.magicCompletedByCharacter[squall]['spell-blizzard']
    expect(sameTrackerState(local, cloud, data.chapters)).toBe(false)
  })

  it('ignores inherited-name note collisions while retaining actual notes on both sides', () => {
    const local = { ...createDefaultTrackerState(data), notes: { toString: 'invalid', 'global:priorities': 'Find Siren' } }
    const cloud = { ...createDefaultTrackerState(data), notes: { 'chapter:d1-the-seed-exam': 'Win a rare card' } }
    expect(mergeTrackerStates(local, cloud, data.chapters).notes).toEqual({
      'global:priorities': 'Find Siren', 'chapter:d1-the-seed-exam': 'Win a rare card',
    })
  })
})

function cloudDocument(state?: TrackerState) {
  return {
    metadata: { fromCache: false, hasPendingWrites: false },
    data: () => state ? { state } : undefined,
  }
}

let root: Root
let host: HTMLElement
let authChanged: (user: User | null) => void

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.resetAllMocks()
  localStorage.clear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  firebase.subscribe.mockImplementation(listener => {
    authChanged = listener
    return () => {}
  })
  firebase.readState.mockResolvedValue(cloudDocument())
  firebase.writeState.mockResolvedValue(undefined)
  firebase.signOut.mockImplementation(async () => authChanged(null))
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function render(element: ReactNode) {
  await act(async () => root.render(element))
}

async function mountTracker(view?: 'auth' | 'conflict') {
  let tracker!: ReturnType<typeof useTracker>
  function Fixture({ guide }: { guide: MasterData }) {
    tracker = useTracker(guide)
    if (view === 'auth') return createElement(AuthControl, { tracker })
    if (view !== 'conflict' || !tracker.syncConflict) return null
    return createElement(SyncConflictModal, {
      conflict: tracker.syncConflict, onResolve: tracker.resolveSyncConflict,
      formatLabel: key => ({ category: 'Checkpoint', name: key }),
    })
  }
  await render(createElement(Fixture, { guide: data }))
  return {
    get current() { return tracker },
    rerender: (guide: MasterData) => render(createElement(Fixture, { guide })),
  }
}

function button(label: string) {
  const match = Array.from(document.querySelectorAll('button')).find(node =>
    node.getAttribute('aria-label') === label || node.textContent?.trim() === label,
  )
  if (!match) throw new Error(`Button not found: ${label}`)
  return match
}

async function pressKey(key: string, target: EventTarget = document.activeElement ?? document) {
  await act(async () => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })))
}

describe('cloud session lifecycle', () => {
  it('keeps the first read and rejects destructive edits until hydration finishes', async () => {
    const pending = Promise.withResolvers<ReturnType<typeof cloudDocument>>()
    firebase.readState.mockReturnValueOnce(pending.promise)
    const tracker = await mountTracker()
    await act(async () => authChanged(account))
    const generation = tracker.current.authGeneration
    expect(tracker.current.syncStatus).toBe('loading-cloud')
    expect(() => tracker.current.resetAllProgress(generation)).toThrow(/still loading/)
    expect(() => tracker.current.importBackupJson('{"checked":{"ach-ifrit":true}}', generation)).toThrow(/still loading/)
    await tracker.rerender({ ...data })
    const remote = createDefaultTrackerState(data)
    remote.notes['global:priorities'] = 'Cloud note'
    await act(async () => pending.resolve(cloudDocument(remote)))
    expect(tracker.current.authGeneration).toBe(generation)
    expect(tracker.current.state.notes).toEqual(remote.notes)
    expect(tracker.current.syncStatus).toBe('saved')
    expect(firebase.readState).toHaveBeenCalledTimes(1)
    expect(firebase.writeState).not.toHaveBeenCalled()
  })

  it.each(['rejected', 'cached'] as const)('never overwrites unreconciled cloud progress after a %s read', async failure => {
    vi.useFakeTimers()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const local = createDefaultTrackerState(data)
    local.completedItems['ach-ifrit'] = true
    localStorage.setItem(localKey, JSON.stringify(local))
    localStorage.setItem(baselineKey, JSON.stringify({
      baselines: { [account.uid]: local }, localProvenance: { ownerUid: account.uid, snapshot: local },
    }))
    if (failure === 'rejected') firebase.readState.mockRejectedValueOnce(new Error('offline'))
    else firebase.readState.mockResolvedValueOnce({ ...cloudDocument(), metadata: { fromCache: true, hasPendingWrites: false } })
    const tracker = await mountTracker()
    await act(async () => authChanged(otherAccount))
    expect(tracker.current.syncStatus).toBe('issue')
    await act(async () => {
      tracker.current.updateNote('global:priorities', 'Offline edit')
      tracker.current.importBackupJson('{"checked":{"ach-ifrit":true},"notes":{"global:priorities":"Restored locally"}}')
      await vi.advanceTimersByTimeAsync(1500)
    })
    expect(tracker.current.state.notes['global:priorities']).toBe('Restored locally')
    expect(firebase.writeState).not.toHaveBeenCalled()

    await act(async () => authChanged(null))
    const remote = createDefaultTrackerState(data)
    remote.completedItems['ach-siren'] = true
    firebase.readState.mockResolvedValueOnce(cloudDocument(remote))
    await act(async () => authChanged(otherAccount))
    expect(tracker.current.syncConflict?.cloudState.completedItems).toEqual(remote.completedItems)
    expect(tracker.current.syncConflict?.localState.completedItems).toEqual(local.completedItems)
    expect(firebase.writeState).not.toHaveBeenCalled()
  })

  it('serializes an initial local upload and a newer debounced edit without acknowledging the edit early', async () => {
    vi.useFakeTimers()
    const first = Promise.withResolvers<void>()
    const second = Promise.withResolvers<void>()
    firebase.writeState.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    localStorage.setItem(localKey, JSON.stringify({ checked: { 'ach-ifrit': true } }))
    const tracker = await mountTracker()
    await act(async () => authChanged(account))
    expect(firebase.writeState).toHaveBeenCalledWith(account.uid, expect.objectContaining({ completedItems: { 'ach-ifrit': true }, notes: {} }))
    const metadataBeforeEdit = localStorage.getItem(baselineKey)
    await act(async () => {
      tracker.current.updateNote('global:priorities', 'Newer note')
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(firebase.writeState).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem(baselineKey)).toBe(metadataBeforeEdit)

    await act(async () => first.resolve())
    expect(tracker.current.syncStatus).toBe('syncing')
    expect(firebase.writeState).toHaveBeenLastCalledWith(account.uid, expect.objectContaining({ notes: { 'global:priorities': 'Newer note' } }))
    expect(JSON.parse(localStorage.getItem(baselineKey)!).baselines[account.uid].notes).toEqual({})
    expect(JSON.parse(localStorage.getItem(localKey)!).notes).toEqual({ 'global:priorities': 'Newer note' })
    await act(async () => second.resolve())
    expect(tracker.current.syncStatus).toBe('saved')
    expect(JSON.parse(localStorage.getItem(baselineKey)!).baselines[account.uid].notes).toEqual({ 'global:priorities': 'Newer note' })
  })

  it('can save a different account while the signed-out account’s write is waiting offline', async () => {
    vi.useFakeTimers()
    const stalled = Promise.withResolvers<void>()
    firebase.writeState.mockReturnValueOnce(stalled.promise)
    const tracker = await mountTracker()
    await act(async () => authChanged(account))
    await act(async () => {
      tracker.current.setCheck('ach-ifrit', true)
      const signingOut = tracker.current.signOut()
      await vi.advanceTimersByTimeAsync(4000)
      await signingOut
    })
    const otherCloud = createDefaultTrackerState(data)
    otherCloud.completedItems['ach-siren'] = true
    firebase.readState.mockResolvedValueOnce(cloudDocument(otherCloud))
    await act(async () => authChanged(otherAccount))
    await act(async () => tracker.current.resolveSyncConflict('merge'))
    expect(firebase.writeState).toHaveBeenLastCalledWith(otherAccount.uid, expect.objectContaining({
      completedItems: { 'ach-ifrit': true, 'ach-siren': true },
    }))
    expect(tracker.current.syncStatus).toBe('saved')
    await act(async () => stalled.resolve())
    expect(tracker.current.user?.uid).toBe(otherAccount.uid)
    expect(tracker.current.checked).toEqual({ 'ach-ifrit': true, 'ach-siren': true })
  })

  it('signs out after four seconds offline without discarding local progress or acknowledging a pending write', async () => {
    vi.useFakeTimers()
    const baseline = createDefaultTrackerState(data)
    baseline.completedItems['ach-ifrit'] = true
    firebase.readState.mockResolvedValueOnce(cloudDocument(baseline))
    const stalled = Promise.withResolvers<void>()
    firebase.writeState.mockReturnValueOnce(stalled.promise)
    const tracker = await mountTracker()
    await act(async () => authChanged(account))
    let signingOut!: Promise<void>
    await act(async () => {
      tracker.current.updateNote('global:priorities', 'Pending local note')
      signingOut = tracker.current.signOut()
      await vi.advanceTimersByTimeAsync(3999)
    })
    expect(firebase.signOut).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
      await signingOut
    })
    expect(tracker.current.authStatus).toBe('signed-out')
    expect(JSON.parse(localStorage.getItem(localKey)!).notes).toEqual({ 'global:priorities': 'Pending local note' })
    const editedRemote = { ...baseline, notes: { 'chapter:d1-the-seed-exam': 'Remote note after reset' } }
    await act(async () => {
      tracker.current.resetAllProgress()
      stalled.resolve()
    })
    expect(JSON.parse(localStorage.getItem(baselineKey)!).baselines[account.uid]).toEqual(baseline)
    firebase.readState.mockResolvedValueOnce(cloudDocument(editedRemote))
    await act(async () => authChanged(account))
    expect(tracker.current.syncConflict?.localCount).toBe(0)
    expect(tracker.current.syncConflict?.mergedState.notes).toEqual(editedRemote.notes)
    expect(tracker.current.syncConflict?.mergedCount).toBe(0)
  })
})

describe('conflict choice dialog', () => {
  it.each(['local', 'merge'] as const)('keeps the %s choice open until acknowledged and supports a failed write retry', async choice => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const local = createDefaultTrackerState(data)
    const cloud = createDefaultTrackerState(data)
    const [leader, , , reserve] = data.lookup.characters!
    local.completedItems['ach-ifrit'] = true
    local.notes['global:priorities'] = 'Find Doomtrain'
    local.magicCompletedByCharacter[squall] = { 'spell-fire': true }
    local.learnedGFAbilities['gf-ifrit:Ammo-RF'] = true
    local.learnedBlueMagic.acid = true
    local.characterLevels[squall] = 18
    local.activeParty[leader.id] = false
    local.activeParty[reserve.id] = true
    local.progressionChapterId = 'd1-the-timber-mission'
    cloud.completedItems['ach-siren'] = true
    cloud.notes['global:priorities'] = 'Find Siren'
    cloud.magicCompletedByCharacter[squall] = { 'spell-blizzard': true }
    cloud.learnedGFAbilities['gf-siren:L Mag-RF'] = true
    cloud.learnedBlueMagic.degenerator = true
    cloud.characterLevels[squall] = 32
    cloud.progressionChapterId = 'd2-battle-of-the-gardens'
    localStorage.setItem(localKey, JSON.stringify(local))
    firebase.readState.mockResolvedValueOnce(cloudDocument(cloud))
    const first = Promise.withResolvers<void>()
    const retry = Promise.withResolvers<void>()
    firebase.writeState.mockReturnValueOnce(first.promise).mockReturnValueOnce(retry.promise)
    const tracker = await mountTracker('conflict')
    await act(async () => authChanged(account))
    if (choice === 'local') await pressKey('ArrowLeft')
    const radio = document.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]')!
    expect(radio.textContent).toContain(choice === 'local' ? 'Keep Local' : 'Merge Both')
    expect(document.activeElement).toBe(radio)
    expect([...document.querySelectorAll<HTMLButtonElement>('[role="radio"]')].filter(node => node.tabIndex === 0)).toEqual([radio])
    await act(async () => button('Save choice').click())
    expect(tracker.current.state).toEqual(local)
    expect(button('Applying…').disabled).toBe(true)
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    await act(async () => first.reject(new Error('raw SDK failure')))
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('Your progress has not changed')
    expect(document.body.textContent).not.toContain('raw SDK failure')
    expect(tracker.current.state).toEqual(local)
    expect(button('Save choice').disabled).toBe(false)

    await act(async () => button('Save choice').click())
    expect(button('Applying…').disabled).toBe(true)
    await act(async () => retry.resolve())
    const expected = choice === 'local' ? local : {
      completedItems: { 'ach-ifrit': true, 'ach-siren': true },
      notes: { 'global:priorities': 'Find Doomtrain\n---\nFind Siren' },
      magicCompletedByCharacter: { [squall]: { 'spell-fire': true, 'spell-blizzard': true } },
      learnedGFAbilities: { 'gf-ifrit:Ammo-RF': true, 'gf-siren:L Mag-RF': true },
      learnedBlueMagic: { 'laser-eye': true, acid: true, degenerator: true },
      characterLevels: { ...cloud.characterLevels }, activeParty: local.activeParty,
      progressionChapterId: 'd2-battle-of-the-gardens',
    }
    expect(firebase.writeState).toHaveBeenLastCalledWith(account.uid, expected)
    expect(tracker.current.state).toEqual(expected)
    expect(tracker.current.syncConflict).toBeNull()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('does not truncate a merged note that would exceed the limit', async () => {
    const local = { ...createDefaultTrackerState(data), notes: { 'global:priorities': 'a'.repeat(2500) } }
    const cloud = { ...createDefaultTrackerState(data), notes: { 'global:priorities': 'b'.repeat(2500) } }
    localStorage.setItem(localKey, JSON.stringify(local))
    firebase.readState.mockResolvedValueOnce(cloudDocument(cloud))
    const tracker = await mountTracker('conflict')
    await act(async () => authChanged(account))
    await act(async () => button('Save choice').click())
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('exceeds the guide’s progress limits')
    expect(firebase.writeState).not.toHaveBeenCalled()
    await pressKey('ArrowRight', document.querySelector('[role="radio"][aria-checked="true"]')!)
    expect(document.activeElement?.textContent).toContain('Keep Cloud')
    await act(async () => button('Save choice').click())
    expect(tracker.current.state.notes).toEqual(cloud.notes)
    expect(firebase.writeState).not.toHaveBeenCalled()
  })
})

function backupFixture() {
  const onClose = vi.fn()
  const importBackupJson = vi.fn((text: string) => parseBackupJson(text, data))
  const resetAllProgress = vi.fn(() => true)
  const show = (props: Partial<BackupModalProps> = {}) => render(createElement(BackupModal, {
    authGeneration: 1, open: true, onClose, importBackupJson, resetAllProgress,
    exportBackupJson: () => '{"checked":{"ach-ifrit":true}}', ...props,
  }))
  const readFile = async (text: Promise<string>) => {
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
    await act(async () => {
      button('Load Backup File').click()
      Object.defineProperty(input, 'files', { value: [{ size: 28, text: () => text }], configurable: true })
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    return input
  }
  return { onClose, importBackupJson, resetAllProgress, show, readFile }
}

describe('backup dialog session guards', () => {
  it.each([
    ['broken backup text', 'Try the original, unedited backup file.'],
    ['{"guideSlug":"ff7","schemaVersion":2,"state":{}}', 'This backup belongs to a different guide.'],
    ['{"guideSlug":"ff8","schemaVersion":99,"state":{}}', 'Try another backup made by this guide.'],
    ['{"notes":[]}', 'This backup contains damaged data for notes.'],
  ])('explains why a backup could not be loaded (%s)', async (text, guidance) => {
    const backup = backupFixture()
    await backup.show()
    await backup.readFile(Promise.resolve(text))
    const alert = document.querySelector('[role="alert"]')?.textContent
    expect(alert).toContain(guidance)
    expect(alert).not.toMatch(/JSON|schema|guideSlug/)
  })

  it('drops old file reads and reset confirmations when changing accounts, without getting stuck busy', async () => {
    const backup = backupFixture()
    const oldRead = Promise.withResolvers<string>()
    await backup.show()
    await act(async () => button('Reset All Progress').click())
    const oldConfirmation = button('Confirm Reset')
    const input = await backup.readFile(oldRead.promise)
    expect(input.tabIndex).toBe(-1)
    expect(input.getAttribute('aria-hidden')).toBe('true')
    expect(button('Reading file…').disabled).toBe(true)
    await backup.show({ authGeneration: 2 })
    expect(oldConfirmation.isConnected).toBe(false)
    expect(backup.resetAllProgress).not.toHaveBeenCalled()
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('account changed')
    expect(button('Load Backup File').disabled).toBe(false)

    const nextRead = Promise.withResolvers<string>()
    await backup.readFile(nextRead.promise)
    await act(async () => oldRead.resolve('{"checked":{"ach-siren":true}}'))
    expect(button('Reading file…').disabled).toBe(true)
    expect(backup.importBackupJson).not.toHaveBeenCalled()
    await act(async () => nextRead.resolve('{"checked":{"ach-ifrit":true}}'))
    expect(backup.importBackupJson).toHaveBeenCalledWith('{"checked":{"ach-ifrit":true}}', 2)
    expect(document.body.textContent).toContain('Restored 1 checked item')
  })

  it('closes with Escape while a file is unread and does not expose the late DOMException', async () => {
    const backup = backupFixture()
    const file = Promise.withResolvers<string>()
    await backup.show()
    await backup.readFile(file.promise)
    await pressKey('Escape')
    expect(backup.onClose).toHaveBeenCalledOnce()
    await backup.show({ open: false })
    await backup.show()
    await act(async () => file.reject(new DOMException('private path to file', 'NotReadableError')))
    expect(backup.importBackupJson).not.toHaveBeenCalled()
    expect(document.querySelector('[role="alert"]')).toBeNull()

    await backup.readFile(Promise.reject(new DOMException('private path to file', 'NotReadableError')))
    expect(document.querySelector('[role="alert"]')?.textContent).toBe('Unable to read the backup file.')
  })

  it.each(['closing', 'switching accounts'] as const)('ignores clipboard failures after %s', async transition => {
    const clipboard = Promise.withResolvers<void>()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => clipboard.promise }, configurable: true })
    try {
      const backup = backupFixture()
      await backup.show()
      await act(async () => button('Copy Backup Text').click())
      if (transition === 'closing') {
        await pressKey('Escape')
        await backup.show({ open: false })
        await backup.show()
      } else await backup.show({ authGeneration: 2 })
      await act(async () => clipboard.reject(new DOMException('clipboard refused', 'NotAllowedError')))
      expect(document.querySelector('textarea[readonly]')).toBeNull()
      expect(document.body.textContent).not.toContain('Could not copy automatically')
      expect(button('Copy Backup Text').disabled).toBe(false)
    } finally {
      Reflect.deleteProperty(navigator, 'clipboard')
    }
  })
})

describe('account dialog credentials and feedback', () => {
  function changeInput(type: string, value: string) {
    const input = document.querySelector<HTMLInputElement>(`input[type="${type}"]`)!
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  it('forgets the password on close and clears old credentials after sign-in and sign-out', async () => {
    await mountTracker('auth')
    await act(async () => authChanged(null))
    await act(async () => button('Open sign in dialog').click())
    await act(async () => changeInput('password', 'old-password'))
    expect(document.querySelector<HTMLInputElement>('input[type="password"]')?.value).toBe('old-password')
    await pressKey('Escape')
    await act(async () => button('Open sign in dialog').click())
    expect(document.querySelector<HTMLInputElement>('input[type="password"]')?.value).toBe('')

    firebase.signInWithEmail.mockImplementation(async () => authChanged(account))
    await act(async () => {
      changeInput('email', 'one@example.test')
      changeInput('password', 'new-password')
    })
    await act(async () => button('Sign in with email').click())
    expect(firebase.signInWithEmail).toHaveBeenCalledWith('one@example.test', 'new-password')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    await act(async () => button('Sign out').click())
    await act(async () => button('Open sign in dialog').click())
    expect(document.querySelector<HTMLInputElement>('input[type="email"]')?.value).toBe('')
    expect(document.querySelector<HTMLInputElement>('input[type="password"]')?.value).toBe('')
  })

  it('names the sync tooltip and lets a keyboard user dismiss it', async () => {
    await mountTracker('auth')
    await act(async () => authChanged(null))
    const info = button('Progress sync information')
    await act(async () => info.focus())
    const tooltip = document.getElementById(info.getAttribute('aria-describedby')!)
    expect(tooltip?.getAttribute('role')).toBe('tooltip')
    expect(tooltip?.hidden).toBe(false)
    expect(tooltip?.textContent).toContain('saved on this device')
    await pressKey('Escape', info)
    expect(tooltip?.hidden).toBe(true)
  })

  it('tells the player how to unblock a Google popup without exposing SDK errors', async () => {
    await mountTracker('auth')
    await act(async () => authChanged(null))
    firebase.signInWithGoogle.mockRejectedValueOnce({ code: 'auth/popup-blocked', message: 'raw SDK error' })
    await act(async () => button('Open sign in dialog').click())
    await act(async () => button('Continue with Google').click())
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('Allow pop-ups for this site')
    expect(document.body.textContent).not.toContain('raw SDK error')
  })

  it.each([
    ['auth/popup-closed-by-user', 'The sign-in window was closed'],
    ['auth/network-request-failed', 'Check your internet connection'],
    ['auth/invalid-credential', 'email address or password is incorrect'],
    ['auth/too-many-requests', 'Too many attempts'],
  ])('offers useful guidance for %s', (code, guidance) => {
    expect(firebaseAuthErrorMessage({ code }, 'Unable to sign in')).toContain(guidance)
  })
})
