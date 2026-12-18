'use client'

import { motion } from 'framer-motion'
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { buildPackText, normalizePalette } from '@/lib/cuekit/pack'
import { PRESETS, SAMPLE_ART_URL, SAMPLE_INPUT, SAMPLE_RESULT, type StudioPreset } from '@/lib/cuekit/presets'
import { resolveVisual } from '@/lib/cuekit/visual'
import {
  DEFAULT_CHANNEL,
  type HistoryEntry,
  type PackInput,
  type PackResult,
  type PackSource,
  type ThumbSettings,
  type WorkingState,
} from '@/lib/cuekit/types'
import { cn } from '@/lib/utils'
import { ControlPanel } from './control-panel'
import { DescriptionPanel, HashtagsPanel } from './copy-panels'
import { HistoryDrawer } from './history-drawer'
import { CopyPackButton, PackSummary } from './pack-summary'
import { Segmented } from './primitives'
import { SiteHeader, type EngineStatus } from './studio-header'
import { ThumbnailPanel } from './thumbnail-panel'
import { TitlesPanel } from './titles-panel'
import { YouTubePreview } from './youtube-preview'

const HISTORY_KEY = 'cuekit:history:v1'
const HISTORY_LIMIT = 10

type MobileTab = 'titles' | 'preview' | 'thumb' | 'copy'

const SOURCE_LABEL: Record<PackSource, string> = {
  gemini: 'Gemini 3.5 Flash Lite',
  gateway: 'Gemini 3.5 Flash Lite · Gateway',
  draft: 'Offline draft',
  sample: 'Sample pack',
}

const reveal = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.08 * i, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  }),
}

function workingFromResult(result: PackResult, thumb: ThumbSettings): WorkingState {
  return {
    titles: result.titles,
    selected: 0,
    description: result.description,
    activeTags: result.hashtags.slice(0, 5),
    thumb: { ...thumb, text: result.thumbnailTexts?.[0] ?? '' },
  }
}

function saveHistory(entries: HistoryEntry[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries))
  } catch {
    // Storage can be full or disabled; history is a convenience, so keep the in-memory copy.
  }
}

