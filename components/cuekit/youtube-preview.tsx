'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Laptop, MessageCircle, MoreVertical, Repeat2, Share2, Smartphone } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'
import type { Format, PackPalette, ProjectType, ThumbPosition, ThumbStyle } from '@/lib/cuekit/types'
import type { VisualSource } from '@/lib/cuekit/visual'
import { cn } from '@/lib/utils'
import { PanelHeader, Segmented, Spotlight } from './primitives'

type Device = 'desktop' | 'mobile'

interface PreviewProps {
  title: string
  description: string
  channel: string
  duration: string
  projectType: ProjectType
  format: Format
  generating: boolean
  imageLoading: boolean
  thumbText?: string
  thumbStyle: ThumbStyle
  thumbPosition: ThumbPosition
  /** Resolved visual URL, or null to render the palette concept card. */
  artwork: string | null
  visualSource: VisualSource
  palette: PackPalette
  className?: string
}

function Avatar({ channel, size = 'md' }: { channel: string; size?: 'sm' | 'md' }) {
  const initials = channel.replace(/^@/, '').replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'CK'
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-primary font-mono font-bold text-primary-foreground',
        size === 'sm' ? 'size-7 text-[10px]' : 'size-9 text-xs',
      )}
      aria-hidden
    >
      {initials}
    </span>
  )
}

function ThumbOverlay({
  text,
  style,
  position,
  shorts,
}: {
  text: string
  style: ThumbStyle
  position: ThumbPosition
  shorts: boolean
}) {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return null

  const positionClass =
    position === 'center'
      ? 'left-1/2 top-1/2 w-[86%] -translate-x-1/2 -translate-y-1/2 text-center'
      : position === 'bottom'
        ? cn('left-[5.6%] w-[86%] text-left', shorts ? 'bottom-[20%]' : 'bottom-[10%]')
        : cn('left-[5.6%] top-1/2 -translate-y-1/2 text-left', shorts ? 'w-[86%]' : 'w-[56%]')

  const barClass = position === 'center' ? 'mx-auto' : ''
  const sizeClass = shorts
    ? 'text-[clamp(1.15rem,4.5vw,2rem)]'
    : 'text-[clamp(0.9rem,2.4vw,1.6rem)]'

  return (
    <div className={cn('pointer-events-none absolute z-10 font-black leading-[0.95] tracking-tight', positionClass, sizeClass)}>
      <span
        className={cn('mb-[0.2em] block h-[0.09em] min-h-[3px] w-[0.85em] bg-[#f59e0b]', barClass)}
        aria-hidden
      />
      {style === 'block' && (
        <span className="block text-[#fafafa] [text-shadow:0_0.06em_0.28em_rgb(0_0_0/0.6)]">
          {words.map((word, i) => (
            <span key={i} className={i === words.length - 1 ? 'text-[#f59e0b]' : undefined}>
              {word}
              {i < words.length - 1 ? ' ' : ''}
            </span>
          ))}
        </span>
      )}
      {style === 'outline' && (
        <span className="block">
          {words.map((word, i) => (
            <span
              key={i}
              className={
                i === 0
                  ? 'text-[#fafafa] [-webkit-text-stroke:0.06em_#fafafa]'
                  : 'text-transparent [-webkit-text-stroke:0.07em_#fafafa]'
              }
            >
              {word}
              {i < words.length - 1 ? ' ' : ''}
            </span>
          ))}
        </span>
      )}
      {style === 'stamp' && (
        <span className="flex flex-wrap gap-[0.08em] uppercase">
          {words.map((word, i) => (
            <span
              key={i}
              className={cn(
                'inline-block px-[0.16em] py-[0.02em] text-[#0a0a0b]',
                i % 2 === 0 ? 'bg-[#f59e0b]' : 'bg-[#fafafa]',
              )}
            >
              {word}
            </span>
          ))}
        </span>
      )}
    </div>
  )
}

function FallbackArtwork({
  title,
  palette,
  categoryLabel,
  hasOverlay,
}: {
  title: string
  palette: PackPalette
  categoryLabel: string
  hasOverlay: boolean
}) {
  const [primary, accent] = palette
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      role="img"
      aria-label={`${categoryLabel} concept card for ${title}`}
      style={{ background: `linear-gradient(140deg, ${primary} 0%, #09090b 56%, ${accent} 100%)` }}
    >
      <div
        className="absolute inset-0"
        aria-hidden
        style={{ background: `radial-gradient(circle at 78% 22%, ${accent}55, transparent 58%)` }}
      />
      <div className="grain-tile pointer-events-none absolute inset-0" aria-hidden />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0b]/85 via-transparent to-[#0a0a0b]/25" aria-hidden />
      {!hasOverlay && (
        <div className="absolute left-[5.6%] top-[20%] flex max-w-[72%] flex-col gap-1.5">
          <span className="block h-[3px] w-7 rounded-full bg-[#f59e0b]" aria-hidden />
          <span className="line-clamp-2 text-pretty text-[clamp(0.8rem,2vw,1.2rem)] font-semibold leading-snug text-[#fafafa]/95">
            {title}
          </span>
        </div>
      )}
      <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5" aria-hidden>
        {palette.map((color) => (
          <span key={color} className="size-2 rounded-full ring-1 ring-white/30" style={{ backgroundColor: color }} />
        ))}
      </div>
    </div>
  )
}

