import { cn } from '../../lib/utils'

type Variant = 'teal' | 'indigo' | 'blue' | 'amber' | 'green' | 'emerald' | 'red' | 'violet' | 'purple' | 'sky' | 'slate'

const variants: Record<Variant, string> = {
  teal:    'bg-teal-900/60 text-teal-200 border-teal-500/75',
  indigo:  'bg-indigo-900/60 text-indigo-200 border-indigo-400/75',
  blue:    'bg-sky-900/60 text-sky-200 border-sky-400/75',
  amber:   'bg-amber-900/60 text-amber-200 border-amber-500/75',
  green:   'bg-emerald-900/60 text-emerald-200 border-emerald-500/75',
  emerald: 'bg-emerald-900/60 text-emerald-200 border-emerald-500/75',
  red:     'bg-rose-900/60 text-rose-200 border-rose-500/75',
  violet:  'bg-violet-900/60 text-violet-200 border-violet-400/75',
  purple:  'bg-violet-900/60 text-violet-200 border-violet-400/75',
  sky:     'bg-sky-900/60 text-sky-200 border-sky-400/75',
  slate:   'bg-slate-800/80 text-slate-200 border-slate-500/80',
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
