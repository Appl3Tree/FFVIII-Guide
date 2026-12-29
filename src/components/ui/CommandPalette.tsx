import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Search, X, CheckCircle2 } from 'lucide-react'
import { cn } from '../../lib/utils'
import {
  DrawMagicIcon,
  GfCrystalIcon,
  GunbladeIcon,
  ItemSatchelIcon,
  JunctionRingIcon,
  LibraScanIcon,
  MissableAlertIcon,
  SeedCrestIcon,
  SeedMedalIcon,
  TripleTriadCardIcon,
} from './GameIcons'
import { useDialogA11y } from './useDialogA11y'
import type { SearchResult } from '../../hooks/useSearch'

const typeIcons: Record<SearchResult['type'], React.ReactNode> = {
  chapter:     <GunbladeIcon size={14} />,
  missable:    <MissableAlertIcon size={14} />,
  achievement: <SeedMedalIcon size={14} />,
  task:        <CheckCircle2 size={14} />,
  sidequest:   <SeedCrestIcon size={14} />,
  card:        <TripleTriadCardIcon size={14} />,
  gf:          <GfCrystalIcon size={14} />,
  ability:     <JunctionRingIcon size={14} />,
  magic:       <DrawMagicIcon size={14} />,
  refinement:  <DrawMagicIcon size={14} />,
  item:        <ItemSatchelIcon size={14} />,
  weapon:      <GunbladeIcon size={14} />,
  enemy:       <LibraScanIcon size={14} />,
}

const typeColors: Record<SearchResult['type'], string> = {
  chapter:     'text-teal-400',
  missable:    'text-amber-400',
  achievement: 'text-yellow-400',
  task:        'text-teal-400',
  sidequest:   'text-indigo-400',
  card:        'text-indigo-400',
  gf:          'text-violet-400',
  ability:     'text-sky-300',
  magic:       'text-violet-300',
  refinement:  'text-emerald-400',
  item:        'text-sky-400',
  weapon:      'text-rose-400',
  enemy:       'text-red-400',
}

interface Props {
  open: boolean
  query: string
  results: SearchResult[]
  onQueryChange: (q: string) => void
  onClose: () => void
  onSelect: (result: SearchResult) => void
}

export function CommandPalette({ open, query, results, onQueryChange, onClose, onSelect }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const keyboardNavRef = useRef(false)
  const listboxId = useId()
  const [activeIndex, setActiveIndex] = useState(0)

  useDialogA11y({ open, dialogRef, onClose })

  useEffect(() => {
    keyboardNavRef.current = false
    setActiveIndex(results.length > 0 ? 0 : -1)
  }, [open, query, results])

  const safeActiveIndex =
    results.length > 0 ? Math.min(Math.max(activeIndex, 0), results.length - 1) : -1
  const activeOptionId =
    safeActiveIndex >= 0 ? `${listboxId}-option-${safeActiveIndex}` : undefined

  useEffect(() => {
    if (!open || !activeOptionId || !keyboardNavRef.current) return
    keyboardNavRef.current = false
    document.getElementById(activeOptionId)?.scrollIntoView?.({ block: 'nearest' })
  }, [open, activeOptionId])

  function handleInputKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) return
    if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        keyboardNavRef.current = true
        setActiveIndex(i => (i < 0 ? 0 : (i + 1) % results.length))
        break
      case 'ArrowUp':
        e.preventDefault()
        keyboardNavRef.current = true
        setActiveIndex(i => (i <= 0 ? results.length - 1 : i - 1))
        break
      case 'Home':
        e.preventDefault()
        keyboardNavRef.current = true
        setActiveIndex(0)
        break
      case 'End':
        e.preventDefault()
        keyboardNavRef.current = true
        setActiveIndex(results.length - 1)
        break
      case 'Enter': {
        if (safeActiveIndex < 0) return
        e.preventDefault()
        const chosen = results[safeActiveIndex]
        if (chosen) {
          onSelect(chosen)
          onClose()
        }
        break
      }
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[85] flex items-start justify-center pt-16 px-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search FFVIII Guide"
        tabIndex={-1}
        className="relative w-full max-w-lg junction-window overflow-hidden shadow-2xl shadow-black/60"
      >
        {/* Search input */}
        <div className="junction-titlebar flex items-center gap-3 pl-4 pr-3 py-3">
          <Search size={16} className="text-slate-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-autocomplete="list"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-label="Search chapters, cards, GFs, missables"
            data-autofocus
            value={query}
            onChange={e => onQueryChange(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search chapters, cards, GFs, missables…"
            className="flex-1 rounded bg-transparent px-1 text-white placeholder-slate-400 text-sm"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto py-1">
          {query.length < 2 && (
            <p className="px-4 py-6 text-center text-slate-400 text-sm">Type to search the guide…</p>
          )}
          {query.length >= 2 && results.length === 0 && (
            <p role="status" aria-live="polite" className="px-4 py-6 text-center text-slate-400 text-sm">
              No results for "{query}"
            </p>
          )}
          <div id={listboxId} role="listbox" aria-label="Search results" hidden={results.length === 0}>
            {results.map((r, idx) => {
              const isActive = idx === safeActiveIndex
              return (
                <button
                  key={`${r.type}:${r.id}:${idx}`}
                  id={`${listboxId}-option-${idx}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => { onSelect(r); onClose() }}
                  className={cn(
                    'w-full flex items-start gap-3 px-4 py-2.5 text-left transition-colors group border-l-2',
                    isActive
                      ? 'bg-teal-500/15 border-teal-400'
                      : 'border-transparent hover:bg-white/5'
                  )}
                >
                  <span className={cn('mt-0.5 shrink-0', typeColors[r.type])} aria-hidden="true">{typeIcons[r.type]}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-white leading-tight break-words [overflow-wrap:anywhere]">{r.title}</div>
                    <div className="text-xs text-slate-400 leading-relaxed break-words [overflow-wrap:anywhere]">{r.subtitle}</div>
                  </div>
                  <span className={cn('text-xs capitalize shrink-0 mt-0.5', typeColors[r.type])}>
                    {r.type}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-3 py-2 border-t border-slate-600/40 flex flex-wrap gap-4 text-xs text-slate-400">
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
          <span>Esc Close</span>
          <span>⌘K Open</span>
        </div>
      </div>
    </div>
  )
}
