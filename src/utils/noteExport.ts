import { jsPDF } from "jspdf";
import type { VideoMode, VideoNotesResult } from "../types";

export function resolveNoteMode(note: Pick<VideoNotesResult, "mode" | "isLongTranscriptMode" | "canonicalUrl">): VideoMode {
  if (note.mode === "short" || note.mode === "long") {
    return note.mode;
  }
  if (note.isLongTranscriptMode || !note.canonicalUrl) {
    return "long";
  }
  return "short";
}

export function normalizeNoteRecord(note: VideoNotesResult): VideoNotesResult {
  const mode = resolveNoteMode(note);
  return {
    ...note,
    mode,
    isLongTranscriptMode: mode === "long" ? (note.isLongTranscriptMode ?? true) : Boolean(note.isLongTranscriptMode),
  };
}

export function extractYouTubeVideoIdFromUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase().replace(/^(?:www|m|music)\./, "");
    if (host === "youtu.be") {
      const seg = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
    }
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (parsed.pathname === "/watch") {
        const v = parsed.searchParams.get("v") ?? "";
        return /^[a-zA-Z0-9_-]{11}$/.test(v) ? v : null;
      }
      const match = parsed.pathname.match(
        /^\/(?:shorts|embed|live|v)\/([a-zA-Z0-9_-]{11})\/?$/i
      );
      return match ? match[1] : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function parseTimestampToSeconds(rawTimestamp?: string | null): number | null {
  if (!rawTimestamp) return null;
  const trimmed = rawTimestamp.trim();
  if (!trimmed) return null;

  const startPart =
    trimmed
      .split(/\s*[-–—]\s*/)[0]
      ?.replace(/^[\[(]+|[\])]+$/g, "")
      .trim() ?? "";
  if (!startPart) return null;

  const hmsMatch = startPart.match(/^(\d{1,3}):([0-5]?\d):([0-5]\d)$/);
  if (hmsMatch) {
    return Number(hmsMatch[1]) * 3600 + Number(hmsMatch[2]) * 60 + Number(hmsMatch[3]);
  }

  const msMatch = startPart.match(/^(\d{1,3}):([0-5]\d)$/);
  if (msMatch) {
    return Number(msMatch[1]) * 60 + Number(msMatch[2]);
  }

  const unitMatch = startPart.match(
    /^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?$/i
  );
  if (unitMatch && (unitMatch[1] || unitMatch[2] || unitMatch[3])) {
    const hours = unitMatch[1] ? Number(unitMatch[1]) : 0;
    const minutes = unitMatch[2] ? Number(unitMatch[2]) : 0;
    const seconds = unitMatch[3] ? Number(unitMatch[3]) : 0;
    return hours * 3600 + minutes * 60 + seconds;
  }

  return null;
}

export function buildVideoTimestampUrl(
  videoUrl?: string | null,
  rawTimestamp?: string | null
): string | null {
  if (!videoUrl) return null;
  const trimmedUrl = videoUrl.trim();
  const seconds = parseTimestampToSeconds(rawTimestamp);
  if (!trimmedUrl || seconds === null) return null;

  try {
    const parsed = new URL(trimmedUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    parsed.searchParams.set("t", String(seconds));
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeFilenameTitle(title: string): string {
  const cleaned = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/, "");
  return cleaned || "video";
}

export function buildExportFilename(title: string, ext: "md" | "txt" | "pdf"): string {
  return `${sanitizeFilenameTitle(title)}-notes.${ext}`;
}

export function formatReadableDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(isoString));
  } catch {
    return isoString || "Just now";
  }
}

function getEffectiveTakeaways(note: VideoNotesResult): string[] {
  if (note.isLongTranscriptMode && note.chunks && note.chunks.length > 0) {
    return note.chunks.flatMap((c) => (c.status === "done" ? c.keyTakeaways : []));
  }
  return note.keyTakeaways ?? [];
}

function getEffectiveTerms(note: VideoNotesResult) {
  if (note.isLongTranscriptMode && note.chunks && note.chunks.length > 0) {
    return note.chunks.flatMap((c) => (c.status === "done" ? c.keyTerms : []));
  }
  return note.keyTerms ?? [];
}

