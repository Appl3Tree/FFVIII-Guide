import type { PlaystyleMode } from '../types'

export const COMPANION_STORAGE_KEY = 'ff-guides:companion:ff8'

export type CheckedRoutePickups = Readonly<Record<string, true>>

export interface CompanionState {
  playstyle: PlaystyleMode
  focusMode: boolean
  currentLabel: string | null
  nextCutoff: string | null
  checkedRoutePickups: CheckedRoutePickups
  updatedAt: number
}

export type CompanionPatch = Partial<Omit<CompanionState, 'updatedAt' | 'checkedRoutePickups'>>

export interface CompanionStorageHost {
  storage: Pick<Storage, 'getItem' | 'setItem'> | null
  events: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null
}

const ROUTE_PICKUP_KEY_RE = /^route-[a-z0-9-]{1,80}$/
const MAX_COMPANION_TEXT = 240
const MAX_ROUTE_PICKUPS = 250

export const DEFAULT_COMPANION_STATE: Readonly<CompanionState> = Object.freeze({
  playstyle: '100%',
  focusMode: false,
  currentLabel: null,
  nextCutoff: null,
  checkedRoutePickups: Object.freeze({}),
  updatedAt: 0,
})

export function isRoutePickupId(id: string): boolean {
  return ROUTE_PICKUP_KEY_RE.test(id)
}

function ownProp(record: Record<string, unknown>, key: string): unknown {
  return Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function sanitizeText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  let normalized = ''
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    normalized += code <= 0x1f || code === 0x7f ? ' ' : value[i]
  }
  const cleaned = normalized.replace(/\s+/g, ' ').trim()
  return cleaned ? cleaned.slice(0, MAX_COMPANION_TEXT) : null
}

function parsePlaystyle(value: unknown): PlaystyleMode {
  return value === 'story' || value === 'platinum' ? value : '100%'
}

function parseRoutePickups(value: unknown): CheckedRoutePickups {
  if (!isPlainRecord(value)) return Object.freeze({})
  const out: Record<string, true> = {}
  let count = 0
  for (const key in value) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) continue
    if (!isRoutePickupId(key)) continue
    if (ownProp(value, key) !== true) continue
    out[key] = true
    if (++count >= MAX_ROUTE_PICKUPS) break
  }
  return Object.freeze(out)
}

function sameRoutePickups(left: CheckedRoutePickups, right: CheckedRoutePickups): boolean {
  const leftKeys = Object.keys(left)
  const rightKeys = Object.keys(right)
  if (leftKeys.length !== rightKeys.length) return false
  return leftKeys.every(key => right[key] === true)
}

export function parseCompanionState(raw: string | null): Readonly<CompanionState> {
  if (!raw) return DEFAULT_COMPANION_STATE
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return DEFAULT_COMPANION_STATE
  }
  if (!isPlainRecord(parsed)) return DEFAULT_COMPANION_STATE
  const updatedAt = ownProp(parsed, 'updatedAt')
  return Object.freeze({
    playstyle: parsePlaystyle(ownProp(parsed, 'playstyle')),
    focusMode: ownProp(parsed, 'focusMode') === true,
    currentLabel: sanitizeText(ownProp(parsed, 'currentLabel')),
    nextCutoff: sanitizeText(ownProp(parsed, 'nextCutoff')),
    checkedRoutePickups: parseRoutePickups(ownProp(parsed, 'checkedRoutePickups')),
    updatedAt: typeof updatedAt === 'number' && Number.isFinite(updatedAt) && updatedAt >= 0 ? updatedAt : 0,
  })
}

function getBrowserHost(): CompanionStorageHost {
  if (typeof window === 'undefined') return { storage: null, events: null }
  let storage: Pick<Storage, 'getItem' | 'setItem'> | null = null
  try {
    storage = window.localStorage
  } catch {
    storage = null
  }
  return { storage, events: window }
}

export interface CompanionStore {
  getSnapshot: () => Readonly<CompanionState>
  subscribe: (listener: () => void) => () => void
  update: (patch: CompanionPatch) => void
  setRoutePickup: (id: string, checked: boolean) => void
  toggleRoutePickup: (id: string, next?: boolean) => void
  clearRoutePickups: () => void
}

