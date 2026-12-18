'use client'

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, type PointerEvent } from 'react'
import { cn } from '@/lib/utils'

const MotionLink = motion.create(Link)

const HEADLINE = [
  { words: ['You', 'made', 'the', 'film.'], muted: false },
  { words: ['Now', 'make', 'them', 'click.'], muted: true },
]

const MARQUEE = [
  'She Archives Memories. Tonight, One Archived Her.',
  'Afterglow Protocol — Synthwave for Night Drives',
  'Last Train to Neo-Varanasi',
  'I Let AI Score This Film. I Wasn’t Ready.',
  'The Song You Play at 2AM',
  'Never Miss the Last Train.',
  'Signal Lost: A Sci-Fi Teaser',
  'Lo-Fi for the End of the World',
]

const CARDS = [
  { src: '/art/song.png', title: 'Afterglow Protocol — Official Visualizer', meta: '312K views · 1 day ago', time: '03:58', thumb: 'DRIVE FASTER', depth: 18 },
  { src: '/art/film.png', title: 'She Archives Memories. Tonight, One Archived Her.', meta: '48K views · 2 hours ago', time: '03:42', thumb: 'SHE REMEMBERS', depth: 34 },
]

const ease = [0.22, 1, 0.36, 1] as const

function FeedCard({
  card,
  index,
  px,
  py,
  className,
}: {
  card: (typeof CARDS)[number]
  index: number
  px: ReturnType<typeof useSpring>
  py: ReturnType<typeof useSpring>
  className?: string
}) {
  const x = useTransform(px, (v) => v * card.depth)
  const y = useTransform(py, (v) => v * card.depth)
  const rotateY = useTransform(px, (v) => v * 8)
  const rotateX = useTransform(py, (v) => v * -8)
  return (
    <motion.div
      style={{ x, y, rotateX, rotateY, transformPerspective: 1200 }}
      initial={{ opacity: 0, y: 60, rotate: index === 0 ? -8 : 4 }}
      animate={{ opacity: 1, y: 0, rotate: index === 0 ? -6 : 3 }}
      transition={{ delay: 0.55 + index * 0.15, duration: 1, ease }}
      className={cn('absolute w-[78%] rounded-2xl border border-border bg-card p-2.5 shadow-2xl shadow-foreground/10', className)}
    >
      <div className="relative aspect-video overflow-hidden rounded-xl bg-elevated">
        <Image src={card.src} alt="" fill sizes="(min-width: 1024px) 34vw, 80vw" className="object-cover" priority={index === 1} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0b]/80 via-[#0a0a0b]/20 to-transparent" aria-hidden />
        <span className="absolute bottom-[14%] left-[7%] max-w-[60%] text-[clamp(1rem,3vw,1.9rem)] font-black leading-[0.95] tracking-tight text-[#fafafa]">
          <span className="mb-2 block h-1 w-8 bg-[#f59e0b]" />
          {card.thumb}
        </span>
        <span className="absolute bottom-2 right-2 rounded bg-[#0a0a0b]/85 px-1.5 py-0.5 font-mono text-[10px] text-[#fafafa] tabular-nums">
          {card.time}
        </span>
      </div>
      <div className="flex gap-2.5 px-1 pb-1 pt-3">
        <span className="size-7 shrink-0 rounded-full bg-primary" aria-hidden />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="line-clamp-1 text-[13px] font-semibold text-card-foreground">{card.title}</span>
          <span className="font-mono text-[10px] text-muted-foreground tabular-nums">{card.meta}</span>
        </div>
      </div>
    </motion.div>
  )
}

export function LandingHero() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const px = useSpring(mx, { stiffness: 120, damping: 18 })
  const py = useSpring(my, { stiffness: 120, damping: 18 })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const stageScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 0.86])
  const stageY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 120])
  const copyOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - rect.left) / rect.width - 0.5)
    my.set((e.clientY - rect.top) / rect.height - 0.5)
  }

  let wordIndex = 0

  return (
    <section
      ref={ref}
      id="top"
      onPointerMove={onMove}
      onPointerLeave={() => {
        mx.set(0)
        my.set(0)
      }}
      aria-labelledby="hero-title"
      className="relative flex min-h-[calc(100svh-3.5rem)] flex-col overflow-hidden border-b border-border"
    >
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-10 px-4 pb-10 pt-8 sm:px-6 md:pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12 lg:pb-12 lg:pt-8">
        <motion.div style={{ opacity: copyOpacity }} className="flex flex-col gap-7">
          <motion.span
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground"
          >
            <span className="size-1.5 rounded-full bg-primary" aria-hidden />
            For AI films and AI music
          </motion.span>

          <h1 id="hero-title" className="text-[clamp(2.5rem,6.9vw,6.25rem)] font-semibold leading-[0.92] tracking-[-0.045em] text-foreground">
            {HEADLINE.map((line, li) => (
              <span key={li} className={cn('block', line.muted && 'text-muted-foreground')}>
                {line.words.map((word) => {
                  const i = wordIndex++
                  return (
                    <span key={`${li}-${word}`} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                      <motion.span
                        className="inline-block"
                        initial={{ y: '110%' }}
                        animate={{ y: 0 }}
                        transition={{ delay: 0.12 + i * 0.06, duration: 0.9, ease }}
                      >
                        {word === 'click.' ? (
                          <span className="relative">
                            click
                            <span className="text-primary">.</span>
                          </span>
                        ) : (
                          word
                        )}
                        {'\u00a0'}
                      </motion.span>
                    </span>
                  )
                })}
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.7, ease }}
            className="max-w-md text-pretty text-base leading-relaxed text-muted-foreground md:text-lg"
          >
            CueKit writes the titles, description, tags, and thumbnail text for your next upload, then shows you exactly how it lands in the feed.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.82, duration: 0.7, ease }}
            className="flex flex-wrap items-center gap-3"
          >
            <MotionLink
              href="/studio"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="group inline-flex h-12 items-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background"
            >
              Open the studio
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </MotionLink>
            <span className="font-mono text-[11px] text-muted-foreground">Free · No sign-up · 10 seconds</span>
          </motion.div>
        </motion.div>

        <motion.div style={{ scale: stageScale, y: stageY }} className="relative mx-auto aspect-[5/4] w-full max-w-xl" aria-hidden>
          <FeedCard card={CARDS[0]} index={0} px={px} py={py} className="left-0 top-[4%]" />
          <FeedCard card={CARDS[1]} index={1} px={px} py={py} className="bottom-[2%] right-0" />
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.2, type: 'spring', stiffness: 260, damping: 18 }}
            className="absolute left-[6%] bottom-[16%] z-10 flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-card-foreground shadow-lg"
          >
            <span className="size-1.5 rounded-full bg-success" />
            49 / 60 chars · Curiosity
          </motion.div>
        </motion.div>
      </div>

      <div className="marquee-host mask-fade-x flex overflow-hidden border-t border-border py-4" aria-label="Example titles written by CueKit">
        <ul className="marquee flex w-max shrink-0 items-center gap-10 pr-10">
          {[...MARQUEE, ...MARQUEE].map((t, i) => (
            <li key={i} aria-hidden={i >= MARQUEE.length} className="flex items-center gap-10 whitespace-nowrap text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {t}
              <span className="size-1 rounded-full bg-primary" aria-hidden />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
