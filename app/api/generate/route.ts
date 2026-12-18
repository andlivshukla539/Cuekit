import { GoogleGenAI, Type } from '@google/genai'
import { generateText, Output } from 'ai'
import { z } from 'zod'
import { draftPack, normalizePack } from '@/lib/cuekit/pack'
import { clientKey, createRateLimiter, tooManyRequests } from '@/lib/cuekit/rate-limit'
import {
  ANGLES,
  DEFAULT_CHANNEL,
  FORMATS,
  PROJECT_TYPES,
  TOPIC_MAX,
  VIBES,
  type PackInput,
  type PackResult,
  type PackSource,
} from '@/lib/cuekit/types'

export const maxDuration = 60

const MODEL = 'gemini-3.5-flash-lite'

const checkRateLimit = createRateLimiter({ max: 15, windowMs: 60_000 })

type FailureReason = 'missing_api_key' | 'quota_or_network_error'

const inputSchema = z.object({
  topic: z.string().trim().min(8, 'Describe your concept in a few more words.').max(TOPIC_MAX),
  projectType: z.enum(PROJECT_TYPES),
  vibe: z.enum(VIBES),
  format: z.enum(FORMATS),
  channel: z
    .string()
    .trim()
    .max(40)
    .regex(/^@?[A-Za-z0-9._-]*$/, 'Channel handles can only use letters, numbers, . _ -')
    .optional(),
})

const outputSchema = z.object({
  titles: z.array(z.object({ text: z.string(), angle: z.enum(ANGLES) })),
  hookLine: z.string(),
  description: z.string(),
  hashtags: z.array(z.string()),
  durationEstimate: z.string(),
  thumbnailTexts: z.array(z.string()),
  visualPrompt: z.string(),
  palette: z.array(z.string()),
})

const geminiSchema = {
  type: Type.OBJECT,
  properties: {
    titles: {
      type: Type.ARRAY,
      minItems: '5',
      maxItems: '5',
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          angle: { type: Type.STRING, enum: [...ANGLES] },
        },
        required: ['text', 'angle'],
        propertyOrdering: ['text', 'angle'],
      },
    },
    hookLine: { type: Type.STRING },
    description: { type: Type.STRING },
    hashtags: { type: Type.ARRAY, minItems: '8', maxItems: '10', items: { type: Type.STRING } },
    durationEstimate: { type: Type.STRING },
    thumbnailTexts: { type: Type.ARRAY, minItems: '3', maxItems: '3', items: { type: Type.STRING } },
    visualPrompt: { type: Type.STRING },
    palette: { type: Type.ARRAY, minItems: '2', maxItems: '2', items: { type: Type.STRING } },
  },
  required: [
    'titles',
    'hookLine',
    'description',
    'hashtags',
    'durationEstimate',
    'thumbnailTexts',
    'visualPrompt',
    'palette',
  ],
  propertyOrdering: [
    'titles',
    'hookLine',
    'description',
    'hashtags',
    'durationEstimate',
    'thumbnailTexts',
    'visualPrompt',
    'palette',
  ],
}

const SYSTEM = `You are CueKit, the YouTube packaging strategist for an AI film and music studio.
You write packaging that earns clicks honestly: specific, evocative, never clickbait-lies, never ALL CAPS spam, at most one emoji (prefer none).
Rules:
- Return exactly 5 titles, one per angle: Curiosity, Cinematic, SEO, Emotional, Short Hook. Aim for 40-60 characters (Short Hook under 35). Only the SEO title may exceed 60.
- hookLine: one sentence, under 150 characters — this is what shows above the fold.
- description: plain text (no markdown symbols like ** or #headers). Structure:
  1) The hook line, then one more short line (2-line above-the-fold hook).
  2) A blank line, then a 2-4 sentence atmospheric synopsis / blurb.
  3) A blank line, then "CHAPTERS" followed by 3-5 timestamps (first is 00:00, or 0:00 for Shorts) that fit inside durationEstimate.
  4) A blank line, then "STUDIO CREDITS" with lines "Direction — {channel}", "AI Visuals — {channel} Visual Lab", "Sound & Score — {channel} Audio".
  5) One closing call-to-action line mentioning the channel handle.
- hashtags: 8-10 CamelCase hashtags starting with #, no spaces, mix of broad and niche. Include #Shorts for Shorts format.
- durationEstimate: "MM:SS" for full videos (02:30-06:00), "0:SS" under 60 seconds for Shorts.
- thumbnailTexts: exactly 3 thumbnail overlay phrases, 2-4 words each, max 24 characters, that complement (never repeat) the titles. One punchy ALL CAPS, one evocative Title Case, one intriguing question or fragment. No hashtags, no quotes, no emoji.
- visualPrompt: one vivid, cinematic description (35-60 words) of a single 16:9 still frame that visualizes THIS specific concept: subject, setting, lighting, camera lens, and mood. Depict what the user described, never a generic stock scene for the category. End with "No text, titles, or watermarks."
- palette: exactly two 6-digit hex colors that match the mood of this concept, formatted [primary, accent]. Primary is the dominant shadow/base tone, accent is the highlight color. Example: ["#123c4a", "#f59e0b"]. No color names, only hex.`

function buildPrompt(input: PackInput) {
  return `Package this release for YouTube.
Concept: ${input.topic}
Project type: ${input.projectType}
Vibe / tone: ${input.vibe}
Format: ${input.format}
Channel handle: ${input.channel}`
}

async function viaGemini(input: PackInput): Promise<unknown> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: buildPrompt(input),
    config: {
      systemInstruction: SYSTEM,
      responseMimeType: 'application/json',
      responseSchema: geminiSchema,
      temperature: 0.9,
    },
  })
  const text = response.text
  if (!text) throw new Error('Empty response from Gemini')
  return JSON.parse(text)
}

async function viaGateway(input: PackInput): Promise<unknown> {
  const { output } = await generateText({
    model: `google/${MODEL}`,
    system: SYSTEM,
    prompt: buildPrompt(input),
    output: Output.object({ schema: outputSchema }),
    temperature: 0.9,
  })
  return output
}

export async function POST(request: Request) {
  const limit = checkRateLimit(clientKey(request))
  if (!limit.allowed) {
    return tooManyRequests(limit.retryAfter, 'Too many requests. Wait a minute and try again.')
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

  const handle = parsed.data.channel?.replace(/^@*/, '') || DEFAULT_CHANNEL.slice(1)
  const input: PackInput = { ...parsed.data, channel: `@${handle}` }

  let reason: FailureReason = 'missing_api_key'
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY)

  if (hasGeminiKey) {
    try {
      const raw = (await viaGemini(input)) as Partial<PackResult>
      return Response.json({ result: normalizePack(raw, input), source: 'gemini' })
    } catch (error) {
      reason = 'quota_or_network_error'
      console.error('[cuekit] gemini generation failed:', (error as Error).message)
    }
  } else {
    console.error('[cuekit] GEMINI_API_KEY is not set; skipping direct Gemini call')
  }

  try {
    const raw = (await viaGateway(input)) as Partial<PackResult>
    return Response.json({ result: normalizePack(raw, input), source: 'gateway' })
  } catch (error) {
    if (hasGeminiKey) reason = 'quota_or_network_error'
    console.error('[cuekit] gateway generation failed:', (error as Error).message)
  }

  console.error(`[cuekit] serving offline draft (reason: ${reason})`)
  return Response.json({ result: draftPack(input), source: 'draft' satisfies PackSource, reason })
}
