import { useEffect, useId, useRef, useState } from 'react'
import { Ellipsis, Search } from 'lucide-react'
import { cn } from '../../lib/utils'
import { FF8HandCursor } from '../ui/GameIcons'
import { FF8_COMMANDS, type FF8CommandEntry } from './CommandWindow'
import type { ViewMode } from '../../types'

interface Props {
  active: ViewMode
  onChange: (v: ViewMode) => void
  onSearch: () => void
}

const PRIMARY_IDS: ViewMode[] = ['guide', 'checklist', 'sidequests']
const primaryTabs: FF8CommandEntry[] = PRIMARY_IDS.map(
  id => FF8_COMMANDS.find(cmd => cmd.id === id)!,
)
const moreTabs: FF8CommandEntry[] = FF8_COMMANDS.filter(
  cmd => !PRIMARY_IDS.includes(cmd.id),
)

export function BottomNav({ active, onChange, onSearch }: Props) {
  const [moreOpen, setMoreOpen] = useState(false)
  const moreMenuId = useId()
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const moreActive = moreTabs.some(tab => tab.id === active)

  useEffect(() => {
    if (!moreOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
      const trigger = moreButtonRef.current
      if (!trigger || !trigger.getClientRects().length || trigger.closest('[inert]')) return
      event.preventDefault()
      setMoreOpen(false)
      trigger.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [moreOpen])

  const select = (view: ViewMode) => {
    setMoreOpen(false)
    onChange(view)
  }

  return (
    <>
      <nav
        aria-label="Primary navigation"
        className="bottom-nav-compact ff8-menu-plate relative z-50 w-full shrink-0 items-stretch border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)]"
      >
        {primaryTabs.map(tab => {
          const Icon = tab.Icon
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => select(tab.id)}
              aria-label={tab.mobileLabel}
              aria-current={active === tab.id ? 'page' : undefined}
              className="terminal-tab flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 font-display text-[10px] font-semibold transition-colors duration-150"
            >
              <Icon size={16} />
              <span className="max-w-full truncate leading-none">{tab.mobileLabel}</span>
            </button>
          )
        })}
        <button
          type="button"
          onClick={onSearch}
          aria-label="Search"
          className="terminal-tab flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 font-display text-[10px] font-semibold transition-colors"
        >
          <Search size={16} aria-hidden="true" />
          <span className="max-w-full truncate leading-none">Search</span>
        </button>
        <button
          ref={moreButtonRef}
          type="button"
          onClick={() => setMoreOpen(open => !open)}
          aria-label="More tabs"
          aria-expanded={moreOpen}
          aria-controls={moreOpen ? moreMenuId : undefined}
          data-active={moreActive || moreOpen ? 'true' : undefined}
          className="terminal-tab flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 font-display text-[10px] font-semibold transition-colors"
        >
          <Ellipsis size={16} aria-hidden="true" />
          <span className="max-w-full truncate leading-none">Menu</span>
        </button>
      </nav>

      {moreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="More sections"
          className="bottom-nav-compact-overlay fixed inset-0 z-40 bg-black/50"
          onClick={() => setMoreOpen(false)}
        >
          <nav
            id={moreMenuId}
            data-testid="mobile-more-menu"
            aria-label="More sections"
            className="ff8-menu-plate absolute bottom-[calc(3.75rem+env(safe-area-inset-bottom))] left-3 right-3 p-2 shadow-2xl shadow-black/60"
            onClick={event => event.stopPropagation()}
          >
            <div className="mb-1.5 flex items-center justify-between border-b border-[var(--metal-border-subtle)] px-1 pb-1">
              <span className="ff8-plate-tag">COMMAND</span>
              <span className="font-mono text-[9px] uppercase tracking-widest text-slate-300">SeeD Sections</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {moreTabs.map(tab => {
                const Icon = tab.Icon
                const isActive = active === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => select(tab.id)}
                    aria-label={tab.mobileLabel}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex min-h-11 min-w-[44px] items-center gap-2 px-2.5 py-2 font-display text-xs font-semibold transition-colors',
                      isActive ? 'junction-button-primary' : 'junction-button',
                    )}
                  >
                    {isActive && <FF8HandCursor size={16} />}
                    <Icon size={15} />
                    <span className="truncate leading-none">
                      {tab.label}
                      {tab.star && <span className="ff8-card-star ml-0.5 text-[10px]" aria-hidden="true">★</span>}
                    </span>
                  </button>
                )
              })}
            </div>
          </nav>
        </div>
      )}

      <nav
        aria-label="Primary navigation"
        className="bottom-nav-full ff8-menu-plate relative z-50 w-full shrink-0 items-stretch border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)]"
      >
        {FF8_COMMANDS.map(tab => {
          const Icon = tab.Icon
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => select(tab.id)}
              aria-label={tab.mobileLabel}
              aria-current={active === tab.id ? 'page' : undefined}
              className="terminal-tab flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 font-display text-[10px] font-semibold transition-colors duration-150"
            >
              <Icon size={15} />
              <span className="max-w-full truncate leading-none">{tab.mobileLabel}</span>
            </button>
          )
        })}
        <button
          type="button"
          onClick={onSearch}
          aria-label="Search"
          className="terminal-tab flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 font-display text-[10px] font-semibold transition-colors"
        >
          <Search size={15} aria-hidden="true" />
          <span className="max-w-full truncate leading-none">Search</span>
        </button>
      </nav>
    </>
  )
}
