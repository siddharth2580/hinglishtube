<div align="center">

# HinglishTube

**Turn YouTube videos and transcripts into structured study notes in Hinglish or English.**

[Live Site](https://hinglishtube.vercel.app/) · [Notes Extension](https://notes-chrome-extension.vercel.app/) · [Creator](https://siddharthproduction.vercel.app/)

A product of **Siddharth Productions** · Built by Siddharth Sharma

</div>

---

## Overview

HinglishTube takes a YouTube link or a pasted transcript and generates:

- A concise summary
- Timestamped important notes
- Key takeaways
- Key terms explained

Notes can be written in natural Roman Hinglish or clear professional English. You bring your own API key, so your usage never affects anyone else.

## Short vs Long mode

| | Short video | Long video |
|---|---|---|
| **Input** | A YouTube link | Any transcript (paste text) |
| **API key** | Google Gemini only | Google Gemini, OpenAI, Anthropic, OpenRouter, Groq |
| **Best for** | Quick notes from a public or unlisted YouTube video | Lectures, class recordings, meetings, podcasts, long videos |
| **Long content** | Single request | Chunked and streamed part by part |

Long mode is not limited to YouTube. Paste the transcript of any video, lecture, class recording, meeting or podcast.

## Features

- **Bring your own API key:** the key is verified before saving and must match the selected provider
- **Live streaming:** long-video notes appear part by part as they are generated
- **Stop, Resume and Auto-resume:** pause on rate limits and continue later without losing progress
- **Saved Notes:** stored only in your browser, with search, Short/Long filters, a full note page, and backup/import
- **Export:** Markdown, TXT, PDF, copy to clipboard, and Web Share
- **English / Hinglish UI** toggle, light and dark themes
- **Responsive:** mobile, tablet and desktop
- **Pages:** About, FAQ, Terms & Conditions, Privacy Policy

## How it works

1. Choose **Short** or **Long** video mode.
2. Add your API key (top right) and verify it.
3. Paste a YouTube link (Short) or a transcript (Long).
4. Read, copy, download, or save your notes in the browser.

### Getting a transcript

- **YouTube video:** open the video, click "...more" under the description, choose "Show transcript", select all, copy, and paste it into Long mode.
- **Class or LMS recording without a transcript:** use the [Notes Chrome extension](https://notes-chrome-extension.vercel.app/) (desktop Chrome only). It records the audio of a class tab and creates a timestamped transcript using your own Gemini key. Paste the result into Long mode.

## Tech stack

- React 19, TypeScript, Vite
- Tailwind CSS v4
- React Router, Motion, jsPDF
- Node.js and Express (SSE streaming)
- Bun for package management
- Hosting: Render (server) and Vercel (public link, rewrite to Render)
- Vercel Web Analytics (privacy-friendly: visits, countries, devices only)

## Privacy and security

- No accounts or sign-up
- Saved notes, theme and language preferences stay in your browser (localStorage)
- Your API key stays in your browser and is sent to the server per request only to make that call. It is not stored or logged
- Links, transcripts, notes and API keys are never sent to analytics
- Per-IP rate limiting on sensitive endpoints
- No secrets are hardcoded. `.env` files are never committed

See the in-app Privacy Policy and Terms for details.

## Run locally

```bash
# 1. Clone
git clone https://github.com/siddharth2580/hinglishtube.git
cd hinglishtube

# 2. Install
bun install

# 3. Configure environment (only if .env.example lists variables)
cp .env.example .env

# 4. Start the dev server
bun run dev
```

## Scripts

| Command | Description |
|---|---|
| `bun run dev` | Start the development server |
| `bun run build` | Build the frontend for production |
| `bun run start` | Start the production server |
| `bun run lint` | Type-check with TypeScript |

## Deployment

- **Render (Web Service):** build `bun install && bun run build`, start `bun run start`
- **Vercel:** `vercel.json` rewrites all requests to the Render service, so the Vercel link serves the app
- Health check: `/api/health`

## Limitations

- AI-generated notes can contain mistakes. Please verify important information
- Short mode works only with a Google Gemini API key
- Speed and limits depend on your API key and provider
- The free Render plan may sleep when idle, so the first load can take up to a minute
- Saved notes do not sync between devices (use backup/import)

## Responsible use

Use HinglishTube and the Notes extension only for personal study of content you are authorized to access. Do not share or resell recorded or transcribed course material.

## Connect

For questions or feedback, reach out on social media:

- Website: https://siddharthproduction.vercel.app/
- Instagram: https://www.instagram.com/thesiddharth.in/
- Reddit: https://www.reddit.com/user/siddharthsharma01/
- Threads: https://www.threads.com/@thesiddharth.in
- X (Twitter): https://x.com/siddharth_in

## License

All rights reserved. © 2026 Siddharth Productions.
