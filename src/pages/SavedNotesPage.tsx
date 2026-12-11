import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Download,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { DownloadMenu } from "../components/DownloadMenu";
import type { TranslationContent } from "../i18n";
import type { VideoNotesResult } from "../types";
import {
  exportAllNotesBackup,
  parseBackupFileJson,
  resolveNoteMode,
} from "../utils/noteExport";

interface SavedNotesPageProps {
  notes: VideoNotesResult[];
  t: TranslationContent;
  onRequestDelete: (note: VideoNotesResult) => void;
  onRequestClearAll: () => void;
  onImportNotes: (imported: VideoNotesResult[]) => { added: number; skipped: number };
  onToast: (message: string, tone?: "default" | "error") => void;
}

type SavedFilterMode = "all" | "short" | "long";

function formatSavedDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}

export function SavedNotesPage({
  notes,
  t,
  onRequestDelete,
  onRequestClearAll,
  onImportNotes,
  onToast,
}: SavedNotesPageProps) {
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState<SavedFilterMode>("all");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedNotes = useMemo(() => {
    return [...notes].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [notes]);

  const counts = useMemo(() => {
    let shortCount = 0;
    let longCount = 0;
    for (const item of sortedNotes) {
      if (resolveNoteMode(item) === "long") {
        longCount += 1;
      } else {
        shortCount += 1;
      }
    }
    return { all: sortedNotes.length, short: shortCount, long: longCount };
  }, [sortedNotes]);

  const filteredNotes = useMemo(() => {
    const modeMatched =
      modeFilter === "all"
        ? sortedNotes
        : sortedNotes.filter((item) => resolveNoteMode(item) === modeFilter);

    const q = query.trim().toLowerCase();
    if (!q) return modeMatched;

    return modeMatched.filter((item) => {
      const hay = [item.videoTitle, item.channelName ?? "", item.tldr, item.summary]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sortedNotes, modeFilter, query]);

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsedNotes = parseBackupFileJson(text);
      const { added, skipped } = onImportNotes(parsedNotes);
      if (added === 0) {
        onToast(t.savedPage.importAllDuplicates);
      } else if (skipped > 0) {
        onToast(
          `${t.savedPage.importAddedPrefix} ${added} ${t.savedPage.importAddedNotesWord} (${skipped} ${t.savedPage.importSkippedSuffix})`
        );
      } else {
        onToast(`${t.savedPage.importAddedPrefix} ${added} ${t.savedPage.importAddedNotesWord}`);
      }
    } catch {
      onToast(t.savedPage.importInvalidError, "error");
    }
  };

  return (
    <div className="w-full px-4 md:px-6 lg:px-12 pt-8 md:pt-10 pb-12 md:pb-16 lg:pb-24 space-y-6 sm:space-y-8 min-w-0">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6 min-w-0">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 break-words">
            {t.savedPage.title}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 break-words">
            {t.savedPage.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFileChange}
            className="hidden"
            aria-hidden="true"
          />

          {notes.length > 0 && (
            <button
              type="button"
              onClick={() => exportAllNotesBackup(sortedNotes)}
              className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-3.5 py-2 inline-flex items-center justify-center gap-2 text-xs font-medium text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <span>{t.savedPage.downloadAllNotes}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-3.5 py-2 inline-flex items-center justify-center gap-2 text-xs font-medium text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
            <span>{t.savedPage.importBackup}</span>
          </button>

          {notes.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearAll}
              className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-4 py-2 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.savedPage.clearAll}
            </button>
          )}
        </div>
      </div>

      {notes.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 min-w-0">
          {/* Filter Tabs: All | Short | Long */}
          <div
            role="tablist"
            aria-label="Filter saved notes by mode"
            className="w-full md:w-auto grid grid-cols-3 md:inline-flex items-center p-1 rounded-xl bg-zinc-200/75 dark:bg-zinc-800/90 border border-zinc-300/60 dark:border-zinc-700 shrink-0"
          >
            {(
              [
                { id: "all", label: t.savedPage.filterAll, count: counts.all },
                { id: "short", label: t.savedPage.filterShort, count: counts.short },
                { id: "long", label: t.savedPage.filterLong, count: counts.long },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={modeFilter === tab.id}
                onClick={() => setModeFilter(tab.id)}
                className={`min-h-[44px] lg:min-h-0 px-2 sm:px-4 py-2 lg:py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap flex items-center justify-center gap-1 sm:gap-1.5 min-w-0 cursor-pointer ${
                  modeFilter === tab.id
                    ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span className="text-[11px] font-mono tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                  ({tab.count})
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full md:max-w-sm lg:max-w-md min-w-0">
            <Search
              className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.savedPage.searchPlaceholder}
              aria-label={t.savedPage.searchPlaceholder}
              className="w-full min-h-[44px] h-11 pl-10 pr-12 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base lg:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {notes.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-10 lg:p-14 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 mx-auto flex items-center justify-center text-zinc-500 dark:text-zinc-400">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            {t.savedPage.emptyTitle}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
            {t.savedPage.emptyBody}
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors"
            >
              <span>{t.savedPage.emptyCta}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 text-center space-y-3">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            {query.trim() ? t.savedPage.noMatchesTitle : t.savedPage.noFilterMatchesTitle}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
            {query.trim() ? t.savedPage.noMatchesBody : t.savedPage.noFilterMatchesBody}
          </p>
          {modeFilter !== "all" && !query.trim() && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setModeFilter("all")}
                className="min-h-[44px] lg:min-h-0 px-4 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
              >
                {t.savedPage.showAllNotesBtn}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5">
          {filteredNotes.map((item) => {
            const noteMode = resolveNoteMode(item);
            const sectionCount = item.isLongTranscriptMode
              ? (item.chunks?.length ?? item.totalChunks ?? 0)
              : item.importantNotes.length;
            const langLabel =
              item.notesLanguage === "english"
                ? t.home.englishBadge
                : t.home.hinglishBadge;
            const modeLabel =
              noteMode === "long"
                ? t.savedPage.modeLongBadge
                : t.savedPage.modeShortBadge;

            return (
              <div
                key={item.id}
                className="group bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors shadow-2xs min-w-0"
              >
                <div className="space-y-2.5 min-w-0">
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <Link
                      to={`/notes/${encodeURIComponent(item.id)}`}
                      className="flex-1 min-w-0 min-h-[44px] lg:min-h-0 flex items-start py-1 lg:py-0 text-base font-semibold text-zinc-950 dark:text-zinc-50 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2 leading-snug break-words"
                    >
                      {item.videoTitle}
                    </Link>

                    <button
                      type="button"
                      aria-label={`${t.savedPage.deleteAriaPrefix} ${item.videoTitle}`}
                      onClick={() => onRequestDelete(item)}
                      className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 lg:p-1.5 inline-flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {item.tldr && (
                    <Link
                      to={`/notes/${encodeURIComponent(item.id)}`}
                      className="block text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed break-words"
                    >
                      {item.tldr}
                    </Link>
                  )}
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          noteMode === "long"
                            ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {modeLabel}
                      </span>
                      {item.isPartial && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/80">
                          {t.savedPage.partialBadge}
                        </span>
                      )}
                      {item.channelName && (
                        <>
                          <span className="font-medium text-zinc-700 dark:text-zinc-300 truncate max-w-[130px]">
                            {item.channelName}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        {langLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {sectionCount} {t.savedPage.sectionsCount}
                      </span>
                    </div>

                    <span className="tabular-nums shrink-0">
                      {formatSavedDate(item.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <Link
                      to={`/notes/${encodeURIComponent(item.id)}`}
                      className="inline-flex items-center gap-1 min-h-[44px] lg:min-h-[34px] text-xs font-semibold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                    >
                      <span>{t.savedPage.openNote}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>

                    <DownloadMenu
                      note={item}
                      labels={t.exportMenu}
                      onToast={onToast}
                      align="right"
                      compact
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
