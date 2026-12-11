import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  Link2,
  Loader2,
  Menu,
  Moon,
  RotateCw,
  Square,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { ApiKeyModal } from "./components/ApiKeyModal";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { Footer } from "./components/Footer";
import { NotesCard } from "./components/NotesCard";
import { RateLimitBanner } from "./components/RateLimitBanner";
import { Toast } from "./components/Toast";
import type { ToastState } from "./components/Toast";
import { TRANSLATIONS } from "./i18n";
import { FaqPage } from "./pages/FaqPage";
import { AboutPage, PrivacyPage, TermsPage } from "./pages/InfoPages";
import { NotFoundPage } from "./pages/NotFoundPage";
import { NoteDetailPage } from "./pages/NoteDetailPage";
import { OwnerPortalPage } from "./pages/OwnerPortalPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SavedNotesPage } from "./pages/SavedNotesPage";
import type {
  AutoResumeMode,
  ChunkNoteResult,
  NotesLanguage,
  OwnerSessionState,
  PausedJobState,
  SummarizeSSEEvent,
  UiLanguage,
  VideoMode,
  VideoNotesResult,
} from "./types";
import {
  PROVIDER_LABEL_MAP,
  buildAuthHeaders,
  hasUserApiKey,
  loadStoredCredentials,
  removeUserApiKey,
  validateKeyMatchesProvider,
} from "./utils/apiKeyStorage";
import type { StoredCredentials } from "./utils/apiKeyStorage";
import { normalizeNoteRecord, resolveNoteMode } from "./utils/noteExport";
import {
  MAX_UNKNOWN_AUTO_RETRIES,
  UNKNOWN_RESET_RETRY_INTERVAL_MS,
  buildClientOverallSummary,
  clearPausedJob,
  formatCountdownDuration,
  loadPausedJobs,
  loadPausedTranscript,
  savePausedJob,
} from "./utils/pausedJobStorage";

const STORAGE_KEY = "hinglishtube_saved_notes_v1";
const THEME_KEY = "hinglishtube_theme_v1";
const UI_LANG_KEY = "hinglishtube_ui_lang_v1";
const CHUNK_CACHE_PREFIX = "hinglishtube_chunk_";
const RESUME_TRANSCRIPT_PREFIX = "hinglishtube_resume_";
const MIN_TRANSCRIPT_CHARS = 200;

const SAMPLE_VIDEOS = [
  {
    label: "Fireship: TypeScript in 100s",
    url: "https://www.youtube.com/watch?v=zQnBQ4tB3ZA",
  },
  {
    label: "Fireship: React in 100s",
    url: "https://www.youtube.com/watch?v=Tn6-PIqc4UM",
  },
  {
    label: "OOP Simplified",
    url: "https://www.youtube.com/watch?v=pTB0EiLXUC8",
  },
];

async function computeTextHashKey(
  rawText: string,
  notesLanguage: NotesLanguage
): Promise<string> {
  const normalized = rawText.trim();
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const encoded = new TextEncoder().encode(normalized);
      const digest = await crypto.subtle.digest("SHA-256", encoded);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 24);
      return `paste_${hex}_${notesLanguage}`;
    }
  } catch {
    // Fall back to deterministic FNV-1a hash
  }

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `paste_${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0)
    .toString(16)
    .padStart(8, "0")}_${notesLanguage}`;
}

function getChunkCacheKey(namespaceKey: string, chunkIndex: number): string {
  return `${CHUNK_CACHE_PREFIX}${namespaceKey}_${chunkIndex}`;
}

function loadCachedChunks(namespaceKey: string): ChunkNoteResult[] {
  const results: ChunkNoteResult[] = [];
  try {
    const prefix = `${CHUNK_CACHE_PREFIX}${namespaceKey}_`;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as ChunkNoteResult;
      if (parsed && typeof parsed.index === "number" && parsed.status === "done") {
        results.push(parsed);
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return results.sort((a, b) => a.index - b.index);
}

function saveChunkToCache(namespaceKey: string, chunk: ChunkNoteResult) {
  if (chunk.status !== "done") return;
  try {
    localStorage.setItem(getChunkCacheKey(namespaceKey, chunk.index), JSON.stringify(chunk));
  } catch {
    // Ignore storage quota errors
  }
}

function saveResumeTranscript(namespaceKey: string, text: string) {
  try {
    sessionStorage.setItem(`${RESUME_TRANSCRIPT_PREFIX}${namespaceKey}`, text);
  } catch {
    // Ignore sessionStorage quota errors
  }
}

function loadResumeTranscript(namespaceKey: string): string | null {
  try {
    return sessionStorage.getItem(`${RESUME_TRANSCRIPT_PREFIX}${namespaceKey}`);
  } catch {
    return null;
  }
}

function loadSavedNotes(): VideoNotesResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeNoteRecord) : [];
  } catch {
    return [];
  }
}

function isSingleValidYouTubeUrl(rawInput: string): boolean {
  const trimmed = rawInput.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;

    const host = parsed.hostname.toLowerCase().replace(/^(?:www|m|music)\./, "");
    if (host === "youtu.be") {
      const segments = parsed.pathname.split("/").filter(Boolean);
      return segments.length === 1 && /^[a-zA-Z0-9_-]{11}$/.test(segments[0]);
    }

    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (parsed.pathname === "/watch") {
        const v = parsed.searchParams.get("v") ?? "";
        return /^[a-zA-Z0-9_-]{11}$/.test(v);
      }
      return /^\/(?:shorts|embed)\/[a-zA-Z0-9_-]{11}\/?$/i.test(parsed.pathname);
    }

    return false;
  } catch {
    return false;
  }
}

function looksLikeTranscriptInShortMode(rawInput: string): boolean {
  const trimmed = rawInput.trim();
  if (!trimmed) return false;
  if (/\r|\n/.test(trimmed)) return true;
  if (trimmed.length > 300) return true;

  const hasYouTubeOrHttpUrl = /(?:https?:\/\/|youtube\.com|youtu\.be)/i.test(trimmed);
  if (!hasYouTubeOrHttpUrl) {
    const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
    if (wordCount >= 6 || /\d{1,2}:\d{2}/.test(trimmed)) {
      return true;
    }
  }
  return false;
}

function looksLikeUrlInLongMode(rawInput: string): boolean {
  const trimmed = rawInput.trim();
  if (!trimmed) return false;
  if (isSingleValidYouTubeUrl(trimmed)) return true;

  const hasUrlSignal = /(?:https?:\/\/|(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/)/i.test(
    trimmed
  );
  if (!hasUrlSignal) return false;

  const remainder = trimmed
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/\S*/gi, "")
    .trim();

  return remainder.length < 30;
}

function loadInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark") return true;
    if (saved === "light") return false;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  } catch {
    return false;
  }
}

function loadInitialUiLang(): UiLanguage {
  try {
    const saved = localStorage.getItem(UI_LANG_KEY);
    if (saved === "hi") return "hi";
    return "en";
  } catch {
    return "en";
  }
}

function formatPreviewDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}

interface ProgressState {
  message: string;
  currentChunk?: number;
  totalChunks?: number;
  rateLimitWaitResetAt?: string | null;
}

interface ErrorState {
  message: string;
  debugDetail?: string;
  needsApiKeyAction?: boolean;
  isOwnerAccessDisabled?: boolean;
  isOwnerKeyInvalid?: boolean;
  canRetry?: boolean;
}

interface ModeRunState {
  loading: boolean;
  progress: ProgressState | null;
  error: ErrorState | null;
  showDebugDetail: boolean;
  result: VideoNotesResult | null;
  stoppedMessage: string | null;
  pausedJob: PausedJobState | null;
}

function createInitialModeRunState(
  pausedJob: PausedJobState | null = null,
  result: VideoNotesResult | null = null
): ModeRunState {
  return {
    loading: false,
    progress: null,
    error: null,
    showDebugDetail: false,
    result,
    stoppedMessage: null,
    pausedJob,
  };
}

