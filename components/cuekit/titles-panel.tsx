'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Check, Pencil, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { TITLE_SOFT_LIMIT, type PackTitle } from '@/lib/cuekit/types'
import { cn } from '@/lib/utils'
import { CopyButton, PanelHeader, Spotlight } from './primitives'

export function TitlesPanel({
  titles,
  selected,
  onSelect,
  onEditTitle,
  generating,
  revision,
  className,
}: {
  titles: PackTitle[]
  selected: number
  onSelect: (index: number) => void
  onEditTitle: (index: number, text: string) => void
  generating: boolean
  revision: number
  className?: string
}) {
  const [editing, setEditing] = useState<{ index: number; original: string } | null>(null)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    setEditing(null)
  }, [revision])

  const startEditing = (index: number, text: string) => {
    onSelect(index)
    setDraft(text)
    setEditing({ index, original: text })
  }

  const saveEdit = () => {
    if (editing && !draft.trim()) onEditTitle(editing.index, editing.original)
    setEditing(null)
  }

  const cancelEdit = () => {
    if (editing) onEditTitle(editing.index, editing.original)
    setEditing(null)
  }

  return (
    <Spotlight aria-labelledby="titles-title" className={cn('flex flex-col', className)}>
      <PanelHeader id="titles-title" title="Titles">
        <span className="font-mono text-[10px] text-muted-foreground">Click to preview</span>
      </PanelHeader>

      <div className="p-3 sm:p-4">
        {generating ? (
          <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Generating titles">
            {[0, 1, 2, 3, 4].map((i) => (
              <li key={i} className="flex flex-col gap-3 rounded-xl border border-border p-4">
                <div className="shimmer h-4 rounded" style={{ width: `${88 - i * 9}%` }} />
                <div className="flex gap-2">
                  <div className="shimmer h-5 w-20 rounded-full" />
                  <div className="shimmer h-5 w-12 rounded-full" />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ul role="radiogroup" aria-label="Choose a title" className="flex flex-col gap-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {titles.map((title, index) => {
                const active = index === selected
                const editingThis = editing?.index === index
                const length = [...title.text].length
                const over = length > TITLE_SOFT_LIMIT
                return (
                  <motion.li
                    key={`${revision}-${index}`}
                    layout
                    initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{ delay: index * 0.06, type: 'spring', stiffness: 300, damping: 30 }}
                    className="relative"
                  >
                    {active && !editingThis && (
                      <motion.span
                        layoutId="title-selection"
                        className="absolute inset-0 rounded-xl border border-primary/60 bg-primary/[0.06]"
                        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                        aria-hidden
                      />
                    )}

                    {editingThis ? (
                      <div
                        className="relative flex flex-col gap-3 rounded-xl border border-primary/60 bg-primary/[0.06] p-4"
                        onClick={(event) => event.stopPropagation()}
                        onMouseDown={(event) => {
                          const target = event.target as HTMLElement
                          // Keep focus in the input when clicking the card's own labels or background.
                          if (!target.closest('button, input')) event.preventDefault()
                        }}
                        onBlur={(event) => {
                          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) saveEdit()
                        }}
                      >
                        <label htmlFor={`title-edit-${index}`} className="sr-only">
                          Edit title {index + 1}
                        </label>
                        <input
                          id={`title-edit-${index}`}
                          autoFocus
                          value={draft}
                          maxLength={100}
                          aria-describedby={`title-count-${index}`}
                          onChange={(event) => {
                            setDraft(event.target.value)
                            onEditTitle(index, event.target.value)
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault()
                              saveEdit()
                            } else if (event.key === 'Escape') {
                              event.preventDefault()
                              event.stopPropagation()
                              cancelEdit()
                            }
                          }}
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[15px] font-medium leading-snug text-foreground outline-none transition-colors focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-primary/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-primary">
                            {title.angle}
                          </span>
                          <span
                            id={`title-count-${index}`}
                            aria-live="polite"
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] tabular-nums transition-colors',
                              over ? 'bg-primary/10 text-primary' : 'bg-success/10 text-success',
                            )}
                            title={over ? 'Over 60 characters — YouTube truncates this on mobile' : 'Fits on mobile'}
                          >
                            {over && <TriangleAlert className="size-3" aria-hidden />}
                            {length}/{TITLE_SOFT_LIMIT}
                            <span className="sr-only">
                              {over ? ' characters, will truncate on mobile' : ' characters, fits on mobile'}
                            </span>
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">Enter to save · Esc to cancel</span>
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
                          >
                            <Check className="size-3.5" aria-hidden />
                            Done
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => onSelect(index)}
                          className={cn(
                            'relative flex w-full flex-col gap-3 rounded-xl border p-4 pr-20 text-left transition-colors',
                            active ? 'border-transparent' : 'border-border/60 bg-muted/40 hover:border-foreground/15 hover:bg-elevated/60',
                          )}
                        >
                          <span className="text-pretty text-[15px] font-medium leading-snug text-foreground">
                            {title.text}
                          </span>
                          <span className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                'rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em]',
                                active
                                  ? 'border-primary/40 text-primary'
                                  : 'border-border text-muted-foreground',
                              )}
                            >
                              {title.angle}
                            </span>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] tabular-nums',
                                over ? 'bg-primary/10 text-primary' : 'bg-success/10 text-success',
                              )}
                              title={over ? 'Over 60 characters — YouTube truncates this on mobile' : 'Fits on mobile'}
                            >
                              {over && <TriangleAlert className="size-3" aria-hidden />}
                              {length}/{TITLE_SOFT_LIMIT}
                              <span className="sr-only">
                                {over ? ' characters, will truncate on mobile' : ' characters, fits on mobile'}
                              </span>
                            </span>
                            {active && (
                              <motion.span
                                initial={{ opacity: 0, x: -4 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary"
                              >
                                In preview
                              </motion.span>
                            )}
                          </span>
                        </button>
                        <div className="absolute right-3 top-3 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditing(index, title.text)}
                            aria-label={`Edit title ${index + 1}`}
                            aria-pressed={editingThis}
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-background/60 text-muted-foreground transition-colors hover:border-foreground/15 hover:bg-elevated hover:text-foreground"
                          >
                            <Pencil className="size-3.5" aria-hidden />
                          </button>
                          <CopyButton text={title.text} label="Copy title" />
                        </div>
                      </>
                    )}
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </Spotlight>
  )
}
