import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Play,
  RotateCw,
  Share2,
} from "lucide-react";
import { DownloadMenu } from "../components/DownloadMenu";
import type { TranslationContent } from "../i18n";
import type { VideoNotesResult } from "../types";
import {
  buildVideoTimestampUrl,
  copyNoteToClipboard,
  resolveNoteMode,
  shareOrCopyNote,
} from "../utils/noteExport";

interface NoteDetailPageProps {
  notes: VideoNotesResult[];
  t: TranslationContent;
  onRetryChunk?: (note: VideoNotesResult, chunkIndex: number) => void;
  onContinuePartial?: (note: VideoNotesResult) => void;
  onToast?: (message: string, tone?: "default" | "error") => void;
}

function formatDetailDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(isoString));
  } catch {
    return "Just now";
  }
}

export function NoteDetailPage({
  notes,
  t,
  onRetryChunk,
  onContinuePartial,
  onToast,
}: NoteDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const [copied, setCopied] = useState(false);

  const decodedId = id ? decodeURIComponent(id) : "";
  const note = notes.find((item) => item.id === decodedId);

  if (!note) {
    return (
      <div className="w-full px-4 md:px-6 lg:px-12 pt-8 md:pt-12 pb-12 md:pb-16 lg:pb-24 min-w-0">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 lg:p-12 max-w-2xl space-y-4 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50 break-words">
            {t.detailPage.notFoundTitle}
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
            {t.detailPage.notFoundBody}
          </p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-2">
            <Link
              to="/saved"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] lg:min-h-0 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors"
            >
              {t.detailPage.goSaved}
            </Link>
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] lg:min-h-0 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-colors"
            >
              {t.detailPage.goHome}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleCopy = async () => {
    const ok = await copyNoteToClipboard(note);
    if (ok) {
      setCopied(true);
      onToast?.(t.exportMenu.copiedToast);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      onToast?.(t.exportMenu.copyFailedToast, "error");
    }
  };

  const handleShare = async () => {
    const status = await shareOrCopyNote(note);
    if (status === "copied") {
      onToast?.(t.exportMenu.copiedToast);
    } else if (status === "failed") {
      onToast?.(t.exportMenu.copyFailedToast, "error");
    }
  };

  const noteMode = resolveNoteMode(note);
  const modeChip =
    noteMode === "long" ? t.home.modeLongBadge : t.home.modeShortBadge;

  const summaryParagraphs = note.summary
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks = note.chunks ?? [];
  const isTranscriptMode = Boolean(note.isLongTranscriptMode);

  const effectiveTakeaways = isTranscriptMode
    ? chunks.flatMap((c) => (c.status === "done" ? c.keyTakeaways : []))
    : note.keyTakeaways;

  const effectiveTerms = isTranscriptMode
    ? chunks.flatMap((c) => (c.status === "done" ? c.keyTerms : []))
    : note.keyTerms;

  const languageChip =
    note.notesLanguage === "english" ? t.home.englishBadge : t.home.hinglishBadge;

  const hasSummary = summaryParagraphs.length > 0;
  const hasTakeaways = effectiveTakeaways.length > 0;
  const hasTerms = effectiveTerms.length > 0;
  const hasNotes = isTranscriptMode ? chunks.length > 0 : note.importantNotes.length > 0;
  const hasLeftColumn = hasSummary || hasTakeaways || hasTerms;
  const isDesktopTwoCol = hasLeftColumn && hasNotes;

  return (
    <div className="w-full px-4 md:px-6 lg:px-12 pt-6 md:pt-10 pb-12 md:pb-16 lg:pb-24 space-y-5 sm:space-y-6 min-w-0">
      <div className="no-print">
        <Link
          to="/saved"
          className="inline-flex items-center gap-2 min-h-[44px] lg:min-h-0 py-1 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.detailPage.backToSaved}</span>
        </Link>
      </div>

      <article className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden min-w-0">
        {/* Page Header */}
        <div className="p-4 sm:p-6 lg:p-10 border-b border-zinc-100 dark:border-zinc-800 space-y-5 min-w-0">
          <div className="space-y-3 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-snug text-balance break-words">
              {note.videoTitle}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                  noteMode === "long"
                    ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700"
                }`}
              >
                {modeChip}
              </span>
              {note.channelName && (
                <>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200 break-words">
                    {note.channelName}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="tabular-nums">{formatDetailDate(note.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-red-600 dark:text-red-400">
                {languageChip}
              </span>
            </div>

            {note.tldr && (
              <p className="pt-1 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-[75ch] break-words">
                {note.tldr}
              </p>
            )}

            {note.isPartial && (
              <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 break-words">
                  {t.detailPage.partialStoppedBadge
                    .replace(
                      "{x}",
                      String(
                        note.stoppedAtPart ??
                          chunks.filter((c) => c.status === "done").length
                      )
                    )
                    .replace(
                      "{y}",
                      String(note.totalChunks ?? Math.max(1, chunks.length))
                    )}
                </span>
                {onContinuePartial && (
                  <button
                    type="button"
                    onClick={() => onContinuePartial(note)}
                    className="no-print w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>{t.detailPage.continueBtn}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="no-print flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] lg:min-h-0 px-4 py-2 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span>{t.notesCard.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                  <span>{t.notesCard.copyAll}</span>
                </>
              )}
            </button>

            <DownloadMenu
              note={note}
              labels={t.exportMenu}
              onToast={onToast}
              align="left"
              fullWidthOnMobile
            />

            <button
              type="button"
              onClick={handleShare}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <span>{t.exportMenu.shareButton}</span>
            </button>

            {note.canonicalUrl && (
              <a
                href={note.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <span>{t.notesCard.watchOnYoutube}</span>
                <ExternalLink className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Single column on mobile/tablet (<lg): Summary -> Key Takeaways -> Important Notes -> Key Terms.
            Two columns from lg up: Left (Summary, Takeaways, Key Terms), Right (Important Notes). */}
        <div className="p-4 sm:p-6 lg:p-10">
          <div
            className={
              isDesktopTwoCol
                ? "grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto_auto_1fr] gap-8 lg:gap-x-12 lg:gap-y-8 items-start"
                : "space-y-8"
            }
          >
            {hasSummary && (
              <section
                aria-labelledby="detail-summary"
                className={`min-w-0 ${
                  isDesktopTwoCol ? "lg:col-start-1 lg:col-span-5 lg:row-start-1" : ""
                }`}
              >
                <h2
                  id="detail-summary"
                  className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
                >
                  {t.notesCard.summaryTitle}
                </h2>
                <div className="mt-3 space-y-4 text-[15px] sm:text-base leading-[1.7] text-zinc-700 dark:text-zinc-300 break-words">
                  {summaryParagraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </section>
            )}

            {hasTakeaways && (
              <section
                aria-labelledby="detail-takeaways"
                className={`min-w-0 ${
                  hasSummary ? "pt-8 border-t border-zinc-100 dark:border-zinc-800" : ""
                } ${isDesktopTwoCol ? "lg:col-start-1 lg:col-span-5 lg:row-start-2" : ""}`}
              >
                <h2
                  id="detail-takeaways"
                  className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
                >
                  {t.notesCard.takeawaysTitle}
                </h2>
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

            {hasNotes && (
              <section
                aria-labelledby="detail-notes"
                className={`min-w-0 ${
                  hasSummary || hasTakeaways
                    ? "pt-8 border-t border-zinc-100 dark:border-zinc-800 lg:pt-0 lg:border-t-0"
                    : ""
                } ${
                  isDesktopTwoCol
                    ? "lg:col-start-6 lg:col-span-7 lg:row-start-1 lg:row-span-4"
                    : ""
                }`}
              >
                <h2
                  id="detail-notes"
                  className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
                >
                  {t.notesCard.importantNotesTitle}
                </h2>

                {isTranscriptMode ? (
                  <div className="mt-5 divide-y divide-zinc-100 dark:divide-zinc-800">
                    {chunks.map((chunk) => {
                      const rangeHeading = chunk.endLabel
                        ? `${chunk.startLabel} - ${chunk.endLabel}`
                        : chunk.startLabel;

                      if (chunk.status === "failed" || chunk.status === "retrying") {
                        const isRetrying = chunk.status === "retrying";
                        return (
                          <div key={chunk.index} className="py-5 first:pt-0 last:pb-0 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
                              <h3 className="text-base font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 break-words min-w-0">
                                {rangeHeading}
                              </h3>
                              {onRetryChunk && (
                                <button
                                  type="button"
                                  disabled={isRetrying}
                                  onClick={() => onRetryChunk(note, chunk.index)}
                                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 px-3.5 py-2 lg:py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:bg-red-400 rounded-lg transition-colors shrink-0 cursor-pointer"
                                >
                                  {isRetrying ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                      <span>{t.notesCard.retryingBtn}</span>
                                    </>
                                  ) : (
                                    <>
                                      <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>{t.notesCard.retryBtn}</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                            <div className="mt-3 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-2.5 text-xs text-red-900 dark:text-red-200 min-w-0">
                              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                              <span className="flex-1 min-w-0 break-words">
                                {chunk.error || t.notesCard.failedSegmentFallback}
                              </span>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={chunk.index} className="py-6 first:pt-0 last:pb-0 space-y-4 min-w-0">
                          <div className="flex flex-wrap items-baseline justify-between gap-2 min-w-0">
                            <h3 className="text-base font-semibold font-mono tabular-nums text-red-600 dark:text-red-400 break-words min-w-0">
                              {rangeHeading}
                            </h3>
                            <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                              {t.notesCard.partLabel} {chunk.index + 1}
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
                                const timestampHref = buildVideoTimestampUrl(
                                  note.canonicalUrl,
                                  sec.timestamp
                                );
                                return (
                                  <div key={`${sec.heading}-${sIdx}`} className="min-w-0">
                                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-2 min-w-0">
                                      <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 break-words min-w-0">
                                        {sec.heading}
                                      </h4>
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
                    })}
                  </div>
                ) : (
                  <div className="mt-5 divide-y divide-zinc-100 dark:divide-zinc-800">
                    {note.importantNotes.map((section, idx) => {
                      const sectionNumber = String(idx + 1).padStart(2, "0");
                      const timestampHref = buildVideoTimestampUrl(
                        note.canonicalUrl,
                        section.timestamp
                      );
                      return (
                        <div
                          key={`${section.heading}-${idx}`}
                          className="py-5 first:pt-0 last:pb-0 min-w-0"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-3 min-w-0">
                            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 break-words min-w-0">
                              <span className="font-mono tabular-nums text-red-600 dark:text-red-400 mr-2">
                                {sectionNumber}.
                              </span>
                              {section.heading}
                            </h3>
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

            {hasTerms && (
              <section
                aria-labelledby="detail-terms"
                className={`min-w-0 ${
                  hasSummary || hasTakeaways || hasNotes
                    ? "pt-8 border-t border-zinc-100 dark:border-zinc-800"
                    : ""
                } ${
                  isDesktopTwoCol
                    ? "lg:col-start-1 lg:col-span-5 lg:row-start-3"
                    : ""
                }`}
              >
                <h2
                  id="detail-terms"
                  className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
                >
                  {t.notesCard.keyTermsTitle}
                </h2>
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
    </div>
  );
}
