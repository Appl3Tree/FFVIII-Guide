import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, ShoppingBag } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Badge } from '../ui/Badge'
import { Checkbox } from '../ui/Checkbox'
import { ProgressBar } from '../ui/ProgressBar'
import {
  CALL_SHOP_ENTRIES,
  CALL_SHOP_EXCLUSIONS,
  HAGGLE_DISCOUNT_PERCENT,
} from '../../data/callShopChecklist'

export interface CallShopChecklistProps {
  checkedRoutePickups: Readonly<Record<string, true>>
  onToggleRoutePickup: (id: string, next?: boolean) => void
  onNavigateToChapter?: (id: string) => void
}

type DiscFilter = 'all' | 1 | 2 | 3

export function CallShopChecklist({
  checkedRoutePickups,
  onToggleRoutePickup,
  onNavigateToChapter,
}: CallShopChecklistProps) {
  const [discFilter, setDiscFilter] = useState<DiscFilter>('all')

  const registeredCount = useMemo(
    () =>
      CALL_SHOP_ENTRIES.filter(entry => checkedRoutePickups[entry.routePickupId] === true).length,
    [checkedRoutePickups],
  )

  const percent = Math.round((registeredCount / CALL_SHOP_ENTRIES.length) * 100)

  const groupedByDisc = useMemo(() => {
    const discs: Array<1 | 2 | 3> = discFilter === 'all' ? [1, 2, 3] : [discFilter]
    return discs.map(disc => ({
      disc,
      entries: CALL_SHOP_ENTRIES.filter(e => e.disc === disc),
    }))
  }, [discFilter])

  return (
    <div className="space-y-4">
      <section className="junction-window overflow-hidden" aria-label="Call Shop registration progress">
        <div className="junction-titlebar flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <ShoppingBag size={14} className="text-emerald-300" aria-hidden="true" />
            <h2 className="dossier-title text-sm sm:text-base">
              Call Shop Registration Checklist
            </h2>
          </div>
          <span
            aria-live="polite"
            className="font-mono text-xs font-bold tabular-nums text-emerald-300"
          >
            {registeredCount}/{CALL_SHOP_ENTRIES.length} registered
          </span>
        </div>

        <div className="space-y-3 p-4">
          <ProgressBar value={percent} color="teal" />

          <p className="text-xs leading-relaxed text-slate-300">
            Tonberry’s <strong className="text-slate-100">Call Shop</strong> ability only lets you
            reopen storefronts whose <strong className="text-slate-100">actual purchase menu</strong>{' '}
            you opened in person at least once (buying an item is optional). Register all 12 shops
            before crossing Mobile Type 8 at the end of Disc 3 — only{' '}
            <strong className="text-slate-100">Man from Garden</strong> stays reachable on Disc 4
            through Joker aboard the Ragnarok.
          </p>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter Call Shops by disc">
            {(['all', 1, 2, 3] as const).map(d => {
              const active = discFilter === d
              return (
                <button
                  key={String(d)}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDiscFilter(d)}
                  className={cn(
                    'px-2.5 py-1 text-xs font-medium',
                    active ? 'junction-button-primary' : 'junction-button',
                  )}
                >
                  {d === 'all' ? `All (${CALL_SHOP_ENTRIES.length})` : `Disc ${d}`}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {groupedByDisc.map(({ disc, entries }) => {
        const discDone = entries.filter(
          e => checkedRoutePickups[e.routePickupId] === true,
        ).length
        return (
          <section key={disc} className="junction-window overflow-hidden">
            <div className="junction-titlebar flex items-center justify-between gap-2 px-4 py-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-sky-300">
                Disc {disc} Storefronts
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-300">
                {discDone}/{entries.length}
              </span>
            </div>

            <div className="divide-y divide-slate-800/70">
              {entries.map(shop => {
                const checked = checkedRoutePickups[shop.routePickupId] === true
                return (
                  <div key={shop.routePickupId} className="flex items-start gap-3 px-4 py-3 text-xs">
                    <Checkbox
                      checked={checked}
                      onChange={() => onToggleRoutePickup(shop.routePickupId)}
                      ariaLabel={`Register ${shop.inGameName} (${shop.storefrontLabel})`}
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'text-sm font-semibold',
                            checked ? 'line-through text-slate-400' : 'text-slate-100',
                          )}
                        >
                          {shop.inGameName}
                        </span>
                        {shop.storefrontLabel !== shop.inGameName && (
                          <span className="text-slate-400">({shop.storefrontLabel})</span>
                        )}
                        <Badge variant={shop.stockType === 'unique' ? 'violet' : 'slate'}>
                          {shop.stockType === 'unique' ? 'Specialty' : 'General'}
                        </Badge>
                      </div>

                      <p className="text-slate-400">
                        <strong className="text-slate-300">Where:</strong> {shop.location} ·{' '}
                        <strong className="text-slate-300">Cutoff:</strong> {shop.cutoff}
                      </p>

                      <p className="leading-relaxed text-slate-300">{shop.registrationTip}</p>

                      {shop.baseStockNote && (
                        <p className="text-[11px] text-slate-400">{shop.baseStockNote}</p>
                      )}

                      <details className="rounded border border-slate-700/50 bg-slate-950/40 group">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] font-medium text-amber-300">
                          <span>
                            Familiar-only stock ({shop.familiarStock.length} item
                            {shop.familiarStock.length === 1 ? '' : 's'}) &amp; Haggle (−
                            {HAGGLE_DISCOUNT_PERCENT}%)
                          </span>
                          <ChevronDown
                            size={12}
                            className="shrink-0 transition-transform group-open:rotate-180"
                            aria-hidden="true"
                          />
                        </summary>
                        <ul className="divide-y divide-slate-800/60 border-t border-slate-800/70 px-2.5 py-1.5 text-[11px]">
                          {shop.familiarStock.map(item => (
                            <li
                              key={`${shop.routePickupId}-${item.item}`}
                              className="flex flex-wrap items-baseline justify-between gap-2 py-1"
                            >
                              <div className="min-w-0">
                                <span className="font-medium text-slate-100">{item.item}</span>
                                {item.note && (
                                  <span className="ml-1.5 text-slate-400">— {item.note}</span>
                                )}
                              </div>
                              <span className="shrink-0 font-mono text-slate-300">
                                {item.basePrice.toLocaleString()}g{' '}
                                <span className="text-emerald-300">
                                  ({item.hagglePrice.toLocaleString()}g Haggle)
                                </span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </details>

                      {onNavigateToChapter && (
                        <button
                          type="button"
                          onClick={() => onNavigateToChapter(shop.chapterId)}
                          className="text-left text-xs font-medium text-teal-400 hover:text-teal-300"
                        >
                          → Open walkthrough chapter
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}

      {/* Storefronts That Never Register & Important Rules */}
      <details className="junction-window overflow-hidden group">
        <summary className="junction-titlebar [--focus-ring-offset:-3px] flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold text-slate-100">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle size={14} className="text-amber-300" aria-hidden="true" />
            What Never Registers (Junk Shops, Cheryl’s, Free Gifts &amp; Dark Matter)
          </span>
          <ChevronDown
            size={14}
            className="text-slate-300 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="grid gap-3 p-4 md:grid-cols-2 text-xs">
          {CALL_SHOP_EXCLUSIONS.map(item => (
            <div key={item.id} className="junction-inset space-y-1 p-3">
              <div className="font-semibold text-slate-100">{item.title}</div>
              <p className="leading-relaxed text-slate-300">{item.detail}</p>
            </div>
          ))}
        </div>
      </details>
    </div>
  )
}
