import { AlertCircle, Check } from "lucide-react";
import { Link } from "react-router-dom";

export interface ToastState {
  message: string;
  tone?: "default" | "error";
  actionLabel?: string;
  actionTo?: string;
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss?: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const isError = toast.tone === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)] pointer-events-none"
    >
      <div
        className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium shadow-lg border ${
          isError
            ? "bg-red-600 text-white border-red-500"
            : "bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950 border-zinc-800 dark:border-zinc-200"
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Check
            className="w-4 h-4 shrink-0 text-emerald-400 dark:text-emerald-600"
            aria-hidden="true"
          />
        )}
        <span className="break-words">{toast.message}</span>
        {toast.actionLabel && toast.actionTo && (
          <Link
            to={toast.actionTo}
            onClick={onDismiss}
            className={`shrink-0 font-semibold underline underline-offset-2 min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-0 inline-flex items-center justify-center px-2 -my-1.5 rounded-md transition-opacity hover:opacity-80 ${
              isError
                ? "text-white"
                : "text-red-400 dark:text-red-600"
            }`}
          >
            {toast.actionLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
