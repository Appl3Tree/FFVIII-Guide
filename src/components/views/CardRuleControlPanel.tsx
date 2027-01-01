import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, Shuffle, Sparkles } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Badge } from '../ui/Badge'
import {
  CARD_RNG_VERSION_ROWS,
  DISC4_CARD_RECOVERY,
  QUEEN_CARD_CHAIN,
  QUEEN_MOVEMENT_ROWS,
  QUEEN_SPECIAL_RULE_FEE_GIL,
  QUEEN_SPECIAL_RULE_ORDER,
  REGIONAL_RULE_PLAYBOOKS,
  REMASTERED_RULE_STEPS,
  TRADE_RULE_MECHANICS,
  type CardRegionName,
} from '../../data/cardRuleControl'

export interface CardRuleControlPanelProps {
  initialRegion?: CardRegionName
}

export function CardRuleControlPanel({
  initialRegion = 'Balamb',
}: CardRuleControlPanelProps) {
  const [selectedRegion, setSelectedRegion] = useState<CardRegionName>(initialRegion)

  const activePlaybook = useMemo(
    () =>
      REGIONAL_RULE_PLAYBOOKS.find(r => r.region === selectedRegion) ??
      REGIONAL_RULE_PLAYBOOKS[0],
    [selectedRegion],
  )

  const activeQueenMove = useMemo(
    () => QUEEN_MOVEMENT_ROWS.find(r => r.fromRegion === selectedRegion),
    [selectedRegion],
  )

  return (
    <div className="space-y-4">
      {/* Universal 5-Step Remastered Loop */}
      <section className="junction-window overflow-hidden" aria-label="Remastered rule-control steps">
        <div className="junction-titlebar flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Shuffle size={14} className="text-sky-300" aria-hidden="true" />
            <h2 className="dossier-title text-sm sm:text-base">
              Remastered Rule-Control Loop (5 Steps)
            </h2>
          </div>
          <Badge variant="amber">Turn 3× Speed OFF</Badge>
        </div>

        <div className="space-y-3 p-4">
          <p className="text-xs leading-relaxed text-slate-300">
            FFVIII Remastered resets the game’s random-number sequence (RNG) back to Step 1 every
            time you quit to the title screen and reload — and examining any nearby{' '}
            <strong className="text-slate-100">Draw Point</strong> without drawing (even an empty
            one) advances it cleanly by +1. Check the actual result message before saving!
          </p>
          <ol className="space-y-2">
            {REMASTERED_RULE_STEPS.map(step => (
              <li
                key={step.step}
                className="junction-inset flex items-start gap-2.5 px-3 py-2.5 text-xs"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-sky-900/60 font-mono text-[11px] font-bold text-sky-200">
                  {step.step}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="font-semibold text-slate-100">{step.title}</div>
                  <p className="leading-relaxed text-slate-300">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Interactive Region Playbook Selector */}
      <section className="junction-window overflow-hidden" aria-label="Regional rule-control playbooks">
        <div className="junction-titlebar flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <h2 className="dossier-title text-sm sm:text-base">Region-by-Region Playbooks</h2>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="sr-only sm:not-sr-only">Region:</span>
            <select
              aria-label="Select Triple Triad region"
              value={selectedRegion}
              onChange={e => setSelectedRegion(e.target.value as CardRegionName)}
              className="rounded border border-slate-600/70 bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-slate-100"
            >
              {REGIONAL_RULE_PLAYBOOKS.map(r => (
                <option key={r.id} value={r.region}>
                  {r.region}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose region">
            {REGIONAL_RULE_PLAYBOOKS.map(r => {
              const active = r.region === selectedRegion
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedRegion(r.region)}
                  className={cn(
                    'px-2.5 py-1 text-xs font-medium',
                    active ? 'junction-button-primary' : 'junction-button',
                  )}
                >
                  {r.region}
                </button>
              )
            })}
          </div>

          <article className="junction-inset space-y-3 p-3.5 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-100">
                  {activePlaybook.region} Region
                </h3>
                <p className="text-slate-400">
                  <strong className="text-slate-300">Areas:</strong>{' '}
                  {activePlaybook.areas.join(' · ')}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {activePlaybook.startingRules.map(rule => (
                  <Badge key={rule} variant={rule === 'Open' ? 'emerald' : 'slate'}>
                    {rule}
                  </Badge>
                ))}
              </div>
            </div>

            <p className="text-slate-300">
              <strong className="text-slate-100">Queen of Cards (Discs 1–3):</strong>{' '}
              {activePlaybook.queenLocation}
            </p>

            <div className="grid gap-2.5 md:grid-cols-2">
              <div className="rounded-lg border border-slate-700/55 bg-slate-900/45 p-3 space-y-1">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  Primary Remastered Route
                </div>
                <p className="leading-relaxed text-slate-200">{activePlaybook.remasteredRoute}</p>
              </div>

              <div className="rounded-lg border border-slate-700/55 bg-slate-900/45 p-3 space-y-1">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                  Alternate / Fallback Route
                </div>
                <p className="leading-relaxed text-slate-200">{activePlaybook.alternateRoute}</p>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-950/20 px-3 py-2 text-amber-200/95">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-300" aria-hidden="true" />
              <p className="leading-relaxed">
                <strong className="text-amber-200">Watch out:</strong>{' '}
                {activePlaybook.driftWarning}
              </p>
            </div>

            {activeQueenMove && (
              <p className="text-[11px] text-slate-400">
                <strong className="text-slate-300">If you move the Queen from {activePlaybook.region}:</strong>{' '}
                {activeQueenMove.destinations
                  .map(d => `${d.destination} (${d.chancePercent}%${d.note ? ` — ${d.note}` : ''})`)
                  .join(' · ')}
              </p>
            )}
          </article>
        </div>
      </section>

      {/* Collapsible Secondary Reference Disclosures */}
      <details className="junction-window overflow-hidden group">
        <summary className="junction-titlebar [--focus-ring-offset:-3px] flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold text-slate-100">
          <span>PS1 vs. PC vs. Remastered Rule Differences</span>
          <ChevronDown size={14} className="text-slate-300 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="divide-y divide-slate-800/70 p-4 text-xs">
          {CARD_RNG_VERSION_ROWS.map(row => (
            <div key={row.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
              <div className="font-semibold text-slate-100">{row.mechanic}</div>
              <div className="grid gap-2 md:grid-cols-3">
                <div className="junction-inset p-2.5">
                  <div className="font-mono text-[10px] uppercase text-slate-400">1999 PS1</div>
                  <p className="mt-0.5 leading-relaxed text-slate-300">{row.ps1}</p>
                </div>
                <div className="junction-inset p-2.5">
                  <div className="font-mono text-[10px] uppercase text-slate-400">PC (2000 / 2013)</div>
                  <p className="mt-0.5 leading-relaxed text-slate-300">{row.pc}</p>
                </div>
                <div className="junction-inset p-2.5">
                  <div className="font-mono text-[10px] uppercase text-sky-300">Remastered (2019)</div>
                  <p className="mt-0.5 leading-relaxed text-slate-200">{row.remastered}</p>
                </div>
              </div>
              <p className="text-[11px] text-teal-300">{row.takeaway}</p>
            </div>
          ))}
        </div>
      </details>

      <details className="junction-window overflow-hidden group">
        <summary className="junction-titlebar [--focus-ring-offset:-3px] flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold text-slate-100">
          <span>Trade Rules — Adoption, Dominance &amp; Degeneration</span>
          <ChevronDown size={14} className="text-slate-300 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="grid gap-3 p-4 md:grid-cols-3 text-xs">
          {TRADE_RULE_MECHANICS.map(item => (
            <div key={item.id} className="junction-inset flex flex-col gap-1.5 p-3">
              <div className="font-semibold text-slate-100">{item.title}</div>
              <div className="font-mono text-[11px] text-sky-300">{item.chanceSummary}</div>
              <p className="leading-relaxed text-slate-300">{item.detail}</p>
              <p className="mt-auto pt-1 text-[11px] text-teal-300">{item.playerTip}</p>
            </div>
          ))}
        </div>
      </details>

      <details className="junction-window overflow-hidden group">
        <summary className="junction-titlebar [--focus-ring-offset:-3px] flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold text-slate-100">
          <span className="inline-flex items-center gap-2">
            <Sparkles size={13} className="text-amber-300" aria-hidden="true" />
            Queen of Cards — 30,000 Gil Rule Order, 5-Card Chain &amp; Movement
          </span>
          <ChevronDown size={14} className="text-slate-300 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-4 p-4 text-xs">
          <div className="junction-inset space-y-1.5 p-3">
            <div className="font-semibold text-slate-100">
              Paying {QUEEN_SPECIAL_RULE_FEE_GIL.toLocaleString()} Gil adds the first missing rule in exact order:
            </div>
            <p className="font-mono text-[11px] text-sky-200">
              {QUEEN_SPECIAL_RULE_ORDER.join(' → ')}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-100">
              All 5 Queen-Created Rare Cards (Discs 1–3)
            </h3>
            <div className="space-y-2">
              {QUEEN_CARD_CHAIN.map(entry => (
                <div
                  key={entry.step}
                  className="junction-inset flex flex-col gap-1 p-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold text-slate-100">
                      {entry.step}. Lose {entry.loseCard} → Creates{' '}
                      <span className="text-amber-300">{entry.createdCard}</span>
                    </div>
                    <p className="text-slate-300">
                      <strong className="text-slate-200">Win from:</strong> {entry.newOwner} (
                      {entry.ownerLocation})
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-400 sm:max-w-xs sm:text-right">
                    {entry.recoveryNote}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-semibold text-slate-100">Queen Movement Chances by Region</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {QUEEN_MOVEMENT_ROWS.map(row => (
                <div key={row.fromRegion} className="junction-inset space-y-0.5 p-2.5">
                  <div className="font-semibold text-slate-100">From {row.fromRegion}</div>
                  <p className="text-slate-300">
                    {row.destinations
                      .map(d => `${d.destination} (${d.chancePercent}%)`)
                      .join(' · ')}
                  </p>
                  <p className="text-[11px] text-slate-400">{row.hintNote}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </details>

      <details className="junction-window overflow-hidden group">
        <summary className="junction-titlebar [--focus-ring-offset:-3px] flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold text-slate-100">
          <span>Late-Game (Disc 4) Rare Card Recovery &amp; PuPu Warning</span>
          <ChevronDown size={14} className="text-slate-300 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-3 p-4 text-xs">
          <div className="junction-inset space-y-1 p-3">
            <p className="leading-relaxed text-slate-200">{DISC4_CARD_RECOVERY.cutoffSummary}</p>
            <p className="text-teal-300">{DISC4_CARD_RECOVERY.recommendedLock}</p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="junction-inset space-y-1 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-100">Left Diamond (CC Group)</span>
                <Badge variant="emerald">Infinite Repeats</Badge>
              </div>
              <p className="text-[11px] text-slate-400">
                {DISC4_CARD_RECOVERY.leftDiamond.location} ·{' '}
                {DISC4_CARD_RECOVERY.leftDiamond.rulesUsed}
              </p>
              <p className="leading-relaxed text-slate-300">
                {DISC4_CARD_RECOVERY.leftDiamond.detail}
              </p>
            </div>

            <div className="junction-inset space-y-1 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-100">Escape Pod Crash Site Queen</span>
                <Badge variant="amber">Once Only</Badge>
              </div>
              <p className="text-[11px] text-slate-400">
                {DISC4_CARD_RECOVERY.escapePodQueen.location} ·{' '}
                {DISC4_CARD_RECOVERY.escapePodQueen.rulesUsed} · Trade:{' '}
                {DISC4_CARD_RECOVERY.escapePodQueen.tradeRule}
              </p>
              <p className="leading-relaxed text-slate-300">
                {DISC4_CARD_RECOVERY.escapePodQueen.detail}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-950/20 px-3 py-2.5 text-rose-200">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-300" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-rose-100">
                {DISC4_CARD_RECOVERY.pupuWarning.cardName} (Level{' '}
                {DISC4_CARD_RECOVERY.pupuWarning.cardLevel}) Is Never Recoverable:
              </strong>{' '}
              {DISC4_CARD_RECOVERY.pupuWarning.detail}
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