type ConfirmActionState =
  | { type: "delete_one"; note: VideoNotesResult }
  | { type: "clear_all" }
  | null;

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const [uiLang, setUiLang] = useState<UiLanguage>(() => loadInitialUiLang());
  const t = TRANSLATIONS[uiLang];

  const initialSavedNotes = useMemo(() => loadSavedNotes(), []);
  const initialPausedJobs = useMemo(() => loadPausedJobs(true), []);

  const [mode, setMode] = useState<VideoMode>(() =>
    !initialPausedJobs.short && initialPausedJobs.long ? "long" : "short"
  );
  const [notesLanguage, setNotesLanguage] = useState<NotesLanguage>("hinglish");

  const [urlInput, setUrlInput] = useState(
    () => initialPausedJobs.short?.url ?? ""
  );
  const [shortInputError, setShortInputError] = useState<string | null>(null);
  const [videoTitleInput, setVideoTitleInput] = useState(
    () => initialPausedJobs.long?.customTitle ?? ""
  );
  const [pastedTranscript, setPastedTranscript] = useState(() => {
    const hash = initialPausedJobs.long?.transcriptHash;
    return hash ? loadPausedTranscript(hash) ?? "" : "";
  });
  const [pastedError, setPastedError] = useState<string | null>(null);

  const [shortRun, setShortRun] = useState<ModeRunState>(() =>
    createInitialModeRunState(initialPausedJobs.short ?? null, null)
  );
  const [longRun, setLongRun] = useState<ModeRunState>(() => {
    const pausedLong = initialPausedJobs.long ?? null;
    let restoredPartial: VideoNotesResult | null = null;
    if (pausedLong?.partialNoteId) {
      restoredPartial =
        initialSavedNotes.find((n) => n.id === pausedLong.partialNoteId) ?? null;
    }
    return createInitialModeRunState(pausedLong, restoredPartial);
  });

  const [history, setHistory] = useState<VideoNotesResult[]>(initialSavedNotes);
  const [credentials, setCredentials] = useState<StoredCredentials>(() =>
    loadStoredCredentials()
  );
  const [ownerSession, setOwnerSession] = useState<OwnerSessionState>({
    loading: true,
    loggedIn: false,
    owner: null,
    ownerAccessEnabled: false,
    hasServerKey: false,
  });
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [apiKeyModalNotice, setApiKeyModalNotice] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => loadInitialDarkMode());
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const inputRef = useRef<HTMLInputElement>(null);
  const pastedTextareaRef = useRef<HTMLTextAreaElement>(null);
  const shortAbortRef = useRef<AbortController | null>(null);
  const longAbortRef = useRef<AbortController | null>(null);
  const shortStoppedControllerRef = useRef<AbortController | null>(null);
  const longStoppedControllerRef = useRef<AbortController | null>(null);
  const activePastedMapRef = useRef<Map<string, string>>(new Map());
  const headerRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const historyRef = useRef<VideoNotesResult[]>(history);
  const credentialsRef = useRef<StoredCredentials>(credentials);
  const ownerSessionRef = useRef<OwnerSessionState>(ownerSession);
  const shortRunRef = useRef<ModeRunState>(shortRun);
  const longRunRef = useRef<ModeRunState>(longRun);
  const autoTriggeredKeyRef = useRef<Record<VideoMode, string | null>>({
    short: null,
    long: null,
  });
  const pendingResumeModeRef = useRef<VideoMode | null>(null);
  const tRef = useRef(t);

  historyRef.current = history;
  credentialsRef.current = credentials;
  ownerSessionRef.current = ownerSession;
  shortRunRef.current = shortRun;
  longRunRef.current = longRun;
  tRef.current = t;

  const activeRun = mode === "short" ? shortRun : longRun;

  const hasOwnerServiceAccess = (
    session: OwnerSessionState = ownerSessionRef.current
  ): boolean => session.loggedIn && session.ownerAccessEnabled;

  const canUseGeneration = (
    creds: StoredCredentials = credentialsRef.current,
    session: OwnerSessionState = ownerSessionRef.current
  ): boolean => hasOwnerServiceAccess(session) || hasUserApiKey(creds);

  const showToast = (
    message: string,
    tone: "default" | "error" = "default",
    options?: { actionLabel?: string; actionTo?: string; durationMs?: number }
  ) => {
    setToast({
      message,
      tone,
      actionLabel: options?.actionLabel,
      actionTo: options?.actionTo,
    });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, options?.durationMs ?? (options?.actionTo ? 4500 : 2800));
  };

  useEffect(() => {
    return () => {
      shortAbortRef.current?.abort();
      longAbortRef.current?.abort();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const bootstrapOwnerSession = async () => {
      try {
        const res = await fetch("/api/owner/session", {
          method: "GET",
          credentials: "same-origin",
        });
        const data = (await res.json().catch(() => ({}))) as {
          loggedIn?: boolean;
          owner?: OwnerSessionState["owner"];
          ownerAccessEnabled?: boolean;
          hasServerKey?: boolean;
        };
        if (cancelled) return;
        if (data.loggedIn && data.owner) {
          if (data.ownerAccessEnabled) {
            try {
              await fetch("/api/owner/access-toggle", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                  "Content-Type": "application/json",
                  "X-Requested-With": "HinglishTube",
                },
                body: JSON.stringify({ enabled: false }),
              });
            } catch {
              // Ignore toggle reset error
            }
          }
          if (cancelled) return;
          setOwnerSession({
            loading: false,
            loggedIn: true,
            owner: data.owner,
            ownerAccessEnabled: false,
            hasServerKey: Boolean(data.hasServerKey),
          });
        } else {
          setOwnerSession({
            loading: false,
            loggedIn: false,
            owner: null,
            ownerAccessEnabled: false,
            hasServerKey: false,
          });
        }
      } catch {
        if (!cancelled) {
          setOwnerSession({
            loading: false,
            loggedIn: false,
            owner: null,
            ownerAccessEnabled: false,
            hasServerKey: false,
          });
        }
      }
    };
    void bootstrapOwnerSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(UI_LANG_KEY, uiLang);
    } catch {
      // Ignore storage errors
    }
  }, [uiLang]);

  useEffect(() => {
    try {
      // Keep all saved notes permanently until explicitly deleted by the user
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    setMobileMenuOpen(false);
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [mobileMenuOpen]);

  const sortedHistory = useMemo(() => {
    return [...history].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [history]);

  const modeHistory = useMemo(
    () => sortedHistory.filter((item) => resolveNoteMode(item) === mode),
    [sortedHistory, mode]
  );

  const latestThreeNotes = useMemo(() => modeHistory.slice(0, 3), [modeHistory]);

  const isSameVideoAndLanguage = (
    a: VideoNotesResult,
    b: VideoNotesResult
  ): boolean => {
    if (a.id === b.id) return true;
    const modeA = resolveNoteMode(a);
    const modeB = resolveNoteMode(b);
    if (modeA !== modeB) return false;
    const langA = a.notesLanguage ?? "hinglish";
    const langB = b.notesLanguage ?? "hinglish";
    if (langA !== langB) return false;
    if (a.videoId && b.videoId && a.videoId === b.videoId) return true;
    if (a.chunkCacheKey && b.chunkCacheKey && a.chunkCacheKey === b.chunkCacheKey) {
      return true;
    }
    return false;
  };

  const findExistingMatchId = (
    videoId: string,
    notesLang: NotesLanguage,
    cacheKey: string | undefined,
    targetMode: VideoMode
  ): string | undefined => {
    const match = historyRef.current.find((entry) => {
      if (resolveNoteMode(entry) !== targetMode) return false;
      if ((entry.notesLanguage ?? "hinglish") !== notesLang) return false;
      if (videoId && entry.videoId === videoId) return true;
      if (cacheKey && entry.chunkCacheKey === cacheKey) return true;
      return false;
    });
    return match?.id;
  };

  const upsertHistory = (item: VideoNotesResult): VideoNotesResult => {
    const normalized = normalizeNoteRecord({
      ...item,
      videoTitle: item.videoTitle?.trim() || "Untitled Video Notes",
    });
    const currentList = historyRef.current;
    const existingMatch = currentList.find((entry) =>
      isSameVideoAndLanguage(entry, normalized)
    );
    const resolvedItem: VideoNotesResult = existingMatch
      ? { ...normalized, id: existingMatch.id }
      : normalized;

    const nextList = [
      resolvedItem,
      ...currentList.filter((entry) => !isSameVideoAndLanguage(entry, resolvedItem)),
    ];
    historyRef.current = nextList;
    setHistory(nextList);
    return resolvedItem;
  };

  const notifyAutoSaved = (savedNote: VideoNotesResult) => {
    const labels = tRef.current.home;
    showToast(labels.savedToast, "default", {
      actionLabel: labels.savedToastView,
      actionTo: `/notes/${encodeURIComponent(savedNote.id)}`,
      durationMs: 4500,
    });
  };

  const handleImportNotes = (
    imported: VideoNotesResult[]
  ): { added: number; skipped: number } => {
    const existingIds = new Set(history.map((n) => n.id));
    const toAdd: VideoNotesResult[] = [];
    let skipped = 0;

    for (const rawItem of imported) {
      const normalized = normalizeNoteRecord(rawItem);
      if (existingIds.has(normalized.id)) {
        skipped += 1;
        continue;
      }
      existingIds.add(normalized.id);
      toAdd.push(normalized);
    }

    if (toAdd.length > 0) {
      setHistory((prev) => [...toAdd, ...prev]);
    }

    return { added: toAdd.length, skipped };
  };

  const resetHomeWorkspace = () => {
    shortAbortRef.current?.abort();
    shortAbortRef.current = null;
    longAbortRef.current?.abort();
    longAbortRef.current = null;
    setShortRun(createInitialModeRunState());
    setLongRun(createInitialModeRunState());
    setUrlInput("");
    setShortInputError(null);
    setVideoTitleInput("");
    setPastedTranscript("");
    setPastedError(null);
    setMobileMenuOpen(false);
    navigate("/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleOwnerAccess = async (explicitNext?: boolean) => {
    const currentSession = ownerSessionRef.current;
    if (!currentSession.loggedIn) return;
    const nextEnabled =
      typeof explicitNext === "boolean"
        ? explicitNext
        : !currentSession.ownerAccessEnabled;

    try {
      const res = await fetch("/api/owner/access-toggle", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({ enabled: nextEnabled }),
      });

      if (res.status === 401) {
        const clearedSession: OwnerSessionState = {
          loading: false,
          loggedIn: false,
          owner: null,
          ownerAccessEnabled: false,
          hasServerKey: false,
        };
        ownerSessionRef.current = clearedSession;
        setOwnerSession(clearedSession);
        return;
      }

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        owner?: OwnerSessionState["owner"];
        ownerAccessEnabled?: boolean;
        hasServerKey?: boolean;
      };

      if (res.ok && data.ok) {
        const updated: OwnerSessionState = {
          loading: false,
          loggedIn: true,
          owner: data.owner ?? currentSession.owner,
          ownerAccessEnabled: Boolean(data.ownerAccessEnabled),
          hasServerKey:
            typeof data.hasServerKey === "boolean"
              ? data.hasServerKey
              : currentSession.hasServerKey,
        };
        ownerSessionRef.current = updated;
        setOwnerSession(updated);

        if (updated.ownerAccessEnabled) {
          setShortRun((prev) =>
            prev.error?.isOwnerAccessDisabled ? { ...prev, error: null } : prev
          );
          setLongRun((prev) =>
            prev.error?.isOwnerAccessDisabled ? { ...prev, error: null } : prev
          );
          const pendingMode = pendingResumeModeRef.current;
          if (pendingMode) {
            pendingResumeModeRef.current = null;
            window.setTimeout(() => {
              void resumePausedJob(pendingMode, false);
            }, 80);
          }
        }

        showToast(
          updated.ownerAccessEnabled
            ? tRef.current.nav.ownerAccessEnabledToast
            : tRef.current.nav.ownerAccessDisabledToast
        );
      }
    } catch {
      showToast(tRef.current.ownerPortal.networkError, "error");
    }
  };

  const resetLocalOwnerState = () => {
    const clearedSession: OwnerSessionState = {
      loading: false,
      loggedIn: false,
      owner: null,
      ownerAccessEnabled: false,
      hasServerKey: false,
    };
    ownerSessionRef.current = clearedSession;
    setOwnerSession(clearedSession);
    setShortRun((prev) =>
      prev.error?.isOwnerAccessDisabled || prev.error?.isOwnerKeyInvalid
        ? { ...prev, error: null }
        : prev
    );
    setLongRun((prev) =>
      prev.error?.isOwnerAccessDisabled || prev.error?.isOwnerKeyInvalid
        ? { ...prev, error: null }
        : prev
    );
  };

  const handleOwnerLogout = async () => {
    try {
      await fetch("/api/owner/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
      });
    } catch {
      // Ignore logout network error
    }

    resetLocalOwnerState();
    showToast(tRef.current.nav.loggedOutToast);
  };

  const generateShortNotes = async (
    targetUrl: string,
    options?: {
      notesLanguageOverride?: NotesLanguage;
      pausedJobMeta?: { autoResume: AutoResumeMode; unknownRetryCount: number };
    }
  ) => {
    if (shortAbortRef.current) {
      return;
    }

    const trimmedUrl = targetUrl.trim();
    if (!trimmedUrl) {
      setShortInputError(t.home.validationEmptyUrl);
      inputRef.current?.focus();
      return;
    }

    if (!isSingleValidYouTubeUrl(trimmedUrl)) {
      const message = looksLikeTranscriptInShortMode(trimmedUrl)
        ? t.home.validationTranscriptInShort
        : t.home.validationInvalidYoutubeUrl;
      setShortInputError(message);
      inputRef.current?.focus();
      return;
    }

    const activeCreds = credentialsRef.current;
    const activeSession = ownerSessionRef.current;
    const usingOwnerServerKey = hasOwnerServiceAccess(activeSession);

    if (!canUseGeneration(activeCreds, activeSession)) {
      if (activeSession.loggedIn && !activeSession.ownerAccessEnabled) {
        setShortRun({
          loading: false,
          progress: null,
          error: {
            message: t.home.ownerAccessDisabledAlert,
            isOwnerAccessDisabled: true,
          },
          showDebugDetail: false,
          result: null,
          stoppedMessage: null,
          pausedJob: null,
        });
        return;
      }

      setShortRun({
        loading: false,
        progress: null,
        error: {
          message: t.home.apiKeyRequiredInline,
          needsApiKeyAction: true,
        },
        showDebugDetail: false,
        result: null,
        stoppedMessage: null,
        pausedJob: null,
      });
      setApiKeyModalOpen(true);
      showToast(t.home.apiKeyRequiredToast);
      return;
    }

    if (usingOwnerServerKey && activeSession.hasServerKey === false) {
      setShortRun({
        loading: false,
        progress: null,
        error: {
          message: t.home.ownerKeyInvalidAlert,
          isOwnerKeyInvalid: true,
        },
        showDebugDetail: false,
        result: null,
        stoppedMessage: null,
        pausedJob: null,
      });
      return;
    }

    if (
      !usingOwnerServerKey &&
      !validateKeyMatchesProvider(activeCreds.provider, activeCreds.apiKey).valid
    ) {
      const mismatchMessage = t.apiKeyModal.providerMismatchError.replace(
        /\{provider\}/g,
        PROVIDER_LABEL_MAP[activeCreds.provider]
      );
      setShortRun({
        loading: false,
        progress: null,
        error: {
          message: mismatchMessage,
          needsApiKeyAction: true,
        },
        showDebugDetail: false,
        result: null,
        stoppedMessage: null,
        pausedJob: null,
      });
      setApiKeyModalOpen(true);
      return;
    }

    if (!usingOwnerServerKey && activeCreds.provider !== "gemini") {
      setShortRun({
        loading: false,
        progress: null,
        error: {
          message: t.home.shortUnsupportedProvider,
          needsApiKeyAction: true,
        },
        showDebugDetail: false,
        result: null,
        stoppedMessage: null,
        pausedJob: null,
      });
      return;
    }

    const controller = new AbortController();
    shortAbortRef.current = controller;

    const runNotesLang = options?.notesLanguageOverride ?? notesLanguage;
    const carriedAutoResume = options?.pausedJobMeta?.autoResume ?? "manual";
    const carriedRetryCount = options?.pausedJobMeta?.unknownRetryCount ?? 0;

    setShortInputError(null);
    setShortRun({
      loading: true,
      progress: { message: t.home.progressDefault, rateLimitWaitResetAt: null },
      error: null,
      showDebugDetail: false,
      result: null,
      stoppedMessage: null,
      pausedJob: null,
    });

    let streamedResult: VideoNotesResult | null = null;
    let autoSavedNotified = false;
    let pausedForRateLimit = false;

    const finalizeShortSave = (note: VideoNotesResult): VideoNotesResult => {
      const saved = upsertHistory(note);
      if (!autoSavedNotified) {
        autoSavedNotified = true;
        notifyAutoSaved(saved);
      }
      return saved;
    };

    const handleShortRateLimited = (resetAt: string | null) => {
      pausedForRateLimit = true;
      const effectiveAuto: AutoResumeMode =
        carriedAutoResume === "auto" &&
        resetAt === null &&
        carriedRetryCount >= MAX_UNKNOWN_AUTO_RETRIES
          ? "manual"
          : carriedAutoResume;

      const paused: PausedJobState = {
        id: `short-${runNotesLang}-${Date.now()}`,
        mode: "short",
        url: trimmedUrl,
        notesLanguage: runNotesLang,
        completedChunkCount: 0,
        hasPartialProgress: false,
        resetAt,
        autoResume: effectiveAuto,
        unknownRetryCount: carriedRetryCount,
        pausedAt: new Date().toISOString(),
      };
      savePausedJob(paused);
      setShortRun((prev) => ({
        ...prev,
        loading: false,
        progress: null,
        error: null,
        pausedJob: paused,
      }));
    };

    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (controller.signal.aborted) {
          return;
        }

        let response: Response;
        try {
          response = await fetch("/api/summarize", {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "HinglishTube",
              ...(usingOwnerServerKey ? {} : buildAuthHeaders(activeCreds)),
            },
            body: JSON.stringify({
              mode: "short",
              url: trimmedUrl,
              notesLanguage: runNotesLang,
            }),
            signal: controller.signal,
          });
        } catch (fetchErr: unknown) {
          const fetchAborted =
            (fetchErr instanceof DOMException && fetchErr.name === "AbortError") ||
            controller.signal.aborted;
          if (fetchAborted) {
            throw fetchErr;
          }
          if (attempt === 0) {
            continue;
          }
          throw fetchErr;
        }

        const contentType = response.headers.get("content-type") ?? "";
        if (!response.ok || contentType.includes("application/json")) {
          const data = (await response.json()) as VideoNotesResult & {
            error?: string;
            debugDetail?: string;
            resetAt?: string | null;
            retryAfterSeconds?: number;
            errorCode?:
              | "AUTH_REQUIRED"
              | "OWNER_ACCESS_DISABLED"
              | "OWNER_KEY_INVALID"
              | "INVALID_API_KEY"
              | "QUOTA_EXCEEDED"
              | "PROVIDER_KEY_MISMATCH"
              | "SERVICE_OVERLOADED";
          };
          if (!response.ok || data.error) {
            if (response.status === 429 || data.errorCode === "QUOTA_EXCEEDED") {
              const resetIso =
                data.resetAt ??
                (typeof data.retryAfterSeconds === "number" && data.retryAfterSeconds > 0
                  ? new Date(Date.now() + data.retryAfterSeconds * 1000).toISOString()
                  : null);
              handleShortRateLimited(resetIso);
              return;
            }
            if (data.errorCode === "OWNER_ACCESS_DISABLED") {
              setShortRun((prev) => ({
                ...prev,
                error: {
                  message: tRef.current.home.ownerAccessDisabledAlert,
                  isOwnerAccessDisabled: true,
                },
              }));
              return;
            }
            if (usingOwnerServerKey && data.errorCode === "OWNER_KEY_INVALID") {
              setOwnerSession((prev) => ({ ...prev, hasServerKey: false }));
              setShortRun((prev) => ({
                ...prev,
                error: {
                  message: tRef.current.home.ownerKeyInvalidAlert,
                  isOwnerKeyInvalid: true,
                },
              }));
              return;
            }
            const isExpiredOrDeletedUserKey =
              !usingOwnerServerKey &&
              (data.errorCode === "INVALID_API_KEY" ||
                ((response.status === 401 || response.status === 403) &&
                  data.errorCode !== "AUTH_REQUIRED" &&
                  data.errorCode !== "PROVIDER_KEY_MISMATCH"));
            if (isExpiredOrDeletedUserKey) {
              const cleared = removeUserApiKey();
              credentialsRef.current = cleared;
              setCredentials(cleared);
              setApiKeyModalNotice(tRef.current.apiKeyModal.expiredOrDeletedNotice);
              setApiKeyModalOpen(true);
              setShortRun((prev) => ({
                ...prev,
                error: {
                  message: tRef.current.apiKeyModal.expiredOrDeletedNotice,
                  needsApiKeyAction: true,
                },
              }));
              return;
            }
            const isAuthIssue =
              response.status === 401 ||
              data.errorCode === "AUTH_REQUIRED" ||
              data.errorCode === "PROVIDER_KEY_MISMATCH";
            const isServiceOverloaded =
              data.errorCode === "SERVICE_OVERLOADED" ||
              response.status === 503 ||
              response.status === 504;
            if (
              data.errorCode === "AUTH_REQUIRED" ||
              data.errorCode === "PROVIDER_KEY_MISMATCH"
            ) {
              setApiKeyModalOpen(true);
            }
            const resolvedErrMsg =
              data.errorCode === "PROVIDER_KEY_MISMATCH"
                ? t.apiKeyModal.providerMismatchError.replace(
                    /\{provider\}/g,
                    PROVIDER_LABEL_MAP[activeCreds.provider]
                  )
                : isServiceOverloaded
                  ? tRef.current.home.serviceBusyError
                  : data.error ||
                    "Could not summarize this video. Please check the link and try again.";
            setShortRun((prev) => ({
              ...prev,
              error: {
                message: resolvedErrMsg,
                debugDetail: data.debugDetail || data.error,
                needsApiKeyAction: isAuthIssue,
                canRetry: isServiceOverloaded,
              },
            }));
            return;
          }
          clearPausedJob("short");
          const normalized = normalizeNoteRecord({ ...data, mode: "short" });
          const saved = finalizeShortSave(normalized);
          setShortRun((prev) => ({ ...prev, result: saved, pausedJob: null }));
          return;
        }

        if (!response.body) {
          if (attempt === 0 && !controller.signal.aborted) {
            continue;
          }
          setShortRun((prev) => ({
            ...prev,
            error: {
              message: "Streaming response unavailable. Please try again.",
              debugDetail: "StreamError: Empty response body from /api/summarize.",
            },
          }));
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let receivedTerminal = false;

        const handleSSEFrame = (rawFrame: string) => {
          const dataLines = rawFrame
            .split("\n")
            .filter((l) => l.startsWith("data:"))
            .map((l) => l.slice(5).trimStart());
          if (dataLines.length === 0) return;

          const payload = dataLines.join("\n").trim();
          if (!payload) return;

          const event = JSON.parse(payload) as SummarizeSSEEvent;

          if (event.type === "progress") {
            const progressMsg =
              typeof event.retryAttempt === "number" &&
              typeof event.retryMax === "number"
                ? tRef.current.home.retryingBusyProgress
                    .replace("{attempt}", String(event.retryAttempt))
                    .replace("{max}", String(event.retryMax))
                : event.message;
            setShortRun((prev) => ({
              ...prev,
              progress: {
                message: progressMsg,
                currentChunk: event.currentChunk,
                totalChunks: event.totalChunks,
                rateLimitWaitResetAt: null,
              },
            }));
          } else if (event.type === "rate_limit_wait") {
            setNowMs(Date.now());
            setShortRun((prev) => ({
              ...prev,
              progress: {
                ...(prev.progress ?? { message: "" }),
                rateLimitWaitResetAt: event.resetAt,
              },
            }));
          } else if (event.type === "rate_limited") {
            receivedTerminal = true;
            handleShortRateLimited(event.resetAt ?? null);
          } else if (event.type === "result") {
            receivedTerminal = true;
            clearPausedJob("short");
            const normalized = normalizeNoteRecord({ ...event.data, mode: "short" });
            const saved = finalizeShortSave(normalized);
            streamedResult = saved;
            setShortRun((prev) => ({ ...prev, result: saved, pausedJob: null }));
          } else if (event.type === "done") {
            receivedTerminal = true;
            clearPausedJob("short");
            if (streamedResult && !autoSavedNotified) {
              const saved = finalizeShortSave(streamedResult);
              streamedResult = saved;
              setShortRun((prev) => ({ ...prev, result: saved, pausedJob: null }));
            }
          } else if (event.type === "error") {
            receivedTerminal = true;
            if (event.errorCode === "OWNER_ACCESS_DISABLED") {
              setShortRun((prev) => ({
                ...prev,
                error: {
                  message: tRef.current.home.ownerAccessDisabledAlert,
                  isOwnerAccessDisabled: true,
                },
              }));
              return;
            }
            if (usingOwnerServerKey && event.errorCode === "OWNER_KEY_INVALID") {
              setOwnerSession((prev) => ({ ...prev, hasServerKey: false }));
              setShortRun((prev) => ({
                ...prev,
                error: {
                  message: tRef.current.home.ownerKeyInvalidAlert,
                  isOwnerKeyInvalid: true,
                },
              }));
              return;
            }
            if (!usingOwnerServerKey && event.errorCode === "INVALID_API_KEY") {
              const cleared = removeUserApiKey();
              credentialsRef.current = cleared;
              setCredentials(cleared);
              setApiKeyModalNotice(tRef.current.apiKeyModal.expiredOrDeletedNotice);
              setApiKeyModalOpen(true);
              setShortRun((prev) => ({
                ...prev,
                error: {
                  message: tRef.current.apiKeyModal.expiredOrDeletedNotice,
                  needsApiKeyAction: true,
                },
              }));
              return;
            }
            const isAuthIssue =
              event.errorCode === "AUTH_REQUIRED" ||
              event.errorCode === "QUOTA_EXCEEDED" ||
              event.errorCode === "PROVIDER_KEY_MISMATCH";
            const isServiceOverloaded = event.errorCode === "SERVICE_OVERLOADED";
            if (
              event.errorCode === "AUTH_REQUIRED" ||
              event.errorCode === "PROVIDER_KEY_MISMATCH"
            ) {
              setApiKeyModalOpen(true);
            }
            setShortRun((prev) => ({
              ...prev,
              error: {
                message: isServiceOverloaded
                  ? tRef.current.home.serviceBusyError
                  : event.error,
                debugDetail: event.debugDetail || event.error,
                needsApiKeyAction: isAuthIssue,
                canRetry: isServiceOverloaded,
              },
            }));
          }
        };

        let streamReadError: unknown = null;
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split("\n\n");
            buffer = frames.pop() ?? "";
            for (const frame of frames) {
              handleSSEFrame(frame);
            }
          }

          if (buffer.trim()) {
            handleSSEFrame(buffer);
          }
        } catch (readErr: unknown) {
          const readAborted =
            (readErr instanceof DOMException && readErr.name === "AbortError") ||
            controller.signal.aborted;
          if (readAborted) {
            throw readErr;
          }
          streamReadError = readErr;
        }

        if (receivedTerminal || streamedResult || pausedForRateLimit) {
          return;
        }

        if (controller.signal.aborted) {
          return;
        }

        if (attempt === 0) {
          continue;
        }

        const streamDetail =
          streamReadError instanceof Error
            ? `${streamReadError.name}: ${streamReadError.message}`
            : `StreamError: SSE stream ended without a done or error event after automatic retry (HTTP ${response.status}).`;

        setShortRun((prev) => ({
          ...prev,
          error: {
            message:
              "Connection closed before finishing video notes. Please try again.",
            debugDetail: streamDetail,
          },
        }));
        return;
      }
    } catch (err: unknown) {
      const wasAborted =
        (err instanceof DOMException && err.name === "AbortError") ||
        controller.signal.aborted;
      if (wasAborted) {
        if (shortStoppedControllerRef.current === controller) {
          shortStoppedControllerRef.current = null;
          clearPausedJob("short");
          setShortRun({
            loading: false,
            progress: null,
            error: null,
            showDebugDetail: false,
            result: null,
            stoppedMessage: tRef.current.home.generationStopped,
            pausedJob: null,
          });
        }
        return;
      }
      setShortRun((prev) => ({
        ...prev,
        error: {
          message: "Network error while contacting the server. Please try again.",
          debugDetail: err instanceof Error ? `${err.name}: ${err.message}` : undefined,
        },
      }));
    } finally {
      if (shortAbortRef.current === controller) {
        shortAbortRef.current = null;
        setShortRun((prev) => ({ ...prev, loading: false, progress: null }));
      }
    }
  };

  const generateLongNotes = async (options?: {
    resumeNote?: VideoNotesResult;
    transcriptOverride?: string;
    notesLanguageOverride?: NotesLanguage;
    customTitleOverride?: string;
    pausedJobMeta?: { autoResume: AutoResumeMode; unknownRetryCount: number };
  }) => {
    if (longAbortRef.current) {
      return;
    }

    const trimmedPasted = (options?.transcriptOverride ?? pastedTranscript).trim();
    if (looksLikeUrlInLongMode(trimmedPasted)) {
      setPastedError(t.home.validationUrlInLong);
      pastedTextareaRef.current?.focus();
      return;
    }

    if (trimmedPasted.length < MIN_TRANSCRIPT_CHARS) {
      setPastedError(t.home.validationShortTranscript);
      pastedTextareaRef.current?.focus();
      return;
    }

    const activeCreds = credentialsRef.current;
    const activeSession = ownerSessionRef.current;
    const usingOwnerServerKey = hasOwnerServiceAccess(activeSession);

    if (!canUseGeneration(activeCreds, activeSession)) {
      if (activeSession.loggedIn && !activeSession.ownerAccessEnabled) {
        setLongRun((prev) => ({
          ...prev,
          loading: false,
          progress: null,
          error: {
            message: t.home.ownerAccessDisabledAlert,
            isOwnerAccessDisabled: true,
          },
        }));
        return;
      }

      setLongRun((prev) => ({
        ...prev,
        loading: false,
        progress: null,
        error: {
          message: t.home.apiKeyRequiredInline,
          needsApiKeyAction: true,
        },
      }));
      setApiKeyModalOpen(true);
      showToast(t.home.apiKeyRequiredToast);
      return;
    }

    if (usingOwnerServerKey && activeSession.hasServerKey === false) {
      setLongRun((prev) => ({
        ...prev,
        loading: false,
        progress: null,
        error: {
          message: t.home.ownerKeyInvalidAlert,
          isOwnerKeyInvalid: true,
        },
      }));
      return;
    }

    if (
      !usingOwnerServerKey &&
      !validateKeyMatchesProvider(activeCreds.provider, activeCreds.apiKey).valid
    ) {
      const mismatchMessage = t.apiKeyModal.providerMismatchError.replace(
        /\{provider\}/g,
        PROVIDER_LABEL_MAP[activeCreds.provider]
      );
      setLongRun((prev) => ({
        ...prev,
        loading: false,
        progress: null,
        error: {
          message: mismatchMessage,
          needsApiKeyAction: true,
        },
      }));
      setApiKeyModalOpen(true);
      return;
    }

    const customTitle = (options?.customTitleOverride ?? videoTitleInput).trim();
    const runNotesLang = options?.notesLanguageOverride ?? notesLanguage;
    const carriedAutoResume = options?.pausedJobMeta?.autoResume ?? "manual";
    const carriedRetryCount = options?.pausedJobMeta?.unknownRetryCount ?? 0;

    const controller = new AbortController();
    longAbortRef.current = controller;

    let cacheNamespaceKey =
      options?.resumeNote?.chunkCacheKey ||
      (await computeTextHashKey(trimmedPasted, runNotesLang));
    activePastedMapRef.current.set(cacheNamespaceKey, trimmedPasted);
    saveResumeTranscript(cacheNamespaceKey, trimmedPasted);

    const cachedByIndex = new Map<number, ChunkNoteResult>();
    for (const c of loadCachedChunks(cacheNamespaceKey)) {
      cachedByIndex.set(c.index, c);
    }
    for (const c of options?.resumeNote?.chunks ?? []) {
      if (c.status === "done" && !cachedByIndex.has(c.index)) {
        cachedByIndex.set(c.index, c);
        saveChunkToCache(cacheNamespaceKey, c);
      }
    }
    const cachedList = Array.from(cachedByIndex.values()).sort(
      (a, b) => a.index - b.index
    );

    setPastedError(null);
    setLongRun({
      loading: true,
      progress: { message: t.home.progressDefault, rateLimitWaitResetAt: null },
      error: null,
      showDebugDetail: false,
      result: options?.resumeNote ?? null,
      stoppedMessage: null,
      pausedJob: null,
    });

    let streamedResult: VideoNotesResult | null = options?.resumeNote ?? null;
    let hadErrorEvent = false;
    let pausedForRateLimit = false;
    let autoSavedNotified = false;

    const finalizeLongSave = (note: VideoNotesResult): VideoNotesResult => {
      const doneChunks = (note.chunks ?? []).filter((c) => c.status === "done");
      const builtOverall = buildClientOverallSummary(doneChunks);
      const saved = upsertHistory({
        ...note,
        tldr: note.tldr?.trim() || builtOverall.tldr,
        summary: note.summary?.trim() || builtOverall.summary,
        isPartial: undefined,
        stoppedAtPart: undefined,
        videoTitle:
          note.videoTitle?.trim() || customTitle || "Long Video Transcript Notes",
      });
      if (!autoSavedNotified) {
        autoSavedNotified = true;
        notifyAutoSaved(saved);
      }
      return saved;
    };

    const handleLongRateLimited = (resetAt: string | null) => {
      pausedForRateLimit = true;
      const baseNote = streamedResult ?? options?.resumeNote ?? null;
      const doneChunks = (baseNote?.chunks ?? []).filter(
        (c) => c.status === "done"
      );

      let savedPartial: VideoNotesResult | null = null;
      if (baseNote && doneChunks.length > 0) {
        const partialNote = normalizeNoteRecord({
          ...baseNote,
          videoTitle:
            baseNote.videoTitle?.trim() ||
            customTitle ||
            "Long Video Transcript Notes",
          chunks: doneChunks,
          tldr: "",
          summary: "",
          isPartial: true,
          stoppedAtPart: doneChunks.length,
          createdAt: new Date().toISOString(),
        });
        savedPartial = upsertHistory(partialNote);
      }

      const effectiveAuto: AutoResumeMode =
        carriedAutoResume === "auto" &&
        resetAt === null &&
        carriedRetryCount >= MAX_UNKNOWN_AUTO_RETRIES
          ? "manual"
          : carriedAutoResume;

      const paused: PausedJobState = {
        id: `long-${cacheNamespaceKey}-${Date.now()}`,
        mode: "long",
        transcriptHash: cacheNamespaceKey,
        videoId: savedPartial?.videoId ?? baseNote?.videoId,
        customTitle: customTitle || undefined,
        notesLanguage: runNotesLang,
        partialNoteId: savedPartial?.id,
        completedChunkCount: doneChunks.length,
        totalChunks: savedPartial?.totalChunks ?? baseNote?.totalChunks,
        hasPartialProgress: doneChunks.length > 0,
        resetAt,
        autoResume: effectiveAuto,
        unknownRetryCount: carriedRetryCount,
        pausedAt: new Date().toISOString(),
      };
      savePausedJob(paused, trimmedPasted);

      setLongRun({
        loading: false,
        progress: null,
        error: null,
        showDebugDetail: false,
        result: savedPartial ?? baseNote,
        stoppedMessage: null,
        pausedJob: paused,
      });
    };

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
          ...(usingOwnerServerKey ? {} : buildAuthHeaders(activeCreds)),
        },
        body: JSON.stringify({
          mode: "long",
          pastedTranscript: trimmedPasted,
          customTitle: customTitle || undefined,
          notesLanguage: runNotesLang,
          chunkCacheKey: cacheNamespaceKey,
          cachedChunks: cachedList.map((c) => ({
            index: c.index,
            startLabel: c.startLabel,
            endLabel: c.endLabel,
            summary: c.summary,
            importantNotes: c.importantNotes,
            keyTakeaways: c.keyTakeaways,
            keyTerms: c.keyTerms,
          })),
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || contentType.includes("application/json")) {
        const data = (await response.json()) as VideoNotesResult & {
          error?: string;
          debugDetail?: string;
          resetAt?: string | null;
          retryAfterSeconds?: number;
          errorCode?:
            | "AUTH_REQUIRED"
            | "OWNER_ACCESS_DISABLED"
            | "OWNER_KEY_INVALID"
            | "INVALID_API_KEY"
            | "QUOTA_EXCEEDED"
            | "PROVIDER_KEY_MISMATCH"
            | "SERVICE_OVERLOADED";
        };
        if (!response.ok || data.error) {
          if (response.status === 429 || data.errorCode === "QUOTA_EXCEEDED") {
            const resetIso =
              data.resetAt ??
              (typeof data.retryAfterSeconds === "number" && data.retryAfterSeconds > 0
                ? new Date(Date.now() + data.retryAfterSeconds * 1000).toISOString()
                : null);
            handleLongRateLimited(resetIso);
            return;
          }
          if (data.errorCode === "OWNER_ACCESS_DISABLED") {
            setLongRun((prev) => ({
              ...prev,
              error: {
                message: tRef.current.home.ownerAccessDisabledAlert,
                isOwnerAccessDisabled: true,
              },
            }));
            return;
          }
          if (usingOwnerServerKey && data.errorCode === "OWNER_KEY_INVALID") {
            setOwnerSession((prev) => ({ ...prev, hasServerKey: false }));
            setLongRun((prev) => ({
              ...prev,
              error: {
                message: tRef.current.home.ownerKeyInvalidAlert,
                isOwnerKeyInvalid: true,
              },
            }));
            return;
          }
          const isExpiredOrDeletedUserKey =
            !usingOwnerServerKey &&
            (data.errorCode === "INVALID_API_KEY" ||
              ((response.status === 401 || response.status === 403) &&
                data.errorCode !== "AUTH_REQUIRED" &&
                data.errorCode !== "PROVIDER_KEY_MISMATCH"));
          if (isExpiredOrDeletedUserKey) {
            const cleared = removeUserApiKey();
            credentialsRef.current = cleared;
            setCredentials(cleared);
            setApiKeyModalNotice(tRef.current.apiKeyModal.expiredOrDeletedNotice);
            setApiKeyModalOpen(true);
            setLongRun((prev) => ({
              ...prev,
              error: {
                message: tRef.current.apiKeyModal.expiredOrDeletedNotice,
                needsApiKeyAction: true,
              },
            }));
            return;
          }
          const isAuthIssue =
            response.status === 401 ||
            data.errorCode === "AUTH_REQUIRED" ||
            data.errorCode === "PROVIDER_KEY_MISMATCH";
          const isServiceOverloaded =
            data.errorCode === "SERVICE_OVERLOADED" ||
            response.status === 503 ||
            response.status === 504;
          if (
            data.errorCode === "AUTH_REQUIRED" ||
            data.errorCode === "PROVIDER_KEY_MISMATCH"
          ) {
            setApiKeyModalOpen(true);
          }
          const resolvedErrMsg =
            data.errorCode === "PROVIDER_KEY_MISMATCH"
              ? t.apiKeyModal.providerMismatchError.replace(
                  /\{provider\}/g,
                  PROVIDER_LABEL_MAP[activeCreds.provider]
                )
              : isServiceOverloaded
                ? tRef.current.home.serviceBusyError
                : data.error ||
                  "Could not process the pasted transcript. Please check and try again.";
          setLongRun((prev) => ({
            ...prev,
            error: {
              message: resolvedErrMsg,
              debugDetail: data.debugDetail,
              needsApiKeyAction: isAuthIssue,
              canRetry: isServiceOverloaded,
            },
          }));
          return;
        }
        clearPausedJob("long", cacheNamespaceKey);
        const normalized = normalizeNoteRecord({
          ...data,
          mode: "long",
          isLongTranscriptMode: true,
        });
        const saved = finalizeLongSave(normalized);
        setLongRun((prev) => ({ ...prev, result: saved, pausedJob: null }));
        return;
      }

      if (!response.body) {
        setLongRun((prev) => ({
          ...prev,
          error: { message: "Streaming response unavailable. Please try again." },
        }));
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let receivedTerminal = false;

      const updateStreamedResult = (
        updater: (prev: VideoNotesResult) => VideoNotesResult
      ) => {
        if (!streamedResult) return;
        streamedResult = updater(streamedResult);
        const snapshot = streamedResult;
        setLongRun((prev) => ({ ...prev, result: snapshot }));
      };

      const handleSSEFrame = (rawFrame: string) => {
        const dataLines = rawFrame
          .split("\n")
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trimStart());
        if (dataLines.length === 0) return;

        const payload = dataLines.join("\n").trim();
        if (!payload) return;

        const event = JSON.parse(payload) as SummarizeSSEEvent;

        if (event.type === "progress") {
          const progressMsg =
            typeof event.retryAttempt === "number" &&
            typeof event.retryMax === "number"
              ? tRef.current.home.retryingBusyProgress
                  .replace("{attempt}", String(event.retryAttempt))
                  .replace("{max}", String(event.retryMax))
              : event.message;
          setLongRun((prev) => ({
            ...prev,
            progress: {
              message: progressMsg,
              currentChunk: event.currentChunk,
              totalChunks: event.totalChunks,
              rateLimitWaitResetAt: null,
            },
          }));
        } else if (event.type === "rate_limit_wait") {
          setNowMs(Date.now());
          setLongRun((prev) => ({
            ...prev,
            progress: {
              ...(prev.progress ?? { message: "" }),
              rateLimitWaitResetAt: event.resetAt,
            },
          }));
        } else if (event.type === "rate_limited") {
          receivedTerminal = true;
          handleLongRateLimited(event.resetAt ?? null);
        } else if (event.type === "long_init") {
          const resolvedCacheKey =
            event.chunkCacheKey || cacheNamespaceKey || event.videoId;
          cacheNamespaceKey = resolvedCacheKey;
          activePastedMapRef.current.set(resolvedCacheKey, trimmedPasted);
          saveResumeTranscript(resolvedCacheKey, trimmedPasted);

          const existingId =
            options?.resumeNote?.id ??
            findExistingMatchId(
              event.videoId,
              event.notesLanguage ?? runNotesLang,
              resolvedCacheKey,
              "long"
            );

          streamedResult = {
            id: existingId ?? `${event.videoId}-${runNotesLang}-${Date.now()}`,
            videoId: event.videoId,
            canonicalUrl: event.canonicalUrl,
            thumbnailUrl: event.thumbnailUrl,
            channelName: event.channelName,
            durationSeconds: event.durationSeconds,
            mode: "long",
            isLongTranscriptMode: true,
            totalChunks: event.totalChunks,
            notesLanguage: event.notesLanguage ?? runNotesLang,
            chunkCacheKey: resolvedCacheKey,
            videoTitle: event.videoTitle,
            tldr: "",
            summary: "",
            importantNotes: [],
            keyTakeaways: [],
            keyTerms: [],
            chunks: [],
            isPartial: undefined,
            stoppedAtPart: undefined,
            createdAt: new Date().toISOString(),
          };
          const snapshot = streamedResult;
          setLongRun((prev) => ({ ...prev, result: snapshot }));
        } else if (event.type === "chunk_done") {
          const completedChunk: ChunkNoteResult = {
            ...event.chunk,
            status: "done",
          };
          if (streamedResult) {
            const key =
              streamedResult.chunkCacheKey || cacheNamespaceKey || streamedResult.videoId;
            saveChunkToCache(key, completedChunk);
            updateStreamedResult((prev) => {
              const existing = (prev.chunks ?? []).filter(
                (c) => c.index !== completedChunk.index
              );
              const merged = [...existing, completedChunk].sort(
                (a, b) => a.index - b.index
              );
              return { ...prev, chunks: merged };
            });
          }
        } else if (event.type === "chunk_cached") {
          const cachedChunk = cachedByIndex.get(event.chunkIndex);
          if (cachedChunk && streamedResult) {
            updateStreamedResult((prev) => {
              const existing = (prev.chunks ?? []).filter(
                (c) => c.index !== cachedChunk.index
              );
              const merged = [...existing, cachedChunk].sort(
                (a, b) => a.index - b.index
              );
              return { ...prev, chunks: merged };
            });
          }
        } else if (event.type === "chunk_failed") {
          const failedChunk: ChunkNoteResult = {
            index: event.chunkIndex,
            startLabel: event.startLabel,
            endLabel: event.endLabel,
            summary: "",
            importantNotes: [],
            keyTakeaways: [],
            keyTerms: [],
            status: "failed",
            error: event.error,
            debugDetail: event.debugDetail,
          };
          if (streamedResult) {
            updateStreamedResult((prev) => {
              const existing = (prev.chunks ?? []).filter(
                (c) => c.index !== failedChunk.index
              );
              const merged = [...existing, failedChunk].sort(
                (a, b) => a.index - b.index
              );
              return { ...prev, chunks: merged };
            });
          }
        } else if (event.type === "overall_summary") {
          updateStreamedResult((prev) => ({
            ...prev,
            videoTitle: customTitle || event.videoTitle || prev.videoTitle,
            tldr: event.tldr,
            summary: event.summary,
          }));
        } else if (event.type === "done") {
          receivedTerminal = true;
          if (streamedResult && !hadErrorEvent && !pausedForRateLimit) {
            clearPausedJob("long", cacheNamespaceKey);
            const saved = finalizeLongSave(streamedResult);
            streamedResult = saved;
            setLongRun((prev) => ({ ...prev, result: saved, pausedJob: null }));
          }
        } else if (event.type === "error") {
          receivedTerminal = true;
          hadErrorEvent = true;

          const candidateBase = streamedResult ?? options?.resumeNote ?? null;
          const doneChunks = (candidateBase?.chunks ?? []).filter(
            (c) => c.status === "done"
          );
          let preservedPartial: VideoNotesResult | null = null;
          if (candidateBase && doneChunks.length > 0) {
            const partialNote = normalizeNoteRecord({
              ...candidateBase,
              videoTitle:
                candidateBase.videoTitle?.trim() ||
                customTitle ||
                "Long Video Transcript Notes",
              chunks: doneChunks,
              tldr: "",
              summary: "",
              isPartial: true,
              stoppedAtPart: doneChunks.length,
              createdAt: new Date().toISOString(),
            });
            preservedPartial = upsertHistory(partialNote);
            streamedResult = preservedPartial;
          } else if (!options?.resumeNote) {
            streamedResult = null;
          }

          if (event.errorCode === "OWNER_ACCESS_DISABLED") {
            setLongRun((prev) => ({
              ...prev,
              result:
                preservedPartial ?? (doneChunks.length > 0 ? prev.result : null),
              error: {
                message: tRef.current.home.ownerAccessDisabledAlert,
                isOwnerAccessDisabled: true,
              },
            }));
            return;
          }

          if (usingOwnerServerKey && event.errorCode === "OWNER_KEY_INVALID") {
            setOwnerSession((prev) => ({ ...prev, hasServerKey: false }));
            setLongRun((prev) => ({
              ...prev,
              result:
                preservedPartial ?? (doneChunks.length > 0 ? prev.result : null),
              error: {
                message: tRef.current.home.ownerKeyInvalidAlert,
                isOwnerKeyInvalid: true,
              },
            }));
            return;
          }

          if (!usingOwnerServerKey && event.errorCode === "INVALID_API_KEY") {
            const cleared = removeUserApiKey();
            credentialsRef.current = cleared;
            setCredentials(cleared);
            setApiKeyModalNotice(tRef.current.apiKeyModal.expiredOrDeletedNotice);
            setApiKeyModalOpen(true);
            setLongRun((prev) => ({
              ...prev,
              result:
                preservedPartial ?? (doneChunks.length > 0 ? prev.result : null),
              error: {
                message: tRef.current.apiKeyModal.expiredOrDeletedNotice,
                needsApiKeyAction: true,
              },
            }));
            return;
          }

          const isAuthIssue =
            event.errorCode === "AUTH_REQUIRED" ||
            event.errorCode === "QUOTA_EXCEEDED" ||
            event.errorCode === "PROVIDER_KEY_MISMATCH";
          const isServiceOverloaded = event.errorCode === "SERVICE_OVERLOADED";
          if (
            event.errorCode === "AUTH_REQUIRED" ||
            event.errorCode === "PROVIDER_KEY_MISMATCH"
          ) {
            setApiKeyModalOpen(true);
          }

          setLongRun((prev) => ({
            ...prev,
            result:
              preservedPartial ?? (doneChunks.length > 0 ? prev.result : null),
            error: {
              message: isServiceOverloaded
                ? tRef.current.home.serviceBusyError
                : event.error,
              debugDetail: event.debugDetail,
              needsApiKeyAction: isAuthIssue,
              canRetry: isServiceOverloaded,
            },
          }));
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";
        for (const frame of frames) {
          handleSSEFrame(frame);
        }
      }

      if (buffer.trim()) {
        handleSSEFrame(buffer);
      }

      if (!receivedTerminal && !streamedResult && !pausedForRateLimit) {
        setLongRun((prev) => ({
          ...prev,
          error: {
            message:
              "Connection closed before finishing transcript notes. Please try again.",
          },
        }));
      } else if (
        streamedResult &&
        !hadErrorEvent &&
        !pausedForRateLimit &&
        !autoSavedNotified
      ) {
        clearPausedJob("long", cacheNamespaceKey);
        const saved = finalizeLongSave(streamedResult);
        streamedResult = saved;
        setLongRun((prev) => ({ ...prev, result: saved, pausedJob: null }));
      }
    } catch (err: unknown) {
      const wasAborted =
        (err instanceof DOMException && err.name === "AbortError") ||
        controller.signal.aborted;
      if (wasAborted) {
        if (longStoppedControllerRef.current === controller) {
          longStoppedControllerRef.current = null;
          clearPausedJob("long", cacheNamespaceKey);
          const candidateBase = streamedResult ?? options?.resumeNote ?? null;
          const doneChunks = (candidateBase?.chunks ?? []).filter(
            (c) => c.status === "done"
          );
          if (candidateBase && doneChunks.length > 0) {
            const partialNote = normalizeNoteRecord({
              ...candidateBase,
              videoTitle:
                candidateBase.videoTitle?.trim() ||
                customTitle ||
                "Long Video Transcript Notes",
              chunks: doneChunks,
              tldr: "",
              summary: "",
              isPartial: true,
              stoppedAtPart: doneChunks.length,
              createdAt: new Date().toISOString(),
            });
            const savedPartial = upsertHistory(partialNote);
            setLongRun({
              loading: false,
              progress: null,
              error: null,
              showDebugDetail: false,
              result: savedPartial,
              stoppedMessage: null,
              pausedJob: null,
            });
            showToast(tRef.current.home.generationStopped);
          } else {
            setLongRun({
              loading: false,
              progress: null,
              error: null,
              showDebugDetail: false,
              result: null,
              stoppedMessage: tRef.current.home.generationStopped,
              pausedJob: null,
            });
          }
        }
        return;
      }
      setLongRun((prev) => ({
        ...prev,
        error: {
          message: "Network error while contacting the server. Please try again.",
          debugDetail: err instanceof Error ? `${err.name}: ${err.message}` : undefined,
        },
      }));
    } finally {
      if (longAbortRef.current === controller) {
        longAbortRef.current = null;
        setLongRun((prev) => ({ ...prev, loading: false, progress: null }));
      }
    }
  };

  const handleRetryChunkForNote = async (
    targetNote: VideoNotesResult,
    chunkIndex: number
  ) => {
    const targetId = targetNote.id;
    const targetUrl = targetNote.canonicalUrl;
    const targetCacheKey = targetNote.chunkCacheKey || targetNote.videoId;
    const targetNotesLang = targetNote.notesLanguage ?? "hinglish";
    const storedPastedText = activePastedMapRef.current.get(targetCacheKey);

    const activeCreds = credentialsRef.current;
    const activeSession = ownerSessionRef.current;
    const usingOwnerServerKey = hasOwnerServiceAccess(activeSession);

    if (!canUseGeneration(activeCreds, activeSession)) {
      if (activeSession.loggedIn && !activeSession.ownerAccessEnabled) {
        showToast(t.home.ownerAccessDisabledAlert, "error");
        setLongRun((prev) => ({
          ...prev,
          error: {
            message: t.home.ownerAccessDisabledAlert,
            isOwnerAccessDisabled: true,
          },
        }));
        return;
      }
      setApiKeyModalOpen(true);
      showToast(t.home.apiKeyRequiredToast);
      return;
    }

    if (
      !usingOwnerServerKey &&
      !validateKeyMatchesProvider(activeCreds.provider, activeCreds.apiKey).valid
    ) {
      const mismatchMessage = t.apiKeyModal.providerMismatchError.replace(
        /\{provider\}/g,
        PROVIDER_LABEL_MAP[activeCreds.provider]
      );
      showToast(mismatchMessage, "error");
      setApiKeyModalOpen(true);
      return;
    }

    const markRetrying = (note: VideoNotesResult): VideoNotesResult => ({
      ...note,
      chunks: (note.chunks ?? []).map((c) =>
        c.index === chunkIndex ? { ...c, status: "retrying", error: undefined } : c
      ),
    });

    setLongRun((prev) =>
      prev.result?.id === targetId
        ? { ...prev, result: markRetrying(prev.result) }
        : prev
    );
    setHistory((prev) =>
      prev.map((item) => (item.id === targetId ? markRetrying(item) : item))
    );

    try {
      const response = await fetch("/api/retry-chunk", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
          ...(usingOwnerServerKey ? {} : buildAuthHeaders(activeCreds)),
        },
        body: JSON.stringify({
          url: targetUrl,
          chunkIndex,
          chunkCacheKey: targetCacheKey,
          notesLanguage: targetNotesLang,
          ...(storedPastedText ? { pastedTranscript: storedPastedText } : {}),
        }),
      });

      const data = (await response.json()) as {
        chunk?: Omit<ChunkNoteResult, "status" | "error">;
        error?: string;
        debugDetail?: string;
        errorCode?: string;
      };

      if (!response.ok || !data.chunk) {
        let chunkErrorMessage = data.error || "Retry failed. Please try again.";

        if (data.errorCode === "OWNER_ACCESS_DISABLED") {
          chunkErrorMessage = tRef.current.home.ownerAccessDisabledAlert;
          setLongRun((prev) => ({
            ...prev,
            error: {
              message: tRef.current.home.ownerAccessDisabledAlert,
              isOwnerAccessDisabled: true,
            },
          }));
        } else if (usingOwnerServerKey && data.errorCode === "OWNER_KEY_INVALID") {
          setOwnerSession((prev) => ({ ...prev, hasServerKey: false }));
          chunkErrorMessage = tRef.current.home.ownerKeyInvalidAlert;
          setLongRun((prev) => ({
            ...prev,
            error: {
              message: tRef.current.home.ownerKeyInvalidAlert,
              isOwnerKeyInvalid: true,
            },
          }));
        } else if (
          !usingOwnerServerKey &&
          (data.errorCode === "INVALID_API_KEY" ||
            ((response.status === 401 || response.status === 403) &&
              data.errorCode !== "AUTH_REQUIRED" &&
              data.errorCode !== "OWNER_ACCESS_DISABLED" &&
              data.errorCode !== "PROVIDER_KEY_MISMATCH"))
        ) {
          const cleared = removeUserApiKey();
          credentialsRef.current = cleared;
          setCredentials(cleared);
          chunkErrorMessage = tRef.current.apiKeyModal.expiredOrDeletedNotice;
          setApiKeyModalNotice(tRef.current.apiKeyModal.expiredOrDeletedNotice);
          setApiKeyModalOpen(true);
          setLongRun((prev) => ({
            ...prev,
            error: {
              message: tRef.current.apiKeyModal.expiredOrDeletedNotice,
              needsApiKeyAction: true,
            },
          }));
        } else if (
          response.status === 401 ||
          data.errorCode === "AUTH_REQUIRED" ||
          data.errorCode === "PROVIDER_KEY_MISMATCH"
        ) {
          setApiKeyModalOpen(true);
        }

        const markFailed = (note: VideoNotesResult): VideoNotesResult => ({
          ...note,
          chunks: (note.chunks ?? []).map((c) =>
            c.index === chunkIndex
              ? {
                  ...c,
                  status: "failed",
                  error: chunkErrorMessage,
                  debugDetail: data.debugDetail,
                }
              : c
          ),
        });
        setLongRun((prev) =>
          prev.result?.id === targetId
            ? { ...prev, result: markFailed(prev.result) }
            : prev
        );
        setHistory((prev) =>
          prev.map((item) => (item.id === targetId ? markFailed(item) : item))
        );
        return;
      }

      const recoveredChunk: ChunkNoteResult = {
        ...data.chunk,
        status: "done",
      };
      saveChunkToCache(targetCacheKey, recoveredChunk);

      const markRecovered = (note: VideoNotesResult): VideoNotesResult => ({
        ...note,
        chunks: (note.chunks ?? []).map((c) =>
          c.index === chunkIndex ? recoveredChunk : c
        ),
      });

      setLongRun((prev) =>
        prev.result?.id === targetId
          ? { ...prev, result: markRecovered(prev.result) }
          : prev
      );
      setHistory((prev) =>
        prev.map((item) => (item.id === targetId ? markRecovered(item) : item))
      );
    } catch {
      const markNetErr = (note: VideoNotesResult): VideoNotesResult => ({
        ...note,
        chunks: (note.chunks ?? []).map((c) =>
          c.index === chunkIndex
            ? { ...c, status: "failed", error: "Network error while retrying." }
            : c
        ),
      });
      setLongRun((prev) =>
        prev.result?.id === targetId
          ? { ...prev, result: markNetErr(prev.result) }
          : prev
      );
      setHistory((prev) =>
        prev.map((item) => (item.id === targetId ? markNetErr(item) : item))
      );
    }
  };

  const handleChangeAutoResume = (
    targetMode: VideoMode,
    nextAutoResume: AutoResumeMode
  ) => {
    const currentRun = targetMode === "short" ? shortRunRef.current : longRunRef.current;
    const job = currentRun.pausedJob;
    if (!job) return;

    const updated: PausedJobState = {
      ...job,
      autoResume: nextAutoResume,
      unknownRetryCount: nextAutoResume === "auto" ? 0 : job.unknownRetryCount,
      pausedAt:
        nextAutoResume === "auto" && job.resetAt === null
          ? new Date().toISOString()
          : job.pausedAt,
    };
    autoTriggeredKeyRef.current[targetMode] = null;
    savePausedJob(updated);

    if (targetMode === "short") {
      setShortRun((prev) => ({ ...prev, pausedJob: updated }));
    } else {
      setLongRun((prev) => ({ ...prev, pausedJob: updated }));
    }
  };

  const handleCancelPausedJob = (targetMode: VideoMode) => {
    const currentRun = targetMode === "short" ? shortRunRef.current : longRunRef.current;
    const hash = currentRun.pausedJob?.transcriptHash;
    autoTriggeredKeyRef.current[targetMode] = null;
    if (pendingResumeModeRef.current === targetMode) {
      pendingResumeModeRef.current = null;
    }
    clearPausedJob(targetMode, hash);
    if (targetMode === "short") {
      setShortRun((prev) => ({ ...prev, pausedJob: null }));
    } else {
      setLongRun((prev) => ({ ...prev, pausedJob: null }));
    }
  };

  const resumePausedJob = async (
    targetMode: VideoMode,
    isAutoTriggered: boolean
  ) => {
    const currentRun = targetMode === "short" ? shortRunRef.current : longRunRef.current;
    const job = currentRun.pausedJob;
    if (!job) return;

    if (targetMode === "short" ? shortAbortRef.current : longAbortRef.current) {
      return;
    }

    const activeCreds = credentialsRef.current;
    const activeSession = ownerSessionRef.current;
    const usingOwnerServerKey = hasOwnerServiceAccess(activeSession);

    if (!canUseGeneration(activeCreds, activeSession)) {
      pendingResumeModeRef.current = targetMode;
      if (!isAutoTriggered) {
        if (activeSession.loggedIn && !activeSession.ownerAccessEnabled) {
          const setter = targetMode === "short" ? setShortRun : setLongRun;
          setter((prev) => ({
            ...prev,
            error: {
              message: tRef.current.home.ownerAccessDisabledAlert,
              isOwnerAccessDisabled: true,
            },
          }));
        } else {
          setApiKeyModalOpen(true);
          showToast(tRef.current.home.apiKeyRequiredToast);
        }
      }
      return;
    }

    if (
      !usingOwnerServerKey &&
      !validateKeyMatchesProvider(activeCreds.provider, activeCreds.apiKey).valid
    ) {
      if (isAutoTriggered) {
        handleChangeAutoResume(targetMode, "manual");
      } else {
        const mismatchMessage = tRef.current.apiKeyModal.providerMismatchError.replace(
          /\{provider\}/g,
          PROVIDER_LABEL_MAP[activeCreds.provider]
        );
        showToast(mismatchMessage, "error");
        setApiKeyModalOpen(true);
      }
      return;
    }

    const nextRetryCount =
      isAutoTriggered && job.resetAt === null ? (job.unknownRetryCount || 0) + 1 : 0;

    if (targetMode === "short") {
      if (!job.url) {
        handleCancelPausedJob("short");
        return;
      }
      if (!urlInput.trim()) {
        setUrlInput(job.url);
      }
      setNotesLanguage(job.notesLanguage);
      await generateShortNotes(job.url, {
        notesLanguageOverride: job.notesLanguage,
        pausedJobMeta: {
          autoResume: job.autoResume,
          unknownRetryCount: nextRetryCount,
        },
      });
      return;
    }

    const hash = job.transcriptHash || "";
    const transcriptText =
      (hash ? activePastedMapRef.current.get(hash) : undefined) ||
      (hash ? loadPausedTranscript(hash) : null) ||
      (hash ? loadResumeTranscript(hash) : null) ||
      (pastedTranscript.trim().length >= MIN_TRANSCRIPT_CHARS
        ? pastedTranscript.trim()
        : null);

    if (!transcriptText) {
      showToast(tRef.current.notesCard.continueResumeFailedToast);
      handleCancelPausedJob("long");
      return;
    }

    const resumeNote =
      (job.partialNoteId
        ? historyRef.current.find((n) => n.id === job.partialNoteId)
        : undefined) ??
      currentRun.result ??
      undefined;

    if (!pastedTranscript.trim()) {
      setPastedTranscript(transcriptText);
    }
    if (job.customTitle && !videoTitleInput.trim()) {
      setVideoTitleInput(job.customTitle);
    }
    setNotesLanguage(job.notesLanguage);

    await generateLongNotes({
      resumeNote: resumeNote ?? undefined,
      transcriptOverride: transcriptText,
      notesLanguageOverride: job.notesLanguage,
      customTitleOverride: job.customTitle,
      pausedJobMeta: {
        autoResume: job.autoResume,
        unknownRetryCount: nextRetryCount,
      },
    });
  };

  const hasLiveCountdownNeeded = Boolean(
    shortRun.pausedJob ||
      longRun.pausedJob ||
      shortRun.progress?.rateLimitWaitResetAt ||
      longRun.progress?.rateLimitWaitResetAt
  );

  useEffect(() => {
    if (!hasLiveCountdownNeeded) return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hasLiveCountdownNeeded]);

  useEffect(() => {
    const checkAutoResumeForMode = (targetMode: VideoMode, run: ModeRunState) => {
      const job = run.pausedJob;
      if (!job || job.autoResume !== "auto" || run.loading) return;
      if (!canUseGeneration(credentials, ownerSession)) return;

      const triggerToken = `${job.id}:${job.unknownRetryCount}`;
      if (autoTriggeredKeyRef.current[targetMode] === triggerToken) return;

      if (job.resetAt) {
        const resetMs = Date.parse(job.resetAt);
        if (Number.isFinite(resetMs) && nowMs >= resetMs) {
          autoTriggeredKeyRef.current[targetMode] = triggerToken;
          void resumePausedJob(targetMode, true);
        }
        return;
      }

      if (job.unknownRetryCount >= MAX_UNKNOWN_AUTO_RETRIES) {
        handleChangeAutoResume(targetMode, "manual");
        return;
      }

      const pausedMs = Date.parse(job.pausedAt);
      if (
        Number.isFinite(pausedMs) &&
        nowMs >= pausedMs + UNKNOWN_RESET_RETRY_INTERVAL_MS
      ) {
        autoTriggeredKeyRef.current[targetMode] = triggerToken;
        void resumePausedJob(targetMode, true);
      }
    };

    checkAutoResumeForMode("short", shortRun);
    checkAutoResumeForMode("long", longRun);
  }, [nowMs, shortRun, longRun, credentials, ownerSession]);

  const handleStopGeneration = (targetMode: VideoMode) => {
    if (targetMode === "short") {
      const controller = shortAbortRef.current;
      if (!controller) return;
      shortStoppedControllerRef.current = controller;
      controller.abort();
    } else {
      const controller = longAbortRef.current;
      if (!controller) return;
      longStoppedControllerRef.current = controller;
      controller.abort();
    }
  };

  const handleContinuePartialNote = async (targetNote: VideoNotesResult) => {
    if (longAbortRef.current) return;

    const noteLang = targetNote.notesLanguage ?? "hinglish";
    const cacheKey = targetNote.chunkCacheKey || targetNote.videoId;
    let transcriptText =
      activePastedMapRef.current.get(cacheKey) ||
      loadPausedTranscript(cacheKey) ||
      loadResumeTranscript(cacheKey);

    if (!transcriptText && pastedTranscript.trim().length >= MIN_TRANSCRIPT_CHARS) {
      const currentHash = await computeTextHashKey(pastedTranscript.trim(), noteLang);
      if (currentHash === cacheKey || !targetNote.chunkCacheKey) {
        transcriptText = pastedTranscript.trim();
      }
    }

    if (!transcriptText) {
      showToast(t.notesCard.continueResumeFailedToast);
      setMode("long");
      navigate("/");
      return;
    }

    setMode("long");
    setNotesLanguage(noteLang);
    if (!pastedTranscript.trim()) {
      setPastedTranscript(transcriptText);
    }
    if (
      !videoTitleInput.trim() &&
      targetNote.videoTitle &&
      targetNote.videoTitle !== "Long Video Transcript Notes"
    ) {
      setVideoTitleInput(targetNote.videoTitle);
    }
    navigate("/");

    await generateLongNotes({
      resumeNote: targetNote,
      transcriptOverride: transcriptText,
      notesLanguageOverride: noteLang,
      customTitleOverride:
        videoTitleInput.trim() ||
        (targetNote.videoTitle !== "Long Video Transcript Notes"
          ? targetNote.videoTitle
          : ""),
    });
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "short") {
      if (shortRun.loading) return;
      generateShortNotes(urlInput);
    } else {
      if (longRun.loading) return;
      generateLongNotes();
    }
  };

  const handleClearModeResult = (targetMode: VideoMode) => {
    if (targetMode === "short") {
      shortAbortRef.current?.abort();
      shortAbortRef.current = null;
      setShortRun(createInitialModeRunState(shortRunRef.current.pausedJob, null));
    } else {
      longAbortRef.current?.abort();
      longAbortRef.current = null;
      setLongRun(createInitialModeRunState(longRunRef.current.pausedJob, null));
    }
    showToast(t.notesCard.resultClearedToast);
  };


  const handleConfirmAction = () => {
    if (!confirmAction) return;
    if (confirmAction.type === "delete_one") {
      const id = confirmAction.note.id;
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } else if (confirmAction.type === "clear_all") {
      setHistory([]);
    }
    setConfirmAction(null);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? "text-zinc-950 dark:text-zinc-50 font-semibold"
        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50"
    }`;

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center min-h-[44px] px-4 py-2.5 rounded-xl text-base font-medium transition-colors ${
      isActive
        ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 font-semibold"
        : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60"
    }`;

  const ownerInitials = (() => {
    const source = (
      ownerSession.owner?.name ||
      ownerSession.owner?.username ||
      "O"
    ).trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  })();

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 transition-colors overflow-x-clip">
      {/* Backdrop for Mobile/Tablet Dropdown Menu */}
      {mobileMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-20 bg-zinc-950/35 backdrop-blur-2xs lg:hidden"
        />
      )}

      {/* Top Header */}
      <header
        ref={headerRef}
        className="safe-header sticky top-0 z-30 bg-zinc-50/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800"
      >
        <div className="w-full px-3 min-[360px]:px-4 md:px-6 lg:px-10 xl:px-12 h-16 flex items-center justify-between gap-1.5 min-[360px]:gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-center lg:gap-4">
          <Link
            to="/"
            onClick={resetHomeWorkspace}
            className="lg:justify-self-start inline-flex items-center min-h-[44px] lg:min-h-0 text-[15px] min-[375px]:text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 hover:text-red-600 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0"
          >
            HinglishTube
          </Link>

          {/* Desktop Center Navigation (>= 1024px) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex lg:justify-self-center items-center gap-5 xl:gap-6 text-sm font-medium"
          >
            <NavLink to="/" end className={navLinkClass}>
              {t.nav.summarize}
            </NavLink>
            <NavLink to="/saved" className={navLinkClass}>
              {t.nav.savedNotes}
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              {t.nav.about}
            </NavLink>
            <NavLink to="/faq" className={navLinkClass}>
              {t.nav.faq}
            </NavLink>
          </nav>

          {/* Right Header Controls */}
          <div className="flex items-center gap-1 min-[375px]:gap-1.5 sm:gap-2 lg:justify-self-end min-w-0 max-w-full">
            {/* Desktop Owner Access Toggle Chip (only for logged-in owner) */}
            {ownerSession.loggedIn ? (
              <button
                type="button"
                aria-pressed={ownerSession.ownerAccessEnabled}
                aria-label={
                  ownerSession.ownerAccessEnabled
                    ? t.nav.ownerAccessOnAria
                    : t.nav.ownerAccessOffAria
                }
                onClick={() => void handleToggleOwnerAccess()}
                className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer min-w-0 max-w-full ${
                  ownerSession.ownerAccessEnabled
                    ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-900 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-300/80 dark:border-zinc-700 hover:bg-zinc-200/80 dark:hover:bg-zinc-700"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    ownerSession.ownerAccessEnabled
                      ? "bg-emerald-500"
                      : "bg-zinc-400 dark:bg-zinc-500"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{t.nav.statusOwner}</span>
                <span className="text-[10px] font-semibold opacity-80">
                  {ownerSession.ownerAccessEnabled
                    ? t.nav.ownerOnBadge
                    : t.nav.ownerOffBadge}
                </span>
              </button>
            ) : hasUserApiKey(credentials) ? (
              <button
                type="button"
                onClick={() => setApiKeyModalOpen(true)}
                className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-900 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap cursor-pointer min-w-0 max-w-full"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {t.nav.statusUsingKey.replace(
                    "{provider}",
                    PROVIDER_LABEL_MAP[credentials.provider]
                  )}
                </span>
              </button>
            ) : null}

            {/* API Key Button */}
            <button
              type="button"
              onClick={() => setApiKeyModalOpen(true)}
              aria-label={t.nav.apiKeyBtnAria}
              title={t.nav.apiKeyBtnAria}
              className={`relative ${
                ownerSession.loggedIn
                  ? "hidden min-[440px]:inline-flex"
                  : "hidden min-[360px]:inline-flex"
              } min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 px-2.5 sm:px-3 py-1.5 lg:py-1.5 items-center justify-center gap-1.5 rounded-lg bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
            >
              <KeyRound className="w-4 h-4 text-zinc-600 dark:text-zinc-300 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.nav.apiKeyBtn}</span>
              {canUseGeneration(credentials, ownerSession) && (
                <span
                  aria-hidden="true"
                  className="lg:hidden absolute top-1.5 right-1.5 sm:static w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                />
              )}
            </button>

            {/* EN | HI Language Toggle */}
            <div
              role="group"
              aria-label="Website language"
              className="inline-flex items-center lg:p-0.5 rounded-lg bg-zinc-200/80 dark:bg-zinc-800 border border-zinc-300/70 dark:border-zinc-700 shrink-0"
            >
              <button
                type="button"
                aria-pressed={uiLang === "en"}
                onClick={() => setUiLang("en")}
                className={`min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 px-2 lg:px-2.5 lg:py-1 inline-flex items-center justify-center text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  uiLang === "en"
                    ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-2xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                EN
              </button>
              <span
                aria-hidden="true"
                className="hidden lg:inline text-zinc-400 dark:text-zinc-600 text-[10px] px-0.5 select-none"
              >
                |
              </span>
              <button
                type="button"
                aria-pressed={uiLang === "hi"}
                onClick={() => setUiLang("hi")}
                className={`min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 px-2 lg:px-2.5 lg:py-1 inline-flex items-center justify-center text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  uiLang === "hi"
                    ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-2xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                HI
              </button>
            </div>

            {/* In-header Theme Toggle */}
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? t.nav.toggleThemeLight : t.nav.toggleThemeDark}
              title={isDark ? t.nav.toggleThemeLight : t.nav.toggleThemeDark}
              className="w-11 h-11 min-w-[44px] min-h-[44px] lg:w-9 lg:h-9 lg:min-w-0 lg:min-h-0 inline-flex items-center justify-center rounded-lg bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              {isDark ? (
                <Moon className="w-5 h-5 lg:w-4 lg:h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-5 h-5 lg:w-4 lg:h-4" aria-hidden="true" />
              )}
            </button>

            {/* Logged-in Owner Profile Avatar (never rendered for normal users) */}
            {ownerSession.loggedIn && ownerSession.owner && (
              <Link
                to="/profile"
                aria-label={t.nav.ownerAvatarAria}
                title={ownerSession.owner.name}
                className="hidden min-[360px]:inline-flex w-11 h-11 min-w-[44px] min-h-[44px] lg:w-9 lg:h-9 lg:min-w-0 lg:min-h-0 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold items-center justify-center transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                {ownerInitials}
              </Link>
            )}

            {/* Hamburger Menu Button for Mobile & Tablet (< 1024px) */}
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Full-Width Mobile/Tablet Dropdown Navigation */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-menu"
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 md:px-6 py-3 shadow-lg"
          >
            <div className="flex flex-col space-y-1">
              <NavLink
                to="/"
                end
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                {t.nav.summarize}
              </NavLink>
              <NavLink
                to="/saved"
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                {t.nav.savedNotes}
              </NavLink>
              <NavLink
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                {t.nav.about}
              </NavLink>
              <NavLink
                to="/faq"
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                {t.nav.faq}
              </NavLink>
              {ownerSession.loggedIn && ownerSession.owner && (
                <NavLink
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileNavLinkClass}
                >
                  {t.nav.ownerAvatarAria}
                </NavLink>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setApiKeyModalOpen(true);
                }}
                className="flex items-center justify-between min-h-[44px] px-4 py-2.5 rounded-xl text-base font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 transition-colors text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                  <span>{t.nav.apiKeyBtn}</span>
                </span>
                {hasUserApiKey(credentials) && (
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    {PROVIDER_LABEL_MAP[credentials.provider]}
                  </span>
                )}
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Mobile/Tablet Status Chip Near Header */}
      {ownerSession.loggedIn ? (
        <div className="lg:hidden w-full px-4 md:px-6 pt-3 flex justify-end">
          <button
            type="button"
            aria-pressed={ownerSession.ownerAccessEnabled}
            aria-label={
              ownerSession.ownerAccessEnabled
                ? t.nav.ownerAccessOnAria
                : t.nav.ownerAccessOffAria
            }
            onClick={() => void handleToggleOwnerAccess()}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              ownerSession.ownerAccessEnabled
                ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-900 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-300/80 dark:border-zinc-700 hover:bg-zinc-200/80 dark:hover:bg-zinc-700"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                ownerSession.ownerAccessEnabled
                  ? "bg-emerald-500"
                  : "bg-zinc-400 dark:bg-zinc-500"
              }`}
              aria-hidden="true"
            />
            <span>{t.nav.statusOwner}</span>
            <span className="text-[11px] font-semibold opacity-80">
              {ownerSession.ownerAccessEnabled
                ? t.nav.ownerOnBadge
                : t.nav.ownerOffBadge}
            </span>
          </button>
        </div>
      ) : hasUserApiKey(credentials) ? (
        <div className="lg:hidden w-full px-4 md:px-6 pt-3 flex justify-end">
          <button
            type="button"
            onClick={() => setApiKeyModalOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-900 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
            <span>
              {t.nav.statusUsingKey.replace(
                "{provider}",
                PROVIDER_LABEL_MAP[credentials.provider]
              )}
            </span>
          </button>
        </div>
      ) : null}

      <main className="flex-1 w-full min-w-0 overflow-x-hidden">
        <Routes>
          <Route
            path="/"
            element={
              <div className="w-full px-4 md:px-6 lg:px-12 pt-8 md:pt-12 pb-12 md:pb-16 lg:pb-24 min-w-0">
                {/* Hero Input Section */}
                <section aria-labelledby="hero-heading" className="w-full min-w-0">
                  <h1
                    id="hero-heading"
                    className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.15] lg:leading-[1.12] text-balance break-words"
                  >
                    {t.home.heroTitle}
                  </h1>
                  <p className="mt-3 sm:mt-4 text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-3xl break-words">
                    {t.home.heroSubtitle}
                  </p>

                  {/* Short / Long Mode Switch + Notes Language Selector */}
                  <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                    <div
                      role="tablist"
                      aria-label="Input mode"
                      className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-zinc-200/75 dark:bg-zinc-800/90 border border-zinc-300/60 dark:border-zinc-700"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === "short"}
                        onClick={() => {
                          setMode("short");
                          setShortInputError(null);
                          setPastedError(null);
                        }}
                        className={`min-h-[44px] lg:min-h-0 px-4 py-2 lg:py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center justify-center cursor-pointer ${
                          mode === "short"
                            ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-xs"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                        }`}
                      >
                        {t.home.modeShort}
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === "long"}
                        onClick={() => {
                          setMode("long");
                          setShortInputError(null);
                          setPastedError(null);
                        }}
                        className={`min-h-[44px] lg:min-h-0 px-4 py-2 lg:py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center justify-center cursor-pointer ${
                          mode === "long"
                            ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-xs"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                        }`}
                      >
                        {t.home.modeLong}
                      </button>
                    </div>

                    {/* Independent Notes Language Selector */}
                    <div className="w-full sm:w-auto flex flex-col min-[375px]:flex-row min-[375px]:items-center min-[375px]:justify-between sm:justify-start gap-2 min-[375px]:gap-2.5">
                      <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                        {t.home.notesLanguageLabel}
                      </span>
                      <div
                        role="group"
                        aria-label={t.home.notesLanguageLabel}
                        className="w-full min-[375px]:w-auto grid grid-cols-2 sm:inline-flex items-center p-0.5 rounded-lg bg-zinc-200/75 dark:bg-zinc-800 border border-zinc-300/60 dark:border-zinc-700"
                      >
                        <button
                          type="button"
                          aria-pressed={notesLanguage === "hinglish"}
                          disabled={activeRun.loading}
                          onClick={() => setNotesLanguage("hinglish")}
                          className={`min-h-[44px] lg:min-h-0 px-3.5 lg:px-3 py-1.5 lg:py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-60 ${
                            notesLanguage === "hinglish"
                              ? "bg-white dark:bg-zinc-950 text-red-600 dark:text-red-400 shadow-2xs"
                              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                          }`}
                        >
                          {t.home.notesLanguageHinglish}
                        </button>
                        <button
                          type="button"
                          aria-pressed={notesLanguage === "english"}
                          disabled={activeRun.loading}
                          onClick={() => setNotesLanguage("english")}
                          className={`min-h-[44px] lg:min-h-0 px-3.5 lg:px-3 py-1.5 lg:py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-60 ${
                            notesLanguage === "english"
                              ? "bg-white dark:bg-zinc-950 text-red-600 dark:text-red-400 shadow-2xs"
                              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                          }`}
                        >
                          {t.home.notesLanguageEnglish}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Input Form */}
                  <form noValidate onSubmit={handleFormSubmit} className="mt-4">
                    {mode === "short" ? (
                      <>
                        <label htmlFor="youtube-url-input" className="sr-only">
                          {t.home.urlLabel}
                        </label>

                        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                          <div className="relative flex-1 min-w-0">
                            <Link2
                              className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                              aria-hidden="true"
                            />
                            <input
                              ref={inputRef}
                              id="youtube-url-input"
                              type="url"
                              inputMode="url"
                              value={urlInput}
                                onChange={(e) => {
                                  setUrlInput(e.target.value);
                                  if (shortInputError) setShortInputError(null);
                                  if (shortRun.error || shortRun.stoppedMessage) {
                                    setShortRun((prev) => ({
                                      ...prev,
                                      error: null,
                                      stoppedMessage: null,
                                    }));
                                  }
                                }}
                                placeholder={t.home.urlPlaceholder}
                                disabled={shortRun.loading}
                                aria-invalid={shortInputError ? true : undefined}
                                className={`w-full h-12 min-h-[48px] pl-11 pr-12 bg-white dark:bg-zinc-900 border rounded-xl text-base text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 shadow-2xs focus:outline-none focus:ring-2 disabled:opacity-60 transition-colors ${
                                  shortInputError
                                    ? "border-red-500 dark:border-red-500 focus:border-red-600 focus:ring-red-600/20"
                                    : "border-zinc-300 dark:border-zinc-700 focus:border-red-600 focus:ring-red-600/15"
                                }`}
                              />
                              {urlInput && !shortRun.loading && (
                                <button
                                  type="button"
                                  aria-label={t.home.clearLink}
                                  onClick={() => {
                                    setUrlInput("");
                                    setShortInputError(null);
                                    setShortRun((prev) => ({
                                      ...prev,
                                      error: null,
                                      stoppedMessage: null,
                                    }));
                                    inputRef.current?.focus();
                                  }}
                                  className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-md transition-colors cursor-pointer"
                                >
                                  <X className="w-4 h-4" aria-hidden="true" />
                                </button>
                              )}
                            </div>

                            {shortRun.loading ? (
                              <button
                                type="button"
                                disabled
                                className="w-full md:w-auto h-12 min-h-[48px] px-6 inline-flex items-center justify-center gap-2 bg-red-600/75 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-not-allowed opacity-80"
                              >
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>{t.home.processingBtn}</span>
                              </button>
                            ) : (
                              <button
                                type="submit"
                                className="w-full md:w-auto h-12 min-h-[48px] px-6 inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                              >
                                <span>{t.home.getNotesBtn}</span>
                                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>

                        {shortInputError && (
                          <div
                            role="alert"
                            className="mt-3 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-2.5 text-xs sm:text-sm text-red-900 dark:text-red-200 min-w-0"
                          >
                            <AlertCircle
                              className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span className="flex-1 min-w-0 break-words leading-relaxed">
                              {shortInputError}
                            </span>
                            <button
                              type="button"
                              aria-label={t.home.dismissError}
                              onClick={() => setShortInputError(null)}
                              className="w-11 h-11 min-w-[44px] min-h-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-lg text-red-700/80 dark:text-red-300/80 hover:text-red-950 dark:hover:text-red-50 hover:bg-red-100/80 dark:hover:bg-red-900/50 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:focus-visible:outline-red-400"
                            >
                              <X className="w-[18px] h-[18px]" aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        {/* Sample Videos */}
                        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="py-1">{t.home.trySample}</span>
                          {SAMPLE_VIDEOS.map((sample, idx) => (
                            <span
                              key={sample.url}
                              className="inline-flex items-center gap-2.5"
                            >
                              {idx > 0 && <span aria-hidden="true">·</span>}
                              <button
                                type="button"
                                disabled={shortRun.loading}
                                onClick={() => {
                                  setUrlInput(sample.url);
                                  setShortInputError(null);
                                  generateShortNotes(sample.url);
                                }}
                                className="min-h-[44px] md:min-h-0 inline-flex items-center py-1 text-left text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 underline underline-offset-4 decoration-zinc-300 dark:decoration-zinc-700 hover:decoration-red-600 dark:hover:decoration-red-400 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                {sample.label}
                              </button>
                            </span>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-4 shadow-2xs min-w-0">
                        <div>
                          <label
                            htmlFor="video-title-input"
                            className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                          >
                            {t.home.videoTitleLabel}{" "}
                            <span className="font-normal text-zinc-500 dark:text-zinc-400">
                              {t.home.videoTitleOptional}
                            </span>
                          </label>
                          <input
                            id="video-title-input"
                            type="text"
                            maxLength={200}
                            value={videoTitleInput}
                            onChange={(e) => setVideoTitleInput(e.target.value)}
                            disabled={longRun.loading}
                            placeholder={t.home.videoTitlePlaceholder}
                            className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base lg:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 disabled:opacity-60 transition-colors"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="transcript-textarea"
                            className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100"
                          >
                            {t.home.transcriptLabel}
                          </label>
                          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed break-words">
                            {t.home.transcriptHelper}
                          </p>
                          <textarea
                            ref={pastedTextareaRef}
                            id="transcript-textarea"
                            rows={9}
                            value={pastedTranscript}
                            onChange={(e) => {
                              setPastedTranscript(e.target.value);
                              if (pastedError) setPastedError(null);
                              if (longRun.error || longRun.stoppedMessage) {
                                setLongRun((prev) => ({
                                  ...prev,
                                  error: null,
                                  stoppedMessage: null,
                                }));
                              }
                            }}
                            disabled={longRun.loading}
                            aria-invalid={pastedError ? true : undefined}
                            placeholder={t.home.transcriptPlaceholder}
                            className={`mt-3 w-full min-h-[220px] resize-y p-4 bg-zinc-50 dark:bg-zinc-950 border rounded-xl text-base lg:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 disabled:opacity-60 transition-colors ${
                              pastedError
                                ? "border-red-500 dark:border-red-500 focus:border-red-600 focus:ring-red-600/20"
                                : "border-zinc-300 dark:border-zinc-700 focus:border-red-600 focus:ring-red-600/15"
                            }`}
                          />
                          {pastedError && (
                            <div
                              role="alert"
                              className="mt-3 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-2.5 text-xs sm:text-sm text-red-900 dark:text-red-200 min-w-0"
                            >
                              <AlertCircle
                                className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span className="flex-1 min-w-0 break-words leading-relaxed">
                                {pastedError}
                              </span>
                              <button
                                type="button"
                                aria-label={t.home.dismissError}
                                onClick={() => setPastedError(null)}
                                className="w-11 h-11 min-w-[44px] min-h-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-lg text-red-700/80 dark:text-red-300/80 hover:text-red-950 dark:hover:text-red-50 hover:bg-red-100/80 dark:hover:bg-red-900/50 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:focus-visible:outline-red-400"
                              >
                                <X className="w-[18px] h-[18px]" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-end">
                          {longRun.loading ? (
                            <button
                              type="button"
                              disabled
                              className="w-full md:w-auto min-h-[44px] h-11 px-6 inline-flex items-center justify-center gap-2 bg-red-600/75 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-not-allowed opacity-80"
                            >
                              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                              <span>{t.home.processingBtn}</span>
                            </button>
                          ) : (
                            <button
                              type="submit"
                              className="w-full md:w-auto min-h-[44px] h-11 px-6 inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                            >
                              <span>{t.home.getNotesBtn}</span>
                              <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </form>
                </section>

                {/* Result Area Below the Input — isolated per active mode */}
                <section
                  id="results"
                  aria-live="polite"
                  className={`mt-8 md:mt-10 space-y-6 min-w-0 ${
                    activeRun.result ? "mb-12 md:mb-16 lg:mb-20" : ""
                  }`}
                >
                  {activeRun.pausedJob && !activeRun.loading && (
                    <RateLimitBanner
                      job={activeRun.pausedJob}
                      nowMs={nowMs}
                      needsApiKey={!canUseGeneration(credentials, ownerSession)}
                      isRunning={activeRun.loading}
                      t={t.rateLimitBanner}
                      onResumeNow={() => void resumePausedJob(mode, false)}
                      onChangeAutoResume={(autoMode) =>
                        handleChangeAutoResume(mode, autoMode)
                      }
                      onCancel={() => handleCancelPausedJob(mode)}
                      onOpenApiKey={() => setApiKeyModalOpen(true)}
                    />
                  )}

                  {activeRun.error && (
                    <div
                      role="alert"
                      className="p-4 sm:p-5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-3 text-red-950 dark:text-red-100 min-w-0"
                    >
                      <AlertCircle
                        className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold">{t.home.errorHeading}</p>
                        <p className="mt-1 text-sm text-red-800 dark:text-red-200 leading-relaxed break-words">
                          {activeRun.error.message}
                        </p>
                        {activeRun.error.isOwnerAccessDisabled && ownerSession.loggedIn && (
                          <div className="mt-2.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
                            <button
                              type="button"
                              onClick={() => void handleToggleOwnerAccess(true)}
                              className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-3.5 py-2 lg:py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                            >
                              <span>{t.home.turnOnOwnerAccessBtn}</span>
                            </button>
                          </div>
                        )}
                        {activeRun.error.isOwnerKeyInvalid && ownerSession.loggedIn && (
                          <div className="mt-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
                            <button
                              type="button"
                              onClick={() => navigate("/profile")}
                              className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-3.5 py-2 lg:py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.home.goToProfileBtn}</span>
                            </button>
                          </div>
                        )}
                        {!activeRun.error.isOwnerKeyInvalid &&
                          !activeRun.error.isOwnerAccessDisabled &&
                          (activeRun.error.needsApiKeyAction ||
                            activeRun.error.canRetry ||
                            activeRun.error.debugDetail) && (
                          <div className="mt-2.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
                            {activeRun.error.canRetry && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (mode === "short") {
                                    setShortRun((prev) => ({
                                      ...prev,
                                      error: null,
                                      showDebugDetail: false,
                                    }));
                                    void generateShortNotes(urlInput);
                                  } else {
                                    const resumeTarget =
                                      longRun.result ?? undefined;
                                    setLongRun((prev) => ({
                                      ...prev,
                                      error: null,
                                      showDebugDetail: false,
                                    }));
                                    void generateLongNotes({
                                      resumeNote: resumeTarget,
                                    });
                                  }
                                }}
                                className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-3 py-2 lg:py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                              >
                                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.home.tryAgainBtn}</span>
                              </button>
                            )}
                            {activeRun.error.needsApiKeyAction && (
                              <button
                                type="button"
                                onClick={() => setApiKeyModalOpen(true)}
                                className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-3 py-2 lg:py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.home.openApiKeyBtn}</span>
                              </button>
                            )}
                            {activeRun.error.debugDetail && (
                              <button
                                type="button"
                                aria-expanded={activeRun.showDebugDetail}
                                onClick={() => {
                                  if (mode === "short") {
                                    setShortRun((prev) => ({
                                      ...prev,
                                      showDebugDetail: !prev.showDebugDetail,
                                    }));
                                  } else {
                                    setLongRun((prev) => ({
                                      ...prev,
                                      showDebugDetail: !prev.showDebugDetail,
                                    }));
                                  }
                                }}
                                className="min-h-[44px] lg:min-h-0 inline-flex items-center self-start sm:self-auto px-1 -ml-1 sm:ml-0 sm:px-0 text-xs font-medium text-red-800/80 dark:text-red-300/80 hover:text-red-950 dark:hover:text-red-100 underline underline-offset-2 cursor-pointer"
                              >
                                {activeRun.showDebugDetail
                                  ? t.home.technicalDetailsHide
                                  : t.home.technicalDetailsShow}
                              </button>
                            )}
                          </div>
                        )}
                        {!activeRun.error.isOwnerKeyInvalid &&
                          activeRun.error.debugDetail &&
                          activeRun.showDebugDetail && (
                          <p className="mt-2 text-xs font-mono text-zinc-600 dark:text-zinc-400 break-words leading-relaxed bg-white/70 dark:bg-zinc-900/70 p-2.5 rounded-lg border border-red-200/70 dark:border-red-900/60">
                            {activeRun.error.debugDetail}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={t.home.dismissError}
                        onClick={() => {
                          if (mode === "short") {
                            setShortRun((prev) => ({
                              ...prev,
                              error: null,
                              showDebugDetail: false,
                            }));
                          } else {
                            setLongRun((prev) => ({
                              ...prev,
                              error: null,
                              showDebugDetail: false,
                            }));
                          }
                        }}
                        className="w-11 h-11 min-w-[44px] min-h-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-red-700/80 dark:text-red-300/80 hover:text-red-950 dark:hover:text-red-50 hover:bg-red-100/80 dark:hover:bg-red-900/50 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:focus-visible:outline-red-400"
                      >
                        <X className="w-[18px] h-[18px]" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  {activeRun.stoppedMessage && !activeRun.loading && !activeRun.error && (
                    <div
                      role="status"
                      className="p-4 sm:p-5 bg-zinc-100/80 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-between gap-3 text-sm text-zinc-700 dark:text-zinc-300 min-w-0"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <Square
                          className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="font-medium break-words min-w-0">
                          {activeRun.stoppedMessage}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label={t.home.dismissError}
                        onClick={() => {
                          if (mode === "short") {
                            setShortRun((prev) => ({ ...prev, stoppedMessage: null }));
                          } else {
                            setLongRun((prev) => ({ ...prev, stoppedMessage: null }));
                          }
                        }}
                        className="w-11 h-11 min-w-[44px] min-h-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                      >
                        <X className="w-[18px] h-[18px]" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  {activeRun.loading && !activeRun.result && (
                    <div
                      aria-label={t.home.analyzingBtn}
                      className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 lg:p-8 space-y-6 min-w-0"
                    >
                      <div className="border-b border-zinc-100 dark:border-zinc-800 pb-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2.5 min-w-0">
                          <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                            <Loader2
                              className="w-4 h-4 text-red-600 dark:text-red-400 animate-spin shrink-0 mt-0.5 sm:mt-0"
                              aria-hidden="true"
                            />
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 break-words min-w-0">
                              {activeRun.progress?.rateLimitWaitResetAt
                                ? t.home.rateLimitWaitProgress.replace(
                                    "{time}",
                                    formatCountdownDuration(
                                      Math.max(
                                        1,
                                        Math.ceil(
                                          (Date.parse(activeRun.progress.rateLimitWaitResetAt) -
                                            nowMs) /
                                            1000
                                        )
                                      )
                                    )
                                  )
                                : (activeRun.progress?.message ?? t.home.progressDefault)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            {activeRun.progress?.totalChunks &&
                              activeRun.progress.totalChunks > 1 && (
                                <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400 shrink-0">
                                  {activeRun.progress.currentChunk ?? 0}/
                                  {activeRun.progress.totalChunks}
                                </span>
                              )}
                            <button
                              type="button"
                              aria-label={t.home.stopGenerationAria}
                              onClick={() => handleStopGeneration(mode)}
                              className="no-print min-h-[44px] min-w-[44px] px-3 py-1.5 inline-flex items-center justify-center gap-1.5 bg-white dark:bg-zinc-900 border border-red-600 dark:border-red-500 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 active:bg-red-100 dark:active:bg-red-950/60 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:focus-visible:outline-red-400"
                            >
                              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                              <span>{t.home.stopBtn}</span>
                            </button>
                          </div>
                        </div>

                        {activeRun.progress?.totalChunks &&
                          activeRun.progress.totalChunks > 1 && (
                            <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-red-600 dark:bg-red-500 transition-all duration-300"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.round(
                                      ((activeRun.progress.currentChunk ?? 0) /
                                        activeRun.progress.totalChunks) *
                                        100
                                    )
                                  )}%`,
                                }}
                              />
                            </div>
                          )}
                      </div>

                      <div className="flex flex-col md:flex-row gap-6 animate-pulse">
                        <div className="w-full md:w-64 aspect-video rounded-xl bg-zinc-200 dark:bg-zinc-800 shrink-0" />
                        <div className="flex-1 space-y-3">
                          <div className="h-6 bg-zinc-200 dark:bg-zinc-800 rounded-md w-3/4" />
                          <div className="h-4 bg-zinc-100 dark:bg-zinc-800/70 rounded-md w-1/2" />
                          <div className="h-4 bg-zinc-100 dark:bg-zinc-800/70 rounded-md w-full mt-4" />
                          <div className="h-4 bg-zinc-100 dark:bg-zinc-800/70 rounded-md w-5/6" />
                        </div>
                      </div>

                      <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3 animate-pulse">
                        <div className="h-5 bg-zinc-200 dark:bg-zinc-800 rounded-md w-40" />
                        <div className="h-4 bg-zinc-100 dark:bg-zinc-800/70 rounded-md w-full" />
                        <div className="h-4 bg-zinc-100 dark:bg-zinc-800/70 rounded-md w-11/12" />
                        <div className="h-4 bg-zinc-100 dark:bg-zinc-800/70 rounded-md w-4/5" />
                      </div>
                    </div>
                  )}

                  {activeRun.result && (
                    <NotesCard
                      key={`${mode}-${activeRun.result.id}`}
                      result={activeRun.result}
                      t={t.notesCard}
                      exportLabels={t.exportMenu}
                      modeLabels={{
                        short: t.home.modeShortBadge,
                        long: t.home.modeLongBadge,
                      }}
                      onToast={showToast}
                      onClearResult={() => handleClearModeResult(mode)}
                      onStop={() => handleStopGeneration(mode)}
                      onContinuePartial={() => handleContinuePartialNote(activeRun.result!)}
                      isStreaming={activeRun.loading}
                      streamMessage={
                        activeRun.progress?.rateLimitWaitResetAt
                          ? t.home.rateLimitWaitProgress.replace(
                              "{time}",
                              formatCountdownDuration(
                                Math.max(
                                  1,
                                  Math.ceil(
                                    (Date.parse(activeRun.progress.rateLimitWaitResetAt) -
                                      nowMs) /
                                      1000
                                  )
                                )
                              )
                            )
                          : (activeRun.progress?.message ?? null)
                      }
                      streamProgress={activeRun.progress}
                      onRetryChunk={(chunkIndex) =>
                        handleRetryChunkForNote(activeRun.result!, chunkIndex)
                      }
                    />
                  )}

                  {!activeRun.loading &&
                    !activeRun.result &&
                    !activeRun.error &&
                    !activeRun.pausedJob && (
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 lg:p-8 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-5 sm:pb-6 border-b border-zinc-100 dark:border-zinc-800">
                        <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 break-words">
                          {t.home.overviewHeading}
                        </h2>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400 break-words">
                          {t.home.overviewSubheading}
                        </span>
                      </div>

                      <div className="mt-5 sm:mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 lg:gap-10">
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-medium text-red-600 dark:text-red-400 tabular-nums">
                            01.
                          </p>
                          <h3 className="mt-2 text-base font-semibold text-zinc-950 dark:text-zinc-50 break-words">
                            {t.home.card1Title}
                          </h3>
                          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                            {t.home.card1Body}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="font-mono text-xs font-medium text-red-600 dark:text-red-400 tabular-nums">
                            02.
                          </p>
                          <h3 className="mt-2 text-base font-semibold text-zinc-950 dark:text-zinc-50 break-words">
                            {t.home.card2Title}
                          </h3>
                          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                            {t.home.card2Body}
                          </p>
                        </div>

                        <div className="min-w-0 md:col-span-2 lg:col-span-1">
                          <p className="font-mono text-xs font-medium text-red-600 dark:text-red-400 tabular-nums">
                            03.
                          </p>
                          <h3 className="mt-2 text-base font-semibold text-zinc-950 dark:text-zinc-50 break-words">
                            {t.home.card3Title}
                          </h3>
                          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                            {t.home.card3Body}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Latest 3 Saved Notes on Home Page */}
                {latestThreeNotes.length > 0 && (
                  <section
                    id="saved-notes"
                    aria-labelledby="saved-notes-heading"
                    className="mt-12 md:mt-16 pt-8 md:pt-10 border-t border-zinc-200 dark:border-zinc-800 min-w-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2
                        id="saved-notes-heading"
                        className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
                      >
                        {t.home.savedHeading}
                      </h2>

                      <div className="flex items-center gap-2">
                        {history.length > 1 && (
                          <Link
                            to="/saved"
                            className="inline-flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 px-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                          >
                            <span>{t.home.seeAll}</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ type: "clear_all" })}
                          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 px-2 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                        >
                          {t.home.clearAll}
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                      {latestThreeNotes.map((item) => {
                        const itemMode = resolveNoteMode(item);
                        const sectionCount = item.isLongTranscriptMode
                          ? (item.chunks?.length ?? item.totalChunks ?? 0)
                          : item.importantNotes.length;
                        const langBadge =
                          item.notesLanguage === "english"
                            ? t.home.englishBadge
                            : t.home.hinglishBadge;
                        const modeBadge =
                          itemMode === "long"
                            ? t.home.modeLongBadge
                            : t.home.modeShortBadge;
                        const savedDate = formatPreviewDate(item.createdAt);

                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors min-w-0"
                          >
                            <Link
                              to={`/notes/${encodeURIComponent(item.id)}`}
                              className="flex-1 min-w-0 min-h-[44px] lg:min-h-0 flex flex-col justify-center py-0.5"
                            >
                              <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 hover:text-red-600 dark:hover:text-red-400 transition-colors line-clamp-2 sm:truncate break-words">
                                {item.videoTitle}
                              </p>
                              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                  {modeBadge}
                                </span>
                                {item.isPartial && (
                                  <>
                                    {" · "}
                                    <span className="font-semibold text-amber-700 dark:text-amber-300">
                                      {t.home.partialBadge}
                                    </span>
                                  </>
                                )}
                                {" · "}
                                {item.channelName ? `${item.channelName} · ` : ""}
                                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                  {langBadge}
                                </span>
                                {" · "}
                                <span className="tabular-nums">
                                  {sectionCount} {t.home.sectionsSuffix}
                                </span>
                                {savedDate ? ` · ${savedDate}` : ""}
                              </p>
                            </Link>

                            <button
                              type="button"
                              aria-label={`${t.savedPage.deleteAriaPrefix} ${item.videoTitle}`}
                              onClick={() =>
                                setConfirmAction({ type: "delete_one", note: item })
                              }
                              className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 lg:p-2 inline-flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            }
          />

          <Route
            path="/saved"
            element={
              <SavedNotesPage
                notes={history}
                t={t}
                onRequestDelete={(note) =>
                  setConfirmAction({ type: "delete_one", note })
                }
                onRequestClearAll={() => setConfirmAction({ type: "clear_all" })}
                onImportNotes={handleImportNotes}
                onToast={showToast}
              />
            }
          />

          <Route
            path="/notes/:id"
            element={
              <NoteDetailPage
                notes={history}
                t={t}
                onRetryChunk={handleRetryChunkForNote}
                onContinuePartial={handleContinuePartialNote}
                onToast={showToast}
              />
            }
          />

          <Route path="/about" element={<AboutPage t={t} />} />
          <Route path="/faq" element={<FaqPage t={t} />} />
          <Route path="/terms" element={<TermsPage t={t} />} />
          <Route path="/privacy" element={<PrivacyPage t={t} />} />
          <Route
            path="/o/:slug"
            element={
              <OwnerPortalPage
                t={t}
                ownerSession={ownerSession}
                onSessionUpdate={(next) => {
                  ownerSessionRef.current = next;
                  setOwnerSession(next);
                }}
                onToggleOwnerAccess={handleToggleOwnerAccess}
                onLogout={handleOwnerLogout}
                onToast={(msg, tone) => showToast(msg, tone)}
              />
            }
          />
          <Route
            path="/profile"
            element={
              <ProfilePage
                t={t}
                ownerSession={ownerSession}
                onSessionUpdate={(next) => {
                  ownerSessionRef.current = next;
                  setOwnerSession(next);
                }}
                onToggleOwnerAccess={handleToggleOwnerAccess}
                onLogout={async () => {
                  await handleOwnerLogout();
                  navigate("/");
                }}
                onLoggedOutEverywhere={() => {
                  resetLocalOwnerState();
                  navigate("/");
                }}
                onOwnerKeyUpdated={() => {
                  const nextSession: OwnerSessionState = {
                    ...ownerSessionRef.current,
                    hasServerKey: true,
                  };
                  ownerSessionRef.current = nextSession;
                  setOwnerSession(nextSession);
                  setShortRun((prev) =>
                    prev.error?.isOwnerKeyInvalid ? { ...prev, error: null } : prev
                  );
                  setLongRun((prev) =>
                    prev.error?.isOwnerKeyInvalid ? { ...prev, error: null } : prev
                  );
                }}
                onAccountDeleted={() => {
                  resetLocalOwnerState();
                  navigate("/");
                }}
                onToast={(msg, tone) => showToast(msg, tone)}
              />
            }
          />
          <Route path="*" element={<NotFoundPage t={t} />} />
        </Routes>
      </main>

      <Footer t={t} onBrandClick={resetHomeWorkspace} />

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction?.type === "clear_all"
            ? t.home.confirmClearTitle
            : t.home.confirmDeleteTitle
        }
        message={
          confirmAction?.type === "clear_all"
            ? t.home.confirmClearMessage
            : t.home.confirmDeleteMessage
        }
        confirmLabel={
          confirmAction?.type === "clear_all"
            ? t.home.confirmClearBtn
            : t.home.confirmDeleteBtn
        }
        cancelLabel={t.home.confirmCancel}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmAction(null)}
      />

      <ApiKeyModal
        open={apiKeyModalOpen}
        credentials={credentials}
        t={t.apiKeyModal}
        noticeMessage={apiKeyModalNotice}
        onClose={() => {
          setApiKeyModalOpen(false);
          setApiKeyModalNotice(null);
        }}
        onCredentialsChange={(nextCreds) => {
          credentialsRef.current = nextCreds;
          setCredentials(nextCreds);
          if (canUseGeneration(nextCreds, ownerSessionRef.current)) {
            setApiKeyModalNotice(null);
            setShortRun((prev) =>
              prev.error?.needsApiKeyAction ? { ...prev, error: null } : prev
            );
            setLongRun((prev) =>
              prev.error?.needsApiKeyAction ? { ...prev, error: null } : prev
            );
            const pendingMode = pendingResumeModeRef.current;
            if (pendingMode) {
              pendingResumeModeRef.current = null;
              window.setTimeout(() => {
                void resumePausedJob(pendingMode, false);
              }, 80);
            }
          }
        }}
        onToast={(msg, tone) => showToast(msg, tone)}
      />
    </div>
  );
}
