import { useEffect, useState } from 'react'

export type WakeLockStatus = 'idle' | 'pending' | 'active' | 'unavailable'

export interface WakeLockResult {
  supported: boolean
  status: WakeLockStatus
}

export function useWakeLock(enabled: boolean): WakeLockResult {
  const supported =
    typeof navigator !== 'undefined' &&
    typeof navigator.wakeLock?.request === 'function'
  const [status, setStatus] = useState<WakeLockStatus>('idle')

  useEffect(() => {
    if (!enabled || !supported) return
    let stopped = false
    let pending = false
    let sentinel: WakeLockSentinel | undefined

    async function acquire() {
      if (
        stopped ||
        pending ||
        (sentinel && !sentinel.released) ||
        document.visibilityState !== 'visible'
      ) {
        return
      }
      pending = true
      setStatus('pending')
      try {
        const acquired = await navigator.wakeLock.request('screen')
        if (stopped) {
          await acquired.release().catch(() => {})
          return
        }
        sentinel = acquired
        acquired.addEventListener(
          'release',
          () => {
            if (stopped || sentinel !== acquired) return
            sentinel = undefined
            setStatus(document.visibilityState === 'visible' ? 'unavailable' : 'idle')
          },
          { once: true },
        )
        setStatus(acquired.released ? 'unavailable' : 'active')
      } catch {
        if (!stopped) setStatus('unavailable')
      } finally {
        pending = false
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void acquire()
      } else if (sentinel && !sentinel.released) {
        const current = sentinel
        sentinel = undefined
        setStatus('idle')
        void current.release().catch(() => {})
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    void acquire()

    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (sentinel && !sentinel.released) {
        void sentinel.release().catch(() => {})
      }
    }
  }, [enabled, supported])

  return {
    supported,
    status: !supported ? ('unavailable' as const) : enabled ? status : ('idle' as const),
  }
}