export function formatNotesMarkdown(note: VideoNotesResult): string {
  const lines: string[] = [];
  const mode = resolveNoteMode(note);
  lines.push(`# ${note.videoTitle}`);
  if (note.channelName) {
    lines.push(`Channel: ${note.channelName}`);
  }
  if (mode === "short" && note.canonicalUrl) {
    lines.push(`Video: ${note.canonicalUrl}`);
  } else if (note.canonicalUrl) {
    lines.push(`Video: ${note.canonicalUrl}`);
  }
  if (note.createdAt) {
    lines.push(`Date: ${formatReadableDate(note.createdAt)}`);
  }
  lines.push(`Mode: ${mode === "long" ? "Long video" : "Short video"}`);
  lines.push(`Language: ${note.notesLanguage === "english" ? "English" : "Hinglish"}`);
  lines.push("");

  if (note.tldr) {
    lines.push("## Quick Overview (TLDR)");
    lines.push(note.tldr);
    lines.push("");
  }

  if (note.summary) {
    lines.push("## Summary");
    lines.push(note.summary);
    lines.push("");
  }

  const takeaways = getEffectiveTakeaways(note);
  if (takeaways.length > 0) {
    lines.push("## Key Takeaways");
    takeaways.forEach((item, index) => {
      lines.push(`${index + 1}. ${item}`);
    });
    lines.push("");
  }

  if (note.isLongTranscriptMode && note.chunks && note.chunks.length > 0) {
    lines.push("## Important Notes");
    for (const chunk of note.chunks) {
      if (chunk.status !== "done") continue;
      const chunkHeading = chunk.endLabel
        ? `${chunk.startLabel} - ${chunk.endLabel}`
        : chunk.startLabel;
      lines.push(`### ${chunkHeading}`);
      if (chunk.summary) {
        lines.push(chunk.summary);
        lines.push("");
      }
      for (const sec of chunk.importantNotes) {
        const timeSuffix = sec.timestamp ? ` (${sec.timestamp})` : "";
        lines.push(`#### ${sec.heading}${timeSuffix}`);
        for (const point of sec.points) {
          lines.push(`- ${point}`);
        }
        lines.push("");
      }
    }
  } else if (note.importantNotes.length > 0) {
    lines.push("## Important Notes");
    note.importantNotes.forEach((section, index) => {
      const prefix = String(index + 1).padStart(2, "0");
      const timeSuffix = section.timestamp ? ` (${section.timestamp})` : "";
      lines.push(`### ${prefix}. ${section.heading}${timeSuffix}`);
      section.points.forEach((point) => {
        lines.push(`- ${point}`);
      });
      lines.push("");
    });
  }

  const terms = getEffectiveTerms(note);
  if (terms.length > 0) {
    lines.push("## Key Terms Explained");
    terms.forEach((term) => {
      lines.push(`- **${term.term}**: ${term.meaning}`);
    });
    lines.push("");
  }

  return lines.join("\n").trimEnd() + "\n";
}

export function formatNotesPlainText(note: VideoNotesResult): string {
  const lines: string[] = [];
  const mode = resolveNoteMode(note);

  lines.push(note.videoTitle);
  lines.push("=".repeat(Math.min(60, Math.max(12, note.videoTitle.length))));
  if (note.channelName) {
    lines.push(`Channel: ${note.channelName}`);
  }
  if (note.canonicalUrl) {
    lines.push(`Video: ${note.canonicalUrl}`);
  }
  if (note.createdAt) {
    lines.push(`Date: ${formatReadableDate(note.createdAt)}`);
  }
  lines.push(`Mode: ${mode === "long" ? "Long video" : "Short video"}`);
  lines.push(`Language: ${note.notesLanguage === "english" ? "English" : "Hinglish"}`);
  lines.push("");

  if (note.tldr) {
    lines.push("QUICK OVERVIEW (TLDR)");
    lines.push(note.tldr);
    lines.push("");
  }

  if (note.summary) {
    lines.push("SUMMARY");
    lines.push(note.summary);
    lines.push("");
  }

  const takeaways = getEffectiveTakeaways(note);
  if (takeaways.length > 0) {
    lines.push("KEY TAKEAWAYS");
    takeaways.forEach((item, index) => {
      lines.push(`${index + 1}. ${item}`);
    });
    lines.push("");
  }

  if (note.isLongTranscriptMode && note.chunks && note.chunks.length > 0) {
    lines.push("IMPORTANT NOTES");
    for (const chunk of note.chunks) {
      if (chunk.status !== "done") continue;
      const chunkHeading = chunk.endLabel
        ? `${chunk.startLabel} - ${chunk.endLabel}`
        : chunk.startLabel;
      lines.push(`[${chunkHeading}]`);
      if (chunk.summary) {
        lines.push(chunk.summary);
        lines.push("");
      }
      for (const sec of chunk.importantNotes) {
        const timeSuffix = sec.timestamp ? ` (${sec.timestamp})` : "";
        lines.push(`${sec.heading}${timeSuffix}`);
        for (const point of sec.points) {
          lines.push(`  - ${point}`);
        }
        lines.push("");
      }
    }
  } else if (note.importantNotes.length > 0) {
    lines.push("IMPORTANT NOTES");
    note.importantNotes.forEach((section, index) => {
      const prefix = String(index + 1).padStart(2, "0");
      const timeSuffix = section.timestamp ? ` (${section.timestamp})` : "";
      lines.push(`${prefix}. ${section.heading}${timeSuffix}`);
      section.points.forEach((point) => {
        lines.push(`  - ${point}`);
      });
      lines.push("");
    });
  }

  const terms = getEffectiveTerms(note);
  if (terms.length > 0) {
    lines.push("KEY TERMS EXPLAINED");
    terms.forEach((term) => {
      lines.push(`- ${term.term}: ${term.meaning}`);
    });
    lines.push("");
  }

  return lines.join("\n").trimEnd() + "\n";
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadNoteAsMarkdown(note: VideoNotesResult) {
  const content = formatNotesMarkdown(note);
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  triggerBlobDownload(blob, buildExportFilename(note.videoTitle, "md"));
}

export function downloadNoteAsText(note: VideoNotesResult) {
  const content = formatNotesPlainText(note);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  triggerBlobDownload(blob, buildExportFilename(note.videoTitle, "txt"));
}

function toPdfSafeText(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u2192/g, "->")
    .replace(/\u00A0/g, " ");
}

