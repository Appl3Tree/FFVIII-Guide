import { cn } from '../../lib/utils'

interface Props {
  checked: boolean
  onChange: () => void
  label?: string
  ariaLabel?: string
  strikeThrough?: boolean
  size?: 'sm' | 'md'
  className?: string
}

export function Checkbox({ checked, onChange, label, ariaLabel, strikeThrough = true, size = 'md', className }: Props) {
  return (
    <label className={cn(
      'relative flex cursor-pointer select-none group',
      label ? 'items-start gap-2' : 'min-h-8 min-w-8 shrink-0 items-center justify-center',
      className,
    )}>
      <input
        type="checkbox"
        className="sr-only peer"
        checked={checked}
        onChange={() => onChange()}
        aria-label={ariaLabel ?? (label ? undefined : 'Toggle item')}
      />
      <span
        aria-hidden="true"
        className={cn(
          'shrink-0 rounded border-2 transition-all duration-150 flex items-center justify-center',
          label && 'mt-0.5',
          'peer-focus-visible:ring-2 peer-focus-visible:ring-teal-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-slate-950',
          size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4',
          checked
            ? 'bg-blue-600 border-blue-400'
            : 'bg-slate-950 border-slate-500 group-hover:border-slate-300'
        )}
      >
        {checked && (
          <svg viewBox="0 0 10 8" className={size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5'}>
            <path d="M1 4l3 3 5-6" stroke="#ffffff" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {label && (
        <span className={cn('text-sm leading-tight', checked && strikeThrough ? 'line-through text-slate-400' : 'text-slate-200')}>
          {label}
        </span>
      )}
    </label>
  )
}
