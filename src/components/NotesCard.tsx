import { useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Play,
  PlaySquare,
  RotateCw,
  Share2,
  Square,
  X,
} from "lucide-react";
import type { TranslationContent } from "../i18n";
import type { ChunkNoteResult, VideoNotesResult } from "../types";
import {
  buildVideoTimestampUrl,
  copyNoteToClipboard,
  extractYouTubeVideoIdFromUrl,
  formatNotesMarkdown,
  resolveNoteMode,
  shareOrCopyNote,
} from "../utils/noteExport";
import { DownloadMenu } from "./DownloadMenu";

export { formatNotesMarkdown };

interface NotesCardProps {
  result: VideoNotesResult;
  t: TranslationContent["notesCard"];
  exportLabels: TranslationContent["exportMenu"];
  modeLabels: { short: string; long: string };
  onToast?: (message: string, tone?: "default" | "error") => void;
  onClearResult?: () => void;
  onStop?: () => void;
  onContinuePartial?: () => void;
  isStreaming?: boolean;
  streamMessage?: string | null;
  streamProgress?: { currentChunk?: number; totalChunks?: number } | null;
  onRetryChunk?: (chunkIndex: number) => void;
}

type SectionFilter = "all" | "summary" | "notes" | "takeaways";

function formatTime(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(isoString));
  } catch {
    return "Just now";
  }
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

