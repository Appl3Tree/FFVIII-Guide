import { cn } from '../../lib/utils'

export interface GameIconProps {
  size?: number
  className?: string
}

/**
 * Classic PS1 / Remastered Final Fantasy VIII white gloved pointing-hand cursor.
 * Modeled after FFVIII's in-game menu pointer (bold dark outline, bright white
 * puffy glove, shaded underside, horizontal right-pointing index finger).
 */
export function FF8HandCursor({
  size = 22,
  dimmed = false,
  className,
}: GameIconProps & { dimmed?: boolean }) {
  const height = Math.round((size * 18) / 26)
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 26 18"
      fill="none"
      aria-hidden="true"
      className={cn(
        'shrink-0 ff8-hand-cursor',
        dimmed && 'ff8-hand-cursor-dim',
        className,
      )}
    >
      {/* Glove underside & curled fingers shadow silhouette */}
      <path
        d="M2.2 6.4C2.2 4.6 3.7 3.2 5.6 3.2h5.2c1.1 0 1.8-.9 3.1-1.3 1.2-.4 2.4.1 2.7 1.1.2.6-.2 1.2-.8 1.5l8.1.1c1.1 0 1.8.8 1.8 1.7 0 1-.8 1.7-1.9 1.7h-6.6c.8.3 1.3 1 1.2 1.8-.1.8-.7 1.4-1.5 1.5.5.4.8 1 .7 1.7-.1.8-.8 1.4-1.7 1.4h-1.2c.3.4.4.9.2 1.4-.3.8-1 1.2-1.9 1.2H7.6c-1.8 0-3.1-.7-4.1-1.9-.9-1.1-1.3-2.5-1.3-4.1V6.4Z"
        className="ff8-cursor-body"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Lower glove subtle metallic-grey underside shade */}
      <path
        d="M4.2 11.4c.9 1.8 2.4 2.8 4.6 2.8h4.5c.8 0 1.3-.3 1.5-.8.2-.4.1-.9-.3-1.2h1.3c.7 0 1.2-.4 1.2-1 0-.5-.4-.9-1-1h.7c.7 0 1.2-.4 1.2-1 0-.5-.4-.9-1-.9H9.5c-1.7 0-3.3.9-5.3 3.1Z"
        className="ff8-cursor-shade"
      />
      {/* Knuckle / curled finger creases */}
      <path
        d="M12.2 8.2h5.1M11.6 10.7h4.4M10.8 13.1h3.1M5.2 5.4v6.3"
        className="ff8-cursor-crease"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Squall's Revolver Gunblade silhouette (Walkthrough / Guide / Weapons). */
export function GunbladeIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Broad steel sword blade */}
      <path
        d="M21.2 2.8 19.6 6.8 11.4 15 9 12.6 17.2 4.4 21.2 2.8Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="miter"
      />
      {/* Blade spine fuller */}
      <path d="M18.9 5.1 10.8 13.2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="square" />
      {/* Revolving 6-chamber cylinder */}
      <rect
        x="6.4"
        y="11.6"
        width="4.4"
        height="3.4"
        rx="0.6"
        transform="rotate(-45 8.6 13.3)"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      {/* Trigger guard & curved pistol grip */}
      <path
        d="M7.6 15.2 5.2 19.6 3 18.6 5.5 14.1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M8.5 15.6c.7.7.7 1.7 0 2.3-.6.5-1.5.5-2.1-.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      {/* Pommel Griever chain ring */}
      <circle cx="3.3" cy="20.4" r="1.2" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

/** Balamb Garden SeeD Crest (Overview / Sidequests / Directives). */
export function SeedCrestIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Faceted Garden shield */}
      <path
        d="M12 2.2 20 5.6v6.2c0 4.6-3.2 8.2-8 10-4.8-1.8-8-5.4-8-10V5.6L12 2.2Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="miter"
      />
      {/* Upper SeeD banner bar */}
      <path d="M5.2 7.5h13.6" stroke="currentColor" strokeWidth="1.3" />
      {/* Winged SeeD chevron & compass star */}
      <path
        d="M7.5 11.4 12 16.4l4.5-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path d="M12 8.8v8.4M9.5 11.4h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="square" />
    </svg>
  )
}

/** Guardian Force Summon Crystal (GFs). */
export function GfCrystalIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Orbiting astral summon arcs */}
      <path
        d="M4.2 15.2A8.6 8.6 0 0 1 8.8 4.2M19.8 8.8a8.6 8.6 0 0 1-4.6 11"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      {/* Central faceted GF crystal */}
      <path
        d="M12 2.5 17.5 12 12 21.5 6.5 12 12 2.5Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="miter"
      />
      {/* Inner prism facets */}
      <path d="M12 2.5v19M6.5 12h11" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
      <path d="M12 8.2 14.3 12 12 15.8 9.7 12 12 8.2Z" fill="currentColor" />
    </svg>
  )
}

/** Junction Tri-Ring with FFVIII's square-spiral Junction core (Abilities / Junctions). */
export function JunctionRingIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Interlocked tri-ring orbital paths */}
      <circle cx="12" cy="7.2" r="4.4" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.82" />
      <circle cx="7.8" cy="14.8" r="4.4" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.82" />
      <circle cx="16.2" cy="14.8" r="4.4" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.82" />
      {/* FFVIII iconic square-spiral junction seal at center */}
      <path
        d="M10.2 10.6h3.6v3.4h-2.5v-1.9h1.2"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  )
}

