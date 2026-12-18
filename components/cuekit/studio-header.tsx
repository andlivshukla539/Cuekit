'use client'

import { History } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Kbd } from './primitives'
import { ThemeToggle } from './theme-toggle'

export type EngineStatus = 'ready' | 'generating' | 'demo'

const STATUS_PILL: Record<EngineStatus, { label: string; dot: string; text?: string; hint: string }> = {
  ready: {
    label: 'Ready · Gemini 3.5',
    dot: 'bg-success',
    hint: 'Connected. Generation runs on Gemini 3.5 Flash Lite.',
  },
  generating: {
    label: 'Generating…',
    dot: 'bg-primary animate-pulse',
    text: 'text-foreground',
    hint: 'Writing titles, description, tags, and thumbnail text.',
  },
  demo: {
    label: 'Demo mode',
    dot: 'bg-primary',
    text: 'text-primary',
    hint: 'The AI service was unreachable, so CueKit is showing an offline draft.',
  },
}

function EnginePill({ status }: { status: EngineStatus }) {
  const state = STATUS_PILL[status]
  return (
    <div
      role="status"
      aria-live="polite"
      title={state.hint}
      className="hidden items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground tabular-nums md:flex md:min-w-[196px] md:justify-center"
    >
      <span className="relative flex size-1.5 shrink-0">
        {status === 'generating' && (
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/70" aria-hidden />
        )}
        <span className={cn('relative size-1.5 rounded-full', state.dot)} aria-hidden />
      </span>
      <span className={cn(state.text)}>{state.label}</span>
    </div>
  )
}

export function SiteHeader({
  variant,
  status = 'ready',
  historyCount = 0,
  onOpenHistory,
}: {
  variant: 'landing' | 'studio'
  status?: EngineStatus
  historyCount?: number
  onOpenHistory?: () => void
}) {
  const isStudio = variant === 'studio'
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label="CueKit home">
          <span className="relative flex size-7 items-center justify-center overflow-hidden rounded-md bg-primary">
            <span className="absolute inset-y-0 left-1 flex flex-col justify-around py-0.5" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="h-0.5 w-0.5 rounded-full bg-primary-foreground/70" />
              ))}
            </span>
            <span className="ml-1 font-mono text-[11px] font-bold text-primary-foreground">Q</span>
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-semibold tracking-tight text-foreground">CueKit</span>
            <span className="mt-1 hidden font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:block">
              YouTube Packaging Studio
            </span>
          </span>
        </Link>

        <EnginePill status={isStudio ? status : 'ready'} />

        <div className="flex items-center gap-2">
          {isStudio ? (
            <>
              <span className="hidden items-center gap-1 text-[11px] text-muted-foreground lg:flex">
                <Kbd>⌘</Kbd>
                <Kbd>↵</Kbd>
                <span className="ml-1">to generate</span>
              </span>
              <ThemeToggle />
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-elevated active:scale-[0.97]"
              >
                <History className="size-4 text-muted-foreground" aria-hidden />
                History
                {historyCount > 0 && (
                  <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground tabular-nums">
                    {historyCount}
                  </span>
                )}
              </button>
            </>
          ) : (
            <>
              <ThemeToggle />
              <Link
                href="/studio"
                className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-elevated active:scale-[0.97] sm:px-3.5"
              >
                Open Studio
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