export function downloadNoteAsPdf(note: VideoNotesResult) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const writeWrapped = (
    text: string,
    options: {
      fontSize?: number;
      lineHeight?: number;
      bold?: boolean;
      color?: [number, number, number];
      indent?: number;
      gapAfter?: number;
    } = {}
  ) => {
    const safe = toPdfSafeText(text).trim();
    if (!safe) return;
    const fontSize = options.fontSize ?? 10.5;
    const lineHeight = options.lineHeight ?? fontSize * 1.45;
    const indent = options.indent ?? 0;
    const color = options.color ?? [39, 39, 42];

    doc.setFont("helvetica", options.bold ? "bold" : "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);

    const wrapped = doc.splitTextToSize(safe, maxWidth - indent) as string[];
    for (const line of wrapped) {
      ensureSpace(lineHeight);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
    if (options.gapAfter) {
      y += options.gapAfter;
    }
  };

  const writeSectionHeading = (title: string) => {
    ensureSpace(32);
    y += 6;
    doc.setDrawColor(228, 228, 231);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
    writeWrapped(title, {
      fontSize: 13,
      lineHeight: 18,
      bold: true,
      color: [9, 9, 11],
      gapAfter: 4,
    });
  };

  // Top studio accent label
  writeWrapped("HINGLISHTUBE STUDY NOTES", {
    fontSize: 8.5,
    lineHeight: 12,
    bold: true,
    color: [220, 38, 38],
    gapAfter: 4,
  });

  // Video Title
  writeWrapped(note.videoTitle, {
    fontSize: 18,
    lineHeight: 24,
    bold: true,
    color: [9, 9, 11],
    gapAfter: 6,
  });

  // Metadata
  const mode = resolveNoteMode(note);
  const metaParts: string[] = [];
  if (note.channelName) metaParts.push(note.channelName);
  metaParts.push(mode === "long" ? "Long video" : "Short video");
  metaParts.push(note.notesLanguage === "english" ? "English" : "Hinglish");
  if (note.createdAt) metaParts.push(formatReadableDate(note.createdAt));

  writeWrapped(metaParts.join("  |  "), {
    fontSize: 9.5,
    lineHeight: 14,
    color: [113, 113, 122],
    gapAfter: note.canonicalUrl ? 2 : 8,
  });

  if (note.canonicalUrl) {
    writeWrapped(`Video URL: ${note.canonicalUrl}`, {
      fontSize: 9.5,
      lineHeight: 14,
      color: [82, 82, 91],
      gapAfter: 10,
    });
  }

  if (note.tldr) {
    writeSectionHeading("Quick Overview (TLDR)");
    writeWrapped(note.tldr, { fontSize: 10.5, gapAfter: 6 });
  }

  if (note.summary) {
    writeSectionHeading("Summary");
    const paragraphs = note.summary
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    for (const para of paragraphs) {
      writeWrapped(para, { fontSize: 10.5, gapAfter: 6 });
    }
  }

  const takeaways = getEffectiveTakeaways(note);
  if (takeaways.length > 0) {
    writeSectionHeading("Key Takeaways");
    takeaways.forEach((item, idx) => {
      writeWrapped(`${idx + 1}. ${item}`, {
        fontSize: 10.5,
        indent: 8,
        gapAfter: 4,
      });
    });
  }

  if (note.isLongTranscriptMode && note.chunks && note.chunks.length > 0) {
    writeSectionHeading("Important Notes");
    for (const chunk of note.chunks) {
      if (chunk.status !== "done") continue;
      const chunkHeading = chunk.endLabel
        ? `${chunk.startLabel} - ${chunk.endLabel}`
        : chunk.startLabel;
      writeWrapped(chunkHeading, {
        fontSize: 11.5,
        bold: true,
        color: [220, 38, 38],
        gapAfter: 3,
      });
      if (chunk.summary) {
        writeWrapped(chunk.summary, { fontSize: 10, gapAfter: 5 });
      }
      for (const sec of chunk.importantNotes) {
        const headingText = sec.timestamp ? `${sec.heading} (${sec.timestamp})` : sec.heading;
        writeWrapped(headingText, {
          fontSize: 10.5,
          bold: true,
          color: [24, 24, 27],
          gapAfter: 2,
        });
        for (const point of sec.points) {
          writeWrapped(`- ${point}`, {
            fontSize: 10,
            indent: 10,
            gapAfter: 3,
          });
        }
        y += 3;
      }
    }
  } else if (note.importantNotes.length > 0) {
    writeSectionHeading("Important Notes");
    note.importantNotes.forEach((sec, idx) => {
      const prefix = String(idx + 1).padStart(2, "0");
      const headingText = sec.timestamp
        ? `${prefix}. ${sec.heading} (${sec.timestamp})`
        : `${prefix}. ${sec.heading}`;
      writeWrapped(headingText, {
        fontSize: 11,
        bold: true,
        color: [24, 24, 27],
        gapAfter: 3,
      });
      for (const point of sec.points) {
        writeWrapped(`- ${point}`, {
          fontSize: 10,
          indent: 10,
          gapAfter: 3,
        });
      }
      y += 4;
    });
  }

  const terms = getEffectiveTerms(note);
  if (terms.length > 0) {
    writeSectionHeading("Key Terms Explained");
    for (const term of terms) {
      writeWrapped(`${term.term}: ${term.meaning}`, {
        fontSize: 10,
        indent: 6,
        gapAfter: 4,
      });
    }
  }

  doc.save(buildExportFilename(note.videoTitle, "pdf"));
}

export async function copyNoteToClipboard(note: VideoNotesResult): Promise<boolean> {
  const text = formatNotesMarkdown(note);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand copy below
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function shareOrCopyNote(
  note: VideoNotesResult
): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  const plainText = formatNotesPlainText(note);
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: note.videoTitle,
        text: plainText,
      });
      return "shared";
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      // Fall through to clipboard fallback if Web Share rejects or is blocked
    }
  }

  const copied = await copyNoteToClipboard(note);
  return copied ? "copied" : "failed";
}

