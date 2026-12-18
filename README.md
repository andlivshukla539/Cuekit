# CueKit — YouTube Packaging Studio for AI Films & Music

CueKit turns a short film or song idea into a publish-ready YouTube pack: five title angles, a description with chapters and credits, curated hashtags, and thumbnail overlay text. It also shows you how the result lands in the YouTube feed before you upload.

Built for AI filmmakers and musicians who want packaging that earns clicks honestly.

## Features

- **5 title angles** — Curiosity, Cinematic, SEO, Emotional, and Short Hook. Every title shows its character count against the 60-character mobile limit. Click the pencil on any title to edit it inline: the count badge updates as you type (green up to 60, amber over 60), `Enter` or clicking outside saves, and `Escape` cancels. Edits update the preview, Ship Check, copy pack, and history at once.
- **Live YouTube preview** — Desktop, Mobile, and YouTube Shorts layouts. The preview updates as you pick a title, edit text, or change thumbnail settings.
- **Thumbnail studio** — Upload or drop your own artwork, let CueKit render an AI concept frame, try AI-suggested overlay text, switch between Bold, Outline, and Stamp treatments, and place text left, center, or bottom. **Regenerate Frame** asks for a fresh AI still. Export a **1280×720** PNG or a **1080×1920 (9:16)** PNG for Shorts.
- **Concept frames and palette cards** — Every generated pack includes a `visualPrompt` (a 16:9 still description with no text) and a 2-color `palette`. For a custom prompt with no upload and no preset art, CueKit calls `/api/thumbnail` in the background and shows a shimmer until the still arrives. Editing the title, description, or hashtags keeps the current still; only a new prompt or **Regenerate Frame** replaces it. The preview uses a strict order: uploaded image → AI-generated still → built-in preset art → a palette concept card (gradient, film grain, category badge, active title) when there is no image.
- **Preset-scoped artwork** — `/art/film.png` belongs only to the Cyberpunk Noir Short Film preset (and the first sample pack) and `/art/song.png` belongs only to the Dark Synthwave Single preset. Custom prompts never fall back to category artwork, and editing any input drops the preset link.
- **Ship Check** — Five pass/fail checks before you publish: title length, hashtag count, chapters starting at 0:00, studio credits, and description length.
- **One-click copy** — Copy the full pack, a single title, the description, or the selected hashtags.
- **History** — Your last 10 packs stay on your device (localStorage), including edits to titles, tags, description, and thumbnail text.
- **Offline draft fallback** — If the AI service is unreachable or no API key is set, CueKit builds a clean draft from your concept instead of failing.
- **Dark and Light mode** — Dark by default, with a theme toggle that remembers your choice.
- **Quick starts** — Four one-click presets for a cyberpunk short film, synthwave single, sci-fi teaser, or AI music video breakdown.
- **Share cards** — Open Graph and Twitter card metadata with a generated 1200×630 preview image (obsidian and amber, brand mark, headline, and feature chips), so shared links render a sharp card.

## Screenshots

![Live preview with preset artwork](./screenshots/preview.png)

![Palette fallback card when no image is available](./screenshots/fallback.png)

The studio also shows a shimmer overlay and a "Rendering frame…" badge in the Thumbnail panel while an AI concept frame is being generated.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) with React 19 and TypeScript
- Tailwind CSS v4 with custom design tokens
- Framer Motion for motion and transitions
- Base UI and shadcn-style primitives
- Google Gemini 3.5 Flash Lite (text) via `@google/genai` with the Vercel AI SDK and Zod for validation
- Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`) for concept frame stills (with Gemini image fallback)

## Local setup

Requirements: Node.js 20+ and pnpm.

```bash
pnpm install
```

Create `.env.local` in the project root:

```
GEMINI_API_KEY=your_key_here
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_workers_ai_token
```

Then start the dev server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) for the landing page or [http://localhost:3000/studio](http://localhost:3000/studio) for the studio.

Without a `GEMINI_API_KEY`, the studio still works: it falls back to an offline draft pack.

For correct absolute link-preview URLs in production, set `NEXT_PUBLIC_SITE_URL` (for example `https://cuekit.example.com`). On Vercel, the app falls back to `VERCEL_PROJECT_PRODUCTION_URL` or `VERCEL_URL`; locally it uses `http://localhost:3000`.

### Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build, with TypeScript checks |
| `pnpm start` | Start the production server |
| `pnpm typecheck` | Run `tsc --noEmit` |

## API

`POST /api/generate` accepts `{ topic, projectType, vibe, format, channel? }` and returns a validated pack: five titles, a hook line, a description, hashtags, a duration estimate, thumbnail text suggestions, `visualPrompt` (a cinematic 16:9 still description that asks for no text, titles, or watermarks), and `palette` (`[primaryHex, accentHex]`).

Guardrails:

- Zod validation on every input field, with clear `400` error messages.
- A per-IP sliding-window rate limit (15 requests per minute) that returns `429` with a `Retry-After` header. The limiter is held in memory per server instance, so it is a best-effort guard rather than a global quota.
- If Gemini fails or is unavailable, the route returns an offline draft with `source: "draft"` and a mood-matched palette.

`POST /api/thumbnail` accepts `{ visualPrompt }` (10–800 characters) and returns `{ image, source }`, where `image` is a `data:image/...;base64,...` URL of a concept still made with Cloudflare Workers AI (`flux-1-schnell`) or Gemini Image. The route adds a no-text guardrail to the prompt.

| Status | When | Body |
| --- | --- | --- |
| `200` | Still generated | `{ "image": "data:image/…", "source": "cloudflare" }` (or `"gemini"`) |
| `400` | Broken JSON or prompt too short | `{ "error": "…" }` |
| `429` | Local limit (8 requests per minute) or Gemini image quota reached | `{ "error": "…" }`, with `Retry-After` |
| `502` | Gemini image model failed | `{ "error": "…" }` |
| `503` | No image provider configured (no Cloudflare credentials and no Gemini key) | `{ "error": "…" }` |

When `/api/thumbnail` fails or is rate-limited, the studio shows a short notice in the Thumbnail panel and keeps the palette concept card in the preview. Both routes share the same in-memory rate-limiter helper in `lib/cuekit/rate-limit.ts`.

## Project structure

```
app/
  page.tsx              Landing page
  studio/page.tsx       Studio workspace
  api/generate/route.ts  Pack generation API
  api/thumbnail/route.ts Concept frame (still image) API
  layout.tsx            Fonts, theme provider, metadata, Open Graph and Twitter tags
  opengraph-image.tsx   Generated 1200×630 share card
components/cuekit/      Studio UI (control panel, titles, preview, thumbnail, copy panels, ship check, history)
lib/cuekit/             Types, presets, sample data, pack helpers, draft builder, visual resolver, rate limiter
```

## Verified

Type check and production build pass. The studio flow was tested in a browser with a real Gemini key: generate, inline title editing (live count badge, `Enter`/blur save, `Escape` cancel, click inside the card), toggle hashtags, live preview, copy, history, theme toggle, and the API guardrails. The share card was fetched and viewed at 1200×630, and the `og:` and `twitter:` tags were checked on `/` and `/studio`. The thumbnail pipeline was tested for `/api/generate` (`visualPrompt` and `palette`), `/api/thumbnail` validation and rate limits, preset-scoped static art, background still requests with shimmer, the palette fallback card, and the **Regenerate Frame** action. A real concept frame was generated successfully via Cloudflare Workers AI (`source: "cloudflare"`, JPEG), and the Gemini image fallback path was exercised (it returns `429` on the test key's zero free-tier quota and falls back to the palette card). Full logs, metadata checks, and layout measurements are in [TEST_RESULTS.md](./TEST_RESULTS.md).
