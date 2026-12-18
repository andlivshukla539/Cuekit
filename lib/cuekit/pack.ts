import {
  ANGLES,
  THUMB_TEXT_MAX,
  type Angle,
  type PackInput,
  type PackPalette,
  type PackResult,
  type PackTitle,
  type Vibe,
} from './types'

const HEX = /^#[0-9a-fA-F]{6}$/
export const DEFAULT_PALETTE: PackPalette = ['#18181b', '#f59e0b']
const NO_TEXT_CLAUSE = 'No text, titles, or watermarks.'

/* Mood palettes used only by drafts and as a last-resort color fallback.
   They are colors, never artwork. */
const VIBE_PALETTES: Record<Vibe, PackPalette> = {
  'Cinematic / A24': ['#123c4a', '#f59e0b'],
  'High-CTR / Viral': ['#3b0764', '#f43f5e'],
  Minimal: ['#18181b', '#f59e0b'],
  'Lo-Fi / Ambient': ['#1e293b', '#a78bfa'],
}

export function normalizePalette(raw: unknown, fallback: PackPalette = DEFAULT_PALETTE): PackPalette {
  const valid = Array.isArray(raw)
    ? raw.filter((c): c is string => typeof c === 'string' && HEX.test(c.trim())).map((c) => c.trim().toUpperCase())
    : []
  return [valid[0] ?? fallback[0], valid[1] ?? fallback[1]]
}

export function normalizeVisualPrompt(raw: unknown, fallback: string): string {
  const clean = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, 760) : ''
  if (clean.length < 20) return fallback
  return /no text|without text|text[- ]free/i.test(clean) ? clean : `${clean} ${NO_TEXT_CLAUSE}`
}

const STOPWORDS = new Set(
  'a an the and or of to in on at for with about from by into over under after before is are was were be been her his their its our your my this that these those who whom which what when where why how every can one all just via fully made using'.split(
    ' ',
  ),
)

