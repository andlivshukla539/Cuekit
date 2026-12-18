# CueKit Test Results

Date: 2026-12-17 (updated after the thumbnail pipeline refactor: concept frames, palette fallback card, and preset-scoped artwork)
Environment: Windows, Node.js + pnpm 12.3.4, Next.js 16.4.6, production build served locally on `http://127.0.0.1:4400`.
Package name: `cuekit-studio`.

## 1. Static checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `pnpm exec tsc --noEmit` | Pass, 0 errors |
| Production build | `pnpm build` | Pass, 0 errors |

Build routes: `/`, `/studio`, `/api/generate` (dynamic), `/api/thumbnail` (dynamic), `/icon.svg`, `/icon.png`, `/apple-icon.png`, `/opengraph-image`, `/_not-found`.

## 2. HTTP checks

| Request | Result |
| --- | --- |
| `GET /` | `200` text/html |
| `GET /studio` | `200` text/html |
| `GET /favicon.ico` | `200` image/x-icon |
| `GET /icon.svg` | `200` image/svg+xml |
| `GET /icon.png` | `200` image/png |
| `GET /apple-icon.png` | `200` image/png |
| `GET /opengraph-image` | `200` image/png, 1200×630, about 86 KB |
| `GET /art/film.png` | `200` image/png |
| `GET /nope` | `404` |

Icon links in the HTML use Next.js hashed URLs (`/icon.svg?icon.…`, `/icon.png?icon.…`, `/apple-icon.png?apple-icon.…`, `/favicon.ico?favicon.…`), so browsers pick up icon changes.

## 3. API checks (`POST /api/generate`)

| Case | Response |
| --- | --- |
| Broken JSON body | `400` `{"error":"Invalid JSON body."}` |
| Topic shorter than 8 characters | `400` `{"error":"Describe your concept in a few more words."}` |
| Invalid project type | `400` `{"error":"Invalid option: expected one of \"Short Film\"|\"Song\""}` |
| Valid request with real key | `200` with a full pack (`source: "gemini"`) |
| 15 requests in one minute from one IP | First 15 processed, 16th returns `429` with `retry-after: 60` and `{"error":"Too many requests. Wait a minute and try again."}` |

### 3.1 Generation fields for concept frames

A live `POST /api/generate` call returned `visualPrompt` and `palette` in `result`:

- `visualPrompt`: "A weather-beaten lighthouse keeper sitting at a cluttered wooden desk inside a dimly lit stone tower. … Captured on 35mm anamorphic lens with deep shadows and cinematic contrast. No text, titles, or watermarks."
- `palette`: `["#0D1B2A","#E0A96D"]`

Normalization in `lib/cuekit/pack.ts` appends "No text, titles, or watermarks." when it is missing and replaces invalid hex colors with the vibe palette. Old history entries restore with an empty `visualPrompt` and a valid palette.

### 3.2 `POST /api/thumbnail`

| Case | Response |
| --- | --- |
| Broken JSON body | `400` `{"error":"Invalid JSON body."}` |
| Prompt shorter than 10 characters | `400` `{"error":"Describe the frame in a few more words."}` |
| 9 requests in one minute from one IP | `400` × 8 then `429` with `retry-after: 60` and `{"error":"Too many frame requests. Wait a minute and try again."}` |
| Valid 16:9 prompt with the test key | `429` `{"error":"Frame generation is rate-limited right now. Showing the palette card instead."}` (about 140 ms). Server log showed Gemini returned `RESOURCE_EXHAUSTED` with quota `limit: 0` on the free tier for every image model (`gemini-2.5-flash-image`, `gemini-3.1-flash-image`, `gemini-3.1-flash-lite-image`, `gemini-3-pro-image`). |

The route calls `gemini-2.5-flash-image` with `responseModalities: [Modality.IMAGE]` and `imageConfig.aspectRatio: "16:9"` and reads the first `inlineData` part as a data URL. An earlier Imagen fallback (`generateImages`) was removed because the Gemini API key answers it with "only supported by the Gemini Enterprise Agent Platform".

## 4. Browser flow (`/studio`, 1280×720, production build)

