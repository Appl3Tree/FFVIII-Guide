import { useCallback, useSyncExternalStore } from 'react'
import {
  companionStore,
  DEFAULT_COMPANION_STATE,
  type CompanionState,
  type CompanionStore,
} from '../lib/companionStore'
import type { PlaystyleMode } from '../types'

export interface CompanionHookResult {
  state: Readonly<CompanionState>
  setPlaystyle: (playstyle: PlaystyleMode) => void
  setFocusMode: (focusMode: boolean) => void
  toggleFocusMode: () => void
  setTelemetry: (currentLabel: string | null, nextCutoff: string | null) => void
  toggleRoutePickup: (id: string, next?: boolean) => void
  setRoutePickup: (id: string, checked: boolean) => void
  clearRoutePickups: () => void
}

export function useCompanion(store: CompanionStore = companionStore): CompanionHookResult {
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => DEFAULT_COMPANION_STATE,
  )

  const setPlaystyle = useCallback(
    (playstyle: PlaystyleMode) => {
      store.update({ playstyle })
    },
    [store],
  )

  const setFocusMode = useCallback(
    (focusMode: boolean) => {
      store.update({ focusMode })
    },
    [store],
  )

  const toggleFocusMode = useCallback(() => {
    store.update({ focusMode: !store.getSnapshot().focusMode })
  }, [store])

  const setTelemetry = useCallback(
    (currentLabel: string | null, nextCutoff: string | null) => {
      store.update({ currentLabel, nextCutoff })
    },
    [store],
  )

  const toggleRoutePickup = useCallback(
    (id: string, next?: boolean) => {
      store.toggleRoutePickup(id, next)
    },
    [store],
  )

  const setRoutePickup = useCallback(
    (id: string, checked: boolean) => {
      store.setRoutePickup(id, checked)
    },
    [store],
  )

  const clearRoutePickups = useCallback(() => {
    store.clearRoutePickups()
  }, [store])

  return {
    state,
    setPlaystyle,
    setFocusMode,
    toggleFocusMode,
    setTelemetry,
    toggleRoutePickup,
    setRoutePickup,
    clearRoutePickups,
  }
}
