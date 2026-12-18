'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Film, Music2, RotateCcw, Trash2, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { HistoryEntry } from '@/lib/cuekit/types'

function timeAgo(ts: number) {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000))
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export function HistoryDrawer({
  open,
  entries,
  activeId,
  onClose,
  onRestore,
  onClear,
}: {
  open: boolean
  entries: HistoryEntry[]
  activeId: string | null
  onClose: () => void
  onRestore: (entry: HistoryEntry) => void
  onClear: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-50 bg-background/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-title"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-surface"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Stored on this device
                </span>
                <h2 id="history-title" className="text-sm font-semibold">
                  Recent packs
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close history"
                className="inline-flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {entries.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-8 text-center">
                  <RotateCcw className="size-5 text-muted-foreground" aria-hidden />
                  <p className="text-sm text-foreground">No generations yet</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Every pack you generate lands here so you can restore it in one click.
                  </p>
                </div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {entries.map((entry, index) => {
                    const Icon = entry.input.projectType === 'Song' ? Music2 : Film
                    const active = entry.id === activeId
                    return (
                      <motion.li
                        key={entry.id}
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.04 * index + 0.1 }}
                      >
                        <button
                          type="button"
                          onClick={() => onRestore(entry)}
                          className={`group flex w-full flex-col gap-2 rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? 'border-primary/50 bg-primary/5'
                              : 'border-border bg-background/40 hover:border-foreground/15 hover:bg-elevated'
                          }`}
                        >
                          <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                            <Icon className="size-3.5" aria-hidden />
                            {entry.input.projectType} · {entry.input.vibe.split(' /')[0]}
                            <span className="ml-auto tabular-nums normal-case tracking-normal">
                              {timeAgo(entry.createdAt)}
                            </span>
                          </span>
                          <span className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
                            {entry.working?.titles[entry.working.selected]?.text ?? entry.result.titles[0]?.text}
                          </span>
                          <span className="line-clamp-1 text-xs text-muted-foreground">
                            {entry.input.topic}
                          </span>
                        </button>
                      </motion.li>
                    )
                  })}
                </ul>
              )}
            </div>

            {entries.length > 0 && (
              <div className="border-t border-border p-3">
                <button
                  type="button"
                  onClick={onClear}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden />
                  Clear history
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
