import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import type { Request, Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ALLOWED_PROVIDERS,
  OWNER_PRIMARY_MODEL,
  PROVIDER_LABELS,
  buildShortModeUnsupportedError,
  clearRuntimeOwnerGeminiKey,
  createAbortError,
  createAttemptRateLimiter,
  createIpRateLimiter,
  createLinkedSignal,
  detectProviderFromKeyFormat,
  ensureVerifiedUserKey,
  evictUserKeyVerified,
  formatDiagnosticError,
  generateStructuredNotes,
  getActiveOwnerGeminiKey,
  isAbortError,
  mapProviderError,
  markUserKeyVerified,
  parseProvider,
  redactSecrets,
  resolveRequestAuth,
  setRuntimeOwnerGeminiKey,
  verifyProviderApiKey,
} from "./server/providers.ts";
import {
  EmailNotConfiguredError,
  isEmailServiceConfigured,
  sendOtpEmail,
} from "./server/mailer.ts";
import {
  OWNER_RESET_TICKET_COOKIE,
  OWNER_SESSION_COOKIE,
  OWNER_SESSION_TTL_MS,
  OWNER_SETUP_RESET_TICKET_COOKIE,
  RESET_TICKET_TTL_MS,
  authenticateOwnerLogin,
  changeOwnerPassword,
  changeOwnerSetupCode,
  clearOwnerEmailChangeOtp,
  clearPasswordResetOtp,
  clearSetupCodeResetOtp,
  completePasswordResetWithTicket,
  completeSetupCodeResetWithTicket,
  confirmOwnerEmailChangeOtp,
  createLoginAttemptGuard,
  createOwnerSession,
  deleteOwnerAccount,
  getOwnerResetTicketFromRequest,
  getOwnerSessionTokenFromRequest,
  getOwnerSetupResetTicketFromRequest,
  getValidatedOwnerSessionFromRequest,
  hasSetupCodeOverride,
  isOwnerDataSecretConfigured,
  isSetupCodeConfigured,
  ownerAccountExists,
  registerOwnerAccount,
  requestOwnerEmailChangeOtp,
  requestPasswordResetOtp,
  requestSetupCodeResetOtp,
  revokeAllOwnerSessions,
  revokeOwnerSession,
  setOwnerEncryptedGeminiKey,
  setOwnerSessionAccessToggle,
  updateOwnerProfileDetails,
  verifyOwnerPortalSlug,
  verifyPasswordResetOtp,
  verifySetupCodeResetOtp,
} from "./server/ownerStore.ts";
import type {
  AuthContext,
  OverloadFallbackInfo,
  OverloadRetryInfo,
} from "./server/providers.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SINGLE_TRANSCRIPT_WORD_LIMIT = 40_000;
const TARGET_WORDS_PER_CHUNK = 20_000;
const SOFT_MIN_WORDS_FOR_SENTENCE_BREAK = 18_500;
const HARD_MAX_WORDS_PER_CHUNK = 21_500;
const MIN_PASTED_TRANSCRIPT_CHARS = 200;
const CHUNK_RETRY_LIMIT = 3;

type NotesLanguage = "hinglish" | "english";

function normalizeNotesLanguage(raw: unknown): NotesLanguage {
  return raw === "english" ? "english" : "hinglish";
}

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

function extractYouTubeVideoId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 500) {
    return null;
  }

  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  let videoId: string | null = null;

  if (host === "youtu.be") {
    const firstSegment = parsed.pathname.split("/").filter(Boolean)[0];
    videoId = firstSegment ?? null;
  } else {
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments[0] === "watch" || parsed.pathname === "/") {
      videoId = parsed.searchParams.get("v");
    } else if (
      segments[0] === "shorts" ||
      segments[0] === "live" ||
      segments[0] === "embed" ||
      segments[0] === "v"
    ) {
      videoId = segments[1] ?? null;
    } else {
      videoId = parsed.searchParams.get("v");
    }
  }

  if (!videoId || !VIDEO_ID_REGEX.test(videoId)) {
    return null;
  }

  return videoId;
}

// Abort, HTTP status, and diagnostic utilities imported from ./server/providers.ts

interface YouTubeVideoInfo {
  title?: string;
  authorName?: string;
  durationSeconds?: number;
}

