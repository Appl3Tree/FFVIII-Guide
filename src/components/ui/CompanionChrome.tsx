import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Eye,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Swords,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import {
  PLAYSTYLE_OPTIONS,
  ROUTE_PICKUP_BY_ID,
  isCheckpointComplete,
  isRoutePickupComplete,
  type BossQuickCardData,
  type EvaluatedPreCutoffGate,
  type InlineCardRuleCallout,
  type InlineDrawPointGroup,
  type InlineShopStop,
  type RecoveryInfo,
} from '../../data/companionData'
import type { Checkpoint, PlaystyleMode, RecoveryStatus, ShopInventory } from '../../types'
import { Badge } from './Badge'
import { Checkbox } from './Checkbox'
import { DrawMagicIcon, MissableAlertIcon, TripleTriadCardIcon } from './GameIcons'

// ─── Recovery Status Badge ────────────────────────────────────────────────────

const RECOVERY_STYLES: Record<RecoveryStatus, { label: string; className: string }> = {
  permanent: {
    label: 'Permanent — Gone Forever',
    className: 'bg-rose-950/50 text-rose-200 border-rose-500/40',
  },
  'recoverable-disc4': {
    label: 'Second Chance Later',
    className: 'bg-sky-950/35 text-sky-200/90 border-sky-500/25',
  },
  'recoverable-later': {
    label: 'Recoverable Later',
    className: 'bg-slate-800/45 text-slate-300 border-slate-600/40',
  },
}

export function RecoveryBadge({
  info,
  status,
  className,
}: {
  info?: RecoveryInfo | null
  status?: RecoveryStatus | null
  className?: string
}) {
  const resolvedStatus = info?.status ?? status
  if (!resolvedStatus) return null
  const style = RECOVERY_STYLES[resolvedStatus]
  const label = info?.badgeLabel ?? style.label
  return (
    <span
      title={info?.detail}
      className={cn('junction-slot', style.className, className)}
    >
      {label}
    </span>
  )
}

// ─── Playstyle Mode Selector ──────────────────────────────────────────────────

