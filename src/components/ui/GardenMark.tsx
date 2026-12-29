import { useId } from 'react'
import { cn } from '../../lib/utils'

interface Props {
  className?: string
}

/**
 * Compact Balamb Garden SeeD / Griever & Revolver Gunblade crest for header rails.
 * Theme-aware via CSS custom properties (zero inline styles).
 */
export function GardenMark({ className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const emberId = `gm-ember-${uid}`

  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient id={emberId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" className="ff8-stop-ember-1" />
          <stop offset="55%" className="ff8-stop-ember-2" />
          <stop offset="100%" className="ff8-stop-ember-3" />
        </linearGradient>
      </defs>
      {/* Bevelled metallic silver-slate frame */}
      <rect x="1" y="1" width="38" height="38" className="ff8-mark-plate" strokeWidth="1.6" />
      {/* Crimson-ember sweeping Amano ribbon arc */}
      <path
        d="M5 24c4-9 11-15 21-17 4-.8 7-.3 9 1-7 .4-13 3.4-18 8.6-4.5 4.6-7.6 10.6-8.4 17.4-2.4-2.8-3.7-6.2-3.6-10Z"
        fill={`url(#${emberId})`}
      />
      {/* Diagonal Revolver Gunblade silhouette */}
      <path d="M12.5 29.5 30.5 11.5l3.5-1-1 3.5-18 18-2.5-2.5Z" className="ff8-mark-silver" />
      <path d="M9.8 27.6 13.6 24.4l2.4 2.4-3.2 3.8-3-3Z" className="ff8-mark-silver" />
      {/* Stylized Griever cross-dagger */}
      <path
        d="M20 9.5 22.8 14.5 28 15.8 23.2 19 20 31.5 16.8 19 12 15.8 17.2 14.5 20 9.5Z"
        className="ff8-mark-crest"
        strokeWidth="1.1"
        strokeLinejoin="miter"
      />
    </svg>
  )
}