- Loaded with sample data: 5 titles, preview, hashtags, thumbnail canvas, description, Ship Check `5/5`.
- Clicked **Generate pack**: status pill changed `READY · GEMINI 2.5` → `GENERATING…` → `READY · GEMINI 2.5`, `POST /api/generate` returned `200`, and a fresh pack appeared.
- Clicked the 2nd title: the preview heading updated to that title.
- Switched the preview to **Mobile**: the phone frame rendered with the selected title and Subscribe button.
- Edited title 2 inline to "Hollow Orbit: Someone Knocked Back": count changed to `34/60`, the preview updated, and the edit was saved to the active history entry.
- Toggled `#HollowOrbit` on: selection went from 5 to 6, and Ship Check dropped to `4/5` with "3–5 hashtags selected — needs attention".
- Opened **History**: 2 entries listed, with the edited title in the newest entry.
- Clicked **Copy Tags**: clipboard contained `#Shorts #SciFiShort #SpaceHorror #MinimalSciFi #CinematicAI #HollowOrbit`.
- Theme toggle: switched to light, and the choice persisted after reload (`localStorage`).

Console: no app errors. Only a harmless local `404` for `/_vercel/insights/script.js` (Vercel Analytics is enabled only for production deploys), and two `404` entries were logged before the analytics script, with no other failed app requests.

### 4.1 Inline title editing checks

Tested on a fresh Gemini pack (history cleared first, then **Generate pack** created one active history entry).

| Check | Result |
| --- | --- |
| Pencil button on title 2 | Opens an input on that exact title, auto-focused, with the current text |
| Typing past 60 characters | Badge turned amber with a warning icon: `66/60 characters, will truncate on mobile` |
| Live Ship Check while typing | Dropped to `4/5`, "Title fits mobile feed — needs attention" |
| Live history sync while typing | Active history entry `working.titles[1].text` matched the typed text on every change |
| `Enter` to save | Editor closed, title 1 became "Short clean title", badge `17/60` green, Ship Check `5/5`, history updated, title stayed selected |
| Click outside (blur) to save | Editor closed and kept the typed 66-character title; Ship Check stayed `4/5`; history matched |
| `Escape` to cancel | Editor closed, title and history went back to the saved 66-character text, Ship Check went back to `4/5` |
| Click inside the editing card | Clicks on the card's hint text or count badge are ignored for blur (focus stays in the input); the editor stays open |
| Click on **Done** | Saves and closes |
| Preview and copy pack | In the earlier visible-tab run, the preview heading and **Copy Full YouTube Pack** clipboard text both contained the edited title |

Note: the test browser tab was hidden during the last round, so blur, click-inside, `Enter`, and `Escape` were checked by sending real focus-out and key events to the page. The clipboard and preview heading could not be re-read in that state; both were verified in the earlier visible-tab run.

### 4.2 Thumbnail pipeline and visual order (production build, browser)

| Check | Result |
| --- | --- |
| Initial sample pack | Preview shows `/art/film.png`; no fallback card |
| Click **Dark Synthwave Single** preset | Only `POST /api/generate` was sent; no `/api/thumbnail` call; preview shows `/art/song.png` |
| Custom prompt (topic edited after a preset) | Preset link cleared; one `POST /api/generate` then one `POST /api/thumbnail`; preview shows the returned `data:image/png;base64,…` URL |
| Loading state during the thumbnail request | Both preview and Thumbnail canvas showed the shimmer and `Rendering frame…`; the button was disabled and read `Rendering frame…` |
| Title/input edit after generation | No new `/api/thumbnail` call; the generated frame stayed in the preview |
| **Regenerate Frame** click | Sent exactly one new `POST /api/thumbnail` |
| Thumbnail error response (`429`) | Notice `Frame generation is rate-limited right now. Showing the palette card instead.` shown in the Thumbnail panel; preview rendered the palette concept card (`role="img"`, label `AI Short Film concept card for …`) |
| **Sci-Fi Teaser Trailer** preset with the real API (no `staticArtUrl`) | Real pack generated, `/api/thumbnail` returned `429` from the upstream quota limit, preview showed the palette fallback card (`AI Short Film concept card for Something outside the airlock`), no `/art/song.png` or `/art/film.png` in the preview |
| Fallback card with overlay text | First check showed the card title overlapping the thumbnail overlay text. Fixed: the fallback card now hides its own title when thumbnail overlay text is present (the accessible label still includes the title) and shows the title when overlay text is empty. Re-checked in the browser after the fix: gradient card, grain, category badge, swatch dots, and overlay text rendered with no title text in the card. |
| Static art outside presets | A repo-wide search for `/art/film.png` and `/art/song.png` finds only `lib/cuekit/presets.ts` (`noir` and `synthwave` presets, `SAMPLE_ART_URL`) and the decorative landing hero. |

## 5. Layout checks (production build)

Measured with DOM geometry in the browser at each viewport. "Overflow" means the page scroll width is wider than the viewport.

