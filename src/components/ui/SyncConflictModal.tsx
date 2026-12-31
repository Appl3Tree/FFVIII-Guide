import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, ChevronDown, Cloud, GitMerge, HardDrive, Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { ProgressLabel } from '../../lib/progressLabels'
import { SyncConflictResolutionError, type SyncConflict, type SyncConflictChoice } from '../../hooks/useTracker'
import type { TrackerState } from '../../types'
import { useDialogA11y } from './useDialogA11y'

interface Props {
  conflict: SyncConflict
  formatLabel: (key: string) => ProgressLabel
  onResolve: (choice: SyncConflictChoice) => Promise<void>
}

const choices: Array<{
  id: SyncConflictChoice
  label: string
  description: string
  icon: React.ReactNode
}> = [
  {
    id: 'cloud',
    label: 'Keep Cloud',
    description: 'Use the progress from your cloud account on this device.',
    icon: <Cloud size={14} />,
  },
  {
    id: 'local',
    label: 'Keep Local',
    description: 'Replace your cloud progress with what’s saved on this device.',
    icon: <HardDrive size={14} />,
  },
  {
    id: 'merge',
    label: 'Merge Both',
    description: 'Combine changes from both saves, including notes and party progress.',
    icon: <GitMerge size={14} />,
  },
]

function summarizeState(state: TrackerState): string {
  const checkedTotal = Object.values(state.completedItems).filter(Boolean).length
  const notesTotal = Object.values(state.notes).filter(value => value.trim().length > 0).length
  const parts = [`${checkedTotal} checked item${checkedTotal === 1 ? '' : 's'}`]
  if (notesTotal > 0) parts.push(`${notesTotal} note${notesTotal === 1 ? '' : 's'}`)
  return parts.join(' · ')
}

