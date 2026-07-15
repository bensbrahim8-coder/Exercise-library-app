# BSC Comp Session

A mobile-first, stateless tool for Brahim Strength & Conditioning. Record (or upload) the audio from a 30-minute complimentary PT session, add post-session notes, and get back three structured client documents:

1. **Filled Comp Session Doc**
2. **Lead File**
3. **Follow-up Text**

No login, no database, no client list — nothing is stored server-side. If document generation fails, the raw transcript is always shown so nothing is lost.

## How it works

1. Record audio in the browser (MediaRecorder) or upload a file (m4a/mp3/wav).
2. Optionally add post-session notes (movement findings, outcome — things the audio won't capture).
3. Tap **Process Session**:
   - `/api/transcribe` sends the audio to **ElevenLabs Speech-to-Text** (Scribe `scribe_v2`, 2-speaker diarization).
   - `/api/generate` sends the transcript + notes to the **Anthropic API** (`claude-sonnet-4-6`) with the BSC extraction prompt, and parses the JSON response defensively (strips code fences, falls back to raw text if parsing fails).
4. Results appear in three tabs, each with Copy and Download `.md` buttons.

Both API keys are used **server-side only**, via Next.js Route Handlers — they are never exposed to the browser.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4
- Fonts: Anton (headings), Oswald (body/labels) via `next/font/google`
- Deploys to Vercel

## Local development

```bash
npm install
cp .env.example .env.local   # then fill in both keys
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Testing on your phone during development

**If you open the dev server from your phone using your computer's IP address (e.g. `http://192.168.1.23:3000`) instead of `localhost`, the page will load but every button will appear dead.** This isn't a bug in the app — Next.js's dev server blocks cross-origin interactivity by default for anyone other than `localhost`, and separately, Recording and Copy specifically require a secure context (`https://` or `localhost`), which a plain `http://` LAN address is not.

To test on your phone before deploying:

1. Add your computer's LAN IP to `allowedDevOrigins` in `next.config.ts` (uncomment the example line and fill in your IP — find it with `ipconfig getifaddr en0` on Mac or `ipconfig` on Windows), **and**
2. Use a tunnel that gives you `https://`, such as `npx localtunnel --port 3000` or `ngrok http 3000` — otherwise Record and Copy still won't work over plain `http://`.

The simplest path is usually to just deploy to Vercel (below) and test the real `https://` URL on your phone — that's also the actual production setup, so it's the most representative test.

## Deploying to Vercel

1. Push this repo to GitHub.
2. In [Vercel](https://vercel.com/new), import the repo.
3. In **Project Settings → Environment Variables**, add:
   - `ELEVENLABS_API_KEY` — from [elevenlabs.io/app/settings/api-keys](https://elevenlabs.io/app/settings/api-keys)
   - `ANTHROPIC_API_KEY` — from [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys)
4. Deploy.

### A note on long recordings

Both API routes are configured with `maxDuration = 300` (5 minutes) to give ElevenLabs time to transcribe a 30–40 minute session (Scribe processes at roughly 20–50x real-time, so this is normally plenty). On the Vercel **Hobby** plan, function duration is capped below this — upgrade to **Pro** (or trim recordings) if you hit timeouts.

**Request size**: Vercel serverless functions have a request body limit of roughly 4.5MB. A 30–40 minute in-browser recording (WebM/Opus) can exceed this. The app warns you in the UI when a selected file is large. If you hit upload failures on long sessions:

- Record externally at a lower bitrate (mono, 64–128kbps MP3/M4A) and upload that file instead of using the in-browser recorder, or
- Trim/split the recording before uploading.

## Project structure

```
src/
  app/
    page.tsx                # the single-page app (record/upload, notes, process, results)
    layout.tsx               # fonts + global metadata
    globals.css              # black/green branding, Tailwind v4
    api/
      transcribe/route.ts    # proxies to ElevenLabs Scribe STT
      generate/route.ts      # proxies to Anthropic, defensive JSON parsing
  components/                # RecordControls, ProgressSteps, ResultsTabs, RawFallback, Button, Header
  lib/
    prompt.ts                # the BSC extraction system/user prompt
    types.ts, audio.ts       # shared types + audio helpers
```

## Scope

This is intentionally minimal — no auth, no storage, no dashboards, no client CRM. It's a single-use tool: record, process, copy/download, done.
