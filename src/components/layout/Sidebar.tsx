import { cn, discLabel } from '../../lib/utils'
import { FF8HandCursor } from '../ui/GameIcons'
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
  0: { color: 'text-rose-300',   dot: 'bg-rose-400',   prog: 'sky'    },
  1: { color: 'text-sky-300',    dot: 'bg-sky-400',    prog: 'sky'    },
  2: { color: 'text-indigo-300', dot: 'bg-indigo-400', prog: 'indigo' },
  3: { color: 'text-violet-300', dot: 'bg-violet-400', prog: 'violet' },
  4: { color: 'text-amber-300',  dot: 'bg-amber-400',  prog: 'amber'  },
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
        <p className="ff8-plate-tag">FIELD INDEX</p>
      </div>

      {discs.map((disc, discIdx) => {
        const accent = discAccents[disc] ?? discAccents[1]
        return (
          <div key={disc} className="mb-1">
            {discIdx > 0 && (
              <div className="mx-3 mb-1.5 h-px bg-[var(--metal-border-subtle)]" />
            )}
            <div className={cn('px-3 py-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest', accent.color)}>
              <span className={cn('w-1.5 h-1.5 shrink-0', accent.dot)} aria-hidden="true" />
              {discLabel(disc)}
            </div>
            <div className="px-1">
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
                      'chapter-select group w-full text-left px-1.5 py-1.5 text-xs transition-colors my-0.5',
                      isActive ? 'ff8-menu-text font-semibold' : 'text-slate-300',
                    )}
                  >
                    <div className="flex items-start gap-1">
                      <span className="mt-0.5 flex w-4 shrink-0 items-center justify-start" aria-hidden="true">
                        <FF8HandCursor
                          size={15}
                          className={cn(
                            'transition-opacity duration-100',
                            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-75 group-focus-visible:opacity-75',
                          )}
                        />
                      </span>
                      <span className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">{ch.title}</span>
                      {progress > 0 && (
                        <span className={cn('shrink-0 font-mono text-[10px] tabular-nums pt-0.5', progress === 100 ? 'text-emerald-400' : 'text-slate-400')}>
                          {progress === 100 ? '✓' : `${progress}%`}
                        </span>
                      )}
                    </div>
                    {progress > 0 && progress < 100 && (
                      <ProgressBar value={progress} className="mt-1 pl-5" color={accent.prog} />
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
