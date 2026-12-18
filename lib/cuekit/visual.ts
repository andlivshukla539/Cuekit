/** Where the active thumbnail / preview visual comes from. */
export type VisualSource = 'upload' | 'generated' | 'preset' | 'fallback'

export interface VisualCandidates {
  /** User-uploaded still frame (data URL). Highest priority. */
  uploaded: string | null
  /** AI-generated still for the active prompt (data URL). */
  generated: string | null
  /** Static art bound to an unmodified built-in demo preset, or the sample pack. */
  preset: string | null
}

export interface ResolvedVisual {
  url: string | null
  source: VisualSource
}

/**
 * Strict 4-tier resolution order:
 * 1. uploaded image  2. generated image  3. demo preset art  4. null (palette card)
 */
export function resolveVisual({ uploaded, generated, preset }: VisualCandidates): ResolvedVisual {
  if (uploaded) return { url: uploaded, source: 'upload' }
  if (generated) return { url: generated, source: 'generated' }
  if (preset) return { url: preset, source: 'preset' }
  return { url: null, source: 'fallback' }
}
