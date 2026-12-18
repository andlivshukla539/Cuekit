import { GoogleGenAI, Modality } from '@google/genai'
import { z } from 'zod'
import { clientKey, createRateLimiter, tooManyRequests } from '@/lib/cuekit/rate-limit'

export const maxDuration = 60

const CF_IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell'
const GEMINI_IMAGE_MODEL = 'gemini-2.5-flash-image'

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

function sniffImageMime(base64: string, fallback = 'image/png') {
  if (base64.startsWith('/9j/')) return 'image/jpeg'
  if (base64.startsWith('iVBOR')) return 'image/png'
  if (base64.startsWith('UklGR')) return 'image/webp'
  return fallback
}

function toDataUrl(base64: string, mimeType?: string) {
  const mime = mimeType?.startsWith('image/') ? mimeType : sniffImageMime(base64)
  return `data:${mime};base64,${base64}`
}

async function viaCloudflare(accountId: string, apiToken: string, prompt: string): Promise<string> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${CF_IMAGE_MODEL}`
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt, steps: 4 }),
    signal: AbortSignal.timeout(45_000),
  })

  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('image/')) {
    if (!response.ok) throw new Error(`Cloudflare HTTP ${response.status}`)
    const base64 = Buffer.from(await response.arrayBuffer()).toString('base64')
    if (!base64) throw new Error('Cloudflare returned empty image bytes')
    return toDataUrl(base64, contentType.split(';')[0])
  }

  const payload = (await response.json().catch(() => ({}))) as {
    success?: boolean
    result?: { image?: string }
    errors?: { message?: string; code?: number }[]
  }

  if (!response.ok || payload.success === false || !payload.result?.image) {
    const detail = payload.errors?.[0]?.message || `Cloudflare HTTP ${response.status}`
    const err = new Error(detail) as Error & { status?: number }
    err.status = response.status
    throw err
  }

  return toDataUrl(payload.result.image)
}

async function viaGeminiImage(apiKey: string, prompt: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey })
  const response = await ai.models.generateContent({
    model: GEMINI_IMAGE_MODEL,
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

  const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim()
  const cfApiToken = process.env.CLOUDFLARE_API_TOKEN?.trim()
  const geminiKey = (process.env.GEMINI_IMAGE_API_KEY || process.env.GEMINI_API_KEY)?.trim()

  if ((!cfAccountId || !cfApiToken) && !geminiKey) {
    console.error('[cuekit] neither Cloudflare AI nor Gemini key is set; skipping concept frame generation')
    return Response.json({ error: 'Frame generation is not configured.' }, { status: 503 })
  }

  const prompt = buildImagePrompt(parsed.data.visualPrompt)
  let lastError: unknown = null

  if (cfAccountId && cfApiToken) {
    try {
      const image = await viaCloudflare(cfAccountId, cfApiToken, prompt)
      return Response.json({ image, source: 'cloudflare' })
    } catch (error) {
      lastError = error
      console.error('[cuekit] cloudflare image generation failed:', (error as Error).message)
    }
  }

  if (geminiKey) {
    try {
      const image = await viaGeminiImage(geminiKey, prompt)
      return Response.json({ image, source: 'gemini' })
    } catch (error) {
      lastError = error
      console.error('[cuekit] gemini image generation failed:', (error as Error).message)
    }
  }

  const message = lastError instanceof Error ? lastError.message : String(lastError)
  const status = (lastError as { status?: number } | null)?.status
  if (status === 429 || /RESOURCE_EXHAUSTED|429|quota/i.test(message)) {
    return Response.json(
      { error: 'Frame generation is rate-limited right now. Showing the palette card instead.' },
      { status: 429, headers: { 'Retry-After': '60' } },
    )
  }

  return Response.json(
    { error: 'Frame generation failed. Showing the palette card instead.' },
    { status: 502 },
  )
}
