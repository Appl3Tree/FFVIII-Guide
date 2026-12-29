import { cn } from '../../lib/utils'

interface Props {
  className?: string
}

/** Crisp geometric Balamb Garden SeeD terminal crest (no copyrighted artwork). */
export function GardenMark({ className }: Props) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <rect x="1.5" y="1.5" width="37" height="37" rx="1.5" fill="var(--surface-inset)" stroke="var(--metal-lip)" strokeWidth="1.5" />
      <rect x="4" y="4" width="15" height="3.5" fill="var(--seed-crimson)" />
      <rect x="19" y="4" width="7" height="3.5" fill="var(--seed-gold)" />
      <rect x="26" y="4" width="10" height="3.5" fill="var(--seed-navy)" />
      <path d="M20 10.5 32 17v9.5L20 35 8 26.5V17l12-6.5Z" fill="var(--surface-panel)" stroke="var(--seed-sky)" strokeWidth="1.5" />
      <path d="M13.5 26 26.5 16" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="square" />
      <path d="M15.5 27.5 12.5 24" stroke="var(--seed-gold)" strokeWidth="2" strokeLinecap="square" />
      <circle cx="20" cy="22" r="2.6" fill="var(--seed-crimson)" stroke="var(--ink)" strokeWidth="1.1" />
    </svg>
  )
}
