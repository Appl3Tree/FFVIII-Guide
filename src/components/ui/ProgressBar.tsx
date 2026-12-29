import { cn } from '../../lib/utils'

export type ProgressColor = 'teal' | 'sky' | 'indigo' | 'amber' | 'emerald' | 'violet'

interface Props {
  value: number  // 0-100
  className?: string
  label?: string
  color?: ProgressColor
}

export function ProgressBar({ value, className, label, color = 'teal' }: Props) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)))
  return (
    <div className={cn('space-y-1', className)}>
      {label && (
        <div className="flex justify-between font-mono text-[11px] text-slate-400">
          <span>{label}</span>
          <span className="tabular-nums">{clamped}%</span>
        </div>
      )}
      <progress
        className="seed-meter"
        data-color={color}
        value={clamped}
        max={100}
        aria-label={label ?? 'Progress'}
        aria-hidden={label ? undefined : true}
      />
    </div>
  )
}
