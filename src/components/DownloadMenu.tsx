import { useEffect, useRef, useState } from "react";
import { ChevronDown, Copy, Download, FileCode2, FileText } from "lucide-react";
import type { TranslationContent } from "../i18n";
import type { VideoNotesResult } from "../types";
import {
  copyNoteToClipboard,
  downloadNoteAsMarkdown,
  downloadNoteAsPdf,
  downloadNoteAsText,
} from "../utils/noteExport";

interface DownloadMenuProps {
  note: VideoNotesResult;
  labels: TranslationContent["exportMenu"];
  onToast?: (message: string, tone?: "default" | "error") => void;
  align?: "left" | "right";
  compact?: boolean;
  fullWidthOnMobile?: boolean;
}

export function DownloadMenu({
  note,
  labels,
  onToast,
  align = "left",
  compact = false,
  fullWidthOnMobile = false,
}: DownloadMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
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
  }, [open]);

  const handleAction = async (
    action: "md" | "txt" | "pdf" | "copy",
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    setOpen(false);
    if (action === "md") {
      downloadNoteAsMarkdown(note);
    } else if (action === "txt") {
      downloadNoteAsText(note);
    } else if (action === "pdf") {
      downloadNoteAsPdf(note);
    } else {
      const ok = await copyNoteToClipboard(note);
      onToast?.(ok ? labels.copiedToast : labels.copyFailedToast, ok ? "default" : "error");
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative no-print ${
        fullWidthOnMobile ? "w-full sm:w-auto sm:inline-block" : "inline-block"
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={`inline-flex items-center justify-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
          fullWidthOnMobile ? "w-full sm:w-auto" : ""
        } ${
          compact
            ? "min-h-[44px] lg:min-h-[34px] px-3 py-1.5 text-xs"
            : "min-h-[44px] lg:min-h-0 px-4 lg:px-3.5 py-2 text-xs"
        }`}
      >
        <Download className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
        <span>{labels.downloadButton}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute ${
            align === "right" ? "right-0" : "left-0"
          } mt-1.5 ${
            fullWidthOnMobile ? "w-full sm:w-52" : "w-52"
          } max-w-[calc(100vw-2rem)] z-40 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-lg py-1.5`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={(e) => handleAction("md", e)}
            className="w-full min-h-[44px] lg:min-h-[38px] px-3.5 py-2 flex items-center gap-2.5 text-left text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <FileCode2 className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
            <span>{labels.markdownOption}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={(e) => handleAction("txt", e)}
            className="w-full min-h-[44px] lg:min-h-[38px] px-3.5 py-2 flex items-center gap-2.5 text-left text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
            <span>{labels.plainTextOption}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={(e) => handleAction("pdf", e)}
            className="w-full min-h-[44px] lg:min-h-[38px] px-3.5 py-2 flex items-center gap-2.5 text-left text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
            <span>{labels.pdfOption}</span>
          </button>

          <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />

          <button
            type="button"
            role="menuitem"
            onClick={(e) => handleAction("copy", e)}
            className="w-full min-h-[44px] lg:min-h-[38px] px-3.5 py-2 flex items-center gap-2.5 text-left text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Copy className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
            <span>{labels.copyClipboardOption}</span>
          </button>
        </div>
      )}
    </div>
  );
}
