import { useState } from 'react'
import { ChevronDown, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { cn, discLabel } from '../../lib/utils'
import { Checkbox } from '../ui/Checkbox'
import { MissableAlertIcon, SeedMedalIcon } from '../ui/GameIcons'
import { ProgressBar } from '../ui/ProgressBar'
import { Badge } from '../ui/Badge'
import type { MasterData, Checkpoint, Chapter } from '../../types'

interface Props {
  data: MasterData
  completedItems: Record<string, boolean>
  onToggleItem: (id: string) => void
  onNavigateToChapter: (id: string) => void
}

const DISC_STYLES = {
  1: { color: 'text-sky-400',    dot: 'bg-sky-400',    prog: 'sky' as const,     border: 'border-sky-700/40' },
  2: { color: 'text-indigo-400', dot: 'bg-indigo-400', prog: 'indigo' as const,  border: 'border-indigo-700/40' },
  3: { color: 'text-violet-400', dot: 'bg-violet-400', prog: 'violet' as const,  border: 'border-violet-700/40' },
  4: { color: 'text-amber-400',  dot: 'bg-amber-400',  prog: 'amber' as const,   border: 'border-amber-700/40' },
}

interface CheckpointWithChapter extends Checkpoint {
  chapterId: string
  chapterTitle: string
}

function flattenCheckpoints(chapters: Chapter[]): CheckpointWithChapter[] {
  return chapters.flatMap(ch =>
    ch.checkpoints.map(cp => ({
      ...cp,
      chapterId: ch.id,
      chapterTitle: ch.title,
    }))
  )
}

function DiscSection({
  disc,
  checkpoints,
  completedItems,
  hideCompleted,
  onToggle,
  onNavigate,
}: {
  disc: number
  checkpoints: CheckpointWithChapter[]
  completedItems: Record<string, boolean>
  hideCompleted: boolean
  onToggle: (id: string) => void
  onNavigate: (id: string) => void
}) {
  const [open, setOpen] = useState(disc <= 2)
  const style = DISC_STYLES[disc as keyof typeof DISC_STYLES] ?? DISC_STYLES[1]

  const misses = checkpoints.filter(cp => cp.type === 'missable')
  const visible = checkpoints.filter(cp => !hideCompleted || !completedItems[cp.id])
  const done = checkpoints.filter(cp => completedItems[cp.id]).length
  const total = checkpoints.length

  return (
    <div className="junction-window overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className="junction-titlebar flex w-full items-center justify-between gap-2 pl-4 pr-4 py-3 text-left transition-colors [--focus-ring-offset:-3px]"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={cn('w-2 h-2 shrink-0', style.dot)} aria-hidden="true" />
          <span className={cn('font-mono text-xs font-bold uppercase tracking-wider', style.color)}>{discLabel(disc)}</span>
          <span className="font-mono text-xs tabular-nums text-slate-300">{done}/{total}</span>
          {misses.length > 0 && (
            <Badge variant="amber">{misses.length} missable{misses.length !== 1 ? 's' : ''}</Badge>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="w-12 sm:w-24">
            <ProgressBar value={total ? Math.round((done / total) * 100) : 0} color={style.prog} />
          </div>
          <ChevronDown size={13} aria-hidden="true" className={cn('text-slate-300 transition-transform duration-200', open && 'rotate-180')} />
        </div>
      </button>

      {open && (
        <div className={cn('junction-reveal border-t divide-y divide-slate-800/60', style.border)}>
          {visible.length === 0 && (
            <p className="px-4 py-4 text-xs text-slate-400 text-center">All done!</p>
          )}
          {visible.map(cp => (
            <CheckpointRow
              key={cp.id}
              cp={cp}
              done={!!completedItems[cp.id]}
              onToggle={onToggle}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function CheckpointRow({ cp, done, onToggle, onNavigate }: {
  cp: CheckpointWithChapter
  done: boolean
  onToggle: (id: string) => void
  onNavigate: (id: string) => void
}) {
  const isAch = cp.type === 'achievement'
  const isMissable = cp.type === 'missable'
  return (
    <div className={cn(
      'px-4 py-3 flex items-start gap-3 border-l-2 transition-colors',
      done
        ? 'border-transparent'
        : isAch
          ? 'border-yellow-600/0 hover:border-yellow-600/60'
          : isMissable
            ? 'border-amber-600/0 hover:border-amber-600/60'
            : 'border-teal-600/0 hover:border-teal-600/60'
    )}>
      <Checkbox checked={done} onChange={() => onToggle(cp.id)} ariaLabel={cp.label} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
          {isAch && <SeedMedalIcon size={12} className="text-yellow-400 shrink-0" />}
          {isMissable && <MissableAlertIcon size={12} className="text-amber-400 shrink-0" />}
          {!isAch && !isMissable && <CheckCircle2 size={11} className="text-teal-500 shrink-0" />}
          <span className={cn(
            'text-sm font-medium leading-tight',
            done ? 'line-through text-slate-400' : isAch ? 'text-yellow-200' : isMissable ? 'text-amber-200' : 'text-slate-200'
          )}>
            {cp.label}
          </span>
          {cp.achievementType && (
            <Badge variant={cp.achievementType === 'gf' ? 'violet' : cp.achievementType === 'cumulative' ? 'teal' : 'emerald'}>
              {cp.achievementType}
            </Badge>
          )}
          {cp.type === 'task' && (
            <Badge variant="teal">task</Badge>
          )}
        </div>
        <p className="text-xs text-slate-500 leading-relaxed break-words [overflow-wrap:anywhere]">{cp.description}</p>
        <button
          type="button"
          onClick={() => onNavigate(cp.chapterId)}
          className="mt-0.5 text-left text-xs text-teal-400 transition-colors hover:text-teal-300"
        >
          → {cp.chapterTitle}
        </button>
      </div>
    </div>
  )
}

export function ChecklistView({ data, completedItems, onToggleItem, onNavigateToChapter }: Props) {
  const [hideCompleted, setHideCompleted] = useState(false)

  const allCps = flattenCheckpoints(data.chapters)
  const allAchs = allCps.filter(cp => cp.type === 'achievement')
  const allMisses = allCps.filter(cp => cp.type === 'missable')
  const achDone = allAchs.filter(cp => completedItems[cp.id]).length
  const missDone = allMisses.filter(cp => completedItems[cp.id]).length

  const discs = [...new Set(data.chapters.map(c => c.disc))].filter(d => d > 0).sort()

  const getCpsForDisc = (disc: number) => {
    const discChapters = data.chapters
      .filter(c => c.disc === disc)
      .sort((a, b) => a.index - b.index)
    const chapterOrder = new Map(discChapters.map((c, i) => [c.id, i]))
    return allCps
      .filter(cp => chapterOrder.has(cp.chapterId))
      .sort((a, b) => {
        const cOrd = (chapterOrder.get(a.chapterId) ?? 0) - (chapterOrder.get(b.chapterId) ?? 0)
        if (cOrd !== 0) return cOrd
        return a.index - b.index
      })
  }

  return (
    <div className="space-y-3 pb-6 w-full">
      {/* Dashboard */}
      <div className="junction-window overflow-hidden">
        <div className="junction-titlebar flex items-center justify-between gap-2 pl-4 pr-4 py-2.5">
          <div className="flex items-center gap-2">
            <SeedMedalIcon size={16} className="text-amber-300" />
            <h1 className="dossier-title text-base sm:text-lg">Completion Checklist</h1>
          </div>
          <button
            type="button"
            onClick={() => setHideCompleted(h => !h)}
            className={cn(
              'flex items-center gap-1.5 text-xs px-2.5 py-1.5',
              hideCompleted ? 'junction-button-primary' : 'junction-button',
            )}
          >
            {hideCompleted ? <EyeOff size={11} /> : <Eye size={11} />}
            {hideCompleted ? 'Showing incomplete' : 'Hide completed'}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          <div className="junction-inset p-3 text-center">
            <div className="text-xl font-bold text-yellow-300 font-mono tabular-nums">
              {achDone}<span className="text-slate-400 text-base">/{allAchs.length}</span>
            </div>
            <div className="terminal-label mt-0.5 text-[10px]">Achievements</div>
            <ProgressBar
              value={allAchs.length ? Math.round((achDone / allAchs.length) * 100) : 0}
              color="amber"
              className="mt-2"
            />
          </div>
          <div className="junction-inset p-3 text-center">
            <div className="text-xl font-bold text-amber-300 font-mono tabular-nums">
              {missDone}<span className="text-slate-400 text-base">/{allMisses.length}</span>
            </div>
            <div className="terminal-label mt-0.5 text-[10px]">Missables Tracked</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Check when handled</div>
            <ProgressBar
              value={allMisses.length ? Math.round((missDone / allMisses.length) * 100) : 0}
              color="amber"
              className="mt-2"
            />
          </div>
        </div>
      </div>

      {/* Per-disc accordion */}
      {discs.map(disc => (
        <DiscSection
          key={disc}
          disc={disc}
          checkpoints={getCpsForDisc(disc)}
          completedItems={completedItems}
          hideCompleted={hideCompleted}
          onToggle={onToggleItem}
          onNavigate={onNavigateToChapter}
        />
      ))}
    </div>
  )
}