export function Studio() {
  const [input, setInput] = useState<PackInput>(SAMPLE_INPUT)
  const [pack, setPack] = useState<PackResult>(SAMPLE_RESULT)
  const [packInput, setPackInput] = useState<PackInput>(SAMPLE_INPUT)
  const [source, setSource] = useState<PackSource>('sample')
  const [selected, setSelected] = useState(0)
  const [description, setDescription] = useState(SAMPLE_RESULT.description)
  const [activeTags, setActiveTags] = useState<string[]>(SAMPLE_RESULT.hashtags.slice(0, 5))
  const [revision, setRevision] = useState(0)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyOpen, setHistoryOpen] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [presetId, setPresetId] = useState<string | null>(null)
  const [tab, setTab] = useState<MobileTab>('titles')
  const [customArt, setCustomArt] = useState<string | null>(null)
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null)
  const [imageLoading, setImageLoading] = useState(false)
  const [imageNotice, setImageNotice] = useState<string | null>(null)
  const [thumb, setThumb] = useState<ThumbSettings>({
    text: SAMPLE_RESULT.thumbnailTexts[0] ?? '',
    style: 'block',
    position: 'left',
  })
  const appliedChannel = useRef(SAMPLE_INPUT.channel)
  const abortRef = useRef<AbortController | null>(null)
  const stillAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
      if (Array.isArray(stored)) setHistory(stored.slice(0, HISTORY_LIMIT))
    } catch {
      localStorage.removeItem(HISTORY_KEY)
    }
  }, [])

  useEffect(
    () => () => {
      abortRef.current?.abort()
      stillAbortRef.current?.abort()
    },
    [],
  )

  const persistHistory = useCallback((next: HistoryEntry[]) => {
    setHistory(next)
    saveHistory(next)
  }, [])

  const applyPack = useCallback((result: PackResult, from: PackSource, usedInput: PackInput) => {
    setPack(result)
    setPackInput(usedInput)
    setSource(from)
    setSelected(0)
    setDescription(result.description)
    setActiveTags(result.hashtags.slice(0, 5))
    setThumb((t) => ({ ...t, text: result.thumbnailTexts?.[0] ?? '' }))
    setRevision((r) => r + 1)
    appliedChannel.current = usedInput.channel
  }, [])

  // Fetches an AI concept still for one prompt. Late or aborted responses are ignored.
  const generateStill = useCallback(async (visualPrompt: string) => {
    stillAbortRef.current?.abort()
    const prompt = visualPrompt.trim()
    if (!prompt) {
      setGeneratedImageUrl(null)
      setImageLoading(false)
      return
    }
    const controller = new AbortController()
    stillAbortRef.current = controller
    setGeneratedImageUrl(null)
    setImageNotice(null)
    setImageLoading(true)
    try {
      const response = await fetch('/api/thumbnail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visualPrompt: prompt }),
        signal: controller.signal,
      })
      const data = (await response.json().catch(() => ({}))) as { image?: string; error?: string }
      if (!response.ok || typeof data.image !== 'string') {
        if (!controller.signal.aborted) {
          setImageNotice(data.error ?? 'Could not generate a concept frame. Showing the palette card instead.')
        }
        return
      }
      if (controller.signal.aborted) return
      setGeneratedImageUrl(data.image)
    } catch (error) {
      if ((error as Error).name === 'AbortError' || controller.signal.aborted) return
      console.error('[cuekit] concept frame failed:', error)
      setImageNotice('Could not generate a concept frame. Showing the palette card instead.')
    } finally {
      if (stillAbortRef.current === controller) {
        stillAbortRef.current = null
        setImageLoading(false)
      }
    }
  }, [])

  const generate = useCallback(
    async (override?: Partial<PackInput>, options?: { preset?: StudioPreset }) => {
      const payload = { ...input, ...override }
      if (payload.topic.trim().length < 8) {
        setError('Describe your concept in a few more words.')
        return
      }

      // A new request always cancels the one in flight; its late response is ignored.
      abortRef.current?.abort()
      stillAbortRef.current?.abort()
      stillAbortRef.current = null
      setGeneratedImageUrl(null)
      setImageNotice(null)
      setImageLoading(false)
      const controller = new AbortController()
      abortRef.current = controller
      setGenerating(true)
      setError(null)

      try {
        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, channel: payload.channel.length > 1 ? payload.channel : '' }),
          signal: controller.signal,
        })
        const data = (await response.json()) as {
          result: PackResult
          source: PackSource
          error?: string
          reason?: string
        }
        if (!response.ok) throw new Error(data.error ?? 'Generation failed. Try again.')
        if (controller.signal.aborted) return

        const usedInput: PackInput = {
          ...payload,
          channel: payload.channel.length > 1 ? payload.channel : DEFAULT_CHANNEL,
        }
        applyPack(data.result, data.source, usedInput)
        const entry: HistoryEntry = {
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          input: usedInput,
          result: data.result,
          source: data.source,
          working: workingFromResult(data.result, thumb),
        }
        setActiveId(entry.id)
        setHistory((prev) => {
          const next = [entry, ...prev].slice(0, HISTORY_LIMIT)
          saveHistory(next)
          return next
        })
        setTab('titles')

        // A new prompt replaces any previous AI frame. Built-in demo presets with
        // static art keep it; every other uncustomized pack renders a concept still.
        const runPreset = options?.preset ?? (presetId ? PRESETS.find((p) => p.id === presetId) ?? null : null)
        if (!customArt && !runPreset?.staticArtUrl) {
          void generateStill(data.result.visualPrompt)
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError' || controller.signal.aborted) return
        if (abortRef.current === controller) {
          setError((err as Error).message || 'Something went wrong. Try again.')
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null
          setGenerating(false)
        }
      }
    },
    [input, applyPack, thumb, customArt, presetId, generateStill],
  )

  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229) return
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      generate()
    }
  })

  useEffect(() => {
    const handler = (event: KeyboardEvent) => onShortcut(event)
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const updateInput = useCallback((patch: Partial<PackInput>) => {
    setPresetId(null)
    setInput((prev) => ({ ...prev, ...patch }))
    if (patch.channel !== undefined && patch.channel.length > 1) {
      const from = appliedChannel.current
      const to = patch.channel
      if (from !== to) {
        setDescription((d) => d.split(from).join(to))
        appliedChannel.current = to
      }
    }
  }, [])

  const usePreset = (preset: StudioPreset) => {
    const next = { ...input, ...preset.input }
    setInput(next)
    setPresetId(preset.id)
    generate(preset.input, { preset })
  }

  const restore = (entry: HistoryEntry) => {
    stillAbortRef.current?.abort()
    stillAbortRef.current = null
    setImageLoading(false)
    setGeneratedImageUrl(null)
    setImageNotice(null)
    const working = entry.working
    const titles = working?.titles?.length ? working.titles : entry.result.titles
    const maxIndex = Math.max(titles.length - 1, 0)
    const selectedIndex = Math.min(Math.max(working?.selected ?? 0, 0), maxIndex)
    const nextDescription = working?.description ?? entry.result.description
    const nextTags = working?.activeTags ?? entry.result.hashtags.slice(0, 5)
    const nextThumb: ThumbSettings = working?.thumb ?? {
      text: entry.result.thumbnailTexts?.[0] ?? '',
      style: 'block',
      position: 'left',
    }

    setInput(entry.input)
    setPack({
      ...entry.result,
      titles,
      description: nextDescription,
      visualPrompt: typeof entry.result.visualPrompt === 'string' ? entry.result.visualPrompt : '',
      palette: normalizePalette(entry.result.palette),
    })
    setPackInput(entry.input)
    setSource(entry.source)
    setSelected(selectedIndex)
    setDescription(nextDescription)
    setActiveTags(nextTags)
    setThumb(nextThumb)
    setRevision((r) => r + 1)
    appliedChannel.current = entry.input.channel
    setActiveId(entry.id)
    setPresetId(null)
    setHistoryOpen(false)
  }

  const toggleTag = (tag: string) =>
    setActiveTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))

  const editTitle = useCallback((index: number, text: string) => {
    setPack((prev) => ({
      ...prev,
      titles: prev.titles.map((t, i) => (i === index ? { ...t, text } : t)),
    }))
  }, [])

  const regenerateFrame = useCallback(() => {
    void generateStill(pack.visualPrompt)
  }, [generateStill, pack.visualPrompt])

  const working = useMemo<WorkingState>(
    () => ({ titles: pack.titles, selected, description, activeTags, thumb }),
    [pack.titles, selected, description, activeTags, thumb],
  )

  // Keep the active history entry in sync with the working copy, including edits.
  useEffect(() => {
    if (!activeId) return
    setHistory((prev) => {
      const index = prev.findIndex((entry) => entry.id === activeId)
      if (index === -1) return prev
      const current = prev[index]!
      if (current.working && JSON.stringify(current.working) === JSON.stringify(working)) return prev
      const next = prev.map((entry, i) => (i === index ? { ...entry, working } : entry))
      saveHistory(next)
      return next
    })
  }, [activeId, working])

  const title = pack.titles[selected]?.text ?? ''
  const orderedTags = pack.hashtags.filter((t) => activeTags.includes(t))
  const packText = useMemo(
    () => buildPackText(title, description, orderedTags),
    [title, description, orderedTags],
  )
  const channel = input.channel.length > 1 ? input.channel : DEFAULT_CHANNEL
  const shorts = packInput.format === 'YouTube Shorts'
  // Static demo art belongs only to an unmodified built-in preset (or the initial sample pack).
  const activePreset = presetId ? PRESETS.find((p) => p.id === presetId) ?? null : null
  const presetArtUrl = activePreset?.staticArtUrl ?? (source === 'sample' ? SAMPLE_ART_URL : null)
  const visual = resolveVisual({ uploaded: customArt, generated: generatedImageUrl, preset: presetArtUrl })
  const palette = pack.palette
  const engineStatus: EngineStatus = generating ? 'generating' : source === 'draft' ? 'demo' : 'ready'

  return (
    <div className="min-h-dvh">
      <SiteHeader
        variant="studio"
        status={engineStatus}
        historyCount={history.length}
        onOpenHistory={() => setHistoryOpen(true)}
      />

      <main
        id="studio"
        className="mx-auto grid max-w-[1360px] gap-5 px-6 py-5 pb-32 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:pb-10"
      >
        <motion.div
          variants={reveal}
          initial="hidden"
          animate="show"
          custom={0}
          className="flex min-w-0 items-center gap-x-3 lg:col-span-2"
        >
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Quick starts
          </span>
          <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-x-auto py-0.5">
            {PRESETS.map((preset) => {
              const active = presetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={generating}
                  onClick={() => usePreset(preset)}
                  className={cn(
                    'inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50',
                    active
                      ? 'border-primary/50 bg-primary/10 text-foreground'
                      : 'border-border bg-surface/60 text-muted-foreground hover:border-foreground/20 hover:bg-elevated hover:text-foreground',
                  )}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </motion.div>

        <motion.div
          variants={reveal}
          initial="hidden"
          animate="show"
          custom={1}
          className="no-scrollbar min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto"
        >
          <ControlPanel
            input={input}
            onChange={updateInput}
            onGenerate={() => generate()}
            generating={generating}
            error={error}
          />
        </motion.div>

        <div className="flex min-w-0 flex-col gap-4">
          <motion.div
            variants={reveal}
            initial="hidden"
            animate="show"
            custom={1}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                <span
                  className={cn('size-1.5 rounded-full', source === 'draft' ? 'bg-primary' : 'bg-success')}
                  aria-hidden
                />
                Output · {SOURCE_LABEL[source]}
              </span>
              <h2 className="line-clamp-1 text-pretty text-lg font-semibold tracking-tight text-foreground">
                {packInput.projectType} · {packInput.vibe} · {packInput.format}
              </h2>
            </div>
            <CopyPackButton text={packText} compact className="hidden lg:inline-flex" />
          </motion.div>

          {source === 'draft' && (
            <p className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs leading-relaxed text-primary">
              The AI service was unreachable, so CueKit built an offline draft from your concept. Generate again in a moment for a full AI pack.
            </p>
          )}

          <div className="sticky top-14 z-30 -mx-4 bg-background/85 px-4 py-2 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:hidden">
            <Segmented
              id="mobile-tab"
              label="Output section"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'titles', label: 'Titles' },
                { value: 'preview', label: 'Preview' },
                { value: 'thumb', label: 'Thumb' },
                { value: 'copy', label: 'Copy & Tags' },
              ]}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <motion.div variants={reveal} initial="hidden" animate="show" custom={2} className={cn(tab !== 'titles' && 'hidden lg:block')}>
              <TitlesPanel
                titles={pack.titles}
                selected={selected}
                onSelect={(i) => setSelected(i)}
                onEditTitle={editTitle}
                generating={generating}
                revision={revision}
                className="h-full"
              />
            </motion.div>
            <div
              className={cn(
                'flex min-w-0 flex-col gap-5',
                tab !== 'preview' && tab !== 'copy' && 'hidden lg:flex',
              )}
            >
              <motion.div
                variants={reveal}
                initial="hidden"
                animate="show"
                custom={3}
                className={cn('min-w-0', tab !== 'preview' && 'hidden lg:block')}
              >
                <YouTubePreview
                  title={title}
                  description={description}
                  channel={channel}
                  duration={pack.durationEstimate}
                  projectType={packInput.projectType}
                  format={packInput.format}
                  generating={generating}
                  imageLoading={imageLoading}
                  thumbText={thumb.text}
                  thumbStyle={thumb.style}
                  thumbPosition={thumb.position}
                  artwork={visual.url}
                  visualSource={visual.source}
                  palette={palette}
                  className="h-full"
                />
              </motion.div>
              <motion.div
                variants={reveal}
                initial="hidden"
                animate="show"
                custom={4}
                className={cn(tab !== 'copy' && 'hidden lg:block')}
              >
                <HashtagsPanel
                  tags={pack.hashtags}
                  active={activeTags}
                  onToggle={toggleTag}
                  generating={generating}
                />
              </motion.div>
            </div>
            <motion.div
              variants={reveal}
              initial="hidden"
              animate="show"
              custom={1}
              className={cn('min-w-0 xl:col-span-2', tab !== 'thumb' && 'hidden lg:block')}
            >
              <ThumbnailPanel
                shorts={shorts}
                artwork={visual.url}
                palette={palette}
                isCustom={Boolean(customArt)}
                onArtworkChange={setCustomArt}
                onRegenerate={regenerateFrame}
                canRegenerate={pack.visualPrompt.trim().length > 0}
                imageLoading={imageLoading}
                imageNotice={imageNotice}
                suggestions={pack.thumbnailTexts ?? []}
                settings={thumb}
                onChange={(patch) => setThumb((t) => ({ ...t, ...patch }))}
                generating={generating}
              />
            </motion.div>
            <motion.div variants={reveal} initial="hidden" animate="show" custom={4} className={cn(tab !== 'copy' && 'hidden lg:block')}>
              <DescriptionPanel
                value={description}
                onChange={setDescription}
                generating={generating}
                className="h-full"
              />
            </motion.div>
            <motion.div
              variants={reveal}
              initial="hidden"
              animate="show"
              custom={5}
              className={cn('flex min-w-0 flex-col', tab !== 'copy' && 'hidden lg:flex')}
            >
              <PackSummary
                title={title}
                description={description}
                activeTags={activeTags.length}
                packText={packText}
                className="flex-1"
              />
            </motion.div>
          </div>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-xl gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={generating}
            onClick={() => generate()}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-80"
          >
            {generating ? 'Developing…' : 'Generate pack'}
          </motion.button>
          <CopyPackButton text={packText} className="flex-1 px-3 text-xs" />
        </div>
      </div>

      <HistoryDrawer
        open={historyOpen}
        entries={history}
        activeId={activeId}
        onClose={() => setHistoryOpen(false)}
        onRestore={restore}
        onClear={() => {
          persistHistory([])
          setActiveId(null)
        }}
      />
    </div>
  )
}
