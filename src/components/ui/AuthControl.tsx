import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, CheckCircle2, Cloud, Download, Info, Loader2, LogOut, Mail, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import { firebaseEnabled } from '../../lib/firebase'
import type { SyncStatus, TrackerAuthControl } from '../../hooks/useTracker'
import { useDialogA11y } from './useDialogA11y'

export interface AuthControlProps {
  tracker: TrackerAuthControl
  onOpenBackup?: () => void
  open?: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
}

const syncLabels: Record<SyncStatus, string> = {
  local: 'Saved on this device',
  'loading-cloud': 'Loading cloud progress',
  syncing: 'Saving to your cloud account',
  saved: 'Saved to your cloud account',
  issue: 'Could not save to your cloud account',
  conflict: 'Choose which progress to keep',
}

export function AuthControl({
  tracker,
  onOpenBackup,
  open: controlledOpen,
  onClose,
  onOpenChange,
}: AuthControlProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const [mode, setMode] = useState<'signin' | 'create'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [tooltipOpen, setTooltipOpen] = useState(false)

  const isControlled = typeof controlledOpen === 'boolean'
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const dialogRef = useRef<HTMLDivElement | null>(null)
  const infoButtonRef = useRef<HTMLButtonElement | null>(null)
  const reportedOpenRef = useRef(false)
  const onOpenChangeRef = useRef(onOpenChange)

  const titleId = useId()
  const descId = useId()
  const tooltipId = useId()

  const accountUid = tracker.user?.uid
  const signedIn = !!tracker.user
  const actionBusy = busy || signingOut
  const checkingAuth = tracker.authStatus === 'loading'
  const signInDisabled = actionBusy || checkingAuth
  const label = signedIn ? tracker.user?.email ?? 'Signed in' : 'Saved on this device'
  const status = signedIn ? syncLabels[tracker.syncStatus] : checkingAuth ? 'Checking your cloud account' : firebaseEnabled ? 'Sign in to save across devices' : 'On this device only'
  const tooltip = signedIn
    ? 'Your guide progress is saved on this device and shared with your cloud account when you’re online.'
    : firebaseEnabled
      ? 'Your guide progress is saved on this device. Sign in to use it on other devices.'
      : 'Your guide progress is saved on this device. Save a backup file to move it to another device.'
  const error = localError ?? tracker.authError

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
  }, [onOpenChange])

  const setDialogOpen = useCallback((next: boolean) => {
    if (!next) setPassword('')
    setTooltipOpen(false)
    if (!isControlled) setUncontrolledOpen(next)
    if (reportedOpenRef.current !== next) {
      reportedOpenRef.current = next
      onOpenChangeRef.current?.(next)
    }
    if (!next) onClose?.()
  }, [isControlled, onClose])

  useEffect(() => {
    if (isControlled) {
      reportedOpenRef.current = open
    }
  }, [isControlled, open])

  useEffect(() => {
    return () => {
      if (reportedOpenRef.current) {
        reportedOpenRef.current = false
        onOpenChangeRef.current?.(false)
      }
    }
  }, [])

  useLayoutEffect(() => {
    if (!open) setPassword('')
  }, [open])

  useLayoutEffect(() => {
    setEmail('')
    setPassword('')
    setMode('signin')
    setLocalError(null)
    setNotice(null)
  }, [accountUid])

  const closeDialog = useCallback(() => {
    if (!actionBusy) setDialogOpen(false)
  }, [actionBusy, setDialogOpen])
  useDialogA11y({ open, dialogRef, onClose: closeDialog, closeBlocked: actionBusy })

  function handleOpenBackup() {
    if (!onOpenBackup || actionBusy) return
    setDialogOpen(false)
    onOpenBackup()
  }

  async function submitEmail(event: React.FormEvent) {
    event.preventDefault()
    if (signInDisabled) return
    setLocalError(null)
    setNotice(null)
    if (!firebaseEnabled) {
      setLocalError('Cloud sign-in is not available for this guide.')
      return
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'signin') await tracker.signInWithEmail(email, password)
      else await tracker.createAccountWithEmail(email, password)
      setDialogOpen(false)
    } catch {
      // The tracker exposes a compact Firebase auth error.
    } finally {
      setBusy(false)
    }
  }

  async function handleResetPassword() {
    if (signInDisabled) return
    setLocalError(null)
    setNotice(null)
    if (!firebaseEnabled) {
      setLocalError('Cloud sign-in is not available for this guide.')
      return
    }
    if (!email.trim()) {
      setLocalError('Enter your email address first.')
      return
    }
    setBusy(true)
    try {
      await tracker.resetPassword(email)
      setNotice('Password reset email sent.')
    } catch {
      // The tracker exposes a compact Firebase auth error.
    } finally {
      setBusy(false)
    }
  }

  async function handleGoogle() {
    if (signInDisabled) return
    setLocalError(null)
    setNotice(null)
    if (!firebaseEnabled) {
      setLocalError('Cloud sign-in is not available for this guide.')
      return
    }
    setBusy(true)
    try {
      await tracker.signInWithGoogle()
      setDialogOpen(false)
    } catch {
      // The tracker exposes a compact Firebase auth error.
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    if (actionBusy) return
    setEmail('')
    setPassword('')
    setLocalError(null)
    setNotice(null)
    setSigningOut(true)
    try {
      await tracker.signOut()
      setDialogOpen(false)
    } catch {
      setDialogOpen(true)
    } finally {
      setSigningOut(false)
    }
  }

  const dialog = open ? createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6">
      <div
        aria-hidden="true"
        onClick={closeDialog}
        className="absolute inset-0 bg-black/70"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        aria-busy={actionBusy || undefined}
        tabIndex={-1}
        className="relative w-full max-w-sm junction-window p-4 shadow-2xl shadow-black/60 focus:outline-none"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-sm font-semibold text-slate-100">
              {signedIn ? 'Cloud account' : 'Sign in to save progress'}
            </h2>
            <p id={descId} className="mt-1 text-xs leading-relaxed text-slate-400">
              {signedIn
                ? 'Save your guide progress across devices.'
                : checkingAuth ? 'Checking your cloud account…' : 'Sign in to use your guide progress on other devices.'}
            </p>
          </div>
          <button
            type="button"
            disabled={actionBusy}
            onClick={closeDialog}
            aria-label={signedIn ? 'Close account dialog' : 'Cancel sign in'}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-slate-400 transition-colors hover:text-slate-200 focus-visible:ring-2 focus-visible:ring-teal-500/40 disabled:cursor-not-allowed disabled:opacity-50 lg:min-h-7 lg:min-w-7"
          >
            <X size={16} />
          </button>
        </div>

        {signedIn ? (
          <div>
            <div className="mb-3 rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2.5 text-xs">
              <div className="truncate font-medium text-slate-100">{label}</div>
              <div className="mt-0.5 text-slate-400">{status}</div>
              {tracker.syncStatus === 'issue' && (
                <p className="mt-1 text-slate-400">Your progress is saved on this device. Refresh the page or sign in again to reconnect.</p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-lg border border-red-900/60 bg-red-950/25 px-3 py-2 text-xs leading-relaxed text-red-200"
              >
                <AlertCircle size={13} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid gap-2">
              {onOpenBackup && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleOpenBackup}
                  className="junction-button inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-0"
                >
                  <Download size={14} />
                  Back up or restore progress
                </button>
              )}
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleSignOut}
                className="junction-button-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-0"
              >
                {signingOut ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
                {signingOut ? 'Saving & signing out…' : 'Sign out'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submitEmail}>
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-900/60 p-1">
              <button
                type="button"
                disabled={signInDisabled}
                onClick={() => setMode('signin')}
                className={cn(
                  'min-h-11 rounded-md px-2 py-1.5 text-xs transition-colors lg:min-h-0',
                  mode === 'signin' ? 'bg-slate-700/80 text-slate-100' : 'text-slate-400 hover:text-slate-300',
                )}
              >
                Sign in
              </button>
              <button
                type="button"
                disabled={signInDisabled}
                onClick={() => setMode('create')}
                className={cn(
                  'min-h-11 rounded-md px-2 py-1.5 text-xs transition-colors lg:min-h-0',
                  mode === 'create' ? 'bg-slate-700/80 text-slate-100' : 'text-slate-400 hover:text-slate-300',
                )}
              >
                Create account
              </button>
            </div>

            <label className="mb-2 block">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Email</span>
              <input
                data-autofocus
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                required
                disabled={signInDisabled}
                autoComplete="email"
                className="min-h-11 w-full rounded-lg border border-slate-700/60 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus:border-teal-500/70 disabled:opacity-60 lg:min-h-0"
              />
            </label>
            <label className="mb-3 block">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Password</span>
              <input
                type="password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                required
                minLength={6}
                disabled={signInDisabled}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                className="min-h-11 w-full rounded-lg border border-slate-700/60 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus:border-teal-500/70 disabled:opacity-60 lg:min-h-0"
              />
            </label>

            {error && (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-lg border border-red-900/60 bg-red-950/25 px-3 py-2 text-xs leading-relaxed text-red-200"
              >
                <AlertCircle size={13} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div
                role="status"
                aria-live="polite"
                className="mb-3 rounded-lg border border-teal-900/60 bg-teal-950/25 px-3 py-2 text-xs text-teal-200"
              >
                {notice}
              </div>
            )}

            <div className="grid gap-2">
              <button
                type="submit"
                disabled={signInDisabled}
                className="junction-button-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-0"
              >
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                {mode === 'signin' ? 'Sign in with email' : 'Create account'}
              </button>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={signInDisabled}
                className="junction-button inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-0"
              >
                Continue with Google
              </button>
              {onOpenBackup && (
                <button
                  type="button"
                  onClick={handleOpenBackup}
                  disabled={actionBusy}
                  className="junction-button inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-0"
                >
                  <Download size={14} />
                  Back up or restore progress
                </button>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={signInDisabled}
                onClick={handleResetPassword}
                className="min-h-11 px-1 text-xs text-slate-400 transition-colors hover:text-teal-300 disabled:opacity-50 lg:min-h-0"
              >
                Reset password
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={closeDialog}
                className="min-h-11 min-w-11 text-xs text-slate-400 transition-colors hover:text-slate-300 disabled:opacity-50 lg:min-h-0 lg:min-w-0"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  ) : null

  return (
    <>
      <div className="relative flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setLocalError(null)
            setNotice(null)
            setDialogOpen(true)
          }}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cn(
            'flex h-11 min-w-11 max-w-full items-center gap-1.5 rounded-lg border px-2 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-teal-500/40 lg:h-8 lg:min-w-0',
            signedIn
              ? 'border-teal-700/45 bg-teal-950/20 text-teal-100 hover:border-teal-600/70'
              : 'border-slate-700/50 bg-slate-900/55 text-slate-300 hover:border-slate-600 hover:text-slate-100',
          )}
          aria-label={signedIn ? 'Cloud account' : 'Open sign in dialog'}
        >
          {tracker.syncStatus === 'syncing' || tracker.syncStatus === 'loading-cloud' || signingOut || checkingAuth
            ? <Loader2 size={13} className="shrink-0 animate-spin text-teal-300" />
            : signedIn
              ? <Cloud size={13} className="shrink-0 text-teal-300" />
              : <CheckCircle2 size={13} className="shrink-0 text-slate-400" />}
          <span className="min-w-0 truncate font-medium">{label}</span>
          {signedIn && (
            <span className="hidden shrink-0 text-[10px] text-slate-400 xl:inline">
              {status}
            </span>
          )}
          {!signedIn && firebaseEnabled && (
            <span className="hidden shrink-0 text-[10px] text-teal-400 xl:inline">
              Sign in
            </span>
          )}
          <span
            aria-hidden="true"
            className={cn(
              'ml-auto h-1.5 w-1.5 shrink-0 rounded-full',
              tracker.syncStatus === 'issue'
                ? 'bg-red-400'
                : tracker.syncStatus === 'conflict'
                  ? 'bg-amber-300'
                  : signedIn
                    ? 'bg-teal-300'
                    : 'bg-slate-600',
            )}
          />
          <span className="sr-only">
            {status}
          </span>
        </button>
        <div
          onMouseEnter={() => setTooltipOpen(true)}
          onMouseLeave={() => {
            if (document.activeElement !== infoButtonRef.current) setTooltipOpen(false)
          }}
        >
          <button
            ref={infoButtonRef}
            type="button"
            aria-label="Progress sync information"
            aria-describedby={tooltipId}
            onFocus={() => setTooltipOpen(true)}
            onBlur={() => setTooltipOpen(false)}
            onClick={() => setTooltipOpen(true)}
            onKeyDown={event => {
              if (event.key === 'Escape' && tooltipOpen) {
                event.preventDefault()
                setTooltipOpen(false)
              }
            }}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-slate-400 transition-colors hover:text-slate-200 focus-visible:ring-2 focus-visible:ring-teal-500/40 lg:min-h-7 lg:min-w-7"
          >
            <Info size={13} />
          </button>
          <div
            id={tooltipId}
            role="tooltip"
            hidden={!tooltipOpen}
            className="absolute right-0 top-full z-[90] w-[min(16rem,calc(100vw-2rem))] pt-2"
          >
            <div className="junction-window px-3 py-2 text-xs leading-relaxed text-slate-200 shadow-2xl shadow-black/50">{tooltip}</div>
          </div>
        </div>
        {signedIn && (
          <button
            type="button"
            disabled={actionBusy}
            onClick={handleSignOut}
            aria-label="Sign out"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-slate-400 transition-colors hover:text-slate-200 focus-visible:ring-2 focus-visible:ring-teal-500/40 disabled:cursor-not-allowed disabled:opacity-50 lg:min-h-7 lg:min-w-7"
          >
            {signingOut ? <Loader2 size={13} className="animate-spin" /> : <LogOut size={13} />}
          </button>
        )}
      </div>

      {dialog}
    </>
  )
}
