'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Check, Download, ImagePlus, RotateCcw, Shuffle, Sparkles, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { THUMB_TEXT_MAX, type PackPalette, type ThumbSettings, type ThumbStyle, type ThumbPosition } from '@/lib/cuekit/types'
import { cn } from '@/lib/utils'
import { PanelHeader, Segmented, Spotlight } from './primitives'

const AMBER = '#f59e0b'
const INK = '#0a0a0b'
const PAPER = '#fafafa'
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024

function dimsFor(shorts: boolean) {
  return shorts ? { W: 1080, H: 1920 } : { W: 1280, H: 720 }
}

const imageCache = new Map<string, Promise<HTMLImageElement>>()

function loadImage(src: string) {
  let cached = imageCache.get(src)
  if (!cached) {
    cached = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error(`Could not load artwork: ${src.slice(0, 80)}`))
      img.src = src
    })
    imageCache.set(src, cached)
    // Evict rejected entries so a transient load error never sticks in the cache.
    cached.catch(() => {
      if (imageCache.get(src) === cached) imageCache.delete(src)
    })
  }
  return cached
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, 3)
}

function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

/** Mood-matched palette card drawn when no uploaded, generated, or preset image exists. */
function drawFallbackBackground(ctx: CanvasRenderingContext2D, W: number, H: number, palette: PackPalette) {
  const [primary, accent] = palette
  const base = ctx.createLinearGradient(0, 0, W, H)
  base.addColorStop(0, primary)
  base.addColorStop(0.56, '#09090b')
  base.addColorStop(1, accent)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  const glow = ctx.createRadialGradient(W * 0.78, H * 0.22, 0, W * 0.78, H * 0.22, Math.max(W, H) * 0.55)
  glow.addColorStop(0, `${accent}66`)
  glow.addColorStop(1, 'rgba(9,9,11,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Subtle deterministic film grain so exports stay stable between renders.
  const rand = seededRandom(1337)
  for (let i = 0; i < 1400; i++) {
    const x = rand() * W
    const y = rand() * H
    ctx.fillStyle = `rgba(255,255,255,${0.03 + rand() * 0.07})`
    ctx.fillRect(x, y, Math.max(2, W * 0.002), Math.max(2, W * 0.002))
  }
}

function drawThumbnail(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  { text, style, position }: ThumbSettings,
  shorts: boolean,
  fontFamily: string,
  palette: PackPalette,
) {
  const { W, H } = dimsFor(shorts)
  ctx.clearRect(0, 0, W, H)

  if (img) {
    const scale = Math.max(W / img.width, H / img.height)
    const iw = img.width * scale
    const ih = img.height * scale
    ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih)
  } else {
    drawFallbackBackground(ctx, W, H, palette)
  }

  const shade =
    position === 'left'
      ? ctx.createLinearGradient(0, 0, W * 0.78, 0)
      : ctx.createLinearGradient(0, H, 0, position === 'center' && !shorts ? 0 : H * (shorts ? 0.55 : 0.35))
  shade.addColorStop(0, 'rgba(10,10,11,0.82)')
  shade.addColorStop(1, 'rgba(10,10,11,0)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, W, H)
  if (position === 'center') {
    ctx.fillStyle = 'rgba(10,10,11,0.35)'
    ctx.fillRect(0, 0, W, H)
  }

  const content = text.trim()
  if (!content) return
  const display = style === 'stamp' ? content.toUpperCase() : content
  const pad = Math.round(W * 0.056)
  const maxWidth = position === 'left' && !shorts ? W * 0.56 : W * 0.86
  const maxHeight = H * (shorts ? 0.42 : 0.6)
  let size = Math.round(W * (shorts ? 0.15 : 0.117))
  const minSize = Math.round(W * 0.045)
  let lines: string[] = []
  do {
    ctx.font = `900 ${size}px ${fontFamily}`
    lines = wrapLines(ctx, display, maxWidth)
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width))
    if (widest <= maxWidth && lines.length * size * 1.02 <= maxHeight) break
    size -= 6
  } while (size > minSize)

  const lineHeight = size * 1.02
  const blockHeight = lines.length * lineHeight
  const align: CanvasTextAlign = position === 'center' ? 'center' : 'left'
  const x = position === 'center' ? W / 2 : pad
  const bottomInset = shorts ? H * 0.2 : pad
  const top = position === 'bottom' ? H - bottomInset - blockHeight : (H - blockHeight) / 2

  const barWidth = Math.round(size * 0.8)
  const barHeight = Math.max(8, Math.round(size * 0.066))
  const barY = Math.max(Math.round(pad * 0.5), top - Math.round(size * 0.24))
  ctx.fillStyle = AMBER
  ctx.fillRect(position === 'center' ? W / 2 - barWidth / 2 : pad, barY, barWidth, barHeight)

  ctx.textAlign = align
  ctx.textBaseline = 'top'
  ctx.lineJoin = 'round'

  lines.forEach((line, i) => {
    const y = top + i * lineHeight
    const width = ctx.measureText(line).width
    const left = align === 'center' ? x - width / 2 : x

    if (style === 'block') {
      ctx.fillStyle = i === lines.length - 1 ? AMBER : PAPER
      ctx.shadowColor = 'rgba(0,0,0,0.55)'
      ctx.shadowBlur = size * 0.19
      ctx.shadowOffsetY = size * 0.04
      ctx.fillText(line, x, y)
      ctx.shadowColor = 'transparent'
      ctx.shadowBlur = 0
      ctx.shadowOffsetY = 0
    } else if (style === 'outline') {
      ctx.lineWidth = size * 0.07
      ctx.strokeStyle = PAPER
      ctx.strokeText(line, x, y)
      if (i === 0) {
        ctx.fillStyle = PAPER
        ctx.fillText(line, x, y)
      }
    } else {
      const padX = size * 0.16
      ctx.fillStyle = i % 2 === 0 ? AMBER : PAPER
      ctx.fillRect(left - padX, y + size * 0.06, width + padX * 2, size * 0.98)
      ctx.fillStyle = INK
      ctx.fillText(line, x, y + size * 0.04)
    }
  })
}