function ChunkSection({
  chunk,
  t,
  videoUrl,
  onRetry,
}: {
  chunk: ChunkNoteResult;
  t: TranslationContent["notesCard"];
  videoUrl?: string;
  onRetry?: (chunkIndex: number) => void;
}) {
  const [showDetail, setShowDetail] = useState(false);
  const rangeHeading = chunk.endLabel
    ? `${chunk.startLabel} - ${chunk.endLabel}`
    : chunk.startLabel;

  if (chunk.status === "failed" || chunk.status === "retrying") {
    const isRetrying = chunk.status === "retrying";
    return (
      <div className="py-5 first:pt-0 last:pb-0 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
          <h4 className="text-base font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 break-words">
            {rangeHeading}
          </h4>
          {onRetry && (
            <button
              type="button"
              disabled={isRetrying}
              onClick={() => onRetry(chunk.index)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 px-3.5 py-2 lg:py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:bg-red-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRetrying ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>{t.retryingBtn}</span>
                </>
              ) : (
                <>
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.retryBtn}</span>
                </>
              )}
            </button>
          )}
        </div>
        <div className="mt-3 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-2.5 text-xs text-red-900 dark:text-red-200 min-w-0">
          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="min-w-0 break-words leading-relaxed">
              {chunk.error || t.failedSegmentFallback}
            </p>
            {chunk.debugDetail && !isRetrying && (
              <div className="mt-1">
                <button
                  type="button"
                  onClick={() => setShowDetail((prev) => !prev)}
                  className="min-h-[44px] lg:min-h-0 inline-flex items-center px-1 -ml-1 text-xs font-medium text-red-800/80 dark:text-red-300/80 hover:text-red-950 dark:hover:text-red-100 underline underline-offset-2 cursor-pointer"
                >
                  {showDetail ? t.technicalDetailsHide : t.technicalDetailsShow}
                </button>
                {showDetail && (
                  <p className="mt-2 text-xs font-mono text-zinc-600 dark:text-zinc-400 break-words leading-relaxed bg-white/75 dark:bg-zinc-900/75 p-2.5 rounded-lg border border-red-200/70 dark:border-red-900/60">
                    {chunk.debugDetail}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 first:pt-0 last:pb-0 space-y-4 min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2 min-w-0">
        <h4 className="text-base font-semibold font-mono tabular-nums text-red-600 dark:text-red-400 break-words">
          {rangeHeading}
        </h4>
        <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
          {t.partLabel} {chunk.index + 1}
        </span>
      </div>

      {chunk.summary && (
        <p className="text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300 break-words">
          {chunk.summary}
        </p>
      )}

      {chunk.importantNotes.length > 0 && (
        <div className="space-y-4 pt-1 min-w-0">
          {chunk.importantNotes.map((sec, sIdx) => {
            const timestampHref = buildVideoTimestampUrl(videoUrl, sec.timestamp);
            return (
              <div key={`${sec.heading}-${sIdx}`} className="min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-2 min-w-0">
                  <h5 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 break-words min-w-0">
                    {sec.heading}
                  </h5>
                  {sec.timestamp &&
                    (timestampHref ? (
                      <a
                        href={timestampHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 -my-2 sm:my-0 text-xs font-mono tabular-nums text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 underline decoration-red-300 dark:decoration-red-800 hover:decoration-red-600 dark:hover:decoration-red-400 underline-offset-2 shrink-0 transition-colors"
                      >
                        <span>{sec.timestamp}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400 shrink-0">
                        {sec.timestamp}
                      </span>
                    ))}
                </div>
              <ul className="mt-2 space-y-2 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                {sec.points.map((point, pIdx) => (
                  <li key={pIdx} className="flex items-start gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="mt-2.5 w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500 shrink-0"
                    />
                    <span className="min-w-0 break-words">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function NotesCard({
  result,
  t,
  exportLabels,
  modeLabels,
  onToast,
  onClearResult,
  onStop,
  onContinuePartial,
  isStreaming = false,
  streamMessage = null,
  streamProgress = null,
  onRetryChunk,
}: NotesCardProps) {
  const [filter, setFilter] = useState<SectionFilter>("all");
  const [copied, setCopied] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);

  const handleCopy = async () => {
    const ok = await copyNoteToClipboard(result);
    if (ok) {
      setCopied(true);
      onToast?.(exportLabels.copiedToast);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      onToast?.(exportLabels.copyFailedToast, "error");
    }
  };

  const handleShare = async () => {
    const status = await shareOrCopyNote(result);
    if (status === "copied") {
      onToast?.(exportLabels.copiedToast);
    } else if (status === "failed") {
      onToast?.(exportLabels.copyFailedToast, "error");
    }
  };

  const noteMode = resolveNoteMode(result);

  const summaryParagraphs = result.summary
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks = result.chunks ?? [];
  const isTranscriptMode = Boolean(result.isLongTranscriptMode);

  const effectiveTakeaways = isTranscriptMode
    ? chunks.flatMap((c) => (c.status === "done" ? c.keyTakeaways : []))
    : result.keyTakeaways;

  const effectiveTerms = isTranscriptMode
    ? chunks.flatMap((c) => (c.status === "done" ? c.keyTerms : []))
    : result.keyTerms;

  const noteSectionCount = isTranscriptMode
    ? chunks.length
    : result.importantNotes.length;

  const showSummary = filter === "all" || filter === "summary";
  const showNotes = filter === "all" || filter === "notes";
  const showTakeaways = filter === "all" || filter === "takeaways";

  const hasSummaryBlock =
    showSummary && (summaryParagraphs.length > 0 || (isTranscriptMode && isStreaming));
  const hasTakeawaysBlock = showTakeaways && effectiveTakeaways.length > 0;
  const hasTermsBlock = showTakeaways && effectiveTerms.length > 0;
  const hasNotesBlock =
    showNotes &&
    (isTranscriptMode ? chunks.length > 0 || isStreaming : result.importantNotes.length > 0);

  const hasLeftColumnContent = hasSummaryBlock || hasTakeawaysBlock || hasTermsBlock;
  const isDesktopTwoCol = filter === "all" && hasLeftColumnContent && hasNotesBlock;

  const notesLanguageBadge =
    result.notesLanguage === "english" ? t.notesTagEnglish : t.notesTagHinglish;

  return (
    <article
      aria-label="Generated video notes"
      className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden min-w-0"
    >
      {/* Live Stream Status Strip */}
      {isStreaming && streamMessage && (
        <div className="px-4 sm:px-6 lg:px-8 py-4 bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5 min-w-0">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
              <Loader2
                className="w-4 h-4 text-red-600 dark:text-red-400 animate-spin shrink-0 mt-0.5 sm:mt-0"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 break-words min-w-0">
                {streamMessage}
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              {streamProgress?.totalChunks && streamProgress.totalChunks > 1 && (
                <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400 shrink-0">
                  {streamProgress.currentChunk ?? 0}/{streamProgress.totalChunks}
                </span>
              )}
              {onStop && (
                <button
                  type="button"
                  aria-label={t.stopGenerationAria}
                  onClick={onStop}
                  className="no-print min-h-[44px] min-w-[44px] px-3 py-1.5 inline-flex items-center justify-center gap-1.5 bg-white dark:bg-zinc-900 border border-red-600 dark:border-red-500 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 active:bg-red-100 dark:active:bg-red-950/60 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:focus-visible:outline-red-400"
                >
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>{t.stopBtn}</span>
                </button>
              )}
            </div>
          </div>
          {streamProgress?.totalChunks && streamProgress.totalChunks > 1 && (
            <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-red-600 dark:bg-red-500 transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((streamProgress.currentChunk ?? 0) / streamProgress.totalChunks) * 100
                    )
                  )}%`,
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Top Video Header */}
      <div className="relative p-4 sm:p-6 lg:p-8 border-b border-zinc-100 dark:border-zinc-800">
        {onClearResult && !isStreaming && (
          <button
            type="button"
            aria-label={t.closeResultAria}
            onClick={onClearResult}
            className="no-print absolute top-3 right-3 sm:top-5 sm:right-5 lg:top-6 lg:right-6 z-10 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-white/90 dark:bg-zinc-900/90 md:bg-transparent md:dark:bg-transparent backdrop-blur-xs md:backdrop-blur-none border border-zinc-200/80 dark:border-zinc-700/80 md:border-transparent shadow-xs md:shadow-none text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}

        <div className="flex flex-col md:flex-row md:items-start gap-5 md:gap-6 min-w-0">
          {result.canonicalUrl && result.thumbnailUrl && (
            <a
              href={result.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block w-full md:w-64 aspect-video rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              {!thumbFailed ? (
                <img
                  src={result.thumbnailUrl}
                  alt={`Thumbnail for ${result.videoTitle}`}
                  referrerPolicy="no-referrer"
                  onError={() => setThumbFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 p-4 text-center">
                  <PlaySquare className="w-7 h-7 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
                  <span className="text-xs font-mono tabular-nums text-zinc-600 dark:text-zinc-300 break-all">
                    {result.videoId}
                  </span>
                </div>
              )}
            </a>
          )}

          <div className="flex-1 min-w-0">
            <h2
              className={`text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 leading-snug text-balance break-words ${
                onClearResult && !isStreaming ? "pr-12 sm:pr-14" : ""
              }`}
            >
              {result.videoTitle}
            </h2>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              {result.channelName && (
                <>
                  <span className="font-medium text-zinc-700 dark:text-zinc-200 break-words">
                    {result.channelName}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              {result.canonicalUrl && (
                <>
                  <span className="font-mono tabular-nums break-all">
                    {extractYouTubeVideoIdFromUrl(result.canonicalUrl) ?? result.videoId}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              {typeof result.durationSeconds === "number" && result.durationSeconds > 0 && (
                <>
                  <span className="tabular-nums">{formatDuration(result.durationSeconds)}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              {isTranscriptMode && typeof result.totalChunks === "number" && (
                <>
                  <span className="tabular-nums">
                    {t.transcriptModeLabel} ({result.totalChunks}{" "}
                    {result.totalChunks === 1 ? t.partsSingular : t.partsPlural})
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {noteMode === "long" ? modeLabels.long : modeLabels.short}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {notesLanguageBadge}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatTime(result.createdAt)}</span>
            </div>

            {result.tldr && (
              <p className="mt-4 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-[68ch] break-words">
                {result.tldr}
              </p>
            )}

            {result.isPartial && !isStreaming && (
              <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 break-words">
                  {t.partialStoppedBadge
                    .replace(
                      "{x}",
                      String(
                        result.stoppedAtPart ??
                          chunks.filter((c) => c.status === "done").length
                      )
                    )
                    .replace(
                      "{y}",
                      String(result.totalChunks ?? Math.max(1, chunks.length))
                    )}
                </span>
                {onContinuePartial && (
                  <button
                    type="button"
                    onClick={onContinuePartial}
                    className="no-print w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>{t.continueBtn}</span>
                  </button>
                )}
              </div>
            )}

            <div className="no-print mt-5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] lg:min-h-0 px-4 lg:px-3.5 py-2 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                    <span>{t.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                    <span>{t.copyAll}</span>
                  </>
                )}
              </button>

              <DownloadMenu
                note={result}
                labels={exportLabels}
                onToast={onToast}
                align="left"
                fullWidthOnMobile
              />

              <button
                type="button"
                onClick={handleShare}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 px-4 lg:px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                <span>{exportLabels.shareButton}</span>
              </button>

              {result.canonicalUrl && (
                <a
                  href={result.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 px-4 lg:px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                >
                  <span>{t.watchOnYoutube}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
                </a>
              )}

              {onClearResult && (
                <button
                  type="button"
                  onClick={onClearResult}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 px-4 lg:px-3.5 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 hover:bg-red-50/50 dark:hover:bg-red-950/30 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.clearResultBtn}</span>
                </button>
              )}
            </div>

            {onClearResult && (
              <p className="no-print mt-2 text-xs text-zinc-500 dark:text-zinc-400 break-words">
                {t.clearResultHelper}
              </p>
            )}
          </div>
        </div>

        {/* Interactive Section Filter */}
        <div
          role="tablist"
          aria-label="Filter note sections"
          className="mt-6 pt-5 border-t border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 min-w-0"
        >
          <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg max-w-full">
            {(
              [
                { id: "all", label: t.tabAll },
                { id: "summary", label: t.tabSummary },
                { id: "notes", label: t.tabNotes },
                { id: "takeaways", label: t.tabTakeaways },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[44px] lg:min-h-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center text-center min-w-0 truncate sm:whitespace-nowrap sm:shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                }`}
              >
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums sm:shrink-0 break-words min-w-0">
            {noteSectionCount} {isTranscriptMode ? t.transcriptSections : t.topicSections} ·{" "}
            {effectiveTakeaways.length} {t.keyTakeawaysLabel}
          </div>
        </div>
      </div>

      {/* Main Content Body:
          Mobile & Tablet (<lg): single column in order: Summary -> Key Takeaways -> Important Notes -> Key Terms.
          Desktop (>=lg): two columns (Left: Summary, Key Takeaways, Key Terms; Right: Important Notes). */}
      <div className="p-4 sm:p-6 lg:p-10">
        <div
          className={
            isDesktopTwoCol
              ? "grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto_auto_1fr] gap-8 lg:gap-x-12 lg:gap-y-8 items-start"
              : "space-y-8"
          }
        >
          {hasSummaryBlock && (
            <section
              aria-labelledby="section-summary"
              className={`min-w-0 ${
                isDesktopTwoCol ? "lg:col-start-1 lg:col-span-5 lg:row-start-1" : ""
              }`}
            >
              <h3
                id="section-summary"
                className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                {t.summaryTitle}
              </h3>
              {summaryParagraphs.length > 0 ? (
                <div className="mt-3 space-y-4 text-[15px] sm:text-base leading-[1.7] text-zinc-700 dark:text-zinc-300 break-words">
                  {summaryParagraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
                  {t.summaryPending}
                </p>
              )}
            </section>
          )}

          {hasTakeawaysBlock && (
            <section
              aria-labelledby="section-takeaways"
              className={`min-w-0 ${
                hasSummaryBlock ? "pt-8 border-t border-zinc-100 dark:border-zinc-800" : ""
              } ${isDesktopTwoCol ? "lg:col-start-1 lg:col-span-5 lg:row-start-2" : ""}`}
            >
              <h3
                id="section-takeaways"
                className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                {t.takeawaysTitle}
              </h3>
              <ol className="mt-4 space-y-3">
                {effectiveTakeaways.map((takeaway, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300 min-w-0"
                  >
                    <span className="font-mono text-xs font-medium tabular-nums text-zinc-500 dark:text-zinc-400 mt-1 shrink-0">
                      {String(idx + 1).padStart(2, "0")}.
                    </span>
                    <span className="min-w-0 break-words">{takeaway}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {hasNotesBlock && (
            <section
              aria-labelledby="section-notes"
              className={`min-w-0 ${
                hasSummaryBlock || hasTakeawaysBlock
                  ? "pt-8 border-t border-zinc-100 dark:border-zinc-800 lg:pt-0 lg:border-t-0"
                  : ""
              } ${
                isDesktopTwoCol
                  ? "lg:col-start-6 lg:col-span-7 lg:row-start-1 lg:row-span-4"
                  : ""
              }`}
            >
              <h3
                id="section-notes"
                className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                {t.importantNotesTitle}
              </h3>

              {isTranscriptMode ? (
                <div className="mt-5 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {chunks.map((chunk) => (
                    <ChunkSection
                      key={chunk.index}
                      chunk={chunk}
                      t={t}
                      videoUrl={result.canonicalUrl}
                      onRetry={onRetryChunk}
                    />
                  ))}
                  {chunks.length === 0 && isStreaming && (
                    <div className="py-4 space-y-3 animate-pulse">
                      <div className="h-5 bg-zinc-200 dark:bg-zinc-800 rounded-md w-36" />
                      <div className="h-4 bg-zinc-100 dark:bg-zinc-800/70 rounded-md w-full" />
                      <div className="h-4 bg-zinc-100 dark:bg-zinc-800/70 rounded-md w-5/6" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-5 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {result.importantNotes.map((section, idx) => {
                    const sectionNumber = String(idx + 1).padStart(2, "0");
                    const timestampHref = buildVideoTimestampUrl(
                      result.canonicalUrl,
                      section.timestamp
                    );
                    return (
                      <div
                        key={`${section.heading}-${idx}`}
                        className="py-5 first:pt-0 last:pb-0 min-w-0"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-3 min-w-0">
                          <h4 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 break-words min-w-0">
                            <span className="font-mono tabular-nums text-red-600 dark:text-red-400 mr-2">
                              {sectionNumber}.
                            </span>
                            {section.heading}
                          </h4>
                          {section.timestamp &&
                            (timestampHref ? (
                              <a
                                href={timestampHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 -my-2 sm:my-0 text-xs font-mono tabular-nums text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 underline decoration-red-300 dark:decoration-red-800 hover:decoration-red-600 dark:hover:decoration-red-400 underline-offset-2 shrink-0 transition-colors"
                              >
                                <span>{section.timestamp}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400 shrink-0">
                                {section.timestamp}
                              </span>
                            ))}
                        </div>

                        <ul className="mt-3 space-y-2.5 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                          {section.points.map((point, pIdx) => (
                            <li key={pIdx} className="flex items-start gap-3 min-w-0">
                              <span
                                aria-hidden="true"
                                className="mt-2.5 w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500 shrink-0"
                              />
                              <span className="min-w-0 break-words">{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {hasTermsBlock && (
            <section
              aria-labelledby="section-terms"
              className={`min-w-0 ${
                hasSummaryBlock || hasTakeawaysBlock || hasNotesBlock
                  ? "pt-8 border-t border-zinc-100 dark:border-zinc-800"
                  : ""
              } ${
                isDesktopTwoCol
                  ? "lg:col-start-1 lg:col-span-5 lg:row-start-3"
                  : ""
              }`}
            >
              <h4
                id="section-terms"
                className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
              >
                {t.keyTermsTitle}
              </h4>
              <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-x-8 gap-y-4">
                {effectiveTerms.map((item, idx) => (
                  <div
                    key={`${item.term}-${idx}`}
                    className="border-t border-zinc-100 dark:border-zinc-800 pt-3 min-w-0"
                  >
                    <dt className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 break-words">
                      {item.term}
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 break-words">
                      {item.meaning}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}
