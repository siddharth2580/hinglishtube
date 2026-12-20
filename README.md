# HinglishTube

Turn YouTube videos and transcripts into structured study notes in **Hinglish** or **English**.

Live: [hinglishtube.vercel.app](https://hinglishtube.vercel.app/)

A product of **Siddharth Productions**, built by Siddharth Sharma.

---

## What it does

HinglishTube takes a YouTube link or a pasted transcript and generates:

- A concise summary
- Timestamped important notes
- Key takeaways
- Key terms explained

Notes can be generated in natural Roman Hinglish or clear professional English.

## Features

- **Short video mode:** paste a YouTube link (works only with a Google Gemini API key)
- **Long video mode:** works with every supported provider (Google Gemini, OpenAI, Anthropic, OpenRouter, Groq) and is not limited to YouTube — paste the transcript of any video, lecture, class recording, meeting or podcast; handles very long transcripts by chunking
- **Bring your own API key:** Google Gemini, OpenAI, Anthropic, OpenRouter and Groq. The key is verified before saving and matched to the selected provider
- **Live streaming:** long-video notes appear part by part as they are generated
- **Stop, Resume and Auto-resume:** pause on rate limits and continue later without losing progress
- **Saved Notes:** stored only in your browser, with search, Short/Long filters, a full note page, and backup/import
- **Export:** Markdown, TXT, PDF, copy to clipboard, and Web Share
- **English / Hinglish UI** toggle, light and dark themes
- **Responsive:** mobile, tablet and desktop
- Pages: About, FAQ, Terms & Conditions, Privacy Policy

## How it works

1. Choose **Short** or **Long** video mode.
2. Paste a YouTube link (Short mode), or any transcript (Long mode).
3. Your AI provider analyzes it and returns structured notes.
4. Read, copy, download, or save the notes in your browser.

**Getting a transcript:** paste the transcript of any video, lecture, class recording, meeting or podcast. For YouTube videos, click "...more" under the description, choose "Show transcript", select all, copy, and paste it into Long video mode. No transcript for an online class recording? Use the [Notes Chrome extension](https://notes-chrome-extension.vercel.app/) (desktop Chrome only).

## Tech stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- React Router, Motion, jsPDF
- Node.js + Express server (SSE streaming)
- Bun for package management
- Hosted on Render

## Privacy and security

- No user accounts or sign-up for visitors
- Saved notes, theme and language preferences stay in your browser (localStorage)
- Your API key is kept in your browser, sent to the server per request only to make that call, and is not stored or logged
- Secrets are read from environment variables, never hardcoded
- Per-IP rate limiting on sensitive endpoints

See the in-app Privacy Policy and Terms for details.

## Run locally

```bash
# 1. Clone
git clone https://github.com/siddharth2580/hinglishtube.git
cd hinglishtube

# 2. Install
bun install

# 3. Configure environment
cp .env.example .env
# fill in the values in .env

# 4. Start the dev server
bun run dev
```

Never commit your `.env` file. Only `.env.example` (variable names without values) belongs in the repository.

## Scripts

| Command | Description |
|---|---|
| `bun run dev` | Start the development server |
| `bun run build` | Build the frontend for production |
| `bun run start` | Start the production server |
| `bun run lint` | Type-check with TypeScript |

## Deployment

Deployed on Render as a Web Service.

- Build command: `bun install --frozen-lockfile && bun run build`
- Start command: `bun run start`
- Environment variables are set in the Render dashboard (see `.env.example` for the names)

## Limitations

- AI-generated notes can contain mistakes. Please verify important information.
- Short mode with a YouTube link works only with a Google Gemini API key.
- Speed and limits depend on your API key and provider.
- Saved notes do not sync between devices (use backup/import).

## Connect

For questions, feedback reach out on social media:

- Instagram: https://www.instagram.com/thesiddharth.in/
- Reddit: https://www.reddit.com/user/siddharthsharma01/
- Threads: https://www.threads.com/@thesiddharth.in
- X (Twitter): https://x.com/siddharth_in

## License

All rights reserved. © 2026 Siddharth Productions.