async function fetchYouTubeOEmbed(
  canonicalUrl: string,
  abortSignal?: AbortSignal
): Promise<{ title?: string; authorName?: string }> {
  const linked = createLinkedSignal(2500, abortSignal);
  try {
    const oembedEndpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      canonicalUrl
    )}&format=json`;
    const response = await fetch(oembedEndpoint, {
      signal: linked.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return {};
    }
    const data = (await response.json()) as Record<string, unknown>;
    return {
      title: typeof data.title === "string" ? data.title : undefined,
      authorName: typeof data.author_name === "string" ? data.author_name : undefined,
    };
  } catch {
    return {};
  } finally {
    linked.cleanup();
  }
}

function parseIsoDurationToSeconds(iso: string): number | undefined {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso.trim());
  if (!match) return undefined;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  const total = hours * 3600 + minutes * 60 + seconds;
  return Number.isFinite(total) && total > 0 ? total : undefined;
}

async function fetchYouTubeDurationSeconds(
  videoId: string,
  abortSignal?: AbortSignal
): Promise<number | undefined> {
  const linked = createLinkedSignal(3500, abortSignal);
  try {
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const response = await fetch(watchUrl, {
      signal: linked.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!response.ok) {
      return undefined;
    }
    const html = await response.text();

    const lengthSecondsMatch = html.match(/"lengthSeconds":"(\d+)"/);
    if (lengthSecondsMatch?.[1]) {
      const parsed = Number(lengthSecondsMatch[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }

    const approxMsMatch = html.match(/"approxDurationMs":"(\d+)"/);
    if (approxMsMatch?.[1]) {
      const parsed = Math.round(Number(approxMsMatch[1]) / 1000);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }

    const isoMatch = html.match(/itemprop="duration"\s+content="(PT[^"]+)"/i);
    if (isoMatch?.[1]) {
      return parseIsoDurationToSeconds(isoMatch[1]);
    }

    return undefined;
  } catch {
    return undefined;
  } finally {
    linked.cleanup();
  }
}

async function fetchYouTubeVideoInfo(
  videoId: string,
  canonicalUrl: string,
  abortSignal?: AbortSignal
): Promise<YouTubeVideoInfo> {
  const [oembed, durationSeconds] = await Promise.all([
    fetchYouTubeOEmbed(canonicalUrl, abortSignal),
    fetchYouTubeDurationSeconds(videoId, abortSignal),
  ]);
  return {
    title: oembed.title,
    authorName: oembed.authorName,
    durationSeconds,
  };
}

function formatOffsetLabel(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

interface TranscriptSegment {
  text: string;
  startSeconds: number;
  endSeconds: number;
  wordCount: number;
  isSectionHint?: boolean;
}

interface TranscriptPayload {
  segments: TranscriptSegment[];
  hasTimestamps: boolean;
}

interface TranscriptChunk {
  index: number;
  startSeconds: number;
  endSeconds: number;
  startLabel: string;
  endLabel: string;
  text: string;
  wordCount: number;
}

function finalizeSegments(
  rawList: Array<{
    text: string;
    startSeconds: number;
    endSeconds?: number;
    isSectionHint?: boolean;
  }>
): TranscriptSegment[] {
  const normalized: TranscriptSegment[] = [];
  for (const item of rawList) {
    const cleanText = String(item.text ?? "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleanText) continue;
    const startSeconds = Math.max(0, Number(item.startSeconds) || 0);
    const endSeconds = Math.max(
      startSeconds,
      typeof item.endSeconds === "number" && Number.isFinite(item.endSeconds)
        ? item.endSeconds
        : startSeconds
    );
    const wordCount = cleanText.split(/\s+/).filter(Boolean).length;
    if (wordCount === 0) continue;
    normalized.push({
      text: cleanText,
      startSeconds,
      endSeconds,
      wordCount,
      ...(item.isSectionHint ? { isSectionHint: true } : {}),
    });
  }
  return normalized;
}

const STRICT_LEADING_TIMESTAMP_REGEX = /^[\[\(]?((?:\d{1,2}:)?\d{1,2}:\d{2})[\]\)]?([\s\S]*)$/;
const ACCESSIBILITY_DURATION_REGEX =
  /^\s*(?=\d+\s+(?:hours?|minutes?|seconds?)\b)(?:\d+\s+hours?(?:,?\s*))?(?:\d+\s+minutes?(?:,?\s*))?(?:\d+\s+seconds?)?\s*/i;
const MUSIC_NOISE_TAG_REGEX =
  /^\s*[\[\(]\s*(?:m[úu]sica|music|applause|laughter|risos|aplausos|inaudible|__+)\s*[\]\)]\s*$/i;
const INLINE_MUSIC_TAG_REGEX =
  /[\[\(]\s*(?:m[úu]sica|music)\s*[\]\)]/gi;
const CHAPTER_HEADING_REGEX =
  /^(?:chapter|cap[ií]tulo|module|section|part)\s+\d+(?:\s*[:.\-–—]\s*.*)?$|^chapter\s*[:.\-–—]\s+.+$/i;

function parseStrictTimestampSeconds(token: string): number | null {
  const match = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/.exec(token.trim());
  if (!match) return null;

  const hours = match[1] !== undefined ? Number(match[1]) : 0;
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || !Number.isFinite(seconds)) {
    return null;
  }
  if (minutes >= 60 || seconds >= 60) return null;
  return hours * 3600 + minutes * 60 + seconds;
}

function cleanTranscriptLineText(rawText: string): string {
  return rawText
    .replace(INLINE_MUSIC_TAG_REGEX, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isNoiseTranscriptLine(line: string): boolean {
  return MUSIC_NOISE_TAG_REGEX.test(line);
}

function isChapterHeadingLine(line: string): boolean {
  return CHAPTER_HEADING_REGEX.test(line.trim());
}

function splitPlainTextToSegments(rawText: string): TranscriptSegment[] {
  const lines = rawText
    .split(/\r?\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0 && !isNoiseTranscriptLine(line));

  const items: Array<{ text: string; startSeconds: number; endSeconds: number; isSectionHint?: boolean }> = [];
  for (const rawLine of lines) {
    const cleaned = cleanTranscriptLineText(rawLine);
    if (!cleaned) continue;

    if (isChapterHeadingLine(cleaned)) {
      items.push({
        text: cleaned,
        startSeconds: 0,
        endSeconds: 0,
        isSectionHint: true,
      });
      continue;
    }

    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length <= 45) {
      items.push({ text: cleaned, startSeconds: 0, endSeconds: 0 });
      continue;
    }

    const sentences = cleaned
      .split(/(?<=[.!?।…])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length > 1) {
      for (const sentence of sentences) {
        items.push({ text: sentence, startSeconds: 0, endSeconds: 0 });
      }
    } else {
      for (let i = 0; i < words.length; i += 35) {
        items.push({
          text: words.slice(i, i + 35).join(" "),
          startSeconds: 0,
          endSeconds: 0,
        });
      }
    }
  }

  return finalizeSegments(items);
}

function parsePastedTranscript(rawText: string): TranscriptPayload {
  const lines = rawText.split(/\r?\n/);
  const parsedItems: Array<{
    text: string;
    startSeconds: number;
    endSeconds: number;
    isSectionHint?: boolean;
  }> = [];
  let pendingTimestamp: number | null = null;
  let detectedTimestamps = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || isNoiseTranscriptLine(line)) continue;

    const tsMatch = STRICT_LEADING_TIMESTAMP_REGEX.exec(line);
    if (tsMatch) {
      const tsSeconds = parseStrictTimestampSeconds(tsMatch[1]);
      if (tsSeconds !== null) {
        detectedTimestamps++;
        let remainder = tsMatch[2] ?? "";
        remainder = remainder.replace(ACCESSIBILITY_DURATION_REGEX, "");
        remainder = remainder.replace(/^\s*[-–—]\s+/, "").trim();
        const cleaned = cleanTranscriptLineText(remainder);

        if (!cleaned || isNoiseTranscriptLine(cleaned)) {
          pendingTimestamp = tsSeconds;
          continue;
        }

        if (isChapterHeadingLine(cleaned)) {
          pendingTimestamp = tsSeconds;
          parsedItems.push({
            text: cleaned,
            startSeconds: tsSeconds,
            endSeconds: tsSeconds,
            isSectionHint: true,
          });
          continue;
        }

        pendingTimestamp = null;
        parsedItems.push({
          text: cleaned,
          startSeconds: tsSeconds,
          endSeconds: tsSeconds,
        });
        continue;
      }
    }

    const afterDuration = line.replace(ACCESSIBILITY_DURATION_REGEX, "").trim();
    const cleaned = cleanTranscriptLineText(afterDuration || line);
    if (!cleaned || isNoiseTranscriptLine(cleaned)) continue;

    const lastCaption = [...parsedItems].reverse().find((item) => !item.isSectionHint);
    const startSeconds = pendingTimestamp ?? lastCaption?.startSeconds ?? 0;

    if (isChapterHeadingLine(cleaned)) {
      parsedItems.push({
        text: cleaned,
        startSeconds,
        endSeconds: startSeconds,
        isSectionHint: true,
      });
      continue;
    }

    if (pendingTimestamp !== null) {
      pendingTimestamp = null;
    }
    parsedItems.push({
      text: cleaned,
      startSeconds,
      endSeconds: startSeconds,
    });
  }

  if (detectedTimestamps === 0) {
    return {
      segments: splitPlainTextToSegments(rawText),
      hasTimestamps: false,
    };
  }

  for (let i = 0; i < parsedItems.length - 1; i++) {
    if (parsedItems[i + 1].startSeconds >= parsedItems[i].startSeconds) {
      parsedItems[i].endSeconds = parsedItems[i + 1].startSeconds;
    }
  }

  return {
    segments: finalizeSegments(parsedItems),
    hasTimestamps: true,
  };
}

function endsSentence(text: string): boolean {
  return /[.!?।…]["')\]]*$/.test(text.trim());
}

function formatSegmentsForPrompt(
  segments: TranscriptSegment[],
  hasTimestamps: boolean
): string {
  return segments
    .map((seg) => {
      if (seg.isSectionHint) {
        return `[Section Hint: ${seg.text}]`;
      }
      if (!hasTimestamps) {
        return seg.text;
      }
      return `[${formatOffsetLabel(seg.startSeconds)}] ${seg.text}`;
    })
    .join("\n");
}

function buildChunkMetadata(
  index: number,
  group: TranscriptSegment[],
  wordCount: number,
  hasTimestamps: boolean,
  fallbackDurationSeconds?: number
): TranscriptChunk {
  if (!hasTimestamps) {
    return {
      index,
      startSeconds: 0,
      endSeconds: 0,
      startLabel: `Part ${index + 1}`,
      endLabel: "",
      text: formatSegmentsForPrompt(group, false),
      wordCount,
    };
  }

  const timedSegments = group.filter((seg) => !seg.isSectionHint);
  const startSeconds = (timedSegments[0] ?? group[0])?.startSeconds ?? 0;
  const lastTimed = timedSegments[timedSegments.length - 1] ?? group[group.length - 1];
  const lastSegEnd = lastTimed?.endSeconds ?? startSeconds;
  const endSeconds = Math.max(lastSegEnd, fallbackDurationSeconds ?? 0);

  return {
    index,
    startSeconds,
    endSeconds,
    startLabel: formatOffsetLabel(startSeconds),
    endLabel: formatOffsetLabel(endSeconds),
    text: formatSegmentsForPrompt(group, true),
    wordCount,
  };
}

function splitTranscriptIntoChunks(
  payload: TranscriptPayload,
  fallbackDurationSeconds?: number
): TranscriptChunk[] {
  const { segments, hasTimestamps } = payload;
  const totalWords = segments.reduce((sum, seg) => sum + seg.wordCount, 0);

  if (totalWords < SINGLE_TRANSCRIPT_WORD_LIMIT) {
    return [
      buildChunkMetadata(0, segments, totalWords, hasTimestamps, fallbackDurationSeconds),
    ];
  }

  const chunks: TranscriptChunk[] = [];
  let currentGroup: TranscriptSegment[] = [];
  let currentWords = 0;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    currentGroup.push(seg);
    currentWords += seg.wordCount;

    const remainingSegments = segments.length - 1 - i;
    const shouldBreak =
      remainingSegments > 0 &&
      ((currentWords >= SOFT_MIN_WORDS_FOR_SENTENCE_BREAK && endsSentence(seg.text)) ||
        (currentWords >= TARGET_WORDS_PER_CHUNK && endsSentence(seg.text)) ||
        currentWords >= HARD_MAX_WORDS_PER_CHUNK);

    if (shouldBreak) {
      chunks.push(buildChunkMetadata(chunks.length, currentGroup, currentWords, hasTimestamps));
      currentGroup = [];
      currentWords = 0;
    }
  }

  if (currentGroup.length > 0) {
    chunks.push(
      buildChunkMetadata(
        chunks.length,
        currentGroup,
        currentWords,
        hasTimestamps,
        fallbackDurationSeconds
      )
    );
  }

  return chunks;
}

interface CachedVideoChunksEntry {
  chunks: TranscriptChunk[];
  createdAt: number;
}
const serverChunkCache = new Map<string, CachedVideoChunksEntry>();
const MAX_SERVER_CHUNK_CACHE = 30;

function setServerChunkCache(cacheKey: string, chunks: TranscriptChunk[]) {
  if (serverChunkCache.size >= MAX_SERVER_CHUNK_CACHE) {
    const oldestKey = serverChunkCache.keys().next().value;
    if (oldestKey) serverChunkCache.delete(oldestKey);
  }
  serverChunkCache.set(cacheKey, { chunks, createdAt: Date.now() });
}

function getServerChunkCache(cacheKey: string): TranscriptChunk[] | null {
  const entry = serverChunkCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > 60 * 60 * 1000) {
    serverChunkCache.delete(cacheKey);
    return null;
  }
  return entry.chunks;
}

// Provider calls, fallback (owner-only), schemas, and error mapping live in ./server/providers.ts

interface ParsedNotes {
  videoTitle?: string;
  tldr?: string;
  summary?: string;
  importantNotes?: Array<{ heading?: string; timestamp?: string; points?: string[] }>;
  keyTakeaways?: string[];
  keyTerms?: Array<{ term?: string; meaning?: string }>;
}

interface ParsedChunkOutput {
  summary?: string;
  importantNotes?: Array<{ heading?: string; timestamp?: string; points?: string[] }>;
  keyTakeaways?: string[];
  keyTerms?: Array<{ term?: string; meaning?: string }>;
}

function sanitizeNotes(parsed: ParsedNotes, fallbackTitle: string) {
  const cleanNotes = Array.isArray(parsed.importantNotes)
    ? parsed.importantNotes
        .filter((sec) => sec && typeof sec.heading === "string" && Array.isArray(sec.points))
        .map((sec) => ({
          heading: sec.heading!.trim(),
          timestamp:
            typeof sec.timestamp === "string" && sec.timestamp.trim()
              ? sec.timestamp.trim()
              : undefined,
          points: sec.points!.filter((p) => typeof p === "string" && p.trim().length > 0),
        }))
        .filter((sec) => sec.points.length > 0)
    : [];

  const cleanTakeaways = Array.isArray(parsed.keyTakeaways)
    ? parsed.keyTakeaways.filter((item) => typeof item === "string" && item.trim().length > 0)
    : [];

  const cleanTerms = Array.isArray(parsed.keyTerms)
    ? parsed.keyTerms
        .filter(
          (item) =>
            item &&
            typeof item.term === "string" &&
            typeof item.meaning === "string" &&
            item.term.trim().length > 0 &&
            item.meaning.trim().length > 0
        )
        .map((item) => ({
          term: item.term!.trim(),
          meaning: item.meaning!.trim(),
        }))
    : [];

  return {
    videoTitle: fallbackTitle || parsed.videoTitle?.trim() || "YouTube Video Notes",
    tldr: typeof parsed.tldr === "string" ? parsed.tldr.trim() : "",
    summary: typeof parsed.summary === "string" ? parsed.summary.trim() : "",
    importantNotes: cleanNotes,
    keyTakeaways: cleanTakeaways,
    keyTerms: cleanTerms,
  };
}

function sanitizeChunkOutput(chunk: TranscriptChunk, parsed: ParsedChunkOutput) {
  const cleanNotes = Array.isArray(parsed.importantNotes)
    ? parsed.importantNotes
        .filter((sec) => sec && typeof sec.heading === "string" && Array.isArray(sec.points))
        .map((sec) => ({
          heading: sec.heading!.trim(),
          timestamp:
            typeof sec.timestamp === "string" && sec.timestamp.trim()
              ? sec.timestamp.trim()
              : undefined,
          points: sec.points!.filter((p) => typeof p === "string" && p.trim().length > 0),
        }))
        .filter((sec) => sec.points.length > 0)
    : [];

  const cleanTakeaways = Array.isArray(parsed.keyTakeaways)
    ? parsed.keyTakeaways.filter((item) => typeof item === "string" && item.trim().length > 0)
    : [];

  const cleanTerms = Array.isArray(parsed.keyTerms)
    ? parsed.keyTerms
        .filter(
          (item) =>
            item &&
            typeof item.term === "string" &&
            typeof item.meaning === "string" &&
            item.term.trim().length > 0 &&
            item.meaning.trim().length > 0
        )
        .map((item) => ({
          term: item.term!.trim(),
          meaning: item.meaning!.trim(),
        }))
    : [];

  return {
    index: chunk.index,
    startLabel: chunk.startLabel,
    endLabel: chunk.endLabel,
    summary: typeof parsed.summary === "string" ? parsed.summary.trim() : "",
    importantNotes: cleanNotes,
    keyTakeaways: cleanTakeaways,
    keyTerms: cleanTerms,
  };
}

function buildRateLimitResetAt(retryAfterSeconds?: number): string | null {
  if (
    typeof retryAfterSeconds === "number" &&
    Number.isFinite(retryAfterSeconds) &&
    retryAfterSeconds > 0
  ) {
    return new Date(Date.now() + retryAfterSeconds * 1000).toISOString();
  }
  return null;
}

async function processSingleTranscriptChunk(
  auth: AuthContext,
  chunk: TranscriptChunk,
  notesLanguage: NotesLanguage,
  activeOwnerModel: string,
  onOwnerFallback?: (info: OverloadFallbackInfo) => void,
  onRateLimitWait?: (info: { waitSeconds: number; resetAt: string }) => void,
  abortSignal?: AbortSignal,
  onOverloadRetry?: (info: OverloadRetryInfo) => void
) {
  const rangeLabel = chunk.endLabel ? `${chunk.startLabel} - ${chunk.endLabel}` : chunk.startLabel;

  const baseInstruction =
    notesLanguage === "english"
      ? "Analyze this video transcript part (any language). Return concise, high-signal structured notes and a brief 2-3 sentence summary in clear, professional English, preserving timestamps."
      : "Analyze this video transcript part (any language). Return concise, high-signal structured notes and a brief 2-3 sentence summary in natural Roman Hinglish, preserving timestamps.";

  const reinforcement =
    notesLanguage === "english"
      ? "Write every field (summary, headings, points, keyTakeaways, keyTerms meanings) in clear English regardless of transcript language."
      : "Write every field (summary, headings, points, keyTakeaways, keyTerms meanings) in conversational Roman Hinglish (Hindi + English mix in Roman/English letters only, NO Devanagari), regardless of transcript language.";

  const systemInstruction =
    notesLanguage === "english"
      ? "You extract concise study notes and brief part summaries in clear, professional English."
      : "You extract concise study notes and brief part summaries in conversational Roman Hinglish (Roman script only, no Devanagari).";

  const prompt = [
    baseInstruction,
    reinforcement,
    `Segment: ${rangeLabel}`,
    "Transcript:",
    chunk.text,
  ].join("\n");

  const { data: parsed, usedModel } = await generateStructuredNotes<ParsedChunkOutput>({
    auth,
    prompt,
    systemInstruction,
    schemaKind: "chunk",
    notesLanguage,
    preferredOwnerModel: activeOwnerModel,
    maxRetries: CHUNK_RETRY_LIMIT,
    abortSignal,
    onOwnerFallback,
    onOverloadRetry,
    onRateLimitWait,
  });

  return {
    chunkResult: sanitizeChunkOutput(chunk, parsed),
    usedModel,
  };
}

interface ClientCachedChunkInput {
  index: number;
  startLabel: string;
  endLabel: string;
  summary: string;
  importantNotes: Array<{ heading: string; timestamp?: string; points: string[] }>;
}

function hashTextSha256(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 24);
}

const verifyKeyRateLimiter = createAttemptRateLimiter(15, 15 * 60 * 1000);
const ownerRegisterRateLimiter = createIpRateLimiter(10, 60 * 60 * 1000);
const ownerUpdateKeyRateLimiter = createIpRateLimiter(10, 60 * 60 * 1000);
const forgotOtpRateLimiter = createIpRateLimiter(8, 15 * 60 * 1000);
const verifyOtpRateLimiter = createIpRateLimiter(12, 15 * 60 * 1000);
const profileActionRateLimiter = createIpRateLimiter(20, 15 * 60 * 1000);
const generateRateLimiter = createIpRateLimiter(60, 60 * 60 * 1000);
const loginAttemptGuard = createLoginAttemptGuard({
  maxFailures: 5,
  windowMs: 15 * 60 * 1000,
  lockMs: 15 * 60 * 1000,
});

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const forwardedProto = (req.header("x-forwarded-proto") ?? "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (forwardedProto === "https") return true;
  return process.env.NODE_ENV === "production";
}

function setOwnerSessionCookie(req: Request, res: Response, rawToken: string): void {
  res.cookie(OWNER_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "lax",
    path: "/",
    maxAge: OWNER_SESSION_TTL_MS,
  });
}

function clearOwnerSessionCookie(req: Request, res: Response): void {
  res.clearCookie(OWNER_SESSION_COOKIE, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "lax",
    path: "/",
  });
}

function setOwnerResetTicketCookie(req: Request, res: Response, rawToken: string): void {
  res.cookie(OWNER_RESET_TICKET_COOKIE, rawToken, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "lax",
    path: "/",
    maxAge: RESET_TICKET_TTL_MS,
  });
}

function clearOwnerResetTicketCookie(req: Request, res: Response): void {
  res.clearCookie(OWNER_RESET_TICKET_COOKIE, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "lax",
    path: "/",
  });
}

function setOwnerSetupResetTicketCookie(req: Request, res: Response, rawToken: string): void {
  res.cookie(OWNER_SETUP_RESET_TICKET_COOKIE, rawToken, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "lax",
    path: "/",
    maxAge: RESET_TICKET_TTL_MS,
  });
}

function clearOwnerSetupResetTicketCookie(req: Request, res: Response): void {
  res.clearCookie(OWNER_SETUP_RESET_TICKET_COOKIE, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "lax",
    path: "/",
  });
}

function verifyOwnerCsrf(req: Request): boolean {
  if ((req.header("x-requested-with") ?? "").trim() !== "HinglishTube") {
    return false;
  }

  const secFetchSite = (req.header("sec-fetch-site") ?? "").trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return false;
  }

  const expectedHost = (req.header("x-forwarded-host") || req.header("host") || "")
    .split(",")[0]
    .trim()
    .toLowerCase();

  const rawOrigin = (req.header("origin") ?? "").trim();
  if (rawOrigin) {
    try {
      const originHost = new URL(rawOrigin).host.toLowerCase();
      if (!expectedHost || originHost !== expectedHost) {
        return false;
      }
    } catch {
      return false;
    }
  } else {
    const rawReferer = (req.header("referer") ?? "").trim();
    if (rawReferer) {
      try {
        const refHost = new URL(rawReferer).host.toLowerCase();
        if (!expectedHost || refHost !== expectedHost) {
          return false;
        }
      } catch {
        return false;
      }
    }
  }

  return true;
}

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "5mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/verify-key", async (req: Request, res: Response) => {
    const apiKey = (req.header("x-api-key") ?? "").trim();
    const provider = parseProvider(req.header("x-ai-provider"));

    try {
      if (!provider || !ALLOWED_PROVIDERS.has(provider)) {
        res.status(400).json({
          ok: false,
          valid: false,
          error: "Please select one of the supported AI providers.",
        });
        return;
      }

      if (!apiKey || apiKey.length < 8 || apiKey.length > 512 || /[\r\n\0]/.test(apiKey)) {
        res.status(401).json({
          ok: false,
          valid: false,
          errorCode: "INVALID_API_KEY",
          error:
            "This API key is invalid or not verified. Please check the key and the selected provider.",
        });
        return;
      }

      const detectedProvider = detectProviderFromKeyFormat(apiKey);
      if (detectedProvider !== null && detectedProvider !== provider) {
        const providerLabel = PROVIDER_LABELS[provider];
        res.status(400).json({
          ok: false,
          valid: false,
          errorCode: "PROVIDER_KEY_MISMATCH",
          error: `This key does not belong to ${providerLabel}. Please paste a valid ${providerLabel} API key, or select the correct provider.`,
        });
        return;
      }

      const ip = getClientIp(req);
      const rate = verifyKeyRateLimiter.check(ip);
      if (!rate.allowed) {
        res.setHeader("Retry-After", String(rate.retryAfterSeconds));
        res.status(429).json({
          ok: false,
          valid: false,
          error: "Too many key verification attempts. Please wait a bit before trying again.",
        });
        return;
      }

      const verification = await verifyProviderApiKey(provider, apiKey);
      if (verification.valid && !verification.quotaExceeded) {
        verifyKeyRateLimiter.reset(ip);
        markUserKeyVerified(provider, apiKey);
        res.json({
          ok: true,
          valid: true,
          quotaExceeded: false,
          provider,
          message: verification.message,
        });
        return;
      }

      if (verification.valid && verification.quotaExceeded) {
        verifyKeyRateLimiter.consume(ip);
        markUserKeyVerified(provider, apiKey);
        res.status(429).json({
          ok: false,
          valid: true,
          quotaExceeded: true,
          provider,
          errorCode: "QUOTA_EXCEEDED",
          error: verification.message,
        });
        return;
      }

      const errorCode =
        verification.errorCode ??
        (verification.status === 401 ? "INVALID_API_KEY" : "VERIFICATION_FAILED");

      if (errorCode === "INVALID_API_KEY") {
        verifyKeyRateLimiter.consume(ip);
      }

      res.status(verification.status).json({
        ok: false,
        valid: false,
        errorCode,
        error: verification.message,
        ...(errorCode === "VERIFICATION_FAILED" && verification.debugDetail
          ? { debugDetail: verification.debugDetail }
          : {}),
      });
    } catch (err: unknown) {
      const errName =
        err && typeof err === "object" && "name" in err && typeof err.name === "string" && err.name
          ? err.name
          : "Error";
      const rawMessage =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message.replace(/\s+/g, " ").trim()
          : "Unexpected server error during verification";
      const safeMessage = redactSecrets(rawMessage, apiKey);
      console.error(
        `[VerifyKeyError] provider=${provider ?? "unknown"} status=none name=${errName} message=${safeMessage}`
      );
      if (!res.headersSent) {
        res.status(502).json({
          ok: false,
          valid: false,
          errorCode: "VERIFICATION_FAILED",
          error: "Could not verify this key right now. Please try again.",
          debugDetail: `${errName}: ${safeMessage}`,
        });
      }
    }
  });

  app.get("/api/owner/session", (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.json({ loggedIn: false });
      return;
    }
    res.json({
      loggedIn: true,
      owner: session.owner,
      ownerAccessEnabled: session.ownerAccessEnabled,
      hasServerKey: Boolean(getActiveOwnerGeminiKey()),
    });
  });

  app.post("/api/owner/portal/status", (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const slug = typeof req.body?.slug === "string" ? req.body.slug : "";
    if (!verifyOwnerPortalSlug(slug)) {
      res.status(404).json({ ok: false });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    res.json({
      ok: true,
      ownerExists: ownerAccountExists(),
      serverKeyDetected: Boolean(getActiveOwnerGeminiKey()),
      emailConfigured: isEmailServiceConfigured(),
      loggedIn: Boolean(session),
      owner: session?.owner ?? null,
      ownerAccessEnabled: session?.ownerAccessEnabled ?? false,
      ...(session ? { hasServerKey: Boolean(getActiveOwnerGeminiKey()) } : {}),
    });
  });

  app.post("/api/owner/register", async (req: Request, res: Response) => {
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const slug = typeof req.body?.slug === "string" ? req.body.slug : "";
    if (!verifyOwnerPortalSlug(slug)) {
      res.status(404).json({ ok: false });
      return;
    }
    const rate = ownerRegisterRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const serverHasKey = Boolean(getActiveOwnerGeminiKey());
    const providedGeminiKey =
      typeof req.body?.geminiApiKey === "string" ? req.body.geminiApiKey.trim() : "";

    if (!serverHasKey) {
      if (
        !providedGeminiKey ||
        providedGeminiKey.length < 8 ||
        providedGeminiKey.length > 512 ||
        /[\r\n\0]/.test(providedGeminiKey)
      ) {
        res.status(400).json({
          ok: false,
          errorCode: "API_KEY_REQUIRED",
          error: "Please enter a valid Google Gemini API key.",
        });
        return;
      }

      if (!isOwnerDataSecretConfigured()) {
        res.status(500).json({
          ok: false,
          errorCode: "ENCRYPTION_NOT_CONFIGURED",
          error: "Encryption secret (OWNER_DATA_SECRET) is not configured on the server.",
        });
        return;
      }

      const verification = await verifyProviderApiKey("gemini", providedGeminiKey);
      if (verification.valid && verification.quotaExceeded) {
        res.status(429).json({
          ok: false,
          errorCode: "QUOTA_EXCEEDED",
          error: verification.message,
        });
        return;
      }
      if (!verification.valid) {
        res.status(verification.status).json({
          ok: false,
          errorCode:
            verification.errorCode ??
            (verification.status === 401 ? "INVALID_API_KEY" : "VERIFICATION_FAILED"),
          error: verification.message,
        });
        return;
      }
    }

    const result = await registerOwnerAccount({
      name: typeof req.body?.name === "string" ? req.body.name : "",
      username: typeof req.body?.username === "string" ? req.body.username : "",
      email: typeof req.body?.email === "string" ? req.body.email : "",
      phone: typeof req.body?.phone === "string" ? req.body.phone : "",
      password: typeof req.body?.password === "string" ? req.body.password : "",
      confirmPassword:
        typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "",
      setupCode: typeof req.body?.setupCode === "string" ? req.body.setupCode : "",
      initialGeminiKey: !serverHasKey ? providedGeminiKey : undefined,
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        errorCode: result.errorCode,
        error: result.error,
      });
      return;
    }

    if (!serverHasKey && providedGeminiKey) {
      setRuntimeOwnerGeminiKey(providedGeminiKey);
    }

    const session = await createOwnerSession();
    setOwnerSessionCookie(req, res, session.rawToken);
    res.status(201).json({
      ok: true,
      owner: result.owner,
      ownerAccessEnabled: session.ownerAccessEnabled,
      hasServerKey: Boolean(getActiveOwnerGeminiKey()),
    });
  });

  app.post("/api/owner/login", async (req: Request, res: Response) => {
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const slug = typeof req.body?.slug === "string" ? req.body.slug : "";
    if (!verifyOwnerPortalSlug(slug)) {
      res.status(404).json({ ok: false });
      return;
    }

    const ip = getClientIp(req);
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    const guardCheck = loginAttemptGuard.check(ip, username);
    if (!guardCheck.allowed) {
      res.setHeader("Retry-After", String(guardCheck.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        errorCode: "LOGIN_LOCKED",
        retryAfterSeconds: guardCheck.retryAfterSeconds,
        error: "Too many failed login attempts. Please wait 15 minutes before trying again.",
      });
      return;
    }

    const owner = await authenticateOwnerLogin(username, password);
    if (!owner) {
      loginAttemptGuard.recordFailure(ip, username);
      res.status(401).json({
        ok: false,
        errorCode: "INVALID_CREDENTIALS",
        error: "Invalid username or password",
      });
      return;
    }

    loginAttemptGuard.recordSuccess(ip, username);
    const session = await createOwnerSession();
    setOwnerSessionCookie(req, res, session.rawToken);
    res.json({
      ok: true,
      owner,
      ownerAccessEnabled: session.ownerAccessEnabled,
      hasServerKey: Boolean(getActiveOwnerGeminiKey()),
    });
  });

  app.post("/api/owner/forgot-password/request", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const slug = typeof req.body?.slug === "string" ? req.body.slug : "";
    if (!verifyOwnerPortalSlug(slug)) {
      res.status(404).json({ ok: false });
      return;
    }

    if (!isEmailServiceConfigured()) {
      res.status(503).json({
        ok: false,
        errorCode: "EMAIL_NOT_CONFIGURED",
        error: "Email service not configured",
      });
      return;
    }

    const rate = forgotOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        retryAfterSeconds: rate.retryAfterSeconds,
        error: "Too many verification requests. Please wait a bit before trying again.",
      });
      return;
    }

    const identifier =
      typeof req.body?.identifier === "string"
        ? req.body.identifier.trim()
        : typeof req.body?.username === "string"
          ? req.body.username.trim()
          : "";

    if (!identifier) {
      res.status(400).json({
        ok: false,
        error: "Please enter your username or email.",
      });
      return;
    }

    const otpReq = await requestPasswordResetOtp(identifier);
    if (!otpReq.ok) {
      res.setHeader("Retry-After", String(otpReq.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        errorCode: "OTP_COOLDOWN",
        retryAfterSeconds: otpReq.retryAfterSeconds,
        error: otpReq.error,
      });
      return;
    }

    if (otpReq.matched && otpReq.toEmail && otpReq.otpCode) {
      try {
        await sendOtpEmail({
          to: otpReq.toEmail,
          code: otpReq.otpCode,
          purpose: "password_reset",
        });
      } catch (err: unknown) {
        await clearPasswordResetOtp();
        if (err instanceof EmailNotConfiguredError) {
          res.status(503).json({
            ok: false,
            errorCode: "EMAIL_NOT_CONFIGURED",
            error: "Email service not configured",
          });
          return;
        }
        console.error(
          `[OwnerForgotPasswordEmailError] ${err instanceof Error ? err.message : "Failed"}`
        );
        res.status(502).json({
          ok: false,
          error: "Could not send verification email right now. Please try again.",
        });
        return;
      }
    }

    res.json({
      ok: true,
      maskedEmail: otpReq.maskedEmail,
      resendAfterSeconds: 60,
      message:
        "If an owner account matches, a 6-digit verification code has been sent to the saved email.",
    });
  });

  app.post("/api/owner/forgot-password/verify-otp", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const slug = typeof req.body?.slug === "string" ? req.body.slug : "";
    if (!verifyOwnerPortalSlug(slug)) {
      res.status(404).json({ ok: false });
      return;
    }

    const rate = verifyOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many verification attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const otp = typeof req.body?.otp === "string" ? req.body.otp : "";
    const result = await verifyPasswordResetOtp(otp);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    setOwnerResetTicketCookie(req, res, result.ticketToken);
    res.json({ ok: true });
  });

  app.post("/api/owner/forgot-password/complete", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const slug = typeof req.body?.slug === "string" ? req.body.slug : "";
    if (!verifyOwnerPortalSlug(slug)) {
      res.status(404).json({ ok: false });
      return;
    }

    const ip = getClientIp(req);
    const rate = verifyOtpRateLimiter(ip);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const ticketToken = getOwnerResetTicketFromRequest(req);
    const result = await completePasswordResetWithTicket({
      ticketToken,
      newPassword: typeof req.body?.newPassword === "string" ? req.body.newPassword : "",
      confirmPassword:
        typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "",
    });

    if (!result.ok) {
      if (result.status === 401) {
        clearOwnerResetTicketCookie(req, res);
      }
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    clearOwnerResetTicketCookie(req, res);
    loginAttemptGuard.recordSuccess(ip, result.owner.username);
    const session = await createOwnerSession();
    setOwnerSessionCookie(req, res, session.rawToken);
    res.json({
      ok: true,
      owner: result.owner,
      ownerAccessEnabled: session.ownerAccessEnabled,
      hasServerKey: Boolean(getActiveOwnerGeminiKey()),
    });
  });

  app.post("/api/owner/logout", async (req: Request, res: Response) => {
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const token = getOwnerSessionTokenFromRequest(req);
    await revokeOwnerSession(token);
    clearOwnerSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post("/api/owner/logout-all", async (req: Request, res: Response) => {
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    await revokeAllOwnerSessions();
    clearOwnerSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post("/api/owner/access-toggle", async (req: Request, res: Response) => {
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const token = getOwnerSessionTokenFromRequest(req);
    const updated = await setOwnerSessionAccessToggle(token, Boolean(req.body?.enabled));
    if (!updated) {
      res.status(401).json({ ok: false, error: "Owner session required." });
      return;
    }
    res.json({
      ok: true,
      owner: updated.owner,
      ownerAccessEnabled: updated.ownerAccessEnabled,
      hasServerKey: Boolean(getActiveOwnerGeminiKey()),
    });
  });

  app.get("/api/owner/profile", (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    res.json({
      ok: true,
      owner: session.owner,
      ownerAccessEnabled: session.ownerAccessEnabled,
      hasServerKey: Boolean(getActiveOwnerGeminiKey()),
      hasSetupCodeOverride: hasSetupCodeOverride(),
      hasSetupCode: isSetupCodeConfigured(),
      emailConfigured: isEmailServiceConfigured(),
    });
  });

  app.post("/api/owner/profile", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    const rate = profileActionRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({ ok: false, error: "Too many updates. Please wait a bit." });
      return;
    }

    const result = await updateOwnerProfileDetails({
      name: typeof req.body?.name === "string" ? req.body.name : "",
      username: typeof req.body?.username === "string" ? req.body.username : "",
      phone: typeof req.body?.phone === "string" ? req.body.phone : "",
    });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, owner: result.owner });
  });

  app.post("/api/owner/profile/email/request-otp", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    if (!isEmailServiceConfigured()) {
      res.status(503).json({
        ok: false,
        errorCode: "EMAIL_NOT_CONFIGURED",
        error: "Email service not configured",
      });
      return;
    }
    const rate = profileActionRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({ ok: false, error: "Too many attempts. Please wait a bit." });
      return;
    }

    const otpRes = await requestOwnerEmailChangeOtp({
      currentPassword:
        typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "",
      newEmail: typeof req.body?.newEmail === "string" ? req.body.newEmail : "",
    });
    if (!otpRes.ok) {
      if (otpRes.retryAfterSeconds) {
        res.setHeader("Retry-After", String(otpRes.retryAfterSeconds));
      }
      res.status(otpRes.status).json({
        ok: false,
        ...(otpRes.retryAfterSeconds
          ? { errorCode: "OTP_COOLDOWN", retryAfterSeconds: otpRes.retryAfterSeconds }
          : {}),
        error: otpRes.error,
      });
      return;
    }

    try {
      await sendOtpEmail({
        to: otpRes.newEmail,
        code: otpRes.otpCode,
        purpose: "email_change",
      });
    } catch (err: unknown) {
      await clearOwnerEmailChangeOtp();
      if (err instanceof EmailNotConfiguredError) {
        res.status(503).json({
          ok: false,
          errorCode: "EMAIL_NOT_CONFIGURED",
          error: "Email service not configured",
        });
        return;
      }
      console.error(
        `[OwnerEmailChangeSendError] ${err instanceof Error ? err.message : "Failed"}`
      );
      res.status(502).json({
        ok: false,
        error: "Could not send verification email right now. Please try again.",
      });
      return;
    }

    res.json({
      ok: true,
      maskedEmail: otpRes.maskedEmail,
      resendAfterSeconds: 60,
    });
  });

  app.post("/api/owner/profile/email/confirm", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    const rate = verifyOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({ ok: false, error: "Too many attempts. Please wait a bit." });
      return;
    }

    const result = await confirmOwnerEmailChangeOtp(
      typeof req.body?.otp === "string" ? req.body.otp : ""
    );
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, owner: result.owner });
  });

  app.post("/api/owner/profile/password", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    const rate = profileActionRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({ ok: false, error: "Too many attempts. Please wait a bit." });
      return;
    }

    const result = await changeOwnerPassword({
      currentPassword:
        typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "",
      newPassword: typeof req.body?.newPassword === "string" ? req.body.newPassword : "",
      confirmPassword:
        typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "",
      keepSessionToken: getOwnerSessionTokenFromRequest(req),
    });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  app.post("/api/owner/profile/forgot-password/request", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    if (!isEmailServiceConfigured()) {
      res.status(503).json({
        ok: false,
        errorCode: "EMAIL_NOT_CONFIGURED",
        error: "Email service not configured",
      });
      return;
    }
    const rate = forgotOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        retryAfterSeconds: rate.retryAfterSeconds,
        error: "Too many verification requests. Please wait a bit before trying again.",
      });
      return;
    }

    const otpReq = await requestPasswordResetOtp(session.owner.username);
    if (!otpReq.ok) {
      res.setHeader("Retry-After", String(otpReq.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        errorCode: "OTP_COOLDOWN",
        retryAfterSeconds: otpReq.retryAfterSeconds,
        error: otpReq.error,
      });
      return;
    }

    if (otpReq.matched && otpReq.toEmail && otpReq.otpCode) {
      try {
        await sendOtpEmail({
          to: otpReq.toEmail,
          code: otpReq.otpCode,
          purpose: "password_reset",
        });
      } catch (err: unknown) {
        await clearPasswordResetOtp();
        if (err instanceof EmailNotConfiguredError) {
          res.status(503).json({
            ok: false,
            errorCode: "EMAIL_NOT_CONFIGURED",
            error: "Email service not configured",
          });
          return;
        }
        console.error(
          `[OwnerProfileForgotPwEmailError] ${err instanceof Error ? err.message : "Failed"}`
        );
        res.status(502).json({
          ok: false,
          error: "Could not send verification email right now. Please try again.",
        });
        return;
      }
    }

    res.json({
      ok: true,
      maskedEmail: otpReq.maskedEmail,
      resendAfterSeconds: 60,
    });
  });

  app.post("/api/owner/profile/forgot-password/verify-otp", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    const rate = verifyOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many verification attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const result = await verifyPasswordResetOtp(
      typeof req.body?.otp === "string" ? req.body.otp : ""
    );
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    setOwnerResetTicketCookie(req, res, result.ticketToken);
    res.json({ ok: true });
  });

  app.post("/api/owner/profile/forgot-password/complete", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    const ip = getClientIp(req);
    const rate = verifyOtpRateLimiter(ip);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const ticketToken = getOwnerResetTicketFromRequest(req);
    const result = await completePasswordResetWithTicket({
      ticketToken,
      newPassword: typeof req.body?.newPassword === "string" ? req.body.newPassword : "",
      confirmPassword:
        typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "",
    });
    if (!result.ok) {
      if (result.status === 401) {
        clearOwnerResetTicketCookie(req, res);
      }
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    clearOwnerResetTicketCookie(req, res);
    loginAttemptGuard.recordSuccess(ip, result.owner.username);
    const nextSession = await createOwnerSession();
    setOwnerSessionCookie(req, res, nextSession.rawToken);
    res.json({
      ok: true,
      owner: result.owner,
      ownerAccessEnabled: nextSession.ownerAccessEnabled,
      hasServerKey: Boolean(getActiveOwnerGeminiKey()),
    });
  });

  app.post("/api/owner/profile/setup-code", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    const rate = profileActionRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({ ok: false, error: "Too many attempts. Please wait a bit." });
      return;
    }

    const result = await changeOwnerSetupCode({
      currentPassword:
        typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "",
      newSetupCode:
        typeof req.body?.newSetupCode === "string" ? req.body.newSetupCode : "",
      confirmSetupCode:
        typeof req.body?.confirmSetupCode === "string" ? req.body.confirmSetupCode : "",
    });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    res.json({
      ok: true,
      hasSetupCodeOverride: true,
      hasSetupCode: true,
    });
  });

  app.post("/api/owner/profile/setup-code/forgot/request", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    if (!isEmailServiceConfigured()) {
      res.status(503).json({
        ok: false,
        errorCode: "EMAIL_NOT_CONFIGURED",
        error: "Email service not configured",
      });
      return;
    }
    const rate = forgotOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        retryAfterSeconds: rate.retryAfterSeconds,
        error: "Too many verification requests. Please wait a bit before trying again.",
      });
      return;
    }

    const otpReq = await requestSetupCodeResetOtp();
    if (!otpReq.ok) {
      if (otpReq.retryAfterSeconds) {
        res.setHeader("Retry-After", String(otpReq.retryAfterSeconds));
      }
      res.status(otpReq.status).json({
        ok: false,
        ...(otpReq.errorCode ? { errorCode: otpReq.errorCode } : {}),
        ...(otpReq.retryAfterSeconds
          ? { retryAfterSeconds: otpReq.retryAfterSeconds }
          : {}),
        error: otpReq.error,
      });
      return;
    }

    try {
      await sendOtpEmail({
        to: otpReq.toEmail,
        code: otpReq.otpCode,
        purpose: "setup_code_reset",
      });
    } catch (err: unknown) {
      await clearSetupCodeResetOtp();
      if (err instanceof EmailNotConfiguredError) {
        res.status(503).json({
          ok: false,
          errorCode: "EMAIL_NOT_CONFIGURED",
          error: "Email service not configured",
        });
        return;
      }
      console.error(
        `[OwnerSetupCodeEmailError] ${err instanceof Error ? err.message : "Failed"}`
      );
      res.status(502).json({
        ok: false,
        error: "Could not send verification email right now. Please try again.",
      });
      return;
    }

    res.json({
      ok: true,
      maskedEmail: otpReq.maskedEmail,
      resendAfterSeconds: 60,
    });
  });

  app.post("/api/owner/profile/setup-code/forgot/verify-otp", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    const rate = verifyOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many verification attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const result = await verifySetupCodeResetOtp(
      typeof req.body?.otp === "string" ? req.body.otp : ""
    );
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    setOwnerSetupResetTicketCookie(req, res, result.ticketToken);
    res.json({ ok: true });
  });

  app.post("/api/owner/profile/setup-code/forgot/complete", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    const rate = verifyOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const ticketToken = getOwnerSetupResetTicketFromRequest(req);
    const result = await completeSetupCodeResetWithTicket({
      ticketToken,
      newSetupCode:
        typeof req.body?.newSetupCode === "string" ? req.body.newSetupCode : "",
      confirmSetupCode:
        typeof req.body?.confirmSetupCode === "string" ? req.body.confirmSetupCode : "",
    });
    if (!result.ok) {
      if (result.status === 401) {
        clearOwnerSetupResetTicketCookie(req, res);
      }
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    clearOwnerSetupResetTicketCookie(req, res);
    res.json({
      ok: true,
      hasSetupCodeOverride: true,
      hasSetupCode: true,
    });
  });

  app.post("/api/owner/forgot-setup-code/request", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const slug = typeof req.body?.slug === "string" ? req.body.slug : "";
    if (!verifyOwnerPortalSlug(slug)) {
      res.status(404).json({ ok: false });
      return;
    }
    if (!ownerAccountExists()) {
      res.status(400).json({
        ok: false,
        errorCode: "NO_OWNER_ACCOUNT",
        error: "No owner account exists yet. Use your configured setup code.",
      });
      return;
    }
    if (!isEmailServiceConfigured()) {
      res.status(503).json({
        ok: false,
        errorCode: "EMAIL_NOT_CONFIGURED",
        error: "Email service not configured",
      });
      return;
    }
    const rate = forgotOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        retryAfterSeconds: rate.retryAfterSeconds,
        error: "Too many verification requests. Please wait a bit before trying again.",
      });
      return;
    }

    const otpReq = await requestSetupCodeResetOtp();
    if (!otpReq.ok) {
      if (otpReq.retryAfterSeconds) {
        res.setHeader("Retry-After", String(otpReq.retryAfterSeconds));
      }
      res.status(otpReq.status).json({
        ok: false,
        ...(otpReq.errorCode ? { errorCode: otpReq.errorCode } : {}),
        ...(otpReq.retryAfterSeconds
          ? { retryAfterSeconds: otpReq.retryAfterSeconds }
          : {}),
        error: otpReq.error,
      });
      return;
    }

    try {
      await sendOtpEmail({
        to: otpReq.toEmail,
        code: otpReq.otpCode,
        purpose: "setup_code_reset",
      });
    } catch (err: unknown) {
      await clearSetupCodeResetOtp();
      if (err instanceof EmailNotConfiguredError) {
        res.status(503).json({
          ok: false,
          errorCode: "EMAIL_NOT_CONFIGURED",
          error: "Email service not configured",
        });
        return;
      }
      console.error(
        `[OwnerPortalSetupCodeEmailError] ${err instanceof Error ? err.message : "Failed"}`
      );
      res.status(502).json({
        ok: false,
        error: "Could not send verification email right now. Please try again.",
      });
      return;
    }

    res.json({
      ok: true,
      maskedEmail: otpReq.maskedEmail,
      resendAfterSeconds: 60,
    });
  });

  app.post("/api/owner/forgot-setup-code/verify-otp", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const slug = typeof req.body?.slug === "string" ? req.body.slug : "";
    if (!verifyOwnerPortalSlug(slug)) {
      res.status(404).json({ ok: false });
      return;
    }
    const rate = verifyOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many verification attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const result = await verifySetupCodeResetOtp(
      typeof req.body?.otp === "string" ? req.body.otp : ""
    );
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    setOwnerSetupResetTicketCookie(req, res, result.ticketToken);
    res.json({ ok: true });
  });

  app.post("/api/owner/forgot-setup-code/complete", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const slug = typeof req.body?.slug === "string" ? req.body.slug : "";
    if (!verifyOwnerPortalSlug(slug)) {
      res.status(404).json({ ok: false });
      return;
    }
    const rate = verifyOtpRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const ticketToken = getOwnerSetupResetTicketFromRequest(req);
    const result = await completeSetupCodeResetWithTicket({
      ticketToken,
      newSetupCode:
        typeof req.body?.newSetupCode === "string" ? req.body.newSetupCode : "",
      confirmSetupCode:
        typeof req.body?.confirmSetupCode === "string" ? req.body.confirmSetupCode : "",
    });
    if (!result.ok) {
      if (result.status === 401) {
        clearOwnerSetupResetTicketCookie(req, res);
      }
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    clearOwnerSetupResetTicketCookie(req, res);
    res.json({ ok: true });
  });

  const handleOwnerKeyUpdate = async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const rate = ownerUpdateKeyRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        errorCode: "QUOTA_EXCEEDED",
        error: "Too many key update attempts. Please wait a bit before trying again.",
      });
      return;
    }

    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({
        ok: false,
        errorCode: "AUTH_REQUIRED",
        error: "Unauthorized.",
      });
      return;
    }

    const newApiKey = typeof req.body?.apiKey === "string" ? req.body.apiKey.trim() : "";
    if (!newApiKey || newApiKey.length < 8 || newApiKey.length > 512 || /[\r\n\0]/.test(newApiKey)) {
      res.status(400).json({
        ok: false,
        errorCode: "INVALID_API_KEY",
        error: "Please paste a valid Google Gemini API key.",
      });
      return;
    }

    if (!isOwnerDataSecretConfigured()) {
      res.status(500).json({
        ok: false,
        errorCode: "ENCRYPTION_NOT_CONFIGURED",
        error: "Encryption secret (OWNER_DATA_SECRET) is not configured on the server.",
      });
      return;
    }

    const verification = await verifyProviderApiKey("gemini", newApiKey);
    if (verification.valid && !verification.quotaExceeded) {
      await setOwnerEncryptedGeminiKey(newApiKey);
      setRuntimeOwnerGeminiKey(newApiKey);
      res.json({
        ok: true,
        hasServerKey: true,
        message: "Gemini API key verified and saved.",
      });
      return;
    }

    if (verification.valid && verification.quotaExceeded) {
      res.status(429).json({
        ok: false,
        errorCode: "QUOTA_EXCEEDED",
        error: verification.message,
      });
      return;
    }

    res.status(verification.status).json({
      ok: false,
      errorCode:
        verification.errorCode ??
        (verification.status === 401 ? "INVALID_API_KEY" : "VERIFICATION_FAILED"),
      error: verification.message,
    });
  };

  app.post("/api/owner/profile/key", handleOwnerKeyUpdate);
  app.post("/api/owner/update-key", handleOwnerKeyUpdate);

  app.post("/api/owner/delete-account", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (!verifyOwnerCsrf(req)) {
      res.status(403).json({ ok: false, error: "CSRF check failed." });
      return;
    }
    const session = getValidatedOwnerSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ ok: false, errorCode: "AUTH_REQUIRED", error: "Unauthorized." });
      return;
    }
    const rate = profileActionRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({ ok: false, error: "Too many attempts. Please wait a bit." });
      return;
    }

    const result = await deleteOwnerAccount({
      currentPassword:
        typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "",
      confirmationText:
        typeof req.body?.confirmationText === "string" ? req.body.confirmationText : "",
    });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    clearRuntimeOwnerGeminiKey();
    clearOwnerSessionCookie(req, res);
    clearOwnerResetTicketCookie(req, res);
    clearOwnerSetupResetTicketCookie(req, res);
    res.json({ ok: true });
  });

  app.post("/api/summarize", async (req: Request, res: Response) => {
    const rate = generateRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        errorCode: "QUOTA_EXCEEDED",
        retryAfterSeconds: rate.retryAfterSeconds,
        resetAt: buildRateLimitResetAt(rate.retryAfterSeconds),
        error: "Limit reached. Notes and summary can't be generated right now. Please try again after your limit resets.",
      });
      return;
    }

    const authResolution = resolveRequestAuth(req);
    if (!authResolution.authorized) {
      res.status(authResolution.status).json({
        errorCode: authResolution.errorCode,
        error: authResolution.message,
      });
      return;
    }
    const auth = authResolution.auth;

    if (auth.isOwner && !verifyOwnerCsrf(req)) {
      res.status(403).json({
        error: "CSRF check failed.",
      });
      return;
    }

    if (!auth.isOwner) {
      const keyCheck = await ensureVerifiedUserKey(auth);
      if (!keyCheck.ok) {
        res.status(keyCheck.status).json({
          errorCode: keyCheck.errorCode,
          error: keyCheck.message,
        });
        return;
      }
    }

    const mode = req.body?.mode === "long" ? "long" : "short";
    const notesLanguage = normalizeNotesLanguage(req.body?.notesLanguage);
    const rawUrl = typeof req.body?.url === "string" ? req.body.url : "";
    const rawPastedTranscript =
      typeof req.body?.pastedTranscript === "string" ? req.body.pastedTranscript.trim() : "";
    const rawCustomTitle =
      typeof req.body?.customTitle === "string" ? req.body.customTitle.trim().slice(0, 200) : "";

    const isLongPasteMode = mode === "long" || rawPastedTranscript.length > 0;
    const videoIdFromUrl = rawUrl ? extractYouTubeVideoId(rawUrl) : null;

    if (!isLongPasteMode && !videoIdFromUrl) {
      res.status(400).json({
        error:
          "Please paste a valid YouTube video link (e.g., https://www.youtube.com/watch?v=... or https://youtu.be/...).",
        debugDetail:
          "ValidationError: URL could not be parsed into a valid 11-character YouTube video ID.",
      });
      return;
    }

    if (!isLongPasteMode && auth.provider !== "gemini") {
      const unsupportedErr = buildShortModeUnsupportedError();
      res.status(unsupportedErr.status).json({
        error: unsupportedErr.message,
      });
      return;
    }

    if (isLongPasteMode && rawPastedTranscript.length < MIN_PASTED_TRANSCRIPT_CHARS) {
      res.status(400).json({
        error: `Please paste a longer transcript (at least ${MIN_PASTED_TRANSCRIPT_CHARS} characters).`,
        debugDetail: `ValidationError: pastedTranscript length (${rawPastedTranscript.length}) is below ${MIN_PASTED_TRANSCRIPT_CHARS}.`,
      });
      return;
    }

    const requestedCacheKey =
      typeof req.body?.chunkCacheKey === "string" &&
      /^[a-zA-Z0-9_-]{8,100}$/.test(req.body.chunkCacheKey)
        ? req.body.chunkCacheKey
        : undefined;

    const rawCachedChunks = Array.isArray(req.body?.cachedChunks)
      ? (req.body.cachedChunks as ClientCachedChunkInput[])
      : [];
    const cachedChunkMap = new Map<number, ClientCachedChunkInput>();
    for (const entry of rawCachedChunks) {
      if (
        entry &&
        typeof entry.index === "number" &&
        Number.isInteger(entry.index) &&
        entry.index >= 0 &&
        typeof entry.startLabel === "string" &&
        typeof entry.endLabel === "string" &&
        typeof entry.summary === "string"
      ) {
        cachedChunkMap.set(entry.index, entry);
      }
    }

    req.setTimeout(0);
    res.setTimeout(0);
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const requestAbortController = new AbortController();
    let clientDisconnected = false;
    const markClientDisconnected = () => {
      if (!clientDisconnected) {
        clientDisconnected = true;
        requestAbortController.abort();
      }
    };

    req.on("aborted", markClientDisconnected);
    req.on("close", () => {
      if (
        !res.writableEnded &&
        (!req.complete || req.socket?.destroyed || res.socket?.destroyed)
      ) {
        markClientDisconnected();
      }
    });
    res.on("close", () => {
      if (!res.writableEnded) {
        markClientDisconnected();
      }
    });

    const isAborted = () => clientDisconnected || requestAbortController.signal.aborted;

    const sendSSE = (payload: Record<string, unknown>) => {
      if (!isAborted() && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const keepAliveTimer = setInterval(() => {
      if (!isAborted() && !res.writableEnded) {
        try {
          res.write(": keepalive\n\n");
        } catch {
          // Ignore write errors if socket already closed
        }
      }
    }, 10_000);

    try {
      let activeOwnerModel = OWNER_PRIMARY_MODEL;

      // 1. Short video flow (parallel YouTube metadata + AI video analysis, never blocked on metadata)
      if (!isLongPasteMode && videoIdFromUrl) {
        let terminalEventSent = false;
        const sendShortTerminalSSE = (payload: Record<string, unknown>) => {
          terminalEventSent = true;
          sendSSE(payload);
        };

        try {
          const canonicalUrl = `https://www.youtube.com/watch?v=${videoIdFromUrl}`;
          const thumbnailUrl = `https://i.ytimg.com/vi/${videoIdFromUrl}/hqdefault.jpg`;

          sendSSE({
            type: "progress",
            stage: "analyzing",
            message:
              notesLanguage === "english"
                ? "Analyzing video and writing concise English notes..."
                : "Analyzing video and writing concise Hinglish notes...",
          });

          const promptText =
            notesLanguage === "english"
              ? [
                  "Extract concise structured study notes from this video in clear, professional English.",
                  "Keep wording brief: 6-8 importantNotes sections (2-4 short bullets each), 3-5 keyTakeaways, up to 5 keyTerms.",
                ].join("\n")
              : [
                  "Extract concise structured study notes from this video in conversational Roman Hinglish (Roman/English letters only, NO Devanagari script).",
                  "Keep wording brief: 6-8 importantNotes sections (2-4 short bullets each), 3-5 keyTakeaways, up to 5 keyTerms.",
                ].join("\n");

          const systemInstruction =
            notesLanguage === "english"
              ? "Return ONLY compact JSON study notes in clear, professional English."
              : "Return ONLY compact JSON study notes in conversational Roman Hinglish (no Devanagari script).";

          const videoInfoPromise: Promise<YouTubeVideoInfo> = fetchYouTubeVideoInfo(
            videoIdFromUrl,
            canonicalUrl,
            requestAbortController.signal
          ).catch((metaErr: unknown) => {
            console.warn(
              `[ShortModeMetadataWarning] ${redactSecrets(
                formatDiagnosticError(metaErr, auth.apiKey),
                auth.apiKey
              )}`
            );
            return {};
          });

          const { data: parsed } = await generateStructuredNotes<ParsedNotes>({
            auth,
            prompt: promptText,
            systemInstruction,
            schemaKind: "short",
            notesLanguage,
            mediaUrl: canonicalUrl,
            preferredOwnerModel: activeOwnerModel,
            maxRetries: 3,
            abortSignal: requestAbortController.signal,
            onOverloadRetry: (info) => {
              sendSSE({
                type: "progress",
                stage: "analyzing",
                retryAttempt: info.attempt,
                retryMax: info.maxAttempts,
                message: `AI service is busy, retrying (${info.attempt} of ${info.maxAttempts})...`,
              });
            },
            onOwnerFallback: ({ fallbackModel, reason }) => {
              if (reason === "rate_limit") {
                activeOwnerModel = fallbackModel;
              }
              sendSSE({
                type: "progress",
                stage: "analyzing",
                message:
                  reason === "rate_limit"
                    ? "Rate limit reached — switching to backup capacity..."
                    : "AI service is busy, trying backup capacity...",
              });
            },
            onRateLimitWait: (info) => {
              sendSSE({
                type: "rate_limit_wait",
                waitSeconds: info.waitSeconds,
                resetAt: info.resetAt,
              });
            },
          });

          if (clientDisconnected) return;

          let videoInfo: YouTubeVideoInfo = {};
          try {
            videoInfo = await Promise.race([
              videoInfoPromise,
              new Promise<YouTubeVideoInfo>((resolve) => {
                setTimeout(() => resolve({}), 400);
              }),
            ]);
          } catch {
            videoInfo = {};
          }

          if (clientDisconnected) return;

          const clean = sanitizeNotes(parsed, videoInfo.title ?? "");

          sendSSE({
            type: "result",
            data: {
              id: `${videoIdFromUrl}-${notesLanguage}-${Date.now()}`,
              videoId: videoIdFromUrl,
              canonicalUrl,
              thumbnailUrl,
              channelName: videoInfo.authorName,
              durationSeconds: videoInfo.durationSeconds,
              mode: "short",
              isLongTranscriptMode: false,
              notesLanguage,
              ...clean,
              createdAt: new Date().toISOString(),
            },
          });
          sendShortTerminalSSE({ type: "done" });
        } catch (shortErr: unknown) {
          if (clientDisconnected) {
            return;
          }
          const mapped = mapProviderError(
            shortErr,
            auth.apiKey,
            auth.provider,
            auth.isOwner
          );
          const rawStack =
            shortErr instanceof Error && shortErr.stack ? ` | ${shortErr.stack}` : "";
          console.error(
            `[ShortModeError] (isOwner=${auth.isOwner}, provider=${auth.provider}) ${redactSecrets(
              `${mapped.debugDetail}${rawStack}`,
              auth.apiKey
            )}`
          );

          if (mapped.errorCode === "QUOTA_EXCEEDED") {
            sendShortTerminalSSE({
              type: "rate_limited",
              retryAfterSeconds: mapped.retryAfterSeconds,
              resetAt: buildRateLimitResetAt(mapped.retryAfterSeconds),
              error: mapped.message,
            });
          } else {
            if (!auth.isOwner && mapped.errorCode === "INVALID_API_KEY") {
              evictUserKeyVerified(auth.provider, auth.apiKey);
            }
            const hideDebug =
              mapped.errorCode === "INVALID_API_KEY" ||
              mapped.errorCode === "OWNER_KEY_INVALID";
            sendShortTerminalSSE({
              type: "error",
              error: mapped.message,
              ...(hideDebug ? {} : { debugDetail: mapped.debugDetail }),
              errorCode: mapped.errorCode,
            });
          }
        } finally {
          clearInterval(keepAliveTimer);
          if (!clientDisconnected && !terminalEventSent && !res.writableEnded) {
            sendSSE({
              type: "error",
              error: "Failed to generate notes. Please check your input and try again.",
              debugDetail:
                "StreamError: Short video handler exited before sending a final done or error event.",
            });
          }
          if (!res.writableEnded) {
            res.end();
          }
        }
        return;
      }

      // 2. Long video flow: works strictly from pasted transcript with any supported provider
      sendSSE({
        type: "progress",
        stage: "inspecting",
        message: "Cleaning and preparing transcript...",
      });

      const canonicalUrl = videoIdFromUrl
        ? `https://www.youtube.com/watch?v=${videoIdFromUrl}`
        : "";
      const thumbnailUrl = videoIdFromUrl
        ? `https://i.ytimg.com/vi/${videoIdFromUrl}/hqdefault.jpg`
        : "";

      const videoInfoPromise =
        videoIdFromUrl && canonicalUrl
          ? fetchYouTubeVideoInfo(
              videoIdFromUrl,
              canonicalUrl,
              requestAbortController.signal
            ).catch(() => ({} as YouTubeVideoInfo))
          : Promise.resolve({} as YouTubeVideoInfo);

      const transcriptPayload = parsePastedTranscript(rawPastedTranscript);
      if (transcriptPayload.segments.length === 0) {
        sendSSE({
          type: "error",
          error:
            "Could not find readable caption text in the pasted transcript. Please check and paste again.",
          debugDetail: "ValidationError: Parsed 0 valid segments from pasted transcript.",
        });
        res.end();
        return;
      }

      const contentHash = hashTextSha256(rawPastedTranscript);
      const effectiveCacheKey =
        requestedCacheKey ?? `paste_${contentHash}_${notesLanguage}`;
      const pseudoVideoId = videoIdFromUrl ?? `paste_${contentHash.slice(0, 11)}`;

      const videoInfo = await videoInfoPromise;
      if (isAborted()) return;

      const resolvedTitle = rawCustomTitle || videoInfo.title || "Long Video Transcript Notes";

      const chunks = splitTranscriptIntoChunks(transcriptPayload, videoInfo.durationSeconds);
      setServerChunkCache(effectiveCacheKey, chunks);

      sendSSE({
        type: "progress",
        stage: "transcript_ready",
        message: "Transcript cleaned and ready",
        totalChunks: chunks.length,
        durationSeconds: videoInfo.durationSeconds,
      });

      sendSSE({
        type: "long_init",
        videoId: pseudoVideoId,
        canonicalUrl,
        thumbnailUrl,
        videoTitle: resolvedTitle,
        channelName: videoInfo.authorName,
        durationSeconds: videoInfo.durationSeconds ?? 0,
        mode: "long",
        totalChunks: chunks.length,
        chunkCacheKey: effectiveCacheKey,
        notesLanguage,
        chunkRanges: chunks.map((c) => ({
          index: c.index,
          startLabel: c.startLabel,
          endLabel: c.endLabel,
        })),
      });

      let fatalChunkError: {
        message: string;
        debugDetail?: string;
        errorCode?:
          | "AUTH_REQUIRED"
          | "INVALID_API_KEY"
          | "QUOTA_EXCEEDED"
          | "SERVICE_OVERLOADED"
          | "OWNER_KEY_INVALID";
      } | null = null;

      let rateLimitedInfo: {
        retryAfterSeconds?: number;
        resetAt: string | null;
        error: string;
      } | null = null;

      for (const chunk of chunks) {
        if (isAborted()) return;

        const cached = cachedChunkMap.get(chunk.index);
        if (
          cached &&
          cached.startLabel === chunk.startLabel &&
          cached.endLabel === chunk.endLabel
        ) {
          sendSSE({
            type: "chunk_cached",
            chunkIndex: chunk.index,
            startLabel: chunk.startLabel,
            endLabel: chunk.endLabel,
          });
          continue;
        }

        sendSSE({
          type: "progress",
          stage: "chunk",
          message: `Processing part ${chunk.index + 1} of ${chunks.length}...`,
          currentChunk: chunk.index + 1,
          totalChunks: chunks.length,
          durationSeconds: videoInfo.durationSeconds,
        });

        try {
          const { chunkResult } = await processSingleTranscriptChunk(
            auth,
            chunk,
            notesLanguage,
            activeOwnerModel,
            ({ fallbackModel, reason }) => {
              if (reason === "rate_limit") {
                activeOwnerModel = fallbackModel;
              }
              sendSSE({
                type: "progress",
                stage: "chunk",
                message:
                  reason === "rate_limit"
                    ? `Rate limit reached — processing part ${chunk.index + 1} of ${chunks.length}...`
                    : `AI service is busy, processing part ${chunk.index + 1} of ${chunks.length}...`,
                currentChunk: chunk.index + 1,
                totalChunks: chunks.length,
                durationSeconds: videoInfo.durationSeconds,
              });
            },
            (info) => {
              sendSSE({
                type: "rate_limit_wait",
                waitSeconds: info.waitSeconds,
                resetAt: info.resetAt,
              });
            },
            requestAbortController.signal,
            (info) => {
              sendSSE({
                type: "progress",
                stage: "chunk",
                retryAttempt: info.attempt,
                retryMax: info.maxAttempts,
                message: `AI service is busy, retrying (${info.attempt} of ${info.maxAttempts})...`,
                currentChunk: chunk.index + 1,
                totalChunks: chunks.length,
                durationSeconds: videoInfo.durationSeconds,
              });
            }
          );

          if (isAborted()) return;

          sendSSE({
            type: "chunk_done",
            chunk: chunkResult,
          });
        } catch (chunkErr: unknown) {
          if (isAborted() || isAbortError(chunkErr)) {
            return;
          }
          const mappedErr = mapProviderError(
            chunkErr,
            auth.apiKey,
            auth.provider,
            auth.isOwner
          );
          console.error(
            `Chunk ${chunk.index} failed (provider=${auth.provider}, model=${mappedErr.model ?? "unknown"}, status=${mappedErr.status}): ${redactSecrets(mappedErr.debugDetail, auth.apiKey)}`
          );

          if (mappedErr.errorCode === "QUOTA_EXCEEDED") {
            rateLimitedInfo = {
              retryAfterSeconds: mappedErr.retryAfterSeconds,
              resetAt: buildRateLimitResetAt(mappedErr.retryAfterSeconds),
              error: mappedErr.message,
            };
            break;
          }

          if (
            (!auth.isOwner && mappedErr.errorCode === "INVALID_API_KEY") ||
            (auth.isOwner && mappedErr.errorCode === "OWNER_KEY_INVALID")
          ) {
            if (!auth.isOwner && mappedErr.errorCode === "INVALID_API_KEY") {
              evictUserKeyVerified(auth.provider, auth.apiKey);
            }
            fatalChunkError = {
              message: mappedErr.message,
              errorCode: mappedErr.errorCode,
            };
            break;
          }

          if (mappedErr.errorCode === "SERVICE_OVERLOADED") {
            fatalChunkError = {
              message: mappedErr.message,
              debugDetail: mappedErr.debugDetail,
              errorCode: "SERVICE_OVERLOADED",
            };
            break;
          }

          sendSSE({
            type: "chunk_failed",
            chunkIndex: chunk.index,
            startLabel: chunk.startLabel,
            endLabel: chunk.endLabel,
            error: mappedErr.message,
            debugDetail: mappedErr.debugDetail,
          });
        }
      }

      if (rateLimitedInfo) {
        sendSSE({
          type: "rate_limited",
          retryAfterSeconds: rateLimitedInfo.retryAfterSeconds,
          resetAt: rateLimitedInfo.resetAt,
          error: rateLimitedInfo.error,
        });
        res.end();
        return;
      }

      if (fatalChunkError) {
        sendSSE({
          type: "error",
          error: fatalChunkError.message,
          ...(fatalChunkError.debugDetail
            ? { debugDetail: fatalChunkError.debugDetail }
            : {}),
          errorCode: fatalChunkError.errorCode,
        });
        res.end();
        return;
      }

      if (isAborted()) return;
      sendSSE({ type: "done" });
      res.end();
    } catch (error: unknown) {
      if (clientDisconnected) {
        if (!res.writableEnded) {
          res.end();
        }
        return;
      }
      const mapped = mapProviderError(error, auth.apiKey, auth.provider, auth.isOwner);
      console.error(
        `Error summarizing request (provider=${auth.provider}, model=${mapped.model ?? "unknown"}, status=${mapped.status}): ${redactSecrets(mapped.debugDetail, auth.apiKey)}`
      );
      if (mapped.errorCode === "QUOTA_EXCEEDED") {
        sendSSE({
          type: "rate_limited",
          retryAfterSeconds: mapped.retryAfterSeconds,
          resetAt: buildRateLimitResetAt(mapped.retryAfterSeconds),
          error: mapped.message,
        });
      } else {
        if (!auth.isOwner && mapped.errorCode === "INVALID_API_KEY") {
          evictUserKeyVerified(auth.provider, auth.apiKey);
        }
        const hideDebug =
          mapped.errorCode === "INVALID_API_KEY" ||
          mapped.errorCode === "OWNER_KEY_INVALID";
        sendSSE({
          type: "error",
          error: mapped.message,
          ...(hideDebug ? {} : { debugDetail: mapped.debugDetail }),
          errorCode: mapped.errorCode,
        });
      }
      if (!res.writableEnded) {
        res.end();
      }
    } finally {
      clearInterval(keepAliveTimer);
    }
  });

  app.post("/api/retry-chunk", async (req: Request, res: Response) => {
    const rate = generateRateLimiter(getClientIp(req));
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        errorCode: "QUOTA_EXCEEDED",
        retryAfterSeconds: rate.retryAfterSeconds,
        resetAt: buildRateLimitResetAt(rate.retryAfterSeconds),
        error: "Too many requests. Please wait a while and try again.",
      });
      return;
    }

    const authResolution = resolveRequestAuth(req);
    if (!authResolution.authorized) {
      res.status(authResolution.status).json({
        errorCode: authResolution.errorCode,
        error: authResolution.message,
      });
      return;
    }
    const auth = authResolution.auth;

    if (auth.isOwner && !verifyOwnerCsrf(req)) {
      res.status(403).json({
        error: "CSRF check failed.",
      });
      return;
    }

    if (!auth.isOwner) {
      const keyCheck = await ensureVerifiedUserKey(auth);
      if (!keyCheck.ok) {
        res.status(keyCheck.status).json({
          errorCode: keyCheck.errorCode,
          error: keyCheck.message,
        });
        return;
      }
    }

    const chunkIndex = req.body?.chunkIndex;
    const notesLanguage = normalizeNotesLanguage(req.body?.notesLanguage);
    const rawUrl = typeof req.body?.url === "string" ? req.body.url : "";
    const videoId = rawUrl ? extractYouTubeVideoId(rawUrl) : null;
    const rawPastedTranscript =
      typeof req.body?.pastedTranscript === "string" ? req.body.pastedTranscript.trim() : "";

    const requestedCacheKey =
      typeof req.body?.chunkCacheKey === "string" &&
      /^[a-zA-Z0-9_-]{8,100}$/.test(req.body.chunkCacheKey)
        ? req.body.chunkCacheKey
        : videoId ??
          (rawPastedTranscript ? `paste_${hashTextSha256(rawPastedTranscript)}_${notesLanguage}` : "");

    if (
      !requestedCacheKey ||
      typeof chunkIndex !== "number" ||
      !Number.isInteger(chunkIndex) ||
      chunkIndex < 0
    ) {
      res.status(400).json({
        error: "Invalid chunk retry request.",
        debugDetail: "ValidationError: Missing chunkCacheKey or invalid chunkIndex.",
      });
      return;
    }

    try {
      let chunks = getServerChunkCache(requestedCacheKey);

      if (!chunks) {
        if (!rawPastedTranscript) {
          res.status(422).json({
            error: "Transcript cache expired. Please re-submit the pasted transcript to retry.",
            debugDetail: "CacheMissError: No cached chunks or pastedTranscript provided for retry.",
          });
          return;
        }
        const durationSeconds = videoId ? await fetchYouTubeDurationSeconds(videoId) : undefined;
        const payload = parsePastedTranscript(rawPastedTranscript);
        chunks = splitTranscriptIntoChunks(payload, durationSeconds);
        setServerChunkCache(requestedCacheKey, chunks);
      }

      const targetChunk = chunks[chunkIndex];
      if (!targetChunk) {
        res.status(404).json({
          error: "Requested transcript chunk could not be found.",
          debugDetail: `NotFoundError: Chunk index ${chunkIndex} out of bounds (total ${chunks.length}).`,
        });
        return;
      }

      const { chunkResult } = await processSingleTranscriptChunk(
        auth,
        targetChunk,
        notesLanguage,
        OWNER_PRIMARY_MODEL
      );
      res.json({ chunk: chunkResult });
    } catch (error: unknown) {
      const mapped = mapProviderError(error, auth.apiKey, auth.provider, auth.isOwner);
      console.error(
        `Error retrying chunk (provider=${auth.provider}, model=${mapped.model ?? "unknown"}, status=${mapped.status}): ${redactSecrets(mapped.debugDetail, auth.apiKey)}`
      );
      if (!auth.isOwner && mapped.errorCode === "INVALID_API_KEY") {
        evictUserKeyVerified(auth.provider, auth.apiKey);
      }
      const hideDebug =
        mapped.errorCode === "QUOTA_EXCEEDED" ||
        mapped.errorCode === "INVALID_API_KEY" ||
        mapped.errorCode === "OWNER_KEY_INVALID";
      res.status(mapped.status).json({
        errorCode: mapped.errorCode,
        retryAfterSeconds: mapped.retryAfterSeconds,
        resetAt:
          mapped.errorCode === "QUOTA_EXCEEDED"
            ? buildRateLimitResetAt(mapped.retryAfterSeconds)
            : undefined,
        error: mapped.message,
        ...(hideDebug ? {} : { debugDetail: mapped.debugDetail }),
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*all", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
