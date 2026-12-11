import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Clock,
  KeyRound,
  PauseCircle,
  Play,
  RotateCw,
  X,
} from "lucide-react";
import type { TranslationContent } from "../i18n";
import type { AutoResumeMode, PausedJobState } from "../types";
import {
  MAX_UNKNOWN_AUTO_RETRIES,
  UNKNOWN_RESET_RETRY_INTERVAL_MS,
  formatCountdownDuration,
} from "../utils/pausedJobStorage";

interface RateLimitBannerProps {
  job: PausedJobState;
  nowMs: number;
  needsApiKey: boolean;
  isRunning: boolean;
  t: TranslationContent["rateLimitBanner"];
  onResumeNow: () => void;
  onChangeAutoResume: (mode: AutoResumeMode) => void;
  onCancel: () => void;
  onOpenApiKey: () => void;
}

export function RateLimitBanner({
  job,
  nowMs,
  needsApiKey,
  isRunning,
  t,
  onResumeNow,
  onChangeAutoResume,
  onCancel,
  onOpenApiKey,
}: RateLimitBannerProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        splitContainerRef.current &&
        !splitContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [menuOpen]);

  const primaryActionLabel =
    job.mode === "short" ? t.tryAgainBtn : t.resumeBtn;

  const bodyText = job.hasPartialProgress
    ? t.midwayMessage
    : t.nothingGeneratedMessage;

  const headingText = job.reopened
    ? t.reopenedTitle
    : job.hasPartialProgress
      ? t.pausedHeading
      : t.limitReachedHeading;

  let timingLine: string;
  if (needsApiKey) {
    timingLine = t.enterKeyNotice;
  } else if (job.resetAt) {
    const resetMs = Date.parse(job.resetAt);
    const remainingSeconds = Number.isFinite(resetMs)
      ? Math.ceil((resetMs - nowMs) / 1000)
      : 0;
    if (remainingSeconds > 0) {
      const countdown = t.resetsInLabel.replace(
        "{time}",
        formatCountdownDuration(remainingSeconds)
      );
      timingLine =
        job.autoResume === "auto"
          ? `${countdown} · ${t.keepTabOpen}`
          : countdown;
    } else {
      timingLine = t.resetReachedReady;
    }
  } else if (job.autoResume === "auto") {
    const pausedMs = Date.parse(job.pausedAt);
    const nextRetryMs = Number.isFinite(pausedMs)
      ? pausedMs + UNKNOWN_RESET_RETRY_INTERVAL_MS
      : nowMs + UNKNOWN_RESET_RETRY_INTERVAL_MS;
    const remainingSeconds = Math.max(0, Math.ceil((nextRetryMs - nowMs) / 1000));
    const attemptNum = Math.min(
      MAX_UNKNOWN_AUTO_RETRIES,
      (job.unknownRetryCount || 0) + 1
    );
    const retryText = t.autoUnknownRetryLine
      .replace("{time}", formatCountdownDuration(remainingSeconds))
      .replace("{count}", String(attemptNum))
      .replace("{max}", String(MAX_UNKNOWN_AUTO_RETRIES));
    timingLine = `${retryText} · ${t.keepTabOpen}`;
  } else {
    timingLine = t.resetUnknownLabel;
  }

  return (
    <div
      role="region"
      aria-label={headingText}
      className="p-4 sm:p-5 bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 rounded-xl text-amber-950 dark:text-amber-100 min-w-0"
    >
      <div className="flex items-start gap-3 min-w-0">
        <PauseCircle
          className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
          aria-hidden="true"
        />

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-amber-950 dark:text-amber-50 break-words">
                {headingText}
              </p>
              <p className="mt-1 text-sm text-amber-900 dark:text-amber-200 leading-relaxed break-words">
                {bodyText}
              </p>
            </div>

            <button
              type="button"
              aria-label={t.cancelAria}
              onClick={onCancel}
              className="w-11 h-11 min-w-[44px] min-h-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-amber-800/80 dark:text-amber-300/80 hover:text-amber-950 dark:hover:text-amber-50 hover:bg-amber-200/60 dark:hover:bg-amber-900/50 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            >
              <X className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-amber-900 dark:text-amber-200 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span className="break-words">{timingLine}</span>
          </div>

          {job.hasPartialProgress && (
            <p className="text-xs text-amber-800 dark:text-amber-300 tabular-nums">
              {t.completedPartsLabel
                .replace("{x}", String(job.completedChunkCount))
                .replace("{y}", String(job.totalChunks ?? job.completedChunkCount))}
            </p>
          )}

          <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
            {needsApiKey && (
              <button
                type="button"
                onClick={onOpenApiKey}
                className="w-full sm:w-auto min-h-[44px] lg:min-h-[38px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-amber-700 hover:bg-amber-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.addApiKeyBtn}</span>
              </button>
            )}

            {/* Split Button: Primary Resume / Try Again + Manual/Auto Dropdown */}
            <div ref={splitContainerRef} className="relative w-full sm:w-auto inline-flex shrink-0">
              <button
                type="button"
                disabled={isRunning}
                onClick={() => {
                  setMenuOpen(false);
                  onResumeNow();
                }}
                className="flex-1 sm:flex-initial min-h-[44px] lg:min-h-[38px] pl-3.5 pr-3 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-l-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
              >
                {job.mode === "short" ? (
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                )}
                <span>{primaryActionLabel}</span>
              </button>

              <button
                type="button"
                disabled={isRunning}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label={t.resumeOptionsAria}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="min-h-[44px] lg:min-h-[38px] min-w-[44px] lg:min-w-[38px] px-2.5 inline-flex items-center justify-center rounded-r-lg border-l border-zinc-700 dark:border-zinc-300 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
              >
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label={t.resumeOptionsAria}
                  className="absolute left-0 right-0 sm:right-auto top-full mt-1.5 z-30 sm:w-64 max-w-[calc(100vw-3rem)] rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 shadow-lg py-1.5"
                >
                  {(
                    [
                      { id: "manual", label: t.optionManual },
                      { id: "auto", label: t.optionAuto },
                    ] as const
                  ).map((option) => {
                    const selected = job.autoResume === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          onChangeAutoResume(option.id);
                          setMenuOpen(false);
                        }}
                        className="w-full min-h-[44px] lg:min-h-[38px] px-3.5 py-2 flex items-center justify-between gap-2 text-left text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        <span className="break-words">{option.label}</span>
                        {selected && (
                          <Check
                            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto min-h-[44px] lg:min-h-[38px] px-3.5 py-2 inline-flex items-center justify-center text-xs font-medium rounded-lg border border-amber-300 dark:border-amber-700 bg-white/80 dark:bg-zinc-900/70 text-amber-950 dark:text-amber-100 hover:bg-white dark:hover:bg-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            >
              {t.cancelBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