export function ThumbnailPanel({
  shorts,
  artwork,
  palette,
  isCustom,
  onArtworkChange,
  onRegenerate,
  canRegenerate,
  imageLoading,
  imageNotice,
  suggestions,
  settings,
  onChange,
  generating,
  className,
}: {
  shorts: boolean
  /** Resolved visual URL, or null to draw the palette fallback card. */
  artwork: string | null
  palette: PackPalette
  isCustom: boolean
  onArtworkChange: (src: string | null) => void
  onRegenerate: () => void
  canRegenerate: boolean
  imageLoading: boolean
  imageNotice: string | null
  suggestions: string[]
  settings: ThumbSettings
  onChange: (patch: Partial<ThumbSettings>) => void
  generating: boolean
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [saved, setSaved] = useState(false)
  const [artError, setArtError] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const { W, H } = dimsFor(shorts)

  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    setArtError(false)
    const job = artwork
      ? Promise.all([loadImage(artwork), document.fonts.ready]).then(([img]) => ({ img }))
      : document.fonts.ready.then(() => ({ img: null }))
    job
      .then(({ img }) => {
        if (cancelled) return
        drawThumbnail(ctx, img, settings, shorts, getComputedStyle(canvas).fontFamily || 'sans-serif', palette)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        console.error('[cuekit] thumbnail render failed:', error)
        setArtError(true)
      })
    return () => {
      cancelled = true
    }
  }, [artwork, settings, shorts, palette])

  const acceptFile = (file: File | null | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setUploadError('Use an image file such as PNG, JPG, or WebP.')
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('That image is too large. Use a file under 8 MB.')
      return
    }
    setUploadError(null)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') onArtworkChange(reader.result)
    }
    reader.onerror = () => setUploadError('Could not read that image. Try another file.')
    reader.readAsDataURL(file)
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragOver(false)
    acceptFile(event.dataTransfer.files?.[0])
  }

  const download = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const slug = settings.text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'thumbnail'
      link.href = url
      link.download = `cuekit-${slug}-${W}x${H}.png`
      link.click()
      URL.revokeObjectURL(url)
      setSaved(true)
      setTimeout(() => setSaved(false), 1600)
    }, 'image/png')
  }

  const shuffle = () => {
    const styles: ThumbStyle[] = ['block', 'outline', 'stamp']
    const positions: ThumbPosition[] = ['left', 'center', 'bottom']
    const pick = <T,>(list: T[], not: T) => {
      const pool = list.filter((v) => v !== not)
      return pool[Math.floor(Math.random() * pool.length)]!
    }
    onChange({ style: pick(styles, settings.style), position: pick(positions, settings.position) })
  }

  return (
    <Spotlight aria-labelledby="thumb-title" className={cn('flex flex-col', className)}>
      <PanelHeader id="thumb-title" title="Thumbnail">
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94, rotate: -12 }}
            onClick={shuffle}
            aria-label="Shuffle style and layout"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
          >
            <Shuffle className="size-3.5" aria-hidden />
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={download}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-foreground px-3 text-xs font-semibold text-background"
          >
            {saved ? <Check className="size-3.5" aria-hidden /> : <Download className="size-3.5" aria-hidden />}
            {saved ? 'Saved' : shorts ? 'Download 9:16 PNG' : 'Download PNG'}
          </motion.button>
        </div>
      </PanelHeader>

      <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <div
            className={cn(
              'relative self-start overflow-hidden rounded-xl border border-border bg-elevated',
            shorts && 'mx-auto w-full max-w-[270px]',
          )}
        >
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="block h-auto w-full font-sans"
            role="img"
            aria-label={`Thumbnail preview (${W} by ${H}) with overlay text: ${settings.text || 'none'}`}
          />
          {generating && (
            <div className="absolute inset-0 overflow-hidden" aria-hidden>
              <div className="scan absolute inset-x-0 h-1/4" />
            </div>
          )}
          {artError && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/85 px-4 text-center text-xs leading-relaxed text-muted-foreground">
              Artwork could not be loaded. Remove the upload, or regenerate the frame.
            </div>
          )}
          {imageLoading && (
            <>
              <div className="absolute inset-0 z-20 overflow-hidden" aria-hidden>
                <div className="shimmer absolute inset-0 opacity-70" />
                <div className="scan absolute inset-x-0 h-1/4" />
              </div>
              <span
                role="status"
                className="absolute bottom-2.5 left-2.5 z-20 rounded bg-background/85 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-foreground backdrop-blur"
              >
                Rendering frame…
              </span>
            </>
          )}
          <span className="absolute right-2 top-2 z-20 rounded bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-foreground tabular-nums backdrop-blur">
            {W} × {H}
          </span>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Artwork
            </legend>
            <div
              onDragOver={(event) => {
                event.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              className={cn(
                'flex flex-wrap items-center gap-2 rounded-lg border border-dashed px-3 py-2.5 text-xs transition-colors',
                dragOver ? 'border-primary bg-primary/10' : 'border-border/60 bg-muted/40',
              )}
            >
              <ImagePlus className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1 text-muted-foreground">Drop a still frame or cover image</span>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-elevated"
              >
                <Upload className="size-3.5" aria-hidden />
                Upload image
              </button>
              <button
                type="button"
                onClick={onRegenerate}
                disabled={generating || imageLoading || !canRegenerate}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles className="size-3.5" aria-hidden />
                {imageLoading ? 'Rendering frame…' : 'Regenerate Frame'}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                tabIndex={-1}
                aria-hidden
                className="sr-only"
                onChange={(event) => {
                  acceptFile(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
              {isCustom && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadError(null)
                    onArtworkChange(null)
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/15 hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  Remove upload
                </button>
              )}
            </div>
            {uploadError && (
              <p role="alert" className="text-xs leading-relaxed text-destructive">
                {uploadError}
              </p>
            )}
            {imageNotice && (
              <p role="status" className="text-xs leading-relaxed text-muted-foreground">
                {imageNotice}
              </p>
            )}
          </fieldset>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              AI suggestions
            </legend>
            <AnimatePresence mode="popLayout" initial={false}>
              {suggestions.map((s, i) => {
                const active = settings.text === s
                return (
                  <motion.button
                    key={`${s}-${i}`}
                    type="button"
                    layout
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0, transition: { delay: i * 0.06 } }}
                    exit={{ opacity: 0 }}
                    whileHover={{ x: 3 }}
                    onClick={() => onChange({ text: s })}
                    aria-pressed={active}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-sm font-semibold transition-colors',
                      active
                        ? 'border-primary/50 bg-primary/10 text-foreground'
                        : 'border-border/60 bg-muted/40 text-muted-foreground hover:border-foreground/15 hover:text-foreground',
                    )}
                  >
                    <span className="truncate">{s}</span>
                    {active && <Check className="size-3.5 shrink-0 text-primary" aria-hidden />}
                  </motion.button>
                )
              })}
            </AnimatePresence>
          </fieldset>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label htmlFor="thumb-text" className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Custom text
              </label>
              <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                {settings.text.length} / {THUMB_TEXT_MAX}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                id="thumb-text"
                value={settings.text}
                maxLength={THUMB_TEXT_MAX}
                onChange={(e) => onChange({ text: e.target.value })}
                placeholder="3 words max hits hardest"
                className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
              <button
                type="button"
                onClick={() => onChange({ text: suggestions[0] ?? '' })}
                aria-label="Reset to first suggestion"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span id="thumb-style-label" className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Type treatment
            </span>
            <Segmented
              id="thumb-style"
              label="Type treatment"
              value={settings.style}
              onChange={(style) => onChange({ style })}
              options={[
                { value: 'block', label: 'Bold' },
                { value: 'outline', label: 'Outline' },
                { value: 'stamp', label: 'Stamp' },
              ]}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Placement</span>
            <Segmented
              id="thumb-position"
              label="Placement"
              value={settings.position}
              onChange={(position) => onChange({ position })}
              options={[
                { value: 'left', label: 'Left' },
                { value: 'center', label: 'Center' },
                { value: 'bottom', label: 'Bottom' },
              ]}
            />
          </div>
        </div>
      </div>
    </Spotlight>
  )
}