| Theme | Viewport | Horizontal overflow | Quick starts row | Notes |
| --- | --- | --- | --- | --- |
| Dark | 1440×900 | None | One line, 34 px tall | Canvas 498×280; artwork strip below canvas; AI suggestions column starts level with canvas top |
| Dark | 1280×800 | None | One line, 34 px tall | Canvas 444×250; artwork strip below canvas (left edge aligned, 17 px gap); AI suggestions top aligned with canvas |
| Dark | 375×812 | None | One line, 34 px tall, scrolls sideways (680 px content in 206 px row) | Mobile tab bar and fixed Generate bar visible |
| Light | 1440×900 | None | One line, 34 px tall | Same column alignment as dark |
| Light | 1280×800 | None | One line, 34 px tall | Same column alignment as dark |
| Light | 375×812 | None | One line, 34 px tall, scrolls sideways | Mobile tab bar and fixed Generate bar visible |

Additional measurements at 1280×800:

- Hashtag pills: 6 px gap; panel has bottom padding so the last pill row is 72 px above the panel bottom edge (includes the status line).
- Nested borders softened: unselected title card, unselected hashtag pill, Segmented track, and unselected AI suggestion buttons all use a muted surface fill (`bg-muted/40`) and a 60%-opacity border in both themes.
- Copy buttons: top-right **Copy Full YouTube Pack** uses the solid primary style; the Ship Check **Copy Full YouTube Pack** uses the outline/secondary style (`bg-muted/40`).
- Default theme with no stored preference: dark on `/` and `/studio` (`defaultTheme="dark"`, `enableSystem={false}`).

## 6. Link previews and OG image

- `app/layout.tsx` sets `metadataBase` from `NEXT_PUBLIC_SITE_URL`, then `VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL` (both with `https://`), then `http://localhost:3000`. Locally, with none of these set, the generated image URL was `http://localhost:3000/opengraph-image?…`.
- `openGraph` and `twitter` metadata are present in the HTML of both `/` and `/studio`:

| Tag | Value |
| --- | --- |
| `og:title` | `CueKit — YouTube Packaging Studio for AI Film & Music` |
| `og:description` | Turn a short film or song concept into five title angles, a publish-ready description, curated hashtags, and a live YouTube preview — with a thumbnail exporter. |
| `og:site_name` | `CueKit` |
| `og:type` | `website` |
| `og:locale` | `en_US` |
| `og:image` | `/opengraph-image?…` (absolute URL with the `metadataBase` origin) |
| `og:image:width` / `og:image:height` | `1200` / `630` |
| `og:image:type` | `image/png` |
| `og:image:alt` | `CueKit — YouTube Packaging Studio for AI Film & Music` |
| `twitter:card` | `summary_large_image` |
| `twitter:title` / `twitter:description` | Same title and description as above |
| `twitter:image` | Same `/opengraph-image` URL, 1200×630 PNG |

- `app/opengraph-image.tsx` uses `ImageResponse` from `next/og` at 1200×630. The rendered card was fetched and viewed: obsidian background with an amber glow, the CueKit mark (amber rounded square, four dots, bold Q), the headline "You made the film. Now make them click." with "click." in amber, the subtitle, and four single-line feature chips (5 title angles, Desktop · Mobile · Shorts preview, Thumbnail exporter, Ship Check).
- The build lists `/opengraph-image` as a static route, and `GET /opengraph-image` returned `200 image/png`.

## 7. Not verified here

- The offline draft fallback (Demo mode) was not triggered live, because Gemini answered every valid request during testing. The fallback branch exists in `app/api/generate/route.ts` and was checked by code reading only.
- A successful real image from `/api/thumbnail` was not observed. The test key has zero free-tier quota for every Gemini image model, so the live route returned `429` with a clean message and the UI showed the palette fallback card. The success rendering path (data-URL still in the preview and Thumbnail canvas) was checked with a mocked `200` response in the browser.
- The `503` response when `GEMINI_API_KEY` is missing was checked by code reading only; the key was present during testing.
- The uploaded-image tier was not exercised through the file picker in the browser. It is the first branch in `lib/cuekit/visual.ts` and the upload handler is unchanged from the earlier flow.
- Custom artwork upload is not stored inside history entries (only title, tags, description, and thumbnail text/style/position are). AI-generated frames are held in page state only and are not saved to history or `localStorage`.
- The rate limiter counts requests per server instance in memory. Multiple instances or a restart reset the counter.
- The `NEXT_PUBLIC_SITE_URL` and Vercel environment overrides for `metadataBase` were checked by code reading only; the live run used the `http://localhost:3000` fallback.
- The share card was checked as a local PNG. It was not posted to Discord, Slack, or any link-preview debugger.
