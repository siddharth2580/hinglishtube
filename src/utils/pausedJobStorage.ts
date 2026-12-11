import type { ChunkNoteResult, PausedJobState, VideoMode } from "../types";

const PAUSED_JOBS_STORAGE_KEY = "hinglishtube_paused_jobs_v1";
const PAUSED_TRANSCRIPT_PREFIX = "hinglishtube_paused_transcript_v1_";

type PausedJobsMap = Partial<Record<VideoMode, PausedJobState>>;

export const MAX_UNKNOWN_AUTO_RETRIES = 10;
export const UNKNOWN_RESET_RETRY_INTERVAL_MS = 2 * 60 * 1000;

function readPausedJobsMap(): PausedJobsMap {
  try {
    const raw = localStorage.getItem(PAUSED_JOBS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as PausedJobsMap;
  } catch {
    return {};
  }
}

function writePausedJobsMap(map: PausedJobsMap): void {
  try {
    if (!map.short && !map.long) {
      localStorage.removeItem(PAUSED_JOBS_STORAGE_KEY);
    } else {
      localStorage.setItem(PAUSED_JOBS_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore localStorage quota errors
  }
}

export function loadPausedJobs(markReopened = false): PausedJobsMap {
  const raw = readPausedJobsMap();
  const result: PausedJobsMap = {};

  for (const mode of ["short", "long"] as const) {
    const job = raw[mode];
    if (
      job &&
      typeof job.id === "string" &&
      job.mode === mode &&
      (job.notesLanguage === "hinglish" || job.notesLanguage === "english")
    ) {
      result[mode] = markReopened ? { ...job, reopened: true } : job;
    }
  }

  return result;
}

export function savePausedJob(
  job: PausedJobState,
  pausedTranscriptText?: string
): void {
  const current = readPausedJobsMap();
  const sanitized: PausedJobState = {
    id: job.id,
    mode: job.mode,
    ...(job.url ? { url: job.url } : {}),
    ...(job.videoId ? { videoId: job.videoId } : {}),
    ...(job.customTitle ? { customTitle: job.customTitle } : {}),
    ...(job.transcriptHash ? { transcriptHash: job.transcriptHash } : {}),
    notesLanguage: job.notesLanguage,
    ...(job.partialNoteId ? { partialNoteId: job.partialNoteId } : {}),
    completedChunkCount: Math.max(0, job.completedChunkCount),
    ...(typeof job.totalChunks === "number" ? { totalChunks: job.totalChunks } : {}),
    hasPartialProgress: Boolean(job.hasPartialProgress),
    resetAt: job.resetAt ?? null,
    autoResume: job.autoResume === "auto" ? "auto" : "manual",
    unknownRetryCount: Math.max(0, job.unknownRetryCount || 0),
    pausedAt: job.pausedAt || new Date().toISOString(),
    ...(job.reopened ? { reopened: true } : {}),
  };

  current[job.mode] = sanitized;
  writePausedJobsMap(current);

  if (job.mode === "long" && job.transcriptHash && pausedTranscriptText) {
    try {
      localStorage.setItem(
        `${PAUSED_TRANSCRIPT_PREFIX}${job.transcriptHash}`,
        pausedTranscriptText
      );
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function clearPausedJob(mode: VideoMode, transcriptHash?: string): void {
  const current = readPausedJobsMap();
  const targetHash = transcriptHash ?? current[mode]?.transcriptHash;
  delete current[mode];
  writePausedJobsMap(current);

  if (mode === "long" && targetHash) {
    // Only delete if the other mode wouldn't use it (long-only anyway)
    try {
      localStorage.removeItem(`${PAUSED_TRANSCRIPT_PREFIX}${targetHash}`);
    } catch {
      // Ignore storage errors
    }
  }
}

export function loadPausedTranscript(transcriptHash: string): string | null {
  if (!transcriptHash) return null;
  try {
    return localStorage.getItem(`${PAUSED_TRANSCRIPT_PREFIX}${transcriptHash}`);
  } catch {
    return null;
  }
}

export function buildClientOverallSummary(
  chunks: ChunkNoteResult[]
): { tldr: string; summary: string } {
  const finishedSummaries = [...chunks]
    .filter((c) => c.status === "done" && typeof c.summary === "string" && c.summary.trim().length > 0)
    .sort((a, b) => a.index - b.index)
    .map((c) => c.summary.trim());

  if (finishedSummaries.length === 0) {
    return { tldr: "", summary: "" };
  }

  const combinedSummary = finishedSummaries.join("\n\n");
  const firstText = finishedSummaries[0] ?? "";
  const firstSentenceMatch = firstText.match(/^[^.!?\n]+(?:[.!?]+|$)/);
  let tldr = (firstSentenceMatch?.[0] ?? firstText).replace(/\s+/g, " ").trim();
  if (tldr.length > 220) {
    tldr = `${tldr.slice(0, 217).trimEnd()}...`;
  }

  return {
    tldr,
    summary: combinedSummary,
  };
}

export function formatCountdownDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}