/** Triple Triad Playing Card with rank cross pips (Cards). */
export function TripleTriadCardIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Crisp bevelled Triple Triad card body */}
      <rect
        x="4.5"
        y="2.5"
        width="15"
        height="19"
        rx="1.2"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      {/* Top-left rank diamond cross (Top / Left / Right / Bottom ranks) */}
      <path
        d="M9 5.5v1.6M9 9.5v1.6M6.8 8.3h1.4M9.8 8.3h1.4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="square"
      />
      {/* Card artwork crest diamond */}
      <path
        d="M14 11.4 17 14.8 14 18.2 11 14.8 14 11.4Z"
        fill="currentColor"
        fillOpacity="0.32"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  )
}

/** Draw Magic Swirl & floating Draw Point orb (Magic / Refinement). */
export function DrawMagicIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Twin swirling Draw ribbons */}
      <path
        d="M4 17.5c1.5-5.5 5.4-8.8 10.6-9.8 2.2-.4 4.1-.1 5.4 1.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M20 6.5c-1.5 5.5-5.4 8.8-10.6 9.8-2.2.4-4.1.1-5.4-1.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Radiant Draw Point core */}
      <path
        d="M12 6.8 13.5 10.5 17.2 12 13.5 13.5 12 17.2 10.5 13.5 6.8 12 10.5 10.5 12 6.8Z"
        fill="currentColor"
      />
    </svg>
  )
}

/** Libra Enemy Scan Reticle (Bestiary / Enemy Scan). */
export function LibraScanIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Tactical corner scan brackets */}
      <path
        d="M3.5 8.5V4.8L4.8 3.5H8.5M15.5 3.5h3.7l1.3 1.3v3.7M20.5 15.5v3.7l-1.3 1.3h-3.7M8.5 20.5H4.8l-1.3-1.3v-3.7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="square"
      />
      {/* Libra eye & scan ring */}
      <path
        d="M5.8 12c1.7-2.6 3.8-4 6.2-4s4.5 1.4 6.2 4c-1.7 2.6-3.8 4-6.2 4s-4.5-1.4-6.2-4Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.45"
      />
      <circle cx="12" cy="12" r="1.9" fill="currentColor" />
      <path d="M12 5.2v1.6M12 17.2v1.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="square" />
    </svg>
  )
}

/** Quistis Blue Magic Chain Whip with arcane spark (Blue Magic). */
export function BlueMagicWhipIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Whip handle */}
      <path d="M4 19.8 8.2 15.6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
      {/* Coiled chain-whip lash */}
      <path
        d="M8.2 15.6c2.6-2.4 5.4-1.4 5.6-4.1.2-2.6-3.6-3.2-3.4-5.4.2-2 2.8-3.1 5.4-2.1 1.7.7 2.9 2.2 2.9 4.2 0 2.5-1.8 4.4-4.2 5.4"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Blue Magic arcane star tip */}
      <path
        d="M18.4 12.6 19.3 15 21.7 15.9 19.3 16.8 18.4 19.2 17.5 16.8 15.1 15.9 17.5 15 18.4 12.6Z"
        fill="currentColor"
      />
    </svg>
  )
}

/** SeeD Rank Medal / Trophy (Checklist / Achievements / SeeD Rank). */
export function SeedMedalIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Balamb officer ribbon bar */}
      <path
        d="M6.5 3h11l-1.8 4.5H8.3L6.5 3Z"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="miter"
      />
      {/* Octagonal SeeD rank medallion */}
      <path
        d="M9.4 9.2h5.2l3.4 3.4v5.2l-3.4 3.2H9.4L6 17.8v-5.2l3.4-3.4Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="miter"
      />
      {/* Center SeeD rank star */}
      <path
        d="M12 11.4 13.1 14 15.8 14.3 13.7 16 14.3 18.6 12 17.2 9.7 18.6 10.3 16 8.2 14.3 10.9 14 12 11.4Z"
        fill="currentColor"
      />
    </svg>
  )
}

/** Apothecary Potion / Field Item Vial (Items). */
export function ItemSatchelIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Corked vial neck */}
      <path d="M9.5 3h5M10.4 3v3.4L6.2 11.2v7.6L8 20.6h8l1.8-1.8v-7.6l-4.2-4.8V3" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="miter" strokeLinecap="square" />
      {/* Liquid chamber fill */}
      <path d="M7.6 14.2h8.8v4.2l-1 1H8.6l-1-1v-4.2Z" fill="currentColor" fillOpacity="0.32" />
      <path d="M7.6 14.2h8.8" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  )
}

/** SeeD 3-Member Active Squad Badge (Player / Party Status). */
export function SeedSquadIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Lead cadet */}
      <circle cx="12" cy="7.2" r="2.7" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.2 19.2c0-2.7 2.1-4.8 4.8-4.8s4.8 2.1 4.8 4.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
      {/* Left & right wingmen (3-party FFVIII formation) */}
      <circle cx="5.4" cy="10.2" r="1.9" stroke="currentColor" strokeWidth="1.35" />
      <path d="M2.5 18.8c0-1.9 1.3-3.4 3.2-3.6" stroke="currentColor" strokeWidth="1.35" strokeLinecap="square" />
      <circle cx="18.6" cy="10.2" r="1.9" stroke="currentColor" strokeWidth="1.35" />
      <path d="M21.5 18.8c0-1.9-1.3-3.4-3.2-3.6" stroke="currentColor" strokeWidth="1.35" strokeLinecap="square" />
    </svg>
  )
}

/** Sharp FFVIII Warning Diamond (Missables). */
export function MissableAlertIcon({ size = 16, className }: GameIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <path
        d="M12 2.4 21.6 12 12 21.6 2.4 12 12 2.4Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="miter"
      />
      <path d="M12 7.5v5.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="square" />
      <rect x="11" y="15" width="2" height="2" fill="currentColor" />
    </svg>
  )
}