function titleCase(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function parseTopic(topic: string) {
  const cleaned = topic.trim().replace(/\s+/g, ' ')
  const quoted = cleaned.match(/["“]([^"”]{2,60})["”]/)
  const [head, ...rest] = cleaned.split(/\s[—–-]\s/)
  let name = quoted?.[1] ?? (rest.length ? head : cleaned.split(' ').slice(0, 5).join(' '))
  name = titleCase(name.replace(/[.,;:!?]+$/, ''))
  const logline = rest.length ? rest.join(' — ') : cleaned
  const keywords = Array.from(
    new Set(
      cleaned
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/[\s-]+/)
        .filter((word) => word.length > 3 && !STOPWORDS.has(word)),
    ),
  )
  return { name, logline, keywords }
}

export function toHashtag(raw: string) {
  const body = raw
    .replace(/^#+/, '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
  return body ? `#${body}` : ''
}

export function draftPack(input: PackInput): PackResult {
  const { name, logline, keywords } = parseTopic(input.topic)
  const isFilm = input.projectType === 'Short Film'
  const isShorts = input.format === 'YouTube Shorts'
  const kind = isFilm ? 'AI Short Film' : 'AI Music Video'
  const genre = titleCase(keywords.slice(0, 2).join(' ')) || (isFilm ? 'Sci-Fi' : 'Synthwave')
  const channel = input.channel || '@studio'

  const titles: PackTitle[] = [
    {
      text: isFilm
        ? `Nobody Was Supposed to Find What's Inside ${name}`
        : `I Let AI Write This Song. I Wasn't Ready.`,
      angle: 'Curiosity',
    },
    { text: `${name} | ${isFilm ? 'A' : 'An'} ${kind}`, angle: 'Cinematic' },
    { text: `${name} — ${genre} ${kind} ${isShorts ? '#Shorts' : '(4K)'}`, angle: 'SEO' },
    {
      text: isFilm ? `Some Stories Stay With You. This Is One.` : `The Song You Play at 2AM`,
      angle: 'Emotional',
    },
    { text: isShorts ? `Wait for the last frame.` : `${name}.`, angle: 'Short Hook' },
  ]

  const hookLine = `${logline.charAt(0).toUpperCase() + logline.slice(1).replace(/[.!?]+$/, '')}.`

  const chapters = isShorts
    ? ['0:00 The Hook', '0:12 The Turn', '0:41 Final Frame']
    : isFilm
      ? ['00:00 Cold Open', '00:48 The Inciting Moment', '02:05 Point of No Return', '03:10 Resolution']
      : ['00:00 Intro', '00:32 Verse One', '01:18 Chorus', '02:40 Bridge', '03:15 Outro']

  const description = `${hookLine}
${isFilm ? `A ${input.vibe.toLowerCase()} ${kind.toLowerCase()}` : `An original ${input.vibe.toLowerCase()} track`} from ${channel}.

${isFilm ? 'Synopsis' : 'About the track'}: ${logline} Every frame${isFilm ? '' : ' and every note'} was shaped with AI-assisted tools and finished by hand.

${isShorts ? 'BEATS' : 'CHAPTERS'}
${chapters.join('\n')}

STUDIO CREDITS
Direction — ${channel}
AI Visuals — ${channel} Visual Lab
Sound & Score — ${channel} Audio

Subscribe to ${channel} for new AI ${isFilm ? 'films' : 'music'} every month.`

  const base = isFilm
    ? ['AIShortFilm', 'ShortFilm', 'AIFilm', 'CinematicAI', 'SciFi', 'Filmmaking', 'AIArt']
    : ['AIMusic', 'NewMusic', 'MusicVideo', 'AIArtist', 'Synthwave', 'IndieMusic', 'AIArt']
  const hashtags = normalizeHashtags(
    [name, ...keywords.slice(0, 3), ...base, isShorts ? 'Shorts' : 'YouTubeCreators'],
    [],
  )

  const visualPrompt = normalizeVisualPrompt(
    `Cinematic 16:9 still frame for ${name}: ${logline} Atmospheric practical lighting, filmic color grade, shallow depth of field, shot on 35mm.`,
    `Cinematic 16:9 still frame for ${name}: ${logline}`,
  )

  return {
    titles,
    hookLine,
    description,
    hashtags,
    durationEstimate: isShorts ? '0:58' : isFilm ? '03:42' : '03:58',
    thumbnailTexts: deriveThumbnailTexts(titles, name),
    visualPrompt,
    palette: VIBE_PALETTES[input.vibe] ?? DEFAULT_PALETTE,
  }
}

function shortPhrase(text: string, words = 3) {
  return text
    .replace(/[|—–:(#].*$/, '')
    .replace(/[.!?]+$/, '')
    .trim()
    .split(/\s+/)
    .slice(0, words)
    .join(' ')
}

export function deriveThumbnailTexts(titles: PackTitle[], name?: string) {
  const hook = titles.find((t) => t.angle === 'Short Hook')?.text ?? ''
  const emotional = titles.find((t) => t.angle === 'Emotional')?.text ?? ''
  const candidates = [shortPhrase(hook, 4).toUpperCase(), name ? shortPhrase(name, 4) : '', shortPhrase(emotional, 3)]
  return normalizeThumbnailTexts(candidates, ['WATCH THIS', 'Final Frame', 'Lights Off'])
}

export function normalizeThumbnailTexts(texts: unknown, fallback: string[]) {
  const seen = new Set<string>()
  const out: string[] = []
  const list = Array.isArray(texts) ? texts : []
  for (const raw of [...list, ...fallback]) {
    if (typeof raw !== 'string') continue
    const clean = raw.replace(/["*#]/g, '').replace(/\s+/g, ' ').trim().slice(0, THUMB_TEXT_MAX)
    const key = clean.toLowerCase()
    if (!clean || seen.has(key)) continue
    seen.add(key)
    out.push(clean)
    if (out.length === 3) break
  }
  return out
}

export function normalizeHashtags(tags: string[], fallback: string[]) {
  const seen = new Set<string>()
  const out: string[] = []
  for (const tag of [...tags, ...fallback]) {
    const clean = toHashtag(tag)
    const key = clean.toLowerCase()
    if (!clean || clean.length > 32 || seen.has(key)) continue
    seen.add(key)
    out.push(clean)
    if (out.length === 10) break
  }
  return out
}

export function normalizePack(raw: Partial<PackResult> | null | undefined, input: PackInput): PackResult {
  const draft = draftPack(input)
  const titles: PackTitle[] = []
  const usedAngles = new Set<Angle>()
  for (const title of raw?.titles ?? []) {
    const text = typeof title?.text === 'string' ? title.text.trim().replace(/^["']|["']$/g, '') : ''
    const angle = ANGLES.includes(title?.angle as Angle) ? (title.angle as Angle) : null
    if (!text || !angle || usedAngles.has(angle)) continue
    usedAngles.add(angle)
    titles.push({ text: text.slice(0, 100), angle })
  }
  for (const fallback of draft.titles) {
    if (titles.length >= 5) break
    if (!usedAngles.has(fallback.angle)) {
      usedAngles.add(fallback.angle)
      titles.push(fallback)
    }
  }
  titles.sort((a, b) => ANGLES.indexOf(a.angle) - ANGLES.indexOf(b.angle))

  const hashtags = normalizeHashtags(raw?.hashtags ?? [], draft.hashtags)
  const description =
    typeof raw?.description === 'string' && raw.description.trim().length > 80
      ? raw.description.trim().slice(0, 5000)
      : draft.description
  const hookLine =
    typeof raw?.hookLine === 'string' && raw.hookLine.trim() ? raw.hookLine.trim() : draft.hookLine
  const durationEstimate =
    typeof raw?.durationEstimate === 'string' && /^\d{1,2}:\d{2}$/.test(raw.durationEstimate.trim())
      ? raw.durationEstimate.trim()
      : draft.durationEstimate

  const thumbnailTexts = normalizeThumbnailTexts(raw?.thumbnailTexts, draft.thumbnailTexts)
  const visualPrompt = normalizeVisualPrompt(raw?.visualPrompt, draft.visualPrompt)
  const palette = normalizePalette(raw?.palette, draft.palette)

  return {
    titles: titles.slice(0, 5),
    hookLine,
    description,
    hashtags,
    durationEstimate,
    thumbnailTexts,
    visualPrompt,
    palette,
  }
}

export function buildPackText(title: string, description: string, tags: string[]) {
  return [title, '', description.trim(), '', tags.join(' ')].join('\n').trim()
}