export function exportAllNotesBackup(notes: VideoNotesResult[]) {
  const payload = {
    app: "HinglishTube",
    version: 1,
    exportedAt: new Date().toISOString(),
    notes: notes.map(normalizeNoteRecord),
  };
  const dateStamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  triggerBlobDownload(blob, `hinglishtube-notes-backup-${dateStamp}.json`);
}

function isValidBackupNote(raw: unknown): raw is VideoNotesResult {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== "string" || !obj.id.trim()) return false;
  if (typeof obj.videoTitle !== "string" || !obj.videoTitle.trim()) return false;
  if (typeof obj.summary !== "string") return false;
  const hasNotes = Array.isArray(obj.importantNotes) || Array.isArray(obj.chunks);
  if (!hasNotes) return false;
  return true;
}

export function parseBackupFileJson(rawJson: string): VideoNotesResult[] {
  const parsed: unknown = JSON.parse(rawJson);
  const candidateList: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { notes?: unknown }).notes)
      ? (parsed as { notes: unknown[] }).notes
      : [];

  if (candidateList.length === 0) {
    throw new Error("EMPTY_OR_INVALID_BACKUP");
  }

  const validNotes: VideoNotesResult[] = [];
  for (const item of candidateList) {
    if (!isValidBackupNote(item)) continue;
    validNotes.push(
      normalizeNoteRecord({
        ...item,
        importantNotes: Array.isArray(item.importantNotes) ? item.importantNotes : [],
        keyTakeaways: Array.isArray(item.keyTakeaways) ? item.keyTakeaways : [],
        keyTerms: Array.isArray(item.keyTerms) ? item.keyTerms : [],
        createdAt:
          typeof item.createdAt === "string" && item.createdAt
            ? item.createdAt
            : new Date().toISOString(),
      })
    );
  }

  if (validNotes.length === 0) {
    throw new Error("NO_VALID_NOTES");
  }

  return validNotes;
}
