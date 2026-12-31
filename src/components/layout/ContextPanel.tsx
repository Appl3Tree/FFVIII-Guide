import { CheckCircle2 } from 'lucide-react'
import { cn, discLabel } from '../../lib/utils'
import { Checkbox } from '../ui/Checkbox'
import { ProgressBar } from '../ui/ProgressBar'
import { MissableAlertIcon, SeedMedalIcon } from '../ui/GameIcons'
import { PlayerContextPanel } from './PlayerContextPanel'
import { PlaystyleModeSelector, RecoveryBadge } from '../ui/CompanionChrome'
import {
  computePlaystyleSummary,
  getCheckpointRecoveryInfo,
  isCheckpointComplete,
  isCheckpointVisibleInPlaystyle,
  seedRankFromPercent,
} from '../../data/companionData'
import type { PartyLevelContext } from '../../lib/enemyLevelData'
import type { Chapter, CharacterProfile, Checkpoint, GuardianForce, MagicSpell, MasterData, PlaystyleMode, TrackerState } from '../../types'

interface Props {
  chapter: Chapter | null
  data: MasterData
  completedItems: Record<string, boolean>
  onToggleItem: (id: string) => void
  characters: CharacterProfile[]
  magic: MagicSpell[]
  gfs: GuardianForce[]
  availableMagicIds: ReadonlySet<string>
  availableBlueMagicIds: ReadonlySet<string>
  visibleGFIds: ReadonlySet<string>
  state: TrackerState
  partyContext: PartyLevelContext
  onToggleParty: (characterId: string) => void
  onSetLevel: (characterId: string, level: number) => void
  onToggleMagic: (characterId: string, spellId: string) => void
  onToggleGFAbility: (gfId: string, abilityName: string) => void
  onToggleBlueMagic: (abilityId: string, next?: boolean) => void
  onSetProgressionChapter: (chapterId: string) => void
  playstyle?: PlaystyleMode
  onChangePlaystyle?: (mode: PlaystyleMode) => void
  checkedRoutePickups?: Readonly<Record<string, true>>
}

export interface SeedSummaryStats {
  seedRank: string
  doneTracked: number
  totalTracked: number
  overallPct: number
  achDone: number
  achTotal: number
  missDone: number
  missTotal: number
  gfDone: number
  gfTotal: number
  cardDone: number
  cardTotal: number
  sidequestDone: number
  sidequestTotal: number
  blueMagicDone: number
  blueMagicTotal: number
  routePickupDone: number
  routePickupTotal: number
}

export function seedRankForPercent(pct: number): string {
  return seedRankFromPercent(pct)
}

export function computeSeedSummary(
  data: MasterData,
  completedItems: Record<string, boolean>,
  playstyle: PlaystyleMode = '100%',
  checkedRoutePickups: Readonly<Record<string, true>> = {},
  learnedBlueMagic: Record<string, boolean> = {},
): SeedSummaryStats {
  return computePlaystyleSummary(data, completedItems, checkedRoutePickups, playstyle, learnedBlueMagic)
}

const checkpointStyles: Record<
  Checkpoint['type'],
  { Icon: (props: { size?: number; className?: string }) => React.ReactNode; iconColor: string; labelColor: string }
> = {
  achievement: { Icon: SeedMedalIcon, iconColor: 'text-amber-300', labelColor: 'text-yellow-200' },
  missable: { Icon: MissableAlertIcon, iconColor: 'text-rose-400', labelColor: 'text-amber-200' },
  task: { Icon: CheckCircle2, iconColor: 'text-teal-400', labelColor: 'text-teal-200' },
}

const DISC_COLORS_PANEL: Record<number, { text: string; bar: 'sky' | 'indigo' | 'violet' | 'amber' }> = {
  1: { text: 'text-sky-300',    bar: 'sky' },
  2: { text: 'text-indigo-300', bar: 'indigo' },
  3: { text: 'text-violet-300', bar: 'violet' },
  4: { text: 'text-amber-300',  bar: 'amber' },
}