function Artwork({
  title,
  projectType,
  shorts,
  duration,
  generating,
  imageLoading,
  thumbText,
  thumbStyle,
  thumbPosition,
  artwork,
  visualSource,
  palette,
  className,
}: {
  title: string
  projectType: ProjectType
  shorts: boolean
  duration: string
  generating: boolean
  imageLoading: boolean
  thumbText?: string
  thumbStyle: ThumbStyle
  thumbPosition: ThumbPosition
  artwork: string | null
  visualSource: VisualSource
  palette: PackPalette
  className?: string
}) {
  const categoryLabel = projectType === 'Song' ? 'Official Visualizer' : 'AI Short Film'
  const alt =
    visualSource === 'upload'
      ? 'Uploaded thumbnail artwork'
      : visualSource === 'generated'
        ? 'AI-generated concept frame for this video'
        : visualSource === 'preset'
          ? projectType === 'Song'
            ? 'Moody synth musician lit by a single amber light'
            : 'Rain-soaked cyberpunk train platform at night'
          : `${categoryLabel} concept card for ${title}`
  const hasOverlay = Boolean(thumbText?.trim())
  const overlay = thumbText?.trim() ? (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={thumbText}
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        className="absolute inset-0 z-10"
      >
        <ThumbOverlay text={thumbText} style={thumbStyle} position={thumbPosition} shorts={shorts} />
      </motion.div>
    </AnimatePresence>
  ) : null
  return (
    <div className={cn('relative overflow-hidden bg-elevated', className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={artwork ?? 'fallback'}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {artwork ? (
            <Image
              src={artwork}
              alt={alt}
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
              priority
            />
          ) : (
            <FallbackArtwork title={title} palette={palette} categoryLabel={categoryLabel} hasOverlay={hasOverlay} />
          )}
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0b]/70 via-transparent to-[#0a0a0b]/20" aria-hidden />
      {overlay}
      {!shorts && (
        <>
          <div className="absolute inset-x-0 top-0 h-[7%] bg-background" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-[7%] bg-background" aria-hidden />
        </>
      )}
      <span className="absolute left-2.5 top-[10%] z-10 rounded bg-background/70 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-foreground backdrop-blur">
        {categoryLabel}
      </span>
      {!shorts && (
        <span className="absolute bottom-[10%] right-2.5 rounded bg-background/85 px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground tabular-nums">
          {duration}
        </span>
      )}
      {generating && (
        <div className="absolute inset-0 overflow-hidden" aria-hidden>
          <div className="scan absolute inset-x-0 h-1/4" />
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
    </div>
  )
}

function AnimatedTitle({ title, className }: { title: string; className?: string }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.h3
        key={title}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22 }}
        className={cn('line-clamp-2 text-pretty font-semibold text-foreground', className)}
      >
        {title}
      </motion.h3>
    </AnimatePresence>
  )
}

function DesktopCard({
  title,
  description,
  channel,
  duration,
  projectType,
  format,
  generating,
  imageLoading,
  thumbText,
  thumbStyle,
  thumbPosition,
  artwork,
  visualSource,
  palette,
}: PreviewProps) {
  const shorts = format === 'YouTube Shorts'
  const snippet = description.split('\n').filter(Boolean).slice(0, 2).join(' ')
  if (shorts) {
    return (
      <div className="flex gap-4">
        <Artwork
          title={title}
          projectType={projectType}
          shorts
          duration={duration}
          generating={generating}
          imageLoading={imageLoading}
          visualSource={visualSource}
          palette={palette}
          thumbText={thumbText}
          thumbStyle={thumbStyle}
          thumbPosition={thumbPosition}
          artwork={artwork}
          className="aspect-[9/16] w-36 shrink-0 rounded-xl sm:w-44"
        />
        <div className="flex min-w-0 flex-col gap-2 py-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">Shorts</span>
          <AnimatedTitle title={title} className="text-base leading-snug" />
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">248K views</span>
          <div className="mt-1 flex items-center gap-2">
            <Avatar channel={channel} size="sm" />
            <span className="truncate text-xs text-muted-foreground">{channel}</span>
          </div>
          <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">{snippet}</p>
        </div>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      <Artwork
        title={title}
        projectType={projectType}
        shorts={false}
        duration={duration}
        generating={generating}
        imageLoading={imageLoading}
        visualSource={visualSource}
        palette={palette}
        thumbText={thumbText}
        thumbStyle={thumbStyle}
        thumbPosition={thumbPosition}
        artwork={artwork}
        className="aspect-video w-full rounded-xl"
      />
      <div className="flex gap-3">
        <Avatar channel={channel} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <AnimatedTitle title={title} className="text-base leading-snug" />
          <span className="truncate text-[13px] text-muted-foreground">{channel}</span>
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">48K views · 2 hours ago</span>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{snippet}</p>
        </div>
        <MoreVertical className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </div>
    </div>
  )
}

function MobileCard({
  title,
  description,
  channel,
  duration,
  projectType,
  format,
  generating,
  imageLoading,
  thumbText,
  thumbStyle,
  thumbPosition,
  artwork,
  visualSource,
  palette,
}: PreviewProps) {
  const shorts = format === 'YouTube Shorts'
  const snippet = description.split('\n').filter(Boolean)[0] ?? ''
  return (
    <div className="mx-auto w-full max-w-[300px] rounded-[2.25rem] border border-foreground/10 bg-background p-2 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)]">
      <div className="relative overflow-hidden rounded-[1.8rem] bg-surface">
        <div className="absolute left-1/2 top-2 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-background" aria-hidden />
        {shorts ? (
          <div className="relative aspect-[9/16] w-full">
            <Artwork
              title={title}
              projectType={projectType}
              shorts
              duration={duration}
              generating={generating}
              imageLoading={imageLoading}
              visualSource={visualSource}
              palette={palette}
              thumbText={thumbText}
              thumbStyle={thumbStyle}
              thumbPosition={thumbPosition}
              artwork={artwork}
              className="absolute inset-0"
            />
            <div className="absolute bottom-24 right-3 z-10 flex flex-col items-center gap-4 text-foreground" aria-hidden>
              {[Heart, MessageCircle, Share2, Repeat2].map((Icon, i) => (
                <span key={i} className="flex size-9 items-center justify-center rounded-full bg-background/50 backdrop-blur">
                  <Icon className="size-4" />
                </span>
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 bg-gradient-to-t from-background via-background/70 to-transparent p-4 pt-16">
              <div className="flex items-center gap-2">
                <Avatar channel={channel} size="sm" />
                <span className="truncate text-xs font-medium text-foreground">{channel}</span>
                <span className="rounded-full bg-foreground px-2 py-0.5 text-[10px] font-semibold text-background">
                  Subscribe
                </span>
              </div>
              <AnimatedTitle title={title} className="pr-10 text-[13px] leading-snug" />
            </div>
          </div>
        ) : (
          <div className="flex flex-col pb-4 pt-10">
            <Artwork
              title={title}
              projectType={projectType}
              shorts={false}
              duration={duration}
              generating={generating}
              imageLoading={imageLoading}
              visualSource={visualSource}
              palette={palette}
              thumbText={thumbText}
              thumbStyle={thumbStyle}
              thumbPosition={thumbPosition}
              artwork={artwork}
              className="aspect-video w-full"
            />
            <div className="flex gap-2.5 px-3 pt-3">
              <Avatar channel={channel} size="sm" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <AnimatedTitle title={title} className="text-[13px] leading-snug" />
                <span className="truncate font-mono text-[10px] text-muted-foreground tabular-nums">
                  {channel} · 48K views · 2h
                </span>
              </div>
              <MoreVertical className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </div>
            <div className="mx-3 mt-3 rounded-lg bg-elevated p-2.5">
              <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{snippet}</p>
            </div>
            <div className="mt-4 flex flex-col gap-2 px-3" aria-hidden>
              <div className="aspect-video w-full rounded-lg bg-elevated" />
              <div className="h-2.5 w-3/4 rounded bg-elevated" />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function YouTubePreview(props: PreviewProps) {
  const [device, setDevice] = useState<Device>('desktop')
  return (
    <Spotlight aria-labelledby="preview-title" className={cn('flex flex-col', props.className)}>
      <PanelHeader id="preview-title" title="Live Preview">
        <Segmented
          id="device"
          label="Preview device"
          value={device}
          onChange={setDevice}
          className="p-0.5"
          itemClassName="min-h-7 px-2"
          options={[
            {
              value: 'desktop',
              label: (
                <>
                  <Laptop className="size-3.5" aria-hidden />
                  <span className="hidden sm:inline">Desktop</span>
                  <span className="sr-only sm:hidden">Desktop</span>
                </>
              ),
            },
            {
              value: 'mobile',
              label: (
                <>
                  <Smartphone className="size-3.5" aria-hidden />
                  <span className="hidden sm:inline">Mobile</span>
                  <span className="sr-only sm:hidden">Mobile</span>
                </>
              ),
            },
          ]}
        />
      </PanelHeader>
      <div className="relative flex flex-1 items-center bg-[radial-gradient(ellipse_at_top,var(--sheen-soft),transparent_60%)] p-4 sm:p-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={device}
            className="w-full"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {device === 'desktop' ? <DesktopCard {...props} /> : <MobileCard {...props} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </Spotlight>
  )
}
