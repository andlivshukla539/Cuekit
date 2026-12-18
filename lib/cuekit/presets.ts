import { DEFAULT_CHANNEL, type PackInput, type PackResult } from './types'

export interface StudioPreset {
  id: string
  label: string
  meta: string
  input: Omit<PackInput, 'channel'>
  /** Static demo artwork. Bound to this preset only; never used as a category fallback. */
  staticArtUrl?: string
}

/** Static demo still for the built-in sample pack shown before any generation. */
export const SAMPLE_ART_URL = '/art/film.png'

export const PRESETS: StudioPreset[] = [
  {
    id: 'noir',
    label: 'Cyberpunk Noir Short Film',
    meta: 'Short Film · Cinematic',
    staticArtUrl: '/art/film.png',
    input: {
      topic:
        'Cyberpunk noir short film — a disgraced detective hunts a synthetic witness through a flooded Mumbai megacity where every memory can be bought.',
      projectType: 'Short Film',
      vibe: 'Cinematic / A24',
      format: 'Full Video',
    },
  },
  {
    id: 'synthwave',
    label: 'Dark Synthwave Single',
    meta: 'Song · High-CTR',
    staticArtUrl: '/art/song.png',
    input: {
      topic:
        'Dark synthwave single "Afterglow Protocol" — a pulsing midnight drive anthem about outrunning a past version of yourself, fully AI-produced.',
      projectType: 'Song',
      vibe: 'High-CTR / Viral',
      format: 'Full Video',
    },
  },
  {
    id: 'teaser',
    label: 'Sci-Fi Teaser Trailer',
    meta: 'Short Film · Minimal',
    input: {
      topic:
        'Sci-fi teaser trailer for "Hollow Orbit" — the last caretaker of an abandoned space station hears a knock from outside the airlock.',
      projectType: 'Short Film',
      vibe: 'Minimal',
      format: 'YouTube Shorts',
    },
  },
  {
    id: 'breakdown',
    label: 'AI Music Video Breakdown',
    meta: 'Song · Lo-Fi / Ambient',
    input: {
      topic:
        'Behind-the-scenes breakdown of a lo-fi ambient AI music video "Paper Moons" — how we built dreamy rooftop visuals and a tape-warped score with AI tools.',
      projectType: 'Song',
      vibe: 'Lo-Fi / Ambient',
      format: 'Full Video',
    },
  },
]

export const SAMPLE_INPUT: PackInput = {
  topic:
    'Last Train to Neo-Varanasi — A cyberpunk rain-soaked AI short film about a memory archivist',
  projectType: 'Short Film',
  vibe: 'Cinematic / A24',
  format: 'Full Video',
  channel: DEFAULT_CHANNEL,
}

export const SAMPLE_RESULT: PackResult = {
  titles: [
    { text: 'She Archives Memories. Tonight, One Archived Her.', angle: 'Curiosity' },
    { text: 'Last Train to Neo-Varanasi | A Cyberpunk AI Short Film', angle: 'Cinematic' },
    {
      text: 'Last Train to Neo-Varanasi — Cyberpunk AI Short Film (4K Sci-Fi Noir)',
      angle: 'SEO',
    },
    { text: 'The Last Memory Before the City Forgets Her', angle: 'Emotional' },
    { text: 'Never Miss the Last Train.', angle: 'Short Hook' },
  ],
  hookLine:
    'In a city that sells forgetting, one archivist keeps every memory — until the last train arrives with hers.',
  description: `In a city that sells forgetting, one archivist keeps every memory — until the last train arrives with hers.
A rain-soaked cyberpunk AI short film set on the ghats of Neo-Varanasi.

Neo-Varanasi, 2089. The river still burns with lantern light, but memories are traded like currency in the monsoon markets. Mira, a quiet memory archivist, spends her nights cataloguing what the city wants erased. When a stranger leaves a recording on the final northbound train, she discovers a memory that should not exist — her own.

CHAPTERS
00:00 Cold Open — The Monsoon Ghats
00:45 The Archive Beneath the River
02:10 A Recording That Shouldn't Exist
03:05 Last Train North

STUDIO CREDITS
Direction — @MoonlightAIStudios
AI Visuals — @MoonlightAIStudios Visual Lab
Sound & Score — @MoonlightAIStudios Audio

Made with AI-assisted visuals and an original score. Watch with headphones, lights off.
Subscribe to @MoonlightAIStudios for a new AI short film every month.`,
  hashtags: [
    '#AIShortFilm',
    '#Cyberpunk',
    '#SciFiShortFilm',
    '#AIFilm',
    '#NeoVaranasi',
    '#CinematicAI',
    '#SciFiNoir',
    '#ShortFilm',
    '#AIArt',
    '#RainAesthetic',
  ],
  durationEstimate: '03:42',
  thumbnailTexts: ['SHE REMEMBERS', 'Last Train North', 'Memory Not Found'],
  visualPrompt:
    'Rain-soaked cyberpunk train platform on the ghats of Neo-Varanasi at night, a lone memory archivist in a dark coat holding a glowing reel, lantern reflections on wet stone, warm amber light against deep teal shadows, anamorphic 35mm lens, shallow depth of field. No text, titles, or watermarks.',
  palette: ['#123c4a', '#f59e0b'],
}