export function ContextPanel({
  chapter,
  data,
  completedItems,
  onToggleItem,
  characters,
  magic,
  gfs,
  availableMagicIds,
  availableBlueMagicIds,
  visibleGFIds,
  state,
  partyContext,
  onToggleParty,
  onSetLevel,
  onToggleMagic,
  onToggleGFAbility,
  onToggleBlueMagic,
  onSetProgressionChapter,
  playstyle = '100%',
  onChangePlaystyle,
  checkedRoutePickups = {},
}: Props) {
  const summary = computeSeedSummary(data, completedItems, playstyle, checkedRoutePickups, state.learnedBlueMagic)
  const discs = [...new Set(data.chapters.map(c => c.disc))].filter(d => d > 0).sort()
  const discBreakdown = discs.map(disc => {
    const cps = data.chapters
      .filter(c => c.disc === disc)
      .flatMap(c => c.checkpoints)
      .filter(cp => isCheckpointVisibleInPlaystyle(cp, playstyle))
    const done = cps.filter(cp => isCheckpointComplete(cp.id, completedItems)).length
    return { disc, done, total: cps.length }
  })
  const isIntroChapter = chapter?.id === 'r0-about' || chapter?.id === 'd1-preparing-for-the-exam'
  const visibleChapterCps = chapter && chapter.id !== 'd1-preparing-for-the-exam'
    ? chapter.checkpoints.filter(cp => isCheckpointVisibleInPlaystyle(cp, playstyle))
    : []

  return (
    <aside aria-label="Progress and player context" className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="junction-titlebar flex shrink-0 items-center justify-between gap-2 pl-3 pr-2.5 py-1.5">
        <h2 className="ff8-plate-tag">STATUS</h2>
        <span className="font-mono text-[10px] tabular-nums text-slate-300">
          {summary.overallPct}% CLEAR
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-2.5">
        {onChangePlaystyle && (
          <div className="junction-inset overflow-hidden">
            <div className="junction-titlebar pl-3 pr-2.5 py-1.5">
              <p className="ff8-plate-tag">PLAYSTYLE</p>
            </div>
            <div className="p-2">
              <PlaystyleModeSelector value={playstyle} onChange={onChangePlaystyle} compact />
            </div>
          </div>
        )}

        <PlayerContextPanel
          characters={characters}
          magic={magic}
          items={data.lookup.items}
          gfs={gfs}
          chapters={data.chapters}
          availableMagicIds={availableMagicIds}
          availableBlueMagicIds={availableBlueMagicIds}
          visibleGFIds={visibleGFIds}
          state={state}
          partyContext={partyContext}
          onToggleParty={onToggleParty}
          onSetLevel={onSetLevel}
          onToggleMagic={onToggleMagic}
          onToggleGFAbility={onToggleGFAbility}
          onToggleBlueMagic={onToggleBlueMagic}
          onSetProgressionChapter={onSetProgressionChapter}
          showBlueMagic={!isIntroChapter}
        />

        {chapter && visibleChapterCps.length > 0 && (
          <div className="junction-inset overflow-hidden">
            <div className="junction-titlebar pl-3 pr-2.5 py-1.5">
              <p className="ff8-plate-tag">THIS CHAPTER</p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-200 break-words [overflow-wrap:anywhere]">{chapter.title}</p>
            </div>
            <div className="divide-y divide-slate-800/60 max-h-[clamp(6.5rem,28vh,14rem)] overflow-y-auto">
              {visibleChapterCps.map(cp => {
                const done = isCheckpointComplete(cp.id, completedItems)
                const { Icon, iconColor, labelColor } = checkpointStyles[cp.type]
                return (
                  <div key={cp.id} className="flex items-start gap-2 px-2.5 py-2">
                    <Checkbox
                      checked={done}
                      onChange={() => onToggleItem(cp.id)}
                      ariaLabel={cp.label}
                      className="shrink-0 mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="mb-0.5 flex flex-wrap items-center gap-1">
                        <Icon size={11} className={cn('shrink-0', iconColor)} />
                        <span className={cn('text-xs font-medium leading-tight', done ? 'line-through text-slate-400' : labelColor)}>
                          {cp.label}
                        </span>
                        <RecoveryBadge info={getCheckpointRecoveryInfo(cp)} />
                      </div>
                      <p className="text-[10px] leading-relaxed text-slate-400 break-words [overflow-wrap:anywhere]">{cp.description}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="junction-inset overflow-hidden">
          <div className="junction-titlebar pl-3 pr-2.5 py-1.5">
            <p className="ff8-plate-tag">RECORD</p>
          </div>
          <div className="space-y-2 p-2.5">
            <StatRow label={playstyle === 'story' ? 'Story Milestones' : 'Achievements'} done={summary.achDone} total={summary.achTotal} color="sky" />
            <StatRow label={playstyle === '100%' ? 'Missables' : 'Perm. Missables'} done={summary.missDone} total={summary.missTotal} color="amber" />
            {playstyle === '100%' && (
              <>
                <StatRow label="GFs" done={summary.gfDone} total={summary.gfTotal} color="violet" />
                {!isIntroChapter && (
                  <StatRow label="Cards" done={summary.cardDone} total={summary.cardTotal} color="indigo" />
                )}
                <StatRow label="Sidequests" done={summary.sidequestDone} total={summary.sidequestTotal} color="emerald" />
                {!isIntroChapter && (
                  <StatRow label="Blue Magic" done={summary.blueMagicDone} total={summary.blueMagicTotal} color="sky" />
                )}
                <StatRow label="Shops & Draw Points" done={summary.routePickupDone} total={summary.routePickupTotal} color="teal" />
              </>
            )}
          </div>
        </div>

        <div className="junction-inset overflow-hidden">
          <div className="junction-titlebar pl-3 pr-2.5 py-1.5">
            <p className="ff8-plate-tag">BY DISC</p>
          </div>
          <div className="space-y-2 p-2.5">
            {discBreakdown.map(({ disc, done, total }) => {
              const style = DISC_COLORS_PANEL[disc] ?? DISC_COLORS_PANEL[1]
              return (
                <div key={disc}>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className={cn('font-mono font-semibold uppercase', style.text)}>{discLabel(disc)}</span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {done}/{total}
                      {total > 0 && <span className="ml-1">({Math.round((done / total) * 100)}%)</span>}
                    </span>
                  </div>
                  <ProgressBar value={total ? Math.round((done / total) * 100) : 0} color={style.bar} />
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </aside>
  )
}

function StatRow({ label, done, total, color }: {
  label: string; done: number; total: number
  color: 'teal' | 'sky' | 'amber' | 'indigo' | 'emerald' | 'violet'
}) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px]">
        <span className="text-slate-200">{label}</span>
        <span className="font-mono text-slate-400 tabular-nums">
          {done}/{total}
          {total > 0 && <span className="ml-1">({pct}%)</span>}
        </span>
      </div>
      <ProgressBar value={pct} color={color} />
    </div>
  )
}