export function PlaystyleModeSelector({
  value,
  onChange,
  compact = false,
  className,
}: {
  value: PlaystyleMode
  onChange: (mode: PlaystyleMode) => void
  compact?: boolean
  className?: string
}) {
  const activeOption = PLAYSTYLE_OPTIONS.find(opt => opt.id === value) ?? PLAYSTYLE_OPTIONS[2]
  return (
    <div className={cn('space-y-1.5', className)}>
      <div
        role="radiogroup"
        aria-label="Playstyle completion mode"
        className={cn(
          'grid gap-1',
          compact ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-3',
        )}
      >
        {PLAYSTYLE_OPTIONS.map(option => {
          const active = option.id === value
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.id)}
              className={cn(
                'min-h-9 px-2.5 py-1.5 text-left font-mono text-[11px] font-semibold leading-tight transition-colors',
                compact ? 'text-center' : 'flex items-center justify-between gap-2',
                active ? 'junction-button-primary text-amber-200' : 'junction-button text-slate-300',
              )}
            >
              <span className="truncate">{compact ? option.shortLabel : option.label}</span>
              {!compact && active && (
                <span className="h-1.5 w-1.5 shrink-0 bg-amber-300" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>
      {!compact && (
        <p className="text-[11px] leading-snug text-slate-400">
          {activeOption.description}
        </p>
      )}
    </div>
  )
}

// ─── Compact Mid-Combat Boss Quick-Card ───────────────────────────────────────

export function BossQuickCard({
  card,
  className,
  mugAvailable = true,
}: {
  card: BossQuickCardData
  className?: string
  mugAvailable?: boolean
}) {
  const rewards = mugAvailable ? card.mustMugOrDrop : card.mustMugOrDrop.filter(entry => !/^Mug\b/i.test(entry))
  return (
    <section
      aria-label={`Boss quick-card for ${card.bossName}`}
      data-testid={`boss-quick-card-${card.enemyId}`}
      className={cn('ff8-boss-quickcard junction-inset overflow-hidden', className)}
    >
      <div className="junction-titlebar flex flex-wrap items-center justify-between gap-2 pl-3.5 pr-3 py-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Swords size={12} className="shrink-0 text-rose-400" aria-hidden="true" />
          <span className="ff8-plate-tag text-rose-200">BOSS QUICK-CARD</span>
          <span className="truncate font-display text-xs font-bold text-slate-100">
            · {card.bossName}
          </span>
        </div>
        {card.recovery && (
          <RecoveryBadge
            status={card.recovery}
            info={
              card.recoveryNote
                ? {
                    status: card.recovery,
                    badgeLabel: RECOVERY_STYLES[card.recovery].label,
                    detail: card.recoveryNote,
                  }
                : undefined
            }
          />
        )}
      </div>

      <dl className="grid gap-2 p-3 text-xs sm:grid-cols-2">
        <div className="space-y-0.5">
          <dt className="terminal-label text-amber-300">Weakness</dt>
          <dd className="flex flex-wrap gap-1">
            {card.weakness.map(entry => (
              <Badge key={entry} variant="amber">
                {entry}
              </Badge>
            ))}
          </dd>
        </div>

        <div className="space-y-0.5">
          <dt className="terminal-label text-slate-300">Immune / Absorb</dt>
          <dd className="flex flex-wrap gap-1">
            {card.immuneOrAbsorb.map(entry => (
              <Badge key={entry} variant="slate">
                {entry}
              </Badge>
            ))}
          </dd>
        </div>

        <div className="space-y-0.5">
          <dt className="terminal-label text-sky-300">Must-Draw (GF / Magic)</dt>
          <dd className="flex flex-wrap gap-1">
            {card.mustDraw.map(entry => (
              <Badge
                key={entry}
                variant={/GF |MUST DRAW/i.test(entry) ? 'amber' : 'sky'}
              >
                {entry}
              </Badge>
            ))}
          </dd>
        </div>

        {rewards.length > 0 && (
          <div className="space-y-0.5">
            <dt className="terminal-label text-amber-300">{mugAvailable ? 'Mug / Drop' : 'Drops & Rewards'}</dt>
            <dd className="flex flex-wrap gap-1">
              {rewards.map(entry => (
                <Badge key={entry} variant="slate">
                  {entry}
                </Badge>
              ))}
            </dd>
          </div>
        )}

        <div className="space-y-0.5 sm:col-span-2 border-t border-slate-800/70 pt-2">
          <dt className="terminal-label text-[10px] text-sky-300">Strategy</dt>
          <dd className="text-[11px] leading-relaxed text-slate-200">{card.strategy}</dd>
        </div>

        <div className="space-y-1 sm:col-span-2 border border-rose-700/45 bg-rose-950/25 px-2.5 py-2">
          <dt className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-rose-300">
            <AlertTriangle size={12} className="shrink-0" aria-hidden="true" />
            Kill-Move Warning
          </dt>
          <dd className="space-y-1 text-[11px] leading-relaxed text-rose-100">
            {card.killMoveWarning.map(line => (
              <p key={line}>{line}</p>
            ))}
          </dd>
        </div>
      </dl>
    </section>
  )
}

// ─── Inline Shop & Call-Shop Disclosure (<details> — zero tab redirects!) ─────

export function InlineShopDisclosure({
  stop,
  shops,
  checkedRoutePickups,
  onToggleRoutePickup,
  completedItems,
  onToggleItem,
  checkpoints,
  tonberryAvailable,
}: {
  stop: InlineShopStop
  shops: ShopInventory[]
  checkedRoutePickups: Readonly<Record<string, true>>
  onToggleRoutePickup: (id: string) => void
  completedItems: Record<string, boolean>
  onToggleItem: (id: string) => void
  checkpoints: readonly Checkpoint[]
  tonberryAvailable: boolean
}) {
  const matchedShops = stop.shopIds
    .map(id => shops.find(shop => shop.id === id))
    .filter((shop): shop is ShopInventory => Boolean(shop))

  const pickups = stop.routePickupIds
    .map(id => ROUTE_PICKUP_BY_ID.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  const visibleBuys = tonberryAvailable
    ? stop.recommendedBuys
    : stop.recommendedBuys.filter(buy => !buy.familiar)

  const relatedCheckpoints = checkpoints.filter(cp => stop.linkedCheckpointIds?.includes(cp.id))
  const doneCount = pickups.filter(item => isRoutePickupComplete(item.id, checkedRoutePickups, completedItems)).length

  return (
    <details
      className="junction-window overflow-hidden"
      data-testid={`inline-shop-${stop.id}`}
    >
      <summary className="junction-titlebar flex cursor-pointer list-none items-center justify-between gap-2 pl-4 pr-3 py-2.5 select-none">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <ShoppingBag size={14} className="shrink-0 text-emerald-300" aria-hidden="true" />
          <span className="ff8-plate-tag text-emerald-200">{tonberryAvailable ? 'SHOP & CALL SHOP' : 'TOWN SHOP'}</span>
          <span className="font-display text-sm font-semibold text-slate-100 break-words">
            {stop.title}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {pickups.length > 0 && (
            <Badge variant={doneCount === pickups.length ? 'emerald' : 'amber'}>
              {doneCount}/{pickups.length}
            </Badge>
          )}
          <ChevronDown size={14} className="text-slate-300" aria-hidden="true" />
        </div>
      </summary>

      <div className="space-y-3 p-3.5 text-xs">
        <div className="junction-inset px-3 py-2 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
            Location: {stop.location}
          </p>
          <p className="leading-relaxed text-slate-200">
            <strong className="text-emerald-200">{tonberryAvailable ? 'Call Shop:' : 'Tip:'}</strong> {stop.callShopNote}
          </p>
        </div>

        {stop.warning && (
          <div className="flex items-start gap-2 border border-amber-600/50 bg-amber-950/25 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
            <MissableAlertIcon size={13} className="mt-0.5 shrink-0 text-amber-400" />
            <span>{stop.warning}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <p className="terminal-label text-[10px] text-emerald-300">Recommended Buys</p>
          <div className="divide-y divide-slate-800/70 junction-inset">
            {visibleBuys.map(buy => (
              <div key={buy.item} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-slate-100">{buy.item}</span>
                    {buy.familiar && <Badge variant="violet">Familiar</Badge>}
                    {buy.recovery && <RecoveryBadge status={buy.recovery} />}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">{buy.note}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-amber-300">
                  {buy.price}
                </span>
              </div>
            ))}
          </div>
        </div>

        {pickups.length > 0 && (
          <div className="space-y-1.5">
            <p className="terminal-label text-[10px] text-amber-300">
              Shop Checklist
            </p>
            <div className="divide-y divide-slate-800/70 junction-inset">
              {pickups.map(pickup => {
                const checked = isRoutePickupComplete(pickup.id, checkedRoutePickups, completedItems)
                return (
                  <div key={pickup.id} className="flex items-start gap-2.5 px-3 py-2">
                    <Checkbox
                      checked={checked}
                      onChange={() => onToggleRoutePickup(pickup.id)}
                      ariaLabel={pickup.label}
                      className="mt-0.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'font-medium',
                            checked ? 'line-through text-slate-400' : 'text-slate-100',
                          )}
                        >
                          {pickup.label}
                        </span>
                        <RecoveryBadge status={pickup.recovery} />
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-400">{pickup.detail}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {relatedCheckpoints.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/70 pt-2">
            <span className="terminal-label text-[10px]">Related Checkpoints:</span>
            {relatedCheckpoints.map(cp => {
              const done = isCheckpointComplete(cp.id, completedItems)
              return (
                <button
                  key={cp.id}
                  type="button"
                  aria-pressed={done}
                  onClick={() => onToggleItem(cp.id)}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px]',
                    done ? 'junction-button-primary text-emerald-200' : 'junction-button text-amber-200',
                  )}
                >
                  {done && <CheckCircle2 size={11} aria-hidden="true" />}
                  {cp.label}
                </button>
              )
            })}
          </div>
        )}

        {matchedShops.length > 0 && (
          <details className="junction-inset overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-300 hover:text-slate-100">
              <span>Full Shop Stock ({matchedShops.map(s => s.name).join(' · ')})</span>
              <ChevronDown size={12} aria-hidden="true" />
            </summary>
            <div className="space-y-3 border-t border-slate-800/70 p-3">
              {matchedShops.map(shop => {
                const visibleItems = tonberryAvailable
                  ? shop.items
                  : shop.items.filter(item => item.requirement !== 'Familiar')
                return (
                  <div key={shop.id} className="space-y-1">
                    <p className="font-mono text-[11px] font-semibold text-emerald-300">{shop.name}</p>
                    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {visibleItems.map(item => (
                        <div
                          key={`${shop.id}-${item.name}`}
                          className="flex items-center justify-between gap-2 border-b border-slate-800/50 py-1 text-[11px]"
                        >
                          <span className="min-w-0 truncate text-slate-200">
                            {item.name}
                            {item.requirement && (
                              <span className="ml-1 font-mono text-[9px] text-violet-300">
                                [{item.requirement}]
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 font-mono tabular-nums text-amber-300">
                            {item.price !== null ? `${item.price.toLocaleString()} G` : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </details>
        )}
      </div>
    </details>
  )
}

// ─── Inline Draw Point Disclosure ─────────────────────────────────────────────

export function InlineDrawPointDisclosure({
  group,
  completedItems = {},
  checkedRoutePickups,
  onToggleRoutePickup,
}: {
  group: InlineDrawPointGroup
  completedItems?: Record<string, boolean>
  checkedRoutePickups: Readonly<Record<string, true>>
  onToggleRoutePickup: (id: string) => void
}) {
  const doneCount = group.points.filter(p =>
    isRoutePickupComplete(p.routePickupId, checkedRoutePickups, completedItems),
  ).length
  return (
    <details
      className="junction-window overflow-hidden"
      data-testid={`inline-draw-points-${group.id}`}
    >
      <summary className="junction-titlebar flex cursor-pointer list-none items-center justify-between gap-2 pl-4 pr-3 py-2 select-none">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <DrawMagicIcon size={14} className="shrink-0 text-violet-300" />
          <span className="ff8-plate-tag text-violet-200">DRAW POINTS</span>
          <span className="font-display text-sm font-semibold text-slate-100">{group.title}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant={doneCount === group.points.length ? 'emerald' : 'violet'}>
            {doneCount}/{group.points.length}
          </Badge>
          <ChevronDown size={14} className="text-slate-300" aria-hidden="true" />
        </div>
      </summary>
      <div className="divide-y divide-slate-800/70 p-2 text-xs">
        {group.points.map(point => {
          const checked = isRoutePickupComplete(point.routePickupId, checkedRoutePickups, completedItems)
          return (
            <div key={point.routePickupId} className="flex items-start gap-2.5 px-2 py-2">
              <Checkbox
                checked={checked}
                onChange={() => onToggleRoutePickup(point.routePickupId)}
                ariaLabel={`Draw ${point.spell} at ${point.location}`}
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={cn('font-semibold', checked ? 'line-through text-slate-400' : 'text-violet-200')}>
                    {point.spell}
                  </span>
                  <span className="text-slate-400">— {point.location}</span>
                  {point.hidden && (
                    <Badge variant="amber">
                      <Eye size={10} className="mr-1 inline" aria-hidden="true" />
                      Hidden (Move-Find)
                    </Badge>
                  )}
                  {point.magicMiner && <Badge variant="teal">Magic Miner</Badge>}
                  <RecoveryBadge status={point.recovery} />
                </div>
                {point.note && <p className="text-[11px] leading-relaxed text-slate-400">{point.note}</p>}
              </div>
            </div>
          )
        })}
      </div>
    </details>
  )
}

// ─── Inline Regional Triple Triad Rule Disclosure ─────────────────────────────

export function InlineCardRuleDisclosure({
  rule,
}: {
  rule: InlineCardRuleCallout
}) {
  return (
    <details
      className="junction-window overflow-hidden"
      data-testid={`inline-card-rule-${rule.id}`}
    >
      <summary className="junction-titlebar flex cursor-pointer list-none items-center justify-between gap-2 pl-4 pr-3 py-2 select-none">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <TripleTriadCardIcon size={14} className="shrink-0 text-indigo-300" />
          <span className="ff8-plate-tag text-indigo-200">TRIPLE TRIAD · {rule.region}</span>
          <Badge variant="indigo">{rule.startingRules}</Badge>
        </div>
        <ChevronDown size={14} className="shrink-0 text-slate-300" aria-hidden="true" />
      </summary>
      <div className="space-y-2 p-3 text-xs leading-relaxed text-slate-200">
        <p>
          <strong className="text-indigo-200">Before First Match:</strong> {rule.actionBeforeFirstGame}
        </p>
        <p className="text-[11px] text-slate-300">
          <strong className="text-amber-200">Queen of Cards / Trade Rule:</strong> {rule.queenNote}
        </p>
      </div>
    </details>
  )
}

// ─── Live Pre-Cutoff Gate ("Before You Leave / Safe to Advance?") ─────────────

export function PreCutoffGateCard({
  evaluation,
  playstyle,
  onToggleCheckpoint,
  onToggleRoutePickup,
  onToggleBlueMagic,
  onNavigateChapter,
}: {
  evaluation: EvaluatedPreCutoffGate
  playstyle: PlaystyleMode
  onToggleCheckpoint: (id: string) => void
  onToggleRoutePickup: (id: string) => void
  onToggleBlueMagic?: (abilityId: string) => void
  onNavigateChapter?: (chapterId: string) => void
}) {
  const { gate, remaining, checkedLocalRouteItems, safeToAdvance } = evaluation
  const modeLabel =
    playstyle === 'story' ? 'Story / Zero Missables' : playstyle === 'platinum' ? 'Platinum' : 'True 100%'

  return (
    <section
      id={gate.id}
      aria-label={`Pre-cutoff gate: ${gate.title}`}
      data-testid={`pre-cutoff-gate-${gate.id}`}
      data-safe={safeToAdvance ? 'true' : 'false'}
      className={cn(
        'junction-window overflow-hidden',
        safeToAdvance ? 'ff8-gate-safe' : 'ff8-gate-blocked',
      )}
    >
      <div className="junction-titlebar flex flex-wrap items-center justify-between gap-2 pl-4 pr-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {safeToAdvance ? (
            <ShieldCheck size={15} className="shrink-0 text-emerald-300" aria-hidden="true" />
          ) : (
            <ShieldAlert size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <p className={cn('ff8-plate-tag', safeToAdvance ? 'text-emerald-200' : 'text-amber-200')}>
              {safeToAdvance ? 'SAFE TO ADVANCE · 0 REMAINING' : `BEFORE YOU LEAVE · ${remaining.length} REMAINING`}
            </p>
            <h3 className="mt-0.5 font-display text-sm font-bold text-slate-100 break-words">
              {gate.title}
            </h3>
          </div>
        </div>
        <Badge variant={safeToAdvance ? 'emerald' : 'amber'}>
          {modeLabel}
        </Badge>
      </div>

      <div className="space-y-3 p-3.5 text-xs">
        <p className="leading-relaxed text-slate-200">{gate.cutoffSummary}</p>

        {safeToAdvance ? (
          <div className="flex items-center gap-2 border border-emerald-500/50 bg-emerald-950/35 px-3 py-2.5 text-emerald-200">
            <CheckCircle2 size={15} className="shrink-0 text-emerald-300" aria-hidden="true" />
            <span className="font-semibold">
              Safe to Advance — every required {modeLabel} check before this cutoff is complete.
            </span>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/70 junction-inset">
            {remaining.map(item => (
              <div key={item.id} className="flex items-start gap-2.5 px-3 py-2.5">
                <Checkbox
                  checked={false}
                  onChange={() =>
                    item.kind === 'route-pickup'
                      ? onToggleRoutePickup(item.id)
                      : item.kind === 'blue-magic'
                        ? onToggleBlueMagic?.(item.id)
                        : onToggleCheckpoint(item.id)
                  }
                  ariaLabel={`Complete ${item.label}`}
                  className="mt-0.5 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-amber-100">{item.label}</span>
                    {item.kind === 'route-pickup' && (
                      <Badge variant="teal">Route Pickup</Badge>
                    )}
                    {item.kind === 'blue-magic' && (
                      <Badge variant="sky">Blue Magic</Badge>
                    )}
                    <RecoveryBadge info={item.recovery} />
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">{item.detail}</p>
                  {onNavigateChapter && item.chapterId !== gate.chapterId && (
                    <button
                      type="button"
                      onClick={() => onNavigateChapter(item.chapterId)}
                      className="text-left font-mono text-[10px] text-sky-300 hover:text-sky-200"
                    >
                      → Jump to {item.chapterTitle}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {gate.upcomingBattleNote && (
          <div className="flex items-start gap-2 border border-sky-700/45 bg-sky-950/25 px-3 py-2 text-[11px] leading-relaxed text-sky-200">
            <Sparkles size={13} className="mt-0.5 shrink-0 text-sky-300" aria-hidden="true" />
            <span>{gate.upcomingBattleNote}</span>
          </div>
        )}

        {checkedLocalRouteItems.length > 0 && (
          <details className="junction-inset overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-300 hover:text-slate-100">
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw size={11} aria-hidden="true" />
                Checked Stops ({checkedLocalRouteItems.length}) — Undo
              </span>
              <ChevronDown size={12} aria-hidden="true" />
            </summary>
            <div className="divide-y divide-slate-800/70 border-t border-slate-800/70">
              {checkedLocalRouteItems.map(item => (
                <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-1.5 text-[11px]">
                  <span className="min-w-0 truncate text-slate-300 line-through">{item.label}</span>
                  <button
                    type="button"
                    onClick={() => onToggleRoutePickup(item.id)}
                    className="junction-button shrink-0 px-2 py-0.5 font-mono text-[10px]"
                  >
                    Undo
                  </button>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  )
}

// ─── Live Next Missable Cutoff Callout Banner ─────────────────────────────────

export function NextCutoffBanner({
  nextCutoff,
  activeChapterId,
  onJumpToCutoff,
}: {
  nextCutoff: EvaluatedPreCutoffGate | null
  activeChapterId: string
  onJumpToCutoff: (chapterId: string, gateId: string) => void
}) {
  if (!nextCutoff) {
    return (
      <div
        data-testid="next-cutoff-banner"
        className="junction-inset ff8-gate-safe flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
      >
        <div className="flex items-center gap-2 text-emerald-200">
          <ShieldCheck size={14} className="shrink-0 text-emerald-300" aria-hidden="true" />
          <span className="font-semibold">No missables left to check before moving on.</span>
        </div>
      </div>
    )
  }

  const sameChapter = nextCutoff.gate.chapterId === activeChapterId
  return (
    <div
      data-testid="next-cutoff-banner"
      className="junction-inset ff8-gate-blocked flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
    >
      <div className="flex min-w-0 items-center gap-2">
        <ShieldAlert size={14} className="shrink-0 text-amber-300" aria-hidden="true" />
        <div className="min-w-0">
          <span className="ff8-plate-tag mr-2 text-amber-200">NEXT MISSABLE CUTOFF</span>
          {sameChapter ? (
            <span className="font-semibold text-slate-100">
              {nextCutoff.gate.shortLabel} ({nextCutoff.remaining.length} left)
            </span>
          ) : (
            <span className="font-semibold text-slate-100">In a later chapter</span>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onJumpToCutoff(nextCutoff.gate.chapterId, nextCutoff.gate.id)}
        className="junction-button shrink-0 px-2.5 py-1 font-mono text-[11px]"
      >
        {sameChapter ? 'Show missables' : 'Go to the next cutoff'}
      </button>
    </div>
  )
}
