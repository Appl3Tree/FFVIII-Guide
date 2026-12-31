import { cn } from '../../lib/utils'

type Variant = 'teal' | 'indigo' | 'blue' | 'amber' | 'green' | 'emerald' | 'red' | 'violet' | 'purple' | 'sky' | 'slate'

const COOL_CHIP = 'bg-sky-950/35 text-sky-200/90 border-sky-500/25'
const WARM_CHIP = 'bg-amber-950/35 text-amber-200/90 border-amber-500/30'
const COMPLETE_CHIP = 'bg-emerald-950/45 text-emerald-200 border-emerald-500/35'
const CRITICAL_CHIP = 'bg-rose-950/50 text-rose-200 border-rose-500/40'
const NEUTRAL_CHIP = 'bg-slate-800/45 text-slate-300 border-slate-600/40'

const variants: Record<Variant, string> = {
  teal:    COOL_CHIP,
  indigo:  COOL_CHIP,
  blue:    COOL_CHIP,
  amber:   WARM_CHIP,
  green:   COMPLETE_CHIP,
  emerald: COMPLETE_CHIP,
  red:     CRITICAL_CHIP,
  violet:  COOL_CHIP,
  purple:  COOL_CHIP,
  sky:     COOL_CHIP,
  slate:   NEUTRAL_CHIP,
}

interface Props {
  children: React.ReactNode
  variant?: Variant
  className?: string
}

export function Badge({ children, variant = 'slate', className }: Props) {
  return (
    <span className={cn('junction-slot', variants[variant], className)}>
      {children}
    </span>
  )
}
