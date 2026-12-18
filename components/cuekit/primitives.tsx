'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Check, Copy } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  }
}

export function useCopy(duration = 1500) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = useCallback(
    async (text: string) => {
      const ok = await writeClipboard(text)
      if (!ok) return false
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), duration)
      return true
    },
    [duration],
  )
  return { copied, copy }
}

export function CopyIcon({ copied, className }: { copied: boolean; className?: string }) {
  return (
    <span className={cn('relative inline-flex size-4 items-center justify-center', className)}>
      <AnimatePresence initial={false} mode="popLayout">
        {copied ? (
          <motion.span
            key="check"
            initial={{ scale: 0.4, opacity: 0, rotate: -45 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 520, damping: 26 }}
            className="absolute inset-0 inline-flex items-center justify-center"
          >
            <Check className="size-4" strokeWidth={2.5} aria-hidden />
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 520, damping: 26 }}
            className="absolute inset-0 inline-flex items-center justify-center"
          >
            <Copy className="size-4" aria-hidden />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

export function CopyButton({
  text,
  label,
  showLabel = false,
  className,
}: {
  text: string
  label: string
  showLabel?: boolean
  className?: string
}) {
  const { copied, copy } = useCopy()
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      onClick={(event) => {
        event.stopPropagation()
        copy(text)
      }}
      aria-label={copied ? 'Copied' : label}
      className={cn(
        'inline-flex h-8 shrink-0 items-center justify-center gap-2 rounded-md border border-border px-2 text-xs font-medium transition-colors',
        copied
          ? 'border-success/30 bg-success/10 text-success'
          : 'bg-background/60 text-muted-foreground hover:border-foreground/15 hover:bg-elevated hover:text-foreground',
        showLabel ? 'px-3' : 'w-8',
        className,
      )}
    >
      <CopyIcon copied={copied} />
      {showLabel && <span>{copied ? 'Copied' : label}</span>}
      <span className="sr-only" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </motion.button>
  )
}

export function Spotlight({
  as: Tag = 'section',
  className,
  children,
  ...rest
}: {
  as?: 'section' | 'div'
  className?: string
  children: ReactNode
  'aria-labelledby'?: string
  id?: string
}) {
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
  }
  return (
    <Tag
      onPointerMove={onPointerMove}
      className={cn('spotlight rounded-2xl border border-border bg-surface', className)}
      {...rest}
    >
      {children}
    </Tag>
  )
}

export function PanelHeader({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children?: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5 sm:px-5">
      <h2 id={id} className="truncate text-sm font-semibold leading-none text-foreground">
        {title}
      </h2>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  )
}

export function Segmented<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
  className,
  itemClassName,
}: {
  id: string
  label: string
  options: readonly { value: T; label: ReactNode }[]
  value: T
  onChange: (value: T) => void
  className?: string
  itemClassName?: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('flex gap-1 rounded-lg border border-border/60 bg-muted/40 p-1', className)}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative flex min-h-9 flex-1 items-center justify-center rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2',
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              itemClassName,
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-md bg-elevated ring-1 ring-inset ring-foreground/10"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
              {option.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded border border-current/20 px-1 font-mono text-[10px] font-medium opacity-80',
        className,
      )}
    >
      {children}
    </kbd>
  )
}
