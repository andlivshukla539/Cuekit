'use client'

import { motion } from 'framer-motion'
import { Check, Circle } from 'lucide-react'
import { DESCRIPTION_MAX, TITLE_SOFT_LIMIT } from '@/lib/cuekit/types'
import { cn } from '@/lib/utils'
import { CopyIcon, PanelHeader, Spotlight, useCopy } from './primitives'

export function CopyPackButton({
  text,
  className,
  compact = false,
  variant = 'primary',
}: {
  text: string
  className?: string
  compact?: boolean
  variant?: 'primary' | 'secondary'
}) {
  const { copied, copy } = useCopy(1800)
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={() => copy(text)}
      className={cn(
        'relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl border text-sm font-semibold transition-colors',
        copied
          ? 'border-success/40 bg-success/10 text-success'
          : variant === 'secondary'
            ? 'border-border/70 bg-muted/40 text-foreground hover:border-foreground/20 hover:bg-muted/70'
            : 'border-foreground/15 bg-foreground text-background hover:bg-foreground/90',
        compact ? 'h-10 px-4' : 'h-12 px-5',
        className,
      )}
    >
      {copied && (
        <motion.span
          className="absolute inset-0 bg-success/10"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          style={{ originX: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden
        />
      )}
      <CopyIcon copied={copied} className="relative" />
      <span className="relative">{copied ? 'Pack copied' : 'Copy Full YouTube Pack'}</span>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Full YouTube pack copied to clipboard' : ''}
      </span>
    </motion.button>
  )
}

export function PackSummary({
  title,
  description,
  activeTags,
  packText,
  className,
}: {
  title: string
  description: string
  activeTags: number
  packText: string
  className?: string
}) {
  const checks = [
    { label: 'Title fits mobile feed', ok: [...title].length <= TITLE_SOFT_LIMIT },
    { label: '3–5 hashtags selected', ok: activeTags >= 3 && activeTags <= 5 },
    { label: 'Chapters start at 00:00', ok: /^0?0:00\b/m.test(description) },
    { label: 'Studio credits included', ok: /credits/i.test(description) },
    { label: 'Under 5,000 characters', ok: description.length > 0 && description.length <= DESCRIPTION_MAX },
  ]
  const score = checks.filter((c) => c.ok).length

  return (
    <Spotlight aria-labelledby="summary-title" className={cn('flex flex-col', className)}>
      <PanelHeader id="summary-title" title="Ship Check">
        <span className="font-mono text-xs tabular-nums text-foreground">
          <span className={score === 5 ? 'text-success' : 'text-primary'}>{score}</span>
          <span className="text-muted-foreground">/5</span>
        </span>
      </PanelHeader>
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex h-1 gap-1" aria-hidden>
          {checks.map((c, i) => (
            <motion.span
              key={c.label}
              className={cn('h-full flex-1 rounded-full', c.ok ? 'bg-success' : 'bg-elevated')}
              initial={false}
              animate={{ opacity: c.ok ? 1 : 0.6 }}
              transition={{ delay: i * 0.04 }}
            />
          ))}
        </div>
        <ul className="flex flex-col gap-2">
          {checks.map((c) => (
            <li key={c.label} className="flex items-center gap-2.5 text-[13px]">
              {c.ok ? (
                <Check className="size-3.5 text-success" aria-hidden />
              ) : (
                <Circle className="size-3.5 text-primary" aria-hidden />
              )}
              <span className={c.ok ? 'text-foreground' : 'text-muted-foreground'}>{c.label}</span>
              <span className="sr-only">{c.ok ? '— passing' : '— needs attention'}</span>
            </li>
          ))}
        </ul>
        <CopyPackButton text={packText} variant="secondary" className="hidden w-full lg:inline-flex" />
      </div>
    </Spotlight>
  )
}
