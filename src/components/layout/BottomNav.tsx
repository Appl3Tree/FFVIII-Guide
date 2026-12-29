import { useEffect, useId, useRef, useState } from 'react'
import { BookOpen, CheckSquare, Compass, CreditCard, Ellipsis, Sparkles, Search, FlaskConical, Package, Skull, Zap, UserRound } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { ViewMode } from '../../types'

interface Props {
  active: ViewMode
  onChange: (v: ViewMode) => void
  onSearch: () => void
}

const primaryTabs: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
  { id: 'guide',       label: 'Guide',   icon: <BookOpen size={16} /> },
  { id: 'checklist',   label: 'Checklist', icon: <CheckSquare size={16} /> },
  { id: 'sidequests',  label: 'Sidequests', icon: <Compass size={16} /> },
]

const moreTabs: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
  { id: 'player',      label: 'Player',   icon: <UserRound size={16} /> },
  { id: 'cards',       label: 'Cards',   icon: <CreditCard size={16} /> },
  { id: 'gfs',         label: 'GFs',      icon: <Sparkles size={16} /> },
  { id: 'abilities',   label: 'Abilities',icon: <Zap size={16} /> },
  { id: 'refinement',  label: 'Refine',   icon: <FlaskConical size={16} /> },
  { id: 'items',       label: 'Items',   icon: <Package size={16} /> },
  { id: 'bestiary',    label: 'Bestiary',icon: <Skull size={16} /> },
]

const fullTabs: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
  ...primaryTabs,
  ...moreTabs,
]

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
        className="bottom-nav-compact terminal-chrome fixed bottom-0 left-0 right-0 z-50 items-stretch border-t pb-[env(safe-area-inset-bottom)]"
      >
        {primaryTabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => select(tab.id)}
            aria-label={tab.label}
            aria-current={active === tab.id ? 'page' : undefined}
            className="terminal-tab flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 font-display text-[10px] font-semibold transition-colors duration-150"
          >
            {tab.icon}
            <span className="max-w-full truncate leading-none">{tab.label}</span>
          </button>
        ))}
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
          <span className="max-w-full truncate leading-none">More</span>
        </button>
      </nav>

      {moreOpen && (
        <div className="bottom-nav-compact-overlay fixed inset-0 z-40 bg-black/50" onClick={() => setMoreOpen(false)}>
          <nav
            id={moreMenuId}
            data-testid="mobile-more-menu"
            aria-label="More sections"
            className="junction-window absolute bottom-[calc(3.75rem+env(safe-area-inset-bottom))] left-3 right-3 p-2 shadow-2xl shadow-black/60"
            onClick={event => event.stopPropagation()}
          >
            <div className="grid grid-cols-3 gap-1.5">
              {moreTabs.map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => select(tab.id)}
                  aria-label={tab.label}
                  aria-current={active === tab.id ? 'page' : undefined}
                  className={cn(
                    'flex min-h-14 min-w-[44px] flex-col items-center justify-center gap-1 px-2 py-2 font-display text-[10px] font-semibold transition-colors',
                    active === tab.id ? 'junction-button-primary' : 'junction-button',
                  )}
                >
                  {tab.icon}
                  <span className="leading-none">{tab.label}</span>
                </button>
              ))}
            </div>
          </nav>
        </div>
      )}

      <nav
        aria-label="Primary navigation"
        className="bottom-nav-full terminal-chrome fixed bottom-0 left-0 right-0 z-50 items-stretch border-t pb-[env(safe-area-inset-bottom)]"
      >
        {fullTabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => select(tab.id)}
            aria-label={tab.label}
            aria-current={active === tab.id ? 'page' : undefined}
            className="terminal-tab flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 font-display text-[10px] font-semibold transition-colors duration-150"
          >
            {tab.icon}
            <span className="max-w-full truncate leading-none">{tab.label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={onSearch}
          aria-label="Search"
          className="terminal-tab flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 font-display text-[10px] font-semibold transition-colors"
        >
          <Search size={16} aria-hidden="true" />
          <span className="max-w-full truncate leading-none">Search</span>
        </button>
      </nav>
    </>
  )
}
