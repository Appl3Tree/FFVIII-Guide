import { useId, useLayoutEffect, useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react'
import { BackupValidationError, MAX_IMPORT_BYTES, type ParsedBackup } from '../../lib/backup'
import { useDialogA11y } from './useDialogA11y'

export interface BackupModalProps {
  open: boolean
  onClose: () => void
  authGeneration: number
  exportBackupJson: () => string
  importBackupJson: (rawText: string, expectedAuthGen?: number) => ParsedBackup | null
  resetAllProgress: (expectedAuthGen?: number) => boolean
  signedIn?: boolean
  /** Disable restore/reset during initial auth or cloud hydration; exports and Close stay available. */
  restoreBlocked?: boolean
  /** Stable trigger to restore focus when opened from another dialog. */
  returnFocusRef?: RefObject<HTMLElement | null>
}

interface SessionPin {
  session: number
  authGeneration: number
}

type BackupOperation = 'file' | 'copy'

export function BackupModal({
  open,
  onClose,
  authGeneration,
  exportBackupJson,
  importBackupJson,
  resetAllProgress,
  signedIn = false,
  restoreBlocked = false,
  returnFocusRef,
}: BackupModalProps) {
  const [pasteText, setPasteText] = useState('')
  const [fallbackCopyText, setFallbackCopyText] = useState<string | null>(null)
  const [resetPin, setResetPin] = useState<SessionPin | null>(null)
  const [operation, setOperation] = useState<BackupOperation | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const dialogRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const fileSelectionRef = useRef<SessionPin | null>(null)
  const openRef = useRef(open)
  const operationRef = useRef<BackupOperation | null>(null)
  const authGenRef = useRef(authGeneration)
  const sessionRef = useRef(0)

  const titleId = useId()
  const descId = useId()
  const pasteId = useId()
  const fallbackId = useId()
  const busy = operation !== null
  const restoreDisabled = busy || restoreBlocked

  useLayoutEffect(() => {
    const accountChanged = authGenRef.current !== authGeneration
    openRef.current = open
    authGenRef.current = authGeneration
    if (!open || accountChanged) {
      const cancelled = operationRef.current !== null || fileSelectionRef.current !== null
      operationRef.current = null
      fileSelectionRef.current = null
      setOperation(null)
      setResetPin(null)
      setPasteText('')
      setFallbackCopyText(null)
      setNotice(null)
      setError(open && accountChanged && cancelled
        ? 'The signed-in account changed. Try your backup action again.'
        : null)
    }
    return () => {
      openRef.current = false
      sessionRef.current += 1
    }
  }, [open, authGeneration])

  function closeDialog() {
    openRef.current = false
    sessionRef.current += 1
    onClose()
  }

  const dialogOptions = { open, dialogRef, onClose: closeDialog, returnFocusRef }
  useDialogA11y(dialogOptions)

  if (!open) return null

  function currentPin(): SessionPin {
    return { session: sessionRef.current, authGeneration: authGenRef.current }
  }

  function isCurrent(pin: SessionPin) {
    return openRef.current && pin.session === sessionRef.current && pin.authGeneration === authGenRef.current
  }

  function begin(next: BackupOperation) {
    operationRef.current = next
    setOperation(next)
    setError(null)
    setNotice(null)
    setFallbackCopyText(null)
  }

  function finish(pin: SessionPin) {
    if (!isCurrent(pin)) return
    operationRef.current = null
    setOperation(null)
  }

  function handleDownload() {
    if (operationRef.current) return
    setError(null)
    setNotice(null)
    try {
      const json = exportBackupJson()
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const dateStamp = new Date().toISOString().slice(0, 10)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `ffviii-guide-backup-${dateStamp}.json`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice('Backup JSON file downloaded.')
    } catch {
      setError('Unable to download the backup file.')
    }
  }

  async function handleCopy() {
    if (operationRef.current) return
    const pin = currentPin()
    begin('copy')
    try {
      const json = exportBackupJson()
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(json)
          if (isCurrent(pin)) setNotice('Backup JSON copied to clipboard.')
          return
        } catch {
          // The selectable text below also works when browser clipboard access is denied.
        }
      }
      if (!isCurrent(pin)) return
      setFallbackCopyText(json)
      setNotice('Clipboard access unavailable. Copy the backup JSON from the box below.')
    } catch {
      if (isCurrent(pin)) setError('Unable to prepare backup text.')
    } finally {
      finish(pin)
    }
  }

  function restoreText(rawText: string, pin: SessionPin) {
    const restored = importBackupJson(rawText, pin.authGeneration)
    if (!restored) {
      setError('The signed-in account changed. Restore the backup again.')
      return
    }
    setPasteText('')
    setResetPin(null)
    setNotice(
      `Restored ${restored.checkedCount} checked item${restored.checkedCount === 1 ? '' : 's'} and ${restored.notesCount} note${restored.notesCount === 1 ? '' : 's'}.`,
    )
  }

  function openFilePicker() {
    if (restoreDisabled) return
    fileSelectionRef.current = currentPin()
    fileInputRef.current?.click()
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    const pin = fileSelectionRef.current
    fileSelectionRef.current = null
    event.target.value = ''
    if (!file || !pin || !isCurrent(pin) || operationRef.current || restoreBlocked) return
    if (file.size > MAX_IMPORT_BYTES) {
      setNotice(null)
      setError('Backup file is too large (maximum 1 MB).')
      return
    }

    begin('file')
    try {
      const rawText = await file.text()
      if (isCurrent(pin)) restoreText(rawText, pin)
    } catch (err) {
      if (isCurrent(pin)) setError(err instanceof BackupValidationError ? err.message : 'Unable to read the backup file.')
    } finally {
      finish(pin)
    }
  }

  function handlePasteRestore() {
    if (operationRef.current || restoreBlocked) return
    setError(null)
    setNotice(null)
    try {
      restoreText(pasteText, currentPin())
    } catch (err) {
      setError(err instanceof BackupValidationError ? err.message : 'Unable to restore the backup JSON.')
    }
  }

  function handleConfirmReset() {
    if (operationRef.current || restoreBlocked || !resetPin || !isCurrent(resetPin)) return
    setError(null)
    setNotice(null)
    try {
      if (!resetAllProgress(resetPin.authGeneration)) {
        setResetPin(null)
        setError('The signed-in account changed. Start the reset again.')
        return
      }
      setResetPin(null)
      setFallbackCopyText(null)
      setNotice('All guide progress has been reset.')
    } catch (err) {
      setError(err instanceof BackupValidationError ? err.message : 'Unable to reset guide progress.')
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[105] flex items-center justify-center px-4 py-6">
      <div
        aria-hidden="true"
        onClick={closeDialog}
        className="absolute inset-0 bg-black/75"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        aria-busy={busy || undefined}
        tabIndex={-1}
        className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-700/70 bg-slate-950 p-4 shadow-2xl shadow-black/70 focus:outline-none"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-slate-100">
              Backup &amp; restore progress
            </h2>
            <p id={descId} className="mt-1 text-xs leading-relaxed text-slate-400">
              Export your checkpoints, notes, magic stock, GF abilities, Blue Magic, and party settings as JSON, or restore a previous backup.
              {signedIn ? ' Changes can also sync to your signed-in account.' : ''}
            </p>
          </div>
          <button
            type="button"
            data-autofocus
            onClick={closeDialog}
            aria-label="Close backup dialog"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-slate-400 transition-colors hover:text-slate-200 focus-visible:ring-2 focus-visible:ring-teal-500/40 lg:min-h-7 lg:min-w-7"
          >
            <X size={16} />
          </button>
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

        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-3 flex items-start gap-2 rounded-lg border border-teal-900/60 bg-teal-950/25 px-3 py-2 text-xs leading-relaxed text-teal-200"
          >
            <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <section className="rounded-lg border border-slate-800/80 bg-slate-900/35 p-3">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
            Export backup
          </h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleDownload}
              className="glass-button-teal inline-flex items-center gap-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download size={13} />
              Download JSON File
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleCopy}
              className="glass-button inline-flex items-center gap-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ClipboardCopy size={13} />
              {operation === 'copy' ? 'Copying backup…' : 'Copy Backup Text'}
            </button>
          </div>

          {fallbackCopyText !== null && (
            <div className="mt-3">
              <label htmlFor={fallbackId} className="mb-1 block text-[11px] font-medium text-slate-400">
                Backup JSON (select all and copy)
              </label>
              <textarea
                id={fallbackId}
                readOnly
                rows={4}
                value={fallbackCopyText}
                onFocus={event => event.currentTarget.select()}
                className="w-full rounded-lg border border-slate-700/70 bg-slate-950/90 p-2 font-mono text-[11px] text-slate-200 focus:border-teal-500/70"
              />
            </div>
          )}
        </section>

        <section className="mt-3 rounded-lg border border-slate-800/80 bg-slate-900/35 p-3">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
            Restore backup
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Restoring a backup replaces this browser’s current progress. Accepts FFVIII Guide v2 backups or legacy tracker state files (up to 1 MB).
          </p>
          {restoreBlocked && (
            <p role="status" className="mt-1 text-xs text-amber-200">
              Wait for cloud progress to load before restoring or resetting.
            </p>
          )}
          {operation === 'file' && (
            <p role="status" className="mt-1 text-xs text-slate-400">
              Reading the backup file. Close this dialog to cancel the restore.
            </p>
          )}

          <div className="mt-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              disabled={restoreDisabled}
              onChange={handleFileChange}
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
            />
            <button
              type="button"
              disabled={restoreDisabled}
              onClick={openFilePicker}
              className="glass-button inline-flex items-center gap-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              {operation === 'file' ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
              {operation === 'file' ? 'Reading file…' : 'Upload JSON File'}
            </button>
          </div>

          <div className="mt-3">
            <label htmlFor={pasteId} className="mb-1 block text-[11px] font-medium text-slate-400">
              Or paste backup JSON
            </label>
            <textarea
              id={pasteId}
              rows={4}
              value={pasteText}
              disabled={restoreDisabled}
              onChange={event => setPasteText(event.target.value)}
              placeholder='{"guideSlug":"ff8","schemaVersion":2,"state":{...}}'
              className="w-full rounded-lg border border-slate-700/60 bg-slate-950/90 p-2 font-mono text-[11px] text-slate-100 placeholder:text-slate-400 focus:border-teal-500/70 disabled:opacity-60"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                disabled={restoreDisabled || pasteText.length === 0}
                onClick={handlePasteRestore}
                className="glass-button-teal text-xs disabled:cursor-not-allowed disabled:opacity-50"
              >
                Restore pasted JSON
              </button>
            </div>
          </div>
        </section>

        <section className="mt-3 rounded-lg border border-red-950/70 bg-red-950/15 p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wide text-red-300">
                Reset progress
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Clear all tracked progress and return to default values.
              </p>
            </div>
            {!resetPin && (
              <button
                type="button"
                disabled={restoreDisabled}
                onClick={() => {
                  setError(null)
                  setNotice(null)
                  setResetPin(currentPin())
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-800/60 bg-red-950/40 px-3 py-1.5 text-xs font-medium text-red-200 transition-colors hover:border-red-600/70 hover:bg-red-900/40 focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RotateCcw size={13} />
                Reset All Progress
              </button>
            )}
          </div>

          {resetPin && (
            <div className="mt-3 rounded-lg border border-red-800/70 bg-red-950/35 p-3">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-red-100">
                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-300" />
                <span>
                  This clears all checked items, notes, magic stock, GF abilities, Blue Magic, character levels, active party, and story progression.
                  {signedIn ? ' This also replaces your cloud save when sync is active.' : ''}
                </span>
              </p>
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetPin(null)}
                  className="glass-button text-xs disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={restoreDisabled}
                  onClick={handleConfirmReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/70 bg-red-900/60 px-3 py-1.5 text-xs font-semibold text-red-100 transition-colors hover:bg-red-800/70 focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>,
    document.body,
  )
}
