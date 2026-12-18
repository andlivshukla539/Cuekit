'use client'

import { motion } from 'framer-motion'
import { AlertCircle, AtSign, Film, Loader2, Music2, Smartphone, Tv, X } from 'lucide-react'
import { useRef } from 'react'
import { FORMATS, PROJECT_TYPES, TOPIC_MAX, VIBES, type PackInput } from '@/lib/cuekit/types'
import { cn } from '@/lib/utils'
import { Kbd, Segmented, Spotlight } from './primitives'

function FieldLabel({ htmlFor, children, hint }: { htmlFor?: string; children: string; hint?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground"
      >
        {children}
      </label>
      {hint}
    </div>
  )
}

export function ControlPanel({
  input,
  onChange,
  onGenerate,
  generating,
  error,
}: {
  input: PackInput
  onChange: (patch: Partial<PackInput>) => void
  onGenerate: () => void
  generating: boolean
  error: string | null
}) {
  const remaining = TOPIC_MAX - input.topic.length
  const topicRef = useRef<HTMLTextAreaElement>(null)

  return (
    <Spotlight as="section" aria-labelledby="studio-title" className="flex flex-col">
      <div className="flex items-center border-b border-border/70 px-4 py-2.5 sm:px-5">
        <h2 id="studio-title" className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
          Studio Controls
        </h2>
      </div>

      <form
        className="flex flex-1 flex-col gap-2.5 p-4 sm:px-5 sm:py-3"
        onSubmit={(event) => {
          event.preventDefault()
          onGenerate()
        }}
      >
        <div className="flex flex-col gap-2">
          <FieldLabel
            htmlFor="topic"
            hint={
              <div className="flex items-center gap-2">
                {input.topic.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ topic: '' })
                      topicRef.current?.focus()
                    }}
                    aria-label="Clear concept"
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
                  >
                    <X className="size-3" aria-hidden />
                    Clear
                  </button>
                )}
                <span
                  className={cn(
                    'font-mono text-[10px] tabular-nums',
                    remaining < 40 ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  {input.topic.length} / {TOPIC_MAX}
                </span>
              </div>
            }
          >
            Concept
          </FieldLabel>
          <textarea
            ref={topicRef}
            id="topic"
            value={input.topic}
            maxLength={TOPIC_MAX}
            rows={3}
            onChange={(event) => onChange({ topic: event.target.value })}
            placeholder="A rain-soaked AI short film about a memory archivist in a cyberpunk river city…"
            className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:border-primary/50 focus:outline-none focus:ring-4 focus:ring-primary/10"
          />
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel>Project type</FieldLabel>
          <Segmented
            id="type"
            label="Project type"
            value={input.projectType}
            onChange={(projectType) => onChange({ projectType })}
            options={PROJECT_TYPES.map((value) => ({
              value,
              label: (
                <>
                  {value === 'Song' ? (
                    <Music2 className="size-3.5" aria-hidden />
                  ) : (
                    <Film className="size-3.5" aria-hidden />
                  )}
                  {value}
                </>
              ),
            }))}
          />
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel>Vibe / tone</FieldLabel>
          <Segmented
            id="vibe"
            label="Vibe and tone"
            value={input.vibe}
            onChange={(vibe) => onChange({ vibe })}
            className="grid grid-cols-2"
            options={VIBES.map((value) => ({ value, label: value }))}
          />
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel>Format</FieldLabel>
          <Segmented
            id="format"
            label="Format"
            value={input.format}
            onChange={(format) => onChange({ format })}
            options={FORMATS.map((value) => ({
              value,
              label: (
                <>
                  {value === 'YouTube Shorts' ? (
                    <Smartphone className="size-3.5" aria-hidden />
                  ) : (
                    <Tv className="size-3.5" aria-hidden />
                  )}
                  {value}
                </>
              ),
            }))}
          />
        </div>

        <div className="flex items-center gap-3">
          <label
            htmlFor="channel"
            className="shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
          >
            Channel handle<span className="sr-only"> (optional)</span>
          </label>
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10">
            <AtSign className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <input
              id="channel"
              value={input.channel.replace(/^@/, '')}
              onChange={(event) =>
                onChange({ channel: `@${event.target.value.replace(/[^A-Za-z0-9._-]/g, '').slice(0, 39)}` })
              }
              placeholder="MoonlightAIStudios"
              autoComplete="off"
              spellCheck={false}
              className="h-9 min-w-0 flex-1 bg-transparent font-mono text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {error}
          </p>
        )}

        <div className="sticky bottom-0 z-10 -mx-4 mt-auto hidden border-t border-border/70 bg-surface/85 px-4 py-2 backdrop-blur-xl sm:-mx-5 sm:px-5 lg:block">
          <motion.button
            type="submit"
            disabled={generating}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            className="group relative inline-flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-[0_10px_40px_-12px_rgb(245_158_11/0.6)] transition-opacity disabled:cursor-wait disabled:opacity-80"
          >
            <span
              className="absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-primary-foreground/15 transition-transform duration-700 group-hover:translate-x-[420%]"
              aria-hidden
            />
            {generating ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Developing your pack…
              </>
            ) : (
              <>
                Generate pack
                <span className="ml-1 flex items-center gap-1">
                  <Kbd>⌘</Kbd>
                  <Kbd>↵</Kbd>
                </span>
              </>
            )}
          </motion.button>
        </div>
      </form>
    </Spotlight>
  )
}
