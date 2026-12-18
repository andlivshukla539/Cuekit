'use client'

import { motion } from 'framer-motion'
import { Check, Plus } from 'lucide-react'
import { DESCRIPTION_MAX } from '@/lib/cuekit/types'
import { cn } from '@/lib/utils'
import { CopyButton, PanelHeader, Spotlight } from './primitives'

export function DescriptionPanel({
  value,
  onChange,
  generating,
  className,
}: {
  value: string
  onChange: (value: string) => void
  generating: boolean
  className?: string
}) {
  const length = value.length
  return (
    <Spotlight aria-labelledby="description-title" className={cn('flex flex-col', className)}>
      <PanelHeader id="description-title" title="Description">
        <span
          className={cn(
            'font-mono text-[10px] tabular-nums',
            length > DESCRIPTION_MAX ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {length.toLocaleString('en-US')} / {DESCRIPTION_MAX.toLocaleString('en-US')}
        </span>
        <CopyButton text={value} label="Copy description" />
      </PanelHeader>
      <div className="relative flex flex-1 flex-col p-3 sm:p-4">
        {generating ? (
          <div className="flex flex-col gap-2.5 p-2" aria-busy="true" aria-label="Generating description">
            {[92, 70, 0, 96, 88, 60, 0, 30, 44, 40, 38].map((w, i) =>
              w === 0 ? (
                <div key={i} className="h-2" />
              ) : (
                <div key={i} className="shimmer h-3 rounded" style={{ width: `${w}%` }} />
              ),
            )}
          </div>
        ) : (
          <>
            <span className="pointer-events-none absolute left-7 top-5 z-10 font-mono text-[9px] uppercase tracking-[0.16em] text-primary/80">
              Above the fold
            </span>
            <label htmlFor="description" className="sr-only">
              YouTube description
            </label>
            <textarea
              id="description"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              rows={16}
              spellCheck
              className="min-h-80 w-full flex-1 resize-y rounded-xl border border-border bg-background px-4 pb-4 pt-8 text-[13px] leading-relaxed text-foreground focus:border-primary/50 focus:outline-none focus:ring-4 focus:ring-primary/10"
            />
          </>
        )}
      </div>
    </Spotlight>
  )
}

export function HashtagsPanel({
  tags,
  active,
  onToggle,
  generating,
  className,
}: {
  tags: string[]
  active: string[]
  onToggle: (tag: string) => void
  generating: boolean
  className?: string
}) {
  const count = active.length
  const optimal = count >= 3 && count <= 5
  const ordered = tags.filter((tag) => active.includes(tag))
  return (
    <Spotlight aria-labelledby="tags-title" className={cn('flex flex-col', className)}>
      <PanelHeader id="tags-title" title="Hashtags">
        <CopyButton text={ordered.join(' ')} label="Copy Tags" showLabel />
      </PanelHeader>
      <div className="flex flex-col gap-4 p-4 pb-5 sm:p-5 sm:pb-6">
        {generating ? (
          <div className="flex flex-wrap gap-2" aria-busy="true" aria-label="Generating hashtags">
            {[90, 70, 110, 80, 96, 64, 84, 100].map((w, i) => (
              <div key={i} className="shimmer h-8 rounded-full" style={{ width: w }} />
            ))}
          </div>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {tags.map((tag, index) => {
              const on = active.includes(tag)
              return (
                <motion.li
                  key={tag}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <motion.button
                    type="button"
                    aria-pressed={on}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => onToggle(tag)}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-mono text-xs transition-colors',
                      on
                        ? 'border-primary/50 bg-primary/10 text-primary'
                        : 'border-border/60 bg-muted/40 text-muted-foreground hover:border-foreground/15 hover:text-foreground',
                    )}
                  >
                    {on ? <Check className="size-3" aria-hidden /> : <Plus className="size-3" aria-hidden />}
                    {tag}
                  </motion.button>
                </motion.li>
              )
            })}
          </ul>
        )}
        <div className="flex items-center gap-2 border-t border-border pt-3 font-mono text-[11px] tabular-nums">
          <span className={cn('size-1.5 rounded-full', optimal ? 'bg-success' : 'bg-primary')} aria-hidden />
          <span className="text-foreground">{count} selected</span>
          <span className="text-muted-foreground">· 3–5 optimal for YouTube</span>
        </div>
      </div>
    </Spotlight>
  )
}