export function createCompanionStore(
  getHost: () => CompanionStorageHost = getBrowserHost,
): CompanionStore {
  const listeners = new Set<() => void>()
  let savedRaw: string | null = null
  let snapshot: Readonly<CompanionState> = DEFAULT_COMPANION_STATE
  let subscribedEvents: CompanionStorageHost['events'] = null

  function emit() {
    for (const listener of listeners) listener()
  }

  function refresh() {
    const { storage } = getHost()
    if (!storage) return
    try {
      const raw = storage.getItem(COMPANION_STORAGE_KEY)
      if (raw === savedRaw) return
      savedRaw = raw
      snapshot = parseCompanionState(raw)
    } catch {
      // Storage may be blocked or throw; preserve in-memory state.
    }
  }

  function persist(next: Readonly<CompanionState>) {
    snapshot = next
    const { storage } = getHost()
    if (storage) {
      try {
        const raw = JSON.stringify(next)
        storage.setItem(COMPANION_STORAGE_KEY, raw)
        savedRaw = raw
      } catch {
        // Keep working in-memory when storage writes fail.
      }
    }
  }

  const onStorage = (event: Event) => {
    const storageEvent = event as StorageEvent
    if (storageEvent.key !== COMPANION_STORAGE_KEY && storageEvent.key !== null) return
    const before = snapshot
    refresh()
    if (before !== snapshot) emit()
  }

  refresh()

  return {
    getSnapshot: () => snapshot,

    subscribe(listener: () => void) {
      if (listeners.size === 0) {
        refresh()
        const { events } = getHost()
        subscribedEvents = events
        subscribedEvents?.addEventListener('storage', onStorage)
      }
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) {
          subscribedEvents?.removeEventListener('storage', onStorage)
          subscribedEvents = null
        }
      }
    },

    update(patch: CompanionPatch) {
      const before = snapshot
      refresh()
      const nextPlaystyle = patch.playstyle !== undefined ? parsePlaystyle(patch.playstyle) : snapshot.playstyle
      const nextFocusMode = patch.focusMode !== undefined ? patch.focusMode === true : snapshot.focusMode
      const nextCurrentLabel = patch.currentLabel !== undefined ? sanitizeText(patch.currentLabel) : snapshot.currentLabel
      const nextCutoff = patch.nextCutoff !== undefined ? sanitizeText(patch.nextCutoff) : snapshot.nextCutoff

      const changed =
        nextPlaystyle !== snapshot.playstyle ||
        nextFocusMode !== snapshot.focusMode ||
        nextCurrentLabel !== snapshot.currentLabel ||
        nextCutoff !== snapshot.nextCutoff

      if (changed) {
        persist(
          Object.freeze({
            playstyle: nextPlaystyle,
            focusMode: nextFocusMode,
            currentLabel: nextCurrentLabel,
            nextCutoff,
            checkedRoutePickups: snapshot.checkedRoutePickups,
            updatedAt: Date.now(),
          }),
        )
      }
      if (before !== snapshot) emit()
    },

    setRoutePickup(id: string, checked: boolean) {
      if (!isRoutePickupId(id)) return
      const before = snapshot
      refresh()
      const current = snapshot.checkedRoutePickups[id] === true
      if (current === checked) {
        if (before !== snapshot) emit()
        return
      }
      const nextMap: Record<string, true> = { ...snapshot.checkedRoutePickups }
      if (checked) {
        if (Object.keys(nextMap).length >= MAX_ROUTE_PICKUPS) return
        nextMap[id] = true
      } else {
        delete nextMap[id]
      }
      const frozen = Object.freeze(nextMap)
      if (!sameRoutePickups(snapshot.checkedRoutePickups, frozen)) {
        persist(
          Object.freeze({
            ...snapshot,
            checkedRoutePickups: frozen,
            updatedAt: Date.now(),
          }),
        )
      }
      if (before !== snapshot) emit()
    },

    toggleRoutePickup(id: string, next?: boolean) {
      if (!isRoutePickupId(id)) return
      refresh()
      const target = next ?? snapshot.checkedRoutePickups[id] !== true
      this.setRoutePickup(id, target)
    },

    clearRoutePickups() {
      const before = snapshot
      refresh()
      if (Object.keys(snapshot.checkedRoutePickups).length > 0) {
        persist(
          Object.freeze({
            ...snapshot,
            checkedRoutePickups: Object.freeze({}),
            updatedAt: Date.now(),
          }),
        )
      }
      if (before !== snapshot) emit()
    },
  }
}

export const companionStore = createCompanionStore()
