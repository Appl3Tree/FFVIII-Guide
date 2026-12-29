import { cn, discLabel } from '../../lib/utils'
import { ProgressBar } from '../ui/ProgressBar'
import type { Chapter } from '../../types'

interface Props {
  chapters: Chapter[]
  activeChapterId: string
  onSelectChapter: (id: string) => void
  getChapterProgress: (chapterId: string) => number
  className?: string
}

const discAccents: Record<number, { color: string; dot: string; prog: 'sky' | 'indigo' | 'violet' | 'amber' }> = {
  0: { color: 'text-sky-400',    dot: 'bg-sky-400',    prog: 'sky'    },
  1: { color: 'text-sky-400',    dot: 'bg-sky-400',    prog: 'sky'    },
  2: { color: 'text-indigo-400', dot: 'bg-indigo-400', prog: 'indigo' },
  3: { color: 'text-violet-400', dot: 'bg-violet-400', prog: 'violet' },
  4: { color: 'text-amber-400',  dot: 'bg-amber-400',  prog: 'amber'  },
}

export function Sidebar({ chapters, activeChapterId, onSelectChapter, getChapterProgress, className }: Props) {
  const byDisc = chapters.reduce<Record<number, Chapter[]>>((acc, ch) => {
    acc[ch.disc] = acc[ch.disc] ?? []
    acc[ch.disc].push(ch)
    return acc
  }, {})

  const discs = [...new Set(chapters.map(c => c.disc))].sort()

  return (
    <nav aria-label="Guide chapters" className={cn('flex flex-col gap-0.5 overflow-y-auto py-2', className)}>
      <div className="px-3 pb-1.5">
        <p className="terminal-label">Field Index</p>
      </div>

      {discs.map((disc, discIdx) => {
        const accent = discAccents[disc] ?? discAccents[1]
        return (
          <div key={disc} className="mb-1">
            {discIdx > 0 && (
              <div className="mx-3 mb-1.5 h-px bg-slate-700/70" />
            )}
            <div className={cn('px-3 py-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest', accent.color)}>
              <span className={cn('w-1.5 h-1.5 shrink-0', accent.dot)} aria-hidden="true" />
              {discLabel(disc)}
            </div>
            <div className="px-1.5">
              {(byDisc[disc] ?? []).map(ch => {
                const progress = getChapterProgress(ch.id)
                const isActive = ch.id === activeChapterId

                return (
                  <button
                    key={ch.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectChapter(ch.id)}
                    className={cn(
                      'chapter-select w-full text-left pl-4 pr-2.5 py-1.5 text-xs transition-colors my-0.5',
                      isActive ? 'font-semibold text-slate-100' : 'text-slate-300',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">{ch.title}</span>
                      {progress > 0 && (
                        <span className={cn('shrink-0 font-mono text-[10px] tabular-nums pt-0.5', progress === 100 ? 'text-emerald-400' : 'text-slate-400')}>
                          {progress === 100 ? '✓' : `${progress}%`}
                        </span>
                      )}
                    </div>
                    {progress > 0 && progress < 100 && (
                      <ProgressBar value={progress} className="mt-1" color={accent.prog} />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </nav>
  )
}
