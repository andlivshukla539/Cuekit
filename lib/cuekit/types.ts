export const PROJECT_TYPES = ['Short Film', 'Song'] as const
export const VIBES = ['Cinematic / A24', 'High-CTR / Viral', 'Minimal', 'Lo-Fi / Ambient'] as const
export const FORMATS = ['Full Video', 'YouTube Shorts'] as const
export const ANGLES = ['Curiosity', 'Cinematic', 'SEO', 'Emotional', 'Short Hook'] as const

export type ProjectType = (typeof PROJECT_TYPES)[number]
export type Vibe = (typeof VIBES)[number]
export type Format = (typeof FORMATS)[number]
export type Angle = (typeof ANGLES)[number]

export const DEFAULT_CHANNEL = '@MoonlightAIStudios'
export const TOPIC_MAX = 500
export const TITLE_SOFT_LIMIT = 60
export const DESCRIPTION_MAX = 5000

export interface PackInput {
  topic: string
  projectType: ProjectType
  vibe: Vibe
  format: Format
  channel: string
}

export interface PackTitle {
  text: string
  angle: Angle
}

/** Two 6-digit hex colors: [primary base tone, accent highlight]. */
export type PackPalette = [string, string]

export interface PackResult {
  titles: PackTitle[]
  hookLine: string
  description: string
  hashtags: string[]
  durationEstimate: string
  thumbnailTexts: string[]
  /** Cinematic 16:9 still-frame description with no text, titles, or watermarks. */
  visualPrompt: string
  /** Mood-matched colors used for the fallback concept card. */
  palette: PackPalette
}

export const THUMB_TEXT_MAX = 32

export type PackSource = 'gemini' | 'gateway' | 'draft' | 'sample'

export type ThumbStyle = 'block' | 'outline' | 'stamp'
export type ThumbPosition = 'left' | 'center' | 'bottom'

export interface ThumbSettings {
  text: string
  style: ThumbStyle
  position: ThumbPosition
}

export interface WorkingState {
  titles: PackTitle[]
  selected: number
  description: string
  activeTags: string[]
  thumb: ThumbSettings
}

export interface HistoryEntry {
  id: string
  createdAt: number
  input: PackInput
  result: PackResult
  source: PackSource
  working?: WorkingState
}
