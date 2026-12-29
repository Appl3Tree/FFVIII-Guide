import {
  DrawMagicIcon,
  FF8HandCursor,
  GfCrystalIcon,
  GunbladeIcon,
  ItemSatchelIcon,
  JunctionRingIcon,
  LibraScanIcon,
  SeedCrestIcon,
  SeedMedalIcon,
  SeedSquadIcon,
  TripleTriadCardIcon,
  type GameIconProps,
} from '../ui/GameIcons'
import { cn } from '../../lib/utils'
import type { ViewMode } from '../../types'

export interface FF8CommandEntry {
  id: ViewMode
  label: string
  mobileLabel: string
  locationTitle: string
  help: string
  star?: boolean
  Icon: (props: GameIconProps) => React.ReactNode
}

/**
 * Canonical PS1 FFVIII vertical command menu entries shared across desktop
 * Right-Column CommandWindow, HELP masthead, Location strip, and mobile BottomNav.
 */
export const FF8_COMMANDS: FF8CommandEntry[] = [
  {
    id: 'guide',
    label: 'Guide',
    mobileLabel: 'Guide',
    locationTitle: 'Balamb Garden — Walkthrough',
    help: 'Follow the story walkthrough & missable checklist',
    Icon: GunbladeIcon,
  },
  {
    id: 'checklist',
    label: 'Checklist',
    mobileLabel: 'Checklist',
    locationTitle: 'SeeD Record — Completion Checklist',
    help: 'Track achievements, missables & SeeD milestones',
    Icon: SeedMedalIcon,
  },
  {
    id: 'sidequests',
    label: 'Sidequests',
    mobileLabel: 'Quests',
    locationTitle: 'Garden Directives — Optional Routes',
    help: 'Review optional Balamb & world mission routes',
    Icon: SeedCrestIcon,
  },
  {
    id: 'cards',
    label: 'Card',
    mobileLabel: 'Cards',
    locationTitle: 'Triple Triad — Card Archive',
    help: 'Look at Triple Triad cards & Card Mod yields',
    star: true,
    Icon: TripleTriadCardIcon,
  },
  {
    id: 'gfs',
    label: 'GF',
    mobileLabel: 'GFs',
    locationTitle: 'Guardian Forces — Junction Roster',
    help: 'Inspect Guardian Forces & ability learning order',
    Icon: GfCrystalIcon,
  },
  {
    id: 'abilities',
    label: 'Ability',
    mobileLabel: 'Abilities',
    locationTitle: 'Junction System — Ability Index',
    help: 'Browse Junction, Command & Support abilities',
    Icon: JunctionRingIcon,
  },
  {
    id: 'refinement',
    label: 'Refine',
    mobileLabel: 'Refine',
    locationTitle: 'Mag-RF & Med-RF — Refinement Chains',
    help: 'Check Magic, Medicine, Ammo & Card Mod recipes',
    Icon: DrawMagicIcon,
  },
  {
    id: 'items',
    label: 'Item',
    mobileLabel: 'Items',
    locationTitle: 'Field Inventory — Items & Weapons',
    help: 'Search inventory items, loot & weapon upgrades',
    Icon: ItemSatchelIcon,
  },
  {
    id: 'bestiary',
    label: 'Bestiary',
    mobileLabel: 'Bestiary',
    locationTitle: 'Libra Archive — Enemy Bestiary',
    help: 'Scan enemy stats, Draw spells, Mug & drops',
    Icon: LibraScanIcon,
  },
  {
    id: 'player',
    label: 'Status',
    mobileLabel: 'Party',
    locationTitle: 'Active Squad — Party & Blue Magic',
    help: 'Configure squad levels, Magic stocks & Blue Magic',
    Icon: SeedSquadIcon,
  },
]

export const FF8_COMMAND_BY_ID: Record<ViewMode, FF8CommandEntry> = Object.fromEntries(
  FF8_COMMANDS.map(entry => [entry.id, entry]),
) as Record<ViewMode, FF8CommandEntry>

interface CommandWindowProps {
  active: ViewMode
  onSelect: (view: ViewMode) => void
  onHoverChange?: (view: ViewMode | null) => void
  className?: string
}

/**
 * Iconic PS1 Final Fantasy VIII Right-Column Stacked Command Window
 * with embossed COMMAND micro-tag and white gloved pointing-hand cursor.
 */
export function CommandWindow({
  active,
  onSelect,
  onHoverChange,
  className,
}: CommandWindowProps) {
  return (
    <nav
      aria-label="Guide sections"
      data-testid="ff8-command-window"
      onMouseLeave={() => onHoverChange?.(null)}
      className={cn('ff8-menu-plate shrink-0 px-1.5 pb-1.5 pt-1', className)}
    >
      <div className="mb-1 flex items-center justify-between border-b border-[var(--metal-border-subtle)] px-1 pb-1">
        <span className="ff8-plate-tag">COMMAND</span>
        <span className="font-mono text-[9px] uppercase tracking-widest text-slate-300">
          SeeD Menu
        </span>
      </div>

      <div className="ff8-cmd-list flex flex-col gap-px">
        {FF8_COMMANDS.map(cmd => {
          const isActive = active === cmd.id
          const Icon = cmd.Icon
          return (
            <button
              key={cmd.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelect(cmd.id)}
              onMouseEnter={() => onHoverChange?.(cmd.id)}
              onFocus={() => onHoverChange?.(cmd.id)}
              onBlur={() => onHoverChange?.(null)}
              className="ff8-cmd-row"
            >
              <span className="flex w-6 shrink-0 items-center justify-start" aria-hidden="true">
                <FF8HandCursor size={23} className="ff8-cmd-cursor" />
              </span>
              <Icon
                size={14}
                className={cn(
                  'shrink-0 transition-colors',
                  isActive ? 'text-amber-300' : 'text-slate-300',
                )}
              />
              <span className="min-w-0 flex-1 truncate font-display text-[13px] font-semibold leading-tight tracking-wide">
                {cmd.label}
                {cmd.star && (
                  <span className="ff8-card-star ml-0.5 text-[11px]" aria-hidden="true">
                    ★
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

interface TelemetryBoxProps {
  seedRank: string
  doneTracked: number
  totalTracked: number
  overallPct: number
  activePartyCount: number
  partyBaseLevel: number
  className?: string
}

/**
 * Iconic PS1 Final Fantasy VIII bottom-right metallic status readout
 * mirroring the in-game PLAY / SeeD / GIL telemetry box.
 */
export function SeedTelemetryBox({
  seedRank,
  doneTracked,
  totalTracked,
  overallPct,
  activePartyCount,
  partyBaseLevel,
  className,
}: TelemetryBoxProps) {
  return (
    <section
      aria-label="SeeD rank and completion status"
      className={cn('ff8-menu-plate shrink-0 px-3 py-2 font-mono text-xs', className)}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="ff8-plate-tag">DONE</span>
        <span className="ff8-menu-text font-semibold tabular-nums">
          {doneTracked}/{totalTracked}
          <span className="ml-1 text-[10px] text-slate-300">({overallPct}%)</span>
        </span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="ff8-plate-tag">SeeD</span>
        <span className="ff8-hp-rule ff8-menu-text pb-0.5 font-bold tabular-nums text-amber-300">
          RANK {seedRank}
        </span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="ff8-plate-tag">SQUAD</span>
        <span className="ff8-menu-text tabular-nums text-[11px]">
          {activePartyCount}/3 · LV {partyBaseLevel}
        </span>
      </div>
    </section>
  )
}
