export type NotesLanguage = "hinglish" | "english";
export type UiLanguage = "en" | "hi";
export type VideoMode = "short" | "long";
export type AiProviderId =
  | "gemini"
  | "openai"
  | "anthropic"
  | "openrouter"
  | "groq";

export interface NoteSection {
  heading: string;
  timestamp?: string;
  points: string[];
}

export interface KeyTerm {
  term: string;
  meaning: string;
}

export interface ChunkNoteResult {
  index: number;
  startLabel: string;
  endLabel: string;
  summary: string;
  importantNotes: NoteSection[];
  keyTakeaways: string[];
  keyTerms: KeyTerm[];
  status: "done" | "failed" | "retrying";
  error?: string;
  debugDetail?: string;
}

export interface VideoNotesResult {
  id: string;
  videoId: string;
  canonicalUrl: string;
  thumbnailUrl: string;
  channelName?: string;
  durationSeconds?: number;
  mode?: VideoMode;
  isLongTranscriptMode?: boolean;
  totalChunks?: number;
  notesLanguage?: NotesLanguage;
  videoTitle: string;
  tldr: string;
  summary: string;
  importantNotes: NoteSection[];
  keyTakeaways: string[];
  keyTerms: KeyTerm[];
  chunks?: ChunkNoteResult[];
  chunkCacheKey?: string;
  isPartial?: boolean;
  stoppedAtPart?: number;
  createdAt: string;
}

export type SummarizeSSEEvent =
  | {
      type: "progress";
      stage: "inspecting" | "analyzing" | "transcript_ready" | "chunk" | "summary";
      message: string;
      currentChunk?: number;
      totalChunks?: number;
      durationSeconds?: number;
      retryAttempt?: number;
      retryMax?: number;
    }
  | {
      type: "long_init";
      videoId: string;
      canonicalUrl: string;
      thumbnailUrl: string;
      videoTitle: string;
      channelName?: string;
      durationSeconds: number;
      mode?: VideoMode;
      totalChunks: number;
      chunkCacheKey?: string;
      notesLanguage?: NotesLanguage;
      chunkRanges: Array<{ index: number; startLabel: string; endLabel: string }>;
    }
  | {
      type: "chunk_done";
      chunk: Omit<ChunkNoteResult, "status" | "error">;
    }
  | {
      type: "chunk_cached";
      chunkIndex: number;
      startLabel: string;
      endLabel: string;
    }
  | {
      type: "chunk_failed";
      chunkIndex: number;
      startLabel: string;
      endLabel: string;
      error: string;
      debugDetail?: string;
    }
  | {
      type: "overall_summary";
      videoTitle?: string;
      tldr: string;
      summary: string;
    }
  | {
      type: "rate_limit_wait";
      waitSeconds: number;
      resetAt: string;
      message?: string;
    }
  | {
      type: "rate_limited";
      retryAfterSeconds?: number;
      resetAt?: string | null;
      error: string;
    }
  | {
      type: "result";
      data: VideoNotesResult;
    }
  | {
      type: "done";
    }
  | {
      type: "error";
      error: string;
      debugDetail?: string;
      errorCode?:
        | "AUTH_REQUIRED"
        | "OWNER_ACCESS_DISABLED"
        | "INVALID_API_KEY"
        | "QUOTA_EXCEEDED"
        | "PROVIDER_KEY_MISMATCH"
        | "SERVICE_OVERLOADED"
        | "OWNER_KEY_INVALID";
    };

export interface OwnerProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface OwnerSessionState {
  loading: boolean;
  loggedIn: boolean;
  owner: OwnerProfile | null;
  ownerAccessEnabled: boolean;
  hasServerKey?: boolean;
}

export type AutoResumeMode = "manual" | "auto";

export interface PausedJobState {
  id: string;
  mode: VideoMode;
  url?: string;
  videoId?: string;
  customTitle?: string;
  transcriptHash?: string;
  notesLanguage: NotesLanguage;
  partialNoteId?: string;
  completedChunkCount: number;
  totalChunks?: number;
  hasPartialProgress: boolean;
  resetAt: string | null;
  autoResume: AutoResumeMode;
  unknownRetryCount: number;
  pausedAt: string;
  reopened?: boolean;
}