function DifferenceList({
  title,
  keys,
  formatLabel,
}: {
  title: string
  keys: string[]
  formatLabel: (key: string) => ProgressLabel
}) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">{title}</h3>
      {keys.length ? (
        <ul className="max-h-44 space-y-1 overflow-y-auto pr-1">
          {keys.map(key => {
            const label = formatLabel(key)
            return (
              <li
                key={key}
                className="rounded-md border border-slate-800/70 bg-slate-900/45 px-2 py-1.5 text-xs leading-relaxed text-slate-300"
              >
                <span className="font-medium text-slate-100">{label.category}:</span> {label.name}
                {label.subName ? <span className="text-slate-400"> - {label.subName}</span> : null}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="rounded-md border border-slate-800/70 bg-slate-900/30 px-2 py-2 text-xs text-slate-400">
          No unique checked items.
        </p>
      )}
    </section>
  )
}

export function SyncConflictModal({ conflict, formatLabel, onResolve }: Props) {
  const [selected, setSelected] = useState<SyncConflictChoice>('merge')
  const [showDiffs, setShowDiffs] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const choiceRefs = useRef<Array<HTMLButtonElement | null>>([])
  const titleId = useId()
  const descId = useId()

  const sortedOnlyLocal = useMemo(() => [...conflict.onlyLocal].sort(), [conflict.onlyLocal])
  const sortedOnlyCloud = useMemo(() => [...conflict.onlyCloud].sort(), [conflict.onlyCloud])
  const stateByChoice: Record<SyncConflictChoice, TrackerState> = {
    cloud: conflict.cloudState,
    local: conflict.localState,
    merge: conflict.mergedState,
  }
  const selectedSummary = summarizeState(stateByChoice[selected])
  const hasCheckpointDiffs = sortedOnlyLocal.length > 0 || sortedOnlyCloud.length > 0

  useDialogA11y({ open: true, dialogRef, closeBlocked: true })

  function selectChoice(choice: SyncConflictChoice) {
    setSelected(choice)
    setError(null)
  }

  function handleRadioKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowLeft':
        next = (index + choices.length - 1) % choices.length
        break
      case 'ArrowDown':
      case 'ArrowRight':
        next = (index + 1) % choices.length
        break
      default:
        return
    }
    event.preventDefault()
    selectChoice(choices[next].id)
    choiceRefs.current[next]?.focus()
  }

  async function resolve() {
    if (busy) return
    setError(null)
    setBusy(true)
    try {
      await onResolve(selected)
    } catch (err) {
      setError(err instanceof SyncConflictResolutionError ? err.message : 'Could not apply your progress choice. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center px-4 py-6">
      <div
        aria-hidden="true"
        className={cn('absolute inset-0 bg-black/75', busy && 'cursor-wait')}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        aria-busy={busy || undefined}
        tabIndex={-1}
        className="relative max-h-[90dvh] w-full max-w-2xl overflow-y-auto junction-window p-4 shadow-2xl shadow-black/70 focus:outline-none"
      >
        <header className="mb-4">
          <h2 id={titleId} className="text-base font-semibold text-slate-100">
            Choose progress source
          </h2>
          <p id={descId} className="mt-1 max-w-[70ch] text-sm leading-relaxed text-slate-400">
            The progress on this device is different from the progress in your cloud account. Choose what to keep.
          </p>
        </header>

        <div className="mb-4 flex flex-wrap gap-2 text-xs">
          <span className="rounded-md border border-slate-800 bg-slate-900/60 px-2.5 py-1 text-slate-300">
            {hasCheckpointDiffs
              ? `Only checked on this device: ${sortedOnlyLocal.length} · Only checked in the cloud: ${sortedOnlyCloud.length}`
              : 'Checkpoints match'}
          </span>
          {conflict.notesDiffCount > 0 && (
            <span className="rounded-md border border-amber-900/60 bg-amber-950/30 px-2.5 py-1 text-amber-200">
              Notes: {conflict.notesDiffCount} differing note{conflict.notesDiffCount === 1 ? '' : 's'}
            </span>
          )}
          {conflict.playerStateDiffs.length > 0 && (
            <span className="rounded-md border border-indigo-900/60 bg-indigo-950/30 px-2.5 py-1 text-indigo-200">
              Party progress: {conflict.playerStateDiffs.length} difference{conflict.playerStateDiffs.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Progress source">
          {choices.map((choice, index) => {
            const isSelected = selected === choice.id
            return (
              <button
                key={choice.id}
                ref={button => { choiceRefs.current[index] = button }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                data-autofocus={isSelected ? true : undefined}
                disabled={busy}
                onClick={() => selectChoice(choice.id)}
                onKeyDown={event => handleRadioKey(event, index)}
                className={cn(
                  'rounded-lg border px-3 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-teal-500/40 disabled:cursor-not-allowed disabled:opacity-60',
                  isSelected
                    ? 'border-teal-500/70 bg-teal-950/30 text-teal-100'
                    : 'border-slate-800 bg-slate-900/35 text-slate-300 hover:border-slate-700',
                )}
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {choice.icon}
                  {choice.label}
                </span>
                <span className="mt-1 block text-xs font-medium text-slate-400">
                  {summarizeState(stateByChoice[choice.id])}
                </span>
                <span className="mt-1 block text-[11px] leading-relaxed text-slate-400">
                  {choice.description}
                </span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          disabled={busy}
          aria-expanded={showDiffs}
          onClick={() => setShowDiffs(value => !value)}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-teal-300 focus-visible:ring-2 focus-visible:ring-teal-500/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ChevronDown size={13} className={cn('transition-transform', showDiffs && 'rotate-180')} />
          {showDiffs ? 'Hide differences' : 'Show differences'}
        </button>

        {showDiffs && (
          <div className="mt-3 space-y-3">
            {(conflict.notesDiffCount > 0 || conflict.playerStateDiffs.length > 0) && (
              <section className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3">
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Differences in notes and party progress
                </h3>
                <ul className="space-y-1 text-xs leading-relaxed text-slate-300">
                  {conflict.notesDiffCount > 0 && (
                    <li>
                      {conflict.notesDiffCount} note{conflict.notesDiffCount === 1 ? ' is' : 's are'} different. Merging keeps both versions in the same note, separated by a line.
                    </li>
                  )}
                  {conflict.playerStateDiffs.map(diff => (
                    <li key={diff}>{diff}</li>
                  ))}
                </ul>
              </section>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <DifferenceList title="Only on this device" keys={sortedOnlyLocal} formatLabel={formatLabel} />
              <DifferenceList title="Only in the cloud" keys={sortedOnlyCloud} formatLabel={formatLabel} />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-red-900/60 bg-red-950/25 px-3 py-2 text-xs leading-relaxed text-red-200"
          >
            <AlertCircle size={13} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-4">
          <p role="status" className="text-xs text-slate-400">
            {busy ? 'Applying your choice. Cloud saves may need you to reconnect.' : `Selected choice keeps ${selectedSummary}.`}
          </p>
          <button
            type="button"
            onClick={resolve}
            disabled={busy}
            className="junction-button-primary inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy && <Loader2 size={14} className="animate-spin" />}
            {busy ? 'Applying…' : 'Save choice'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
