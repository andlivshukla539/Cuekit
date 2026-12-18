import { GoogleGenAI, Modality } from '@google/genai'
import { z } from 'zod'
import { clientKey, createRateLimiter, tooManyRequests } from '@/lib/cuekit/rate-limit'

export const maxDuration = 60

const IMAGE_MODEL = 'gemini-2.5-flash-image'

const checkRateLimit = createRateLimiter({ max: 8, windowMs: 60_000 })

const inputSchema = z.object({
  visualPrompt: z.string().trim().min(10, 'Describe the frame in a few more words.').max(800),
})

/** Append hard no-text guardrails so the still stays clean for thumbnail overlays. */
function buildImagePrompt(visualPrompt: string) {
  return [
    visualPrompt,
    'Cinematic 16:9 widescreen film still, photoreal lighting, shallow depth of field, high detail. Absolutely no text, no titles, no letters, no captions, no logos, no watermarks.',
  ].join('\n\n')
}

function toDataUrl(base64: string, mimeType?: string) {
  const mime = mimeType?.startsWith('image/') ? mimeType : 'image/png'
  return `data:${mime};base64,${base64}`
}

async function generateImage(ai: GoogleGenAI, prompt: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: IMAGE_MODEL,
    contents: prompt,
    config: {
      responseModalities: [Modality.IMAGE],
      imageConfig: { aspectRatio: '16:9' },
    },
  })
  const parts = response.candidates?.[0]?.content?.parts ?? []
  for (const part of parts) {
    const data = part.inlineData?.data
    if (data) return toDataUrl(data, part.inlineData?.mimeType)
  }
  throw new Error('Image model returned no image part')
}

export async function POST(request: Request) {
  const limit = checkRateLimit(clientKey(request))
  if (!limit.allowed) {
    return tooManyRequests(limit.retryAfter, 'Too many frame requests. Wait a minute and try again.')
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const parsed = inputSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid request.' },
      { status: 400 },
    )
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    console.error('[cuekit] GEMINI_API_KEY is not set; skipping concept frame generation')
    return Response.json({ error: 'Frame generation is not configured.' }, { status: 503 })
  }

  const ai = new GoogleGenAI({ apiKey })
  const prompt = buildImagePrompt(parsed.data.visualPrompt)

  try {
    const image = await generateImage(ai, prompt)
    return Response.json({ image, source: 'gemini' })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (/RESOURCE_EXHAUSTED|429|quota/i.test(message)) {
      console.error('[cuekit] image generation rate-limited:', message.slice(0, 200))
      return Response.json(
        { error: 'Frame generation is rate-limited right now. Showing the palette card instead.' },
        { status: 429, headers: { 'Retry-After': '60' } },
      )
    }
    console.error('[cuekit] image generation failed:', message.slice(0, 200))
    return Response.json(
      { error: 'Frame generation failed. Showing the palette card instead.' },
      { status: 502 },
    )
  }
}
