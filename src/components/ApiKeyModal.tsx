import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import type { TranslationContent } from "../i18n";
import type { AiProviderId } from "../types";
import {
  AI_PROVIDER_OPTIONS,
  PROVIDER_LABEL_MAP,
  removeUserApiKey,
  saveUserApiKey,
  validateKeyMatchesProvider,
} from "../utils/apiKeyStorage";
import type { StoredCredentials } from "../utils/apiKeyStorage";

interface ApiKeyModalProps {
  open: boolean;
  credentials: StoredCredentials;
  t: TranslationContent["apiKeyModal"];
  noticeMessage?: string | null;
  onClose: () => void;
  onCredentialsChange: (next: StoredCredentials) => void;
  onToast: (message: string, tone?: "default" | "error") => void;
}

export function ApiKeyModal({
  open,
  credentials,
  t,
  noticeMessage = null,
  onClose,
  onCredentialsChange,
  onToast,
}: ApiKeyModalProps) {
  const [provider, setProvider] = useState<AiProviderId>(credentials.provider);
  const [apiKeyInput, setApiKeyInput] = useState(credentials.apiKey);
  const [remember, setRemember] = useState(credentials.remember);
  const [showKey, setShowKey] = useState(false);

  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [technicalDetail, setTechnicalDetail] = useState<string | null>(null);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const [quotaWarningMsg, setQuotaWarningMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setProvider(credentials.provider);
    setApiKeyInput(credentials.apiKey);
    setRemember(credentials.remember);
    setShowKey(false);
    const hasMismatchOnSaved =
      Boolean(credentials.apiKey) &&
      !validateKeyMatchesProvider(credentials.provider, credentials.apiKey).valid;
    setErrorMsg(
      hasMismatchOnSaved
        ? t.providerMismatchError.replace(
            /\{provider\}/g,
            PROVIDER_LABEL_MAP[credentials.provider]
          )
        : null
    );
    setTechnicalDetail(null);
    setShowTechnicalDetails(false);
    setQuotaWarningMsg(null);
  }, [
    open,
    credentials.provider,
    credentials.apiKey,
    credentials.remember,
    t.providerMismatchError,
  ]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selectedProviderMeta =
    AI_PROVIDER_OPTIONS.find((opt) => opt.id === provider) ?? AI_PROVIDER_OPTIONS[0];

  const sanitizeClientDetail = (raw: string, secret: string) => {
    let out = raw;
    if (secret && secret.length >= 4) {
      out = out.split(secret).join("[REDACTED]");
    }
    return out
      .replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED]")
      .replace(/sk-(?:ant-|or-|proj-)?[0-9A-Za-z_-]{8,}/g, "[REDACTED]")
      .replace(/gsk_[0-9A-Za-z_-]{8,}/g, "[REDACTED]")
      .replace(/Bearer\s+[0-9A-Za-z._-]+/gi, "Bearer [REDACTED]");
  };

  const handleVerifyAndSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedKey = apiKeyInput.trim();
    if (!trimmedKey) {
      setErrorMsg(t.emptyKeyError);
      setTechnicalDetail(null);
      setShowTechnicalDetails(false);
      setQuotaWarningMsg(null);
      return;
    }

    const patternMatch = validateKeyMatchesProvider(provider, trimmedKey);
    if (!patternMatch.valid) {
      setErrorMsg(
        t.providerMismatchError.replace(/\{provider\}/g, selectedProviderMeta.label)
      );
      setTechnicalDetail(null);
      setShowTechnicalDetails(false);
      setQuotaWarningMsg(null);
      return;
    }

    setVerifying(true);
    setErrorMsg(null);
    setTechnicalDetail(null);
    setShowTechnicalDetails(false);
    setQuotaWarningMsg(null);

    try {
      const response = await fetch("/api/verify-key", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider,
          key: trimmedKey,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        valid?: boolean;
        quotaExceeded?: boolean;
        errorCode?: string;
        error?: string;
        debugDetail?: string;
      };

      if (response.ok && data.ok) {
        const nextCreds = saveUserApiKey(provider, trimmedKey, remember);
        onCredentialsChange(nextCreds);
        onToast(t.savedToast.replace("{provider}", selectedProviderMeta.label));
        onClose();
        return;
      }

      if (response.status === 429 && data.valid && data.quotaExceeded) {
        const nextCreds = saveUserApiKey(provider, trimmedKey, remember);
        onCredentialsChange(nextCreds);
        setQuotaWarningMsg(t.quotaWarning);
        onToast(t.quotaSavedToast);
        return;
      }

      if (data.errorCode === "PROVIDER_KEY_MISMATCH") {
        setErrorMsg(
          t.providerMismatchError.replace(/\{provider\}/g, selectedProviderMeta.label)
        );
        return;
      }

      if (response.status === 429 && !data.valid) {
        setErrorMsg(t.rateLimitError);
        return;
      }

      if (
        response.status === 401 ||
        response.status === 403 ||
        data.errorCode === "INVALID_API_KEY"
      ) {
        setErrorMsg(
          t.invalidKeyForProviderError.replace(/\{provider\}/g, selectedProviderMeta.label)
        );
        return;
      }

      setErrorMsg(t.verifyRetryError);
      const serverDetail = data.debugDetail?.trim();
      const routeFallbackDetail = `Step: Server route (POST /api/verify-key) failed — HTTP ${response.status}${
        data.error ? `: ${data.error}` : ""
      }`;
      setTechnicalDetail(
        sanitizeClientDetail(
          serverDetail || routeFallbackDetail,
          trimmedKey
        )
      );
    } catch (err: unknown) {
      setErrorMsg(t.verifyNetworkError);
      const fallbackReason =
        err instanceof Error
          ? `${err.name}: ${err.message || "Network request failed"}`
          : "Network request failed";
      setTechnicalDetail(
        sanitizeClientDetail(
          `Step: Request to server route (POST /api/verify-key) failed — ${fallbackReason}`,
          trimmedKey
        )
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleRemoveKey = () => {
    const nextCreds = removeUserApiKey();
    onCredentialsChange(nextCreds);
    setApiKeyInput("");
    setErrorMsg(null);
    setTechnicalDetail(null);
    setShowTechnicalDetails(false);
    setQuotaWarningMsg(null);
    onToast(t.removedToast);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-key-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/55 backdrop-blur-xs"
      style={{
        paddingLeft: "max(1rem, env(safe-area-inset-left, 0px))",
        paddingRight: "max(1rem, env(safe-area-inset-right, 0px))",
        paddingBottom: "max(1rem, env(safe-area-inset-bottom, 0px))",
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="api-key-dialog-title"
                className="text-lg font-semibold text-zinc-950 dark:text-zinc-50 break-words"
              >
                {t.title}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                {t.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mt-1.5 -mr-2 inline-flex items-center justify-center rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Notice Banner (e.g. Expired or Deleted Saved Key) */}
        {noticeMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100"
          >
            <AlertTriangle
              className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span className="flex-1 min-w-0 break-words leading-relaxed">
              {noticeMessage}
            </span>
          </div>
        )}

        {/* Active Key Status Banner */}
        {credentials.apiKey ? (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-medium min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {t.activeKeyStatus.replace("{provider}", PROVIDER_LABEL_MAP[credentials.provider])}
              </span>
            </div>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              {credentials.remember ? t.storedLocalLabel : t.storedSessionLabel}
            </span>
          </div>
        ) : null}

        {/* API Key Form */}
        <form onSubmit={handleVerifyAndSave} className="space-y-4">
          <div>
            <label
              htmlFor="ai-provider-select"
              className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
            >
              {t.providerLabel}
            </label>
            <select
              id="ai-provider-select"
              value={provider}
              disabled={verifying}
              onChange={(e) => {
                setProvider(e.target.value as AiProviderId);
                setErrorMsg(null);
                setTechnicalDetail(null);
                setShowTechnicalDetails(false);
                setQuotaWarningMsg(null);
              }}
              className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {AI_PROVIDER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            {!selectedProviderMeta.supportsShortVideoUrl && (
              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed break-words">
                {t.longModeOnlyHint}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="user-api-key-input"
              className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
            >
              {t.apiKeyLabel}
            </label>
            <div className="relative">
              <input
                id="user-api-key-input"
                type={showKey ? "text" : "password"}
                autoComplete="off"
                spellCheck={false}
                disabled={verifying}
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setErrorMsg(null);
                  setTechnicalDetail(null);
                  setShowTechnicalDetails(false);
                  setQuotaWarningMsg(null);
                }}
                placeholder={selectedProviderMeta.placeholder}
                className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm font-mono text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 disabled:opacity-60 transition-colors"
              />
              <button
                type="button"
                aria-label={showKey ? t.hideKeyAria : t.showKeyAria}
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-x-1">
              <span>
                {t.helperPrefix.replace("{provider}", selectedProviderMeta.label)}
              </span>
              <a
                href={selectedProviderMeta.keyHelpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 py-1 font-medium text-red-600 dark:text-red-400 hover:underline underline-offset-2"
              >
                <span>{t.getKeyLinkText}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </p>
          </div>

          <label className="flex items-start gap-3 min-h-[44px] py-1 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={remember}
              disabled={verifying}
              onChange={(e) => setRemember(e.target.checked)}
              className="mt-0.5 w-5 h-5 sm:w-4 sm:h-4 shrink-0 rounded border-zinc-300 dark:border-zinc-600 text-red-600 focus:ring-red-600 cursor-pointer"
            />
            <span className="leading-snug min-w-0">
              <span className="font-medium block">{t.rememberLabel}</span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 break-words">
                {t.rememberSubtext}
              </span>
            </span>
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2.5 text-xs sm:text-sm text-red-900 dark:text-red-200 min-w-0"
            >
              <AlertCircle
                className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex-1 min-w-0">
                <p className="break-words leading-relaxed">{errorMsg}</p>
                {technicalDetail && (
                  <div className="mt-1">
                    <button
                      type="button"
                      onClick={() => setShowTechnicalDetails((prev) => !prev)}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center px-1 -ml-1 text-xs font-medium text-red-800/80 dark:text-red-300/80 hover:text-red-950 dark:hover:text-red-100 underline underline-offset-2 cursor-pointer"
                    >
                      {showTechnicalDetails ? t.technicalDetailsHide : t.technicalDetailsShow}
                    </button>
                    {showTechnicalDetails && (
                      <p className="mt-1.5 text-xs font-mono text-zinc-600 dark:text-zinc-400 break-words leading-relaxed bg-white/75 dark:bg-zinc-900/75 p-2.5 rounded-lg border border-red-200/70 dark:border-red-900/60">
                        {technicalDetail}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {quotaWarningMsg && (
            <div
              role="status"
              className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle
                className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="flex-1 min-w-0 break-words leading-relaxed">
                {quotaWarningMsg}
              </span>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1">
            <div>
              {credentials.apiKey && (
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleRemoveKey}
                  className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-3.5 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.removeKeyBtn}</span>
                </button>
              )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2.5">
              <button
                type="button"
                disabled={verifying}
                onClick={onClose}
                className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-4 py-2 text-sm sm:text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={verifying}
                className="w-full sm:w-auto min-h-[44px] lg:min-h-0 px-4 py-2 inline-flex items-center justify-center gap-2 text-sm sm:text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {verifying && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>{verifying ? t.verifyingBtn : t.verifyAndSaveBtn}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
