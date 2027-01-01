import { useMemo, useState } from 'react'
import { ChevronDown, Shield } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Badge } from '../ui/Badge'
import {
  ENDGAME_DEFENSE_LOADOUTS,
  JUNCTION_DISC_TIERS,
  type CoreJunctionStat,
} from '../../data/junctionProgression'

export interface JunctionProgressionPanelProps {
  initialDisc?: 1 | 2 | 3 | 4
}

const STAT_FULL_NAMES: Record<CoreJunctionStat, string> = {
  HP: 'HP (Health)',
  Str: 'Str (Strength)',
  Vit: 'Vit (Vitality)',
  Mag: 'Mag (Magic)',
  Spr: 'Spr (Spirit)',
  Spd: 'Spd (Speed)',
  Eva: 'Eva (Evade)',
  Hit: 'Hit (Accuracy)',
  Luck: 'Luck',
}

export function JunctionProgressionPanel({
  initialDisc = 1,
}: JunctionProgressionPanelProps) {
  const [selectedDisc, setSelectedDisc] = useState<1 | 2 | 3 | 4>(initialDisc)

  const activeTier = useMemo(
    () => JUNCTION_DISC_TIERS.find(t => t.disc === selectedDisc) ?? JUNCTION_DISC_TIERS[0],
    [selectedDisc],
  )

  return (
    <div className="space-y-4">
      <section className="junction-window overflow-hidden" aria-label="Junction spell-tier progression by disc">
        <div className="junction-titlebar flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <h2 className="dossier-title text-sm sm:text-base">
            Practical Junction Spell Tiers (Disc 1–4)
          </h2>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Select disc">
            {JUNCTION_DISC_TIERS.map(tier => {
              const active = tier.disc === selectedDisc
              return (
                <button
                  key={tier.disc}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedDisc(tier.disc)}
                  className={cn(
                    'px-2.5 py-1 text-xs font-medium',
                    active ? 'junction-button-primary' : 'junction-button',
                  )}
                >
                  Disc {tier.disc}
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="junction-inset space-y-1 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-100">{activeTier.title}</span>
              <span className="font-mono text-[11px] text-sky-300">{activeTier.window}</span>
            </div>
            <p className="leading-relaxed text-slate-300">{activeTier.summary}</p>
            <p className="text-[11px] text-slate-400">
              Bonuses assume 100 stocked copies (linear for partial stocks). Each spell can only sit
              in one junction slot per character at a time — pick the top spell available for each
              unlocked slot.
            </p>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            {activeTier.slots.map(slot => (
              <article
                key={`${activeTier.disc}-${slot.stat}`}
                className="junction-inset flex flex-col gap-2 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-100">
                    {STAT_FULL_NAMES[slot.stat]}
                  </h3>
                  <div className="flex flex-wrap gap-1">
                    {slot.recommendedSpells.map(rec => (
                      <span
                        key={rec.spell}
                        className="rounded border border-slate-700/65 bg-slate-900/70 px-2 py-0.5 font-mono text-[11px] text-teal-300"
                      >
                        {rec.spell} {rec.bonus}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="leading-relaxed text-slate-300">{slot.note}</p>

                <details className="mt-auto rounded border border-slate-700/50 bg-slate-950/40 group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] font-medium text-sky-300">
                    <span>How to stock (Zero-EXP Card/Refine &amp; Standard Draw)</span>
                    <ChevronDown
                      size={12}
                      className="shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="space-y-1.5 border-t border-slate-800/70 px-2.5 py-2 text-[11px] leading-relaxed text-slate-300">
                    <p>
                      <strong className="text-slate-100">Zero-EXP / Card Mod:</strong>{' '}
                      {slot.zeroExpRoute}
                    </p>
                    <p>
                      <strong className="text-slate-100">Standard / Draw:</strong>{' '}
                      {slot.standardRoute}
                    </p>
                  </div>
                </details>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Late-Game Elemental & Status Defense Loadouts (Collapsed by Default for Spoiler Safety) */}
      <details className="junction-window overflow-hidden group">
        <summary className="junction-titlebar [--focus-ring-offset:-3px] flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold text-slate-100">
          <span className="inline-flex items-center gap-2">
            <Shield size={14} className="text-teal-300" aria-hidden="true" />
            Late-Game Elem-Def-J ×4 &amp; ST-Def-J ×4 Loadouts (Endgame Bosses)
          </span>
          <ChevronDown
            size={14}
            className="text-slate-300 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="grid gap-3 p-4 lg:grid-cols-2 text-xs">
          {ENDGAME_DEFENSE_LOADOUTS.map(loadout => (
            <article key={loadout.id} className="junction-inset flex flex-col gap-2 p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">{loadout.title}</h3>
                  <p className="text-[11px] text-slate-400">{loadout.target}</p>
                </div>
                <Badge variant="teal">{loadout.abilityNeeded}</Badge>
              </div>

              <p className="text-slate-300">
                <strong className="text-slate-100">Elem-Atk:</strong> {loadout.elemAtkRule}
              </p>

              {loadout.elemDefSpells.length > 0 && (
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-200">
                    Elem-Def-J: {loadout.elemDefSpells.join(' · ')}
                  </div>
                  <p className="text-[11px] text-slate-400">{loadout.elemDefResult}</p>
                </div>
              )}

              {loadout.stDefSpells.length > 0 && (
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-200">
                    ST-Def-J: {loadout.stDefSpells.join(' · ')}
                  </div>
                  <p className="text-[11px] text-slate-400">{loadout.stDefResult}</p>
                </div>
              )}

              {loadout.recommendedAbilities.length > 0 && (
                <p className="text-slate-300">
                  <strong className="text-slate-100">Support Abilities:</strong>{' '}
                  {loadout.recommendedAbilities.join(', ')}
                </p>
              )}

              <p className="leading-relaxed text-slate-300">{loadout.tacticalNote}</p>

              {loadout.versionNote && (
                <p className="mt-auto text-[11px] text-sky-300">{loadout.versionNote}</p>
              )}
            </article>
          ))}
        </div>
      </details>
    </div>
  )
}
