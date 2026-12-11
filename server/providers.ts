import crypto from "node:crypto";
import type { Request } from "express";
import { GoogleGenAI, MediaResolution, ThinkingLevel, Type } from "@google/genai";
import {
  getOwnerEncryptedGeminiKey,
  getValidatedOwnerSessionFromRequest,
} from "./ownerStore.ts";

export type AiProviderId =
  | "gemini"
  | "openai"
  | "anthropic"
  | "openrouter"
  | "groq";

export type NotesLanguage = "hinglish" | "english";
export type NotesSchemaKind = "short" | "chunk" | "overall";

export const ALLOWED_PROVIDERS = new Set<AiProviderId>([
  "gemini",
  "openai",
  "anthropic",
  "openrouter",
  "groq",
]);

export const OWNER_PRIMARY_MODEL = "gemini-4-hydrogen";
export const OWNER_FALLBACK_MODELS = [
  "gemini-2.5-flash-lite",
  "gemini-3.1-flash-lite",
] as const;

const OVERLOAD_BACKOFF_BASE_MS = [2000, 5000, 10000] as const;

const PROVIDER_ENDPOINTS: Record<Exclude<AiProviderId, "gemini">, string> = {
  openai: "https://api.openai.com/v1/chat/completions",
  anthropic: "https://api.anthropic.com/v1/messages",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions",
};

export const PROVIDER_LABELS: Record<AiProviderId, string> = {
  gemini: "Google Gemini",
  openai: "OpenAI",
  anthropic: "Anthropic",
  openrouter: "OpenRouter",
  groq: "Groq",
};

export interface AuthContext {
  isOwner: boolean;
  provider: AiProviderId;
  apiKey: string;
}

export type AuthResolutionResult =
  | { authorized: true; auth: AuthContext }
  | {
      authorized: false;
      status: number;
      errorCode:
        | "AUTH_REQUIRED"
        | "OWNER_ACCESS_DISABLED"
        | "INVALID_PROVIDER"
        | "PROVIDER_KEY_MISMATCH"
        | "OWNER_KEY_INVALID";
      message: string;
    };

let runtimeOwnerGeminiKeyOverride: string | null = null;

export function getActiveOwnerGeminiKey(): string {
  const persistedEncryptedKey = getOwnerEncryptedGeminiKey();
  if (persistedEncryptedKey && persistedEncryptedKey.trim()) {
    return persistedEncryptedKey.trim();
  }
  if (runtimeOwnerGeminiKeyOverride && runtimeOwnerGeminiKeyOverride.trim()) {
    return runtimeOwnerGeminiKeyOverride.trim();
  }
  return (process.env.GEMINI_API_KEY ?? "").trim();
}

export function setRuntimeOwnerGeminiKey(newKey: string): void {
  const cleaned = newKey.trim();
  if (!cleaned) {
    throw new Error("Owner API key cannot be empty.");
  }
  runtimeOwnerGeminiKeyOverride = cleaned;
}

export function clearRuntimeOwnerGeminiKey(): void {
  runtimeOwnerGeminiKeyOverride = null;
}

export function parseProvider(raw: unknown): AiProviderId | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase() as AiProviderId;
  return ALLOWED_PROVIDERS.has(normalized) ? normalized : null;
}

export function detectProviderFromKeyFormat(apiKey: string): AiProviderId | null {
  const trimmed = apiKey.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("AIza")) return "gemini";
  if (trimmed.startsWith("sk-ant-")) return "anthropic";
  if (trimmed.startsWith("sk-or-")) return "openrouter";
  if (trimmed.startsWith("gsk_")) return "groq";
  if (trimmed.startsWith("sk-")) return "openai";
  return null;
}

export function redactSecrets(input: string, extraSecret?: string): string {
  let out = input;
  if (extraSecret && extraSecret.length >= 6) {
    out = out.split(extraSecret).join("[REDACTED]");
    try {
      const encoded = encodeURIComponent(extraSecret);
      if (encoded && encoded !== extraSecret) {
        out = out.split(encoded).join("[REDACTED]");
      }
    } catch {
      // Ignore encoding errors
    }
  }

  return out
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED]")
    .replace(/sk-(?:ant-|or-|proj-)?[0-9A-Za-z_-]{12,}/g, "[REDACTED]")
    .replace(/gsk_[0-9A-Za-z_-]{12,}/g, "[REDACTED]")
    .replace(/Bearer\s+[0-9A-Za-z._-]+/gi, "Bearer [REDACTED]")
    .replace(/([?&](?:key|api_key|token)=)[^&\s]+/gi, "$1[REDACTED]");
}

export function extractHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const obj = error as Record<string, unknown>;
  for (const key of ["status", "statusCode", "code"]) {
    const val = obj[key];
    if (typeof val === "number" && val >= 100 && val < 600) {
      return val;
    }
  }
  const response = obj.response as Record<string, unknown> | undefined;
  if (response && typeof response.status === "number") {
    return response.status;
  }
  const msg = typeof obj.message === "string" ? obj.message : "";
  const statusMatch = msg.match(/\bstatus(?:\s+code)?\s*:?\s*([45]\d{2})\b/i);
  if (statusMatch?.[1]) {
    return Number(statusMatch[1]);
  }
  return undefined;
}

export function formatDiagnosticError(error: unknown, extraSecret?: string): string {
  if (!error) return "UnknownError: Empty error";
  if (typeof error === "string") return redactSecrets(error, extraSecret);
  const errObj = error as { name?: string; message?: string };
  const name = typeof errObj.name === "string" && errObj.name ? errObj.name : "Error";
  const rawMessage =
    typeof errObj.message === "string" && errObj.message
      ? errObj.message.replace(/\s+/g, " ").trim()
      : "No error message";
  const status = extractHttpStatus(error);
  const statusPart = status ? ` [HTTP ${status}]` : "";
  return redactSecrets(`${name}${statusPart}: ${rawMessage}`, extraSecret);
}

export function createAbortError(): Error {
  const err = new Error("Aborted");
  err.name = "AbortError";
  return err;
}

export function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const errObj = error as { name?: string; code?: string; message?: string };
  return (
    errObj.name === "AbortError" ||
    errObj.code === "ABORT_ERR" ||
    (typeof errObj.message === "string" && errObj.message.toLowerCase() === "aborted")
  );
}

export function createLinkedSignal(timeoutMs: number, externalSignal?: AbortSignal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    },
  };
}

function readSingleHeader(req: Request, name: string): string {
  const raw = req.header(name);
  return typeof raw === "string" ? raw.trim() : "";
}

const VERIFIED_KEY_TTL_MS = 30 * 60 * 1000;
const USER_MODEL_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const verifiedUserKeyCache = new Map<string, number>();

interface CachedProviderModelState {
  selectedModel: string;
  rankedModels: string[];
  expiresAt: number;
}
const userProviderModelCache = new Map<string, CachedProviderModelState>();

function getVerifiedKeyCacheHash(provider: AiProviderId, apiKey: string): string {
  return crypto
    .createHash("sha256")
    .update(`${provider}:${apiKey.trim()}`, "utf8")
    .digest("hex");
}

function getCachedProviderModelState(
  provider: AiProviderId,
  apiKey: string
): CachedProviderModelState | null {
  const hash = getVerifiedKeyCacheHash(provider, apiKey);
  const entry = userProviderModelCache.get(hash);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    userProviderModelCache.delete(hash);
    return null;
  }
  return entry;
}

function setCachedProviderModelState(
  provider: AiProviderId,
  apiKey: string,
  selectedModel: string,
  rankedModels: string[]
): void {
  const hash = getVerifiedKeyCacheHash(provider, apiKey);
  userProviderModelCache.set(hash, {
    selectedModel,
    rankedModels,
    expiresAt: Date.now() + USER_MODEL_CACHE_TTL_MS,
  });
  if (userProviderModelCache.size > 2000) {
    const oldestKey = userProviderModelCache.keys().next().value;
    if (oldestKey) userProviderModelCache.delete(oldestKey);
  }
}

export function markUserKeyVerified(provider: AiProviderId, apiKey: string): void {
  const hash = getVerifiedKeyCacheHash(provider, apiKey);
  verifiedUserKeyCache.set(hash, Date.now() + VERIFIED_KEY_TTL_MS);
  if (verifiedUserKeyCache.size > 2000) {
    const oldestKey = verifiedUserKeyCache.keys().next().value;
    if (oldestKey) verifiedUserKeyCache.delete(oldestKey);
  }
}

export function evictUserKeyVerified(provider: AiProviderId, apiKey: string): void {
  const hash = getVerifiedKeyCacheHash(provider, apiKey);
  verifiedUserKeyCache.delete(hash);
  userProviderModelCache.delete(hash);
}

export function isUserKeyVerifiedCached(provider: AiProviderId, apiKey: string): boolean {
  const hash = getVerifiedKeyCacheHash(provider, apiKey);
  const expiresAt = verifiedUserKeyCache.get(hash);
  if (!expiresAt) return false;
  if (expiresAt <= Date.now()) {
    verifiedUserKeyCache.delete(hash);
    return false;
  }
  return true;
}

export function resolveRequestAuth(req: Request): AuthResolutionResult {
  const ownerSession = getValidatedOwnerSessionFromRequest(req);
  if (ownerSession && ownerSession.ownerAccessEnabled) {
    const ownerKey = getActiveOwnerGeminiKey();
    if (!ownerKey) {
      return {
        authorized: false,
        status: 401,
        errorCode: "OWNER_KEY_INVALID",
        message:
          "Your API key is deleted or expired. Go to Profile and create or paste a new Gemini key.",
      };
    }
    return {
      authorized: true,
      auth: {
        isOwner: true,
        provider: "gemini",
        apiKey: ownerKey,
      },
    };
  }

  const userApiKey = readSingleHeader(req, "x-api-key");
  const rawProvider = readSingleHeader(req, "x-ai-provider");

  if (!userApiKey) {
    if (ownerSession && !ownerSession.ownerAccessEnabled) {
      return {
        authorized: false,
        status: 401,
        errorCode: "OWNER_ACCESS_DISABLED",
        message: "You are the owner. Turn on Owner access to use the service.",
      };
    }
    return {
      authorized: false,
      status: 401,
      errorCode: "AUTH_REQUIRED",
      message: "Please add your API key in Settings to generate notes.",
    };
  }

  if (userApiKey.length < 8 || userApiKey.length > 512 || /[\r\n\0]/.test(userApiKey)) {
    return {
      authorized: false,
      status: 401,
      errorCode: "AUTH_REQUIRED",
      message: "This API key format looks invalid. Please check your key and try again.",
    };
  }

  const provider = parseProvider(rawProvider);
  if (!provider) {
    return {
      authorized: false,
      status: 400,
      errorCode: "INVALID_PROVIDER",
      message: "Please choose one of the supported AI providers.",
    };
  }

  const detectedProvider = detectProviderFromKeyFormat(userApiKey);
  if (detectedProvider !== null && detectedProvider !== provider) {
    const label = PROVIDER_LABELS[provider];
    return {
      authorized: false,
      status: 400,
      errorCode: "PROVIDER_KEY_MISMATCH",
      message: `This key does not belong to ${label}. Please paste a valid ${label} API key, or select the correct provider.`,
    };
  }

  return {
    authorized: true,
    auth: {
      isOwner: false,
      provider,
      apiKey: userApiKey,
    },
  };
}

export function createAttemptRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, number[]>();

  const prune = (ip: string, now: number): number[] => {
    const key = ip || "unknown";
    const cutoff = now - windowMs;
    const raw = buckets.get(key);
    if (!raw || raw.length === 0) {
      buckets.delete(key);
      return [];
    }
    const active = raw.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      buckets.delete(key);
      return [];
    }
    if (active.length !== raw.length) {
      buckets.set(key, active);
    }
    return active;
  };

  const cleanupStale = (now: number) => {
    if (buckets.size <= 5000) return;
    const cutoff = now - windowMs;
    for (const [k, list] of buckets.entries()) {
      if (list.every((ts) => ts <= cutoff)) {
        buckets.delete(k);
      }
    }
  };

  return {
    check(ip: string): { allowed: boolean; retryAfterSeconds: number } {
      const now = Date.now();
      cleanupStale(now);
      const active = prune(ip, now);
      if (active.length >= maxRequests) {
        const oldest = active[0] ?? now;
        const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
        return { allowed: false, retryAfterSeconds };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    },
    consume(ip: string): void {
      const now = Date.now();
      cleanupStale(now);
      const key = ip || "unknown";
      const active = prune(key, now);
      active.push(now);
      buckets.set(key, active);
    },
    reset(ip: string): void {
      const key = ip || "unknown";
      buckets.delete(key);
    },
  };
}

export function createIpRateLimiter(maxRequests: number, windowMs: number) {
  const limiter = createAttemptRateLimiter(maxRequests, windowMs);

  return function checkRateLimit(ip: string): {
    allowed: boolean;
    retryAfterSeconds: number;
  } {
    const status = limiter.check(ip);
    if (!status.allowed) {
      return status;
    }
    limiter.consume(ip);
    return status;
  };
}

class TaggedProviderError extends Error {
  status: number;
  codeTag: string;
  retryAfterSeconds?: number;
  provider?: AiProviderId;
  model?: string;

  constructor(
    message: string,
    status: number,
    codeTag: string,
    retryAfterSeconds?: number,
    meta?: { provider?: AiProviderId; model?: string }
  ) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
    this.codeTag = codeTag;
    this.retryAfterSeconds = retryAfterSeconds;
    this.provider = meta?.provider;
    this.model = meta?.model;
  }
}

export function buildShortModeUnsupportedError(): TaggedProviderError {
  return new TaggedProviderError(
    "Short video mode with a link is not supported by this provider. Please use Long video mode and paste the transcript.",
    400,
    "SHORT_MODE_UNSUPPORTED_PROVIDER"
  );
}

function classifyProviderFailure(
  status: number,
  bodyText: string
): "INVALID_API_KEY" | "QUOTA_EXCEEDED" | "TRANSIENT" | "OTHER" {
  const upper = bodyText.toUpperCase();
  if (
    status === 401 ||
    status === 403 ||
    upper.includes("API_KEY_INVALID") ||
    upper.includes("INVALID_API_KEY") ||
    upper.includes("INVALID API KEY") ||
    upper.includes("API KEY NOT VALID") ||
    upper.includes("API KEY EXPIRED") ||
    upper.includes("EXPIRED API KEY") ||
    upper.includes("EXPIRED_API_KEY") ||
    upper.includes("API KEY REVOKED") ||
    upper.includes("KEY REVOKED") ||
    upper.includes("API_KEY_REVOKED") ||
    upper.includes("API KEY HAS BEEN DELETED") ||
    upper.includes("API_KEY_SERVICE_BLOCKED") ||
    upper.includes("AUTHENTICATION_ERROR") ||
    upper.includes("INCORRECT API KEY") ||
    upper.includes("PERMISSION_DENIED")
  ) {
    return "INVALID_API_KEY";
  }

  if (
    status === 429 ||
    status === 402 ||
    upper.includes("RESOURCE_EXHAUSTED") ||
    upper.includes("INSUFFICIENT_QUOTA") ||
    upper.includes("RATE_LIMIT") ||
    upper.includes("RATE LIMIT") ||
    upper.includes("TOO MANY REQUESTS") ||
    upper.includes("QUOTA") ||
    upper.includes("CREDIT BALANCE")
  ) {
    return "QUOTA_EXCEEDED";
  }

  if (status === 400 || status === 404) {
    return "OTHER";
  }

  if (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    upper.includes("UNAVAILABLE") ||
    upper.includes("HIGH DEMAND") ||
    upper.includes("HIGH_DEMAND") ||
    upper.includes("OVERLOADED") ||
    upper.includes("SERVICE UNAVAILABLE") ||
    upper.includes("DEADLINE_EXCEEDED") ||
    upper.includes("TEMPORARILY UNAVAILABLE")
  ) {
    return "TRANSIENT";
  }

  return "OTHER";
}

function clampRetrySeconds(rawSeconds: number): number | undefined {
  if (!Number.isFinite(rawSeconds) || rawSeconds <= 0) return undefined;
  return Math.min(86_400, Math.max(1, Math.ceil(rawSeconds)));
}

function parseDurationStringSeconds(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const n = Number(trimmed);
    if (n > 1_000_000_000_000) {
      return clampRetrySeconds((n - Date.now()) / 1000);
    }
    if (n > 1_000_000_000) {
      return clampRetrySeconds(n - Date.now() / 1000);
    }
    return clampRetrySeconds(n);
  }

  let totalSeconds = 0;
  let matchedAny = false;
  const regex = /(\d+(?:\.\d+)?)\s*(ms|milliseconds?|h|hrs?|hours?|m|mins?|minutes?|s|secs?|seconds?)/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(trimmed)) !== null) {
    matchedAny = true;
    const val = Number(m[1]);
    const unit = m[2].toLowerCase();
    if (!Number.isFinite(val)) continue;
    if (unit.startsWith("ms") || unit.startsWith("milli")) {
      totalSeconds += val / 1000;
    } else if (unit.startsWith("h")) {
      totalSeconds += val * 3600;
    } else if (unit.startsWith("m")) {
      totalSeconds += val * 60;
    } else {
      totalSeconds += val;
    }
  }

  if (matchedAny && totalSeconds > 0) {
    return clampRetrySeconds(totalSeconds);
  }

  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    return clampRetrySeconds((parsedDate - Date.now()) / 1000);
  }

  return undefined;
}

function parseHeaderResetSeconds(headers?: Headers | null): number | undefined {
  if (!headers) return undefined;

  const retryAfterMs = headers.get("retry-after-ms");
  if (retryAfterMs) {
    const ms = Number(retryAfterMs.trim());
    if (Number.isFinite(ms) && ms > 0) {
      return clampRetrySeconds(ms / 1000);
    }
  }

  const headerCandidates = [
    headers.get("retry-after"),
    headers.get("x-ratelimit-reset-requests"),
    headers.get("x-ratelimit-reset-tokens"),
    headers.get("anthropic-ratelimit-requests-reset"),
    headers.get("anthropic-ratelimit-tokens-reset"),
    headers.get("x-ratelimit-reset"),
  ];

  const parsedValues: number[] = [];
  for (const val of headerCandidates) {
    if (!val) continue;
    const secs = parseDurationStringSeconds(val);
    if (secs !== undefined) {
      parsedValues.push(secs);
    }
  }

  if (parsedValues.length > 0) {
    return Math.max(...parsedValues);
  }

  return undefined;
}

function parseBodyResetSeconds(rawText: string): number | undefined {
  if (!rawText) return undefined;

  const retryDelayMatch = rawText.match(/"?retryDelay"?\s*:\s*"([^"]+)"/i);
  if (retryDelayMatch?.[1]) {
    const secs = parseDurationStringSeconds(retryDelayMatch[1]);
    if (secs !== undefined) return secs;
  }

  const proseMatch = rawText.match(
    /(?:retry|try again)\s+(?:in|after)\s+([0-9hms.\s]+?(?:ms|milliseconds?|seconds?|secs?|minutes?|mins?|hours?|hrs?|s|m|h)\b(?:\s*[0-9.]+\s*(?:ms|s|m|h|seconds?|minutes?)\b)*)/i
  );
  if (proseMatch?.[1]) {
    const secs = parseDurationStringSeconds(proseMatch[1]);
    if (secs !== undefined) return secs;
  }

  const simpleRetryInMatch = rawText.match(
    /retry in\s+(\d+(?:\.\d+)?)\s*(ms|s|m|h)\b/i
  );
  if (simpleRetryInMatch?.[1] && simpleRetryInMatch?.[2]) {
    const secs = parseDurationStringSeconds(
      `${simpleRetryInMatch[1]}${simpleRetryInMatch[2]}`
    );
    if (secs !== undefined) return secs;
  }

  return undefined;
}

export function extractRetryAfterSeconds(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const errObj = error as {
    retryAfterSeconds?: number;
    message?: string;
    response?: { headers?: Headers };
  };
  if (
    typeof errObj.retryAfterSeconds === "number" &&
    Number.isFinite(errObj.retryAfterSeconds) &&
    errObj.retryAfterSeconds > 0
  ) {
    return clampRetrySeconds(errObj.retryAfterSeconds);
  }
  const fromHeaders = parseHeaderResetSeconds(errObj.response?.headers);
  if (fromHeaders !== undefined) return fromHeaders;

  if (typeof errObj.message === "string") {
    const fromMsg = parseBodyResetSeconds(errObj.message);
    if (fromMsg !== undefined) return fromMsg;
  }
  return undefined;
}

function isRateLimitError(error: unknown): boolean {
  if (error instanceof TaggedProviderError && error.codeTag === "QUOTA_EXCEEDED") {
    return true;
  }
  const status = extractHttpStatus(error);
  const msg =
    error && typeof error === "object" && "message" in error && typeof (error as { message?: unknown }).message === "string"
      ? (error as { message: string }).message
      : "";
  return classifyProviderFailure(status ?? 0, msg) === "QUOTA_EXCEEDED";
}

export function isProviderOverloadError(error: unknown): boolean {
  if (!error || isAbortError(error) || isRateLimitError(error)) {
    return false;
  }
  if (error instanceof TaggedProviderError) {
    if (error.codeTag === "TRANSIENT" || error.codeTag === "SERVICE_OVERLOADED") {
      return true;
    }
    if (
      error.codeTag === "INVALID_API_KEY" ||
      error.codeTag === "SHORT_MODE_UNSUPPORTED_PROVIDER" ||
      error.codeTag === "EMPTY_AI_RESPONSE" ||
      error.codeTag === "INVALID_AI_JSON_RESPONSE"
    ) {
      return false;
    }
  }
  const status = extractHttpStatus(error);
  if (status === 400 || status === 401 || status === 403 || status === 404 || status === 429) {
    return false;
  }
  const msg =
    error && typeof error === "object" && "message" in error && typeof (error as { message?: unknown }).message === "string"
      ? (error as { message: string }).message
      : "";
  return classifyProviderFailure(status ?? 0, msg) === "TRANSIENT";
}

export function computeOverloadDelayMs(
  retryIndex: number,
  randomFn: () => number = Math.random
): number {
  const baseMs =
    OVERLOAD_BACKOFF_BASE_MS[
      Math.min(Math.max(0, retryIndex), OVERLOAD_BACKOFF_BASE_MS.length - 1)
    ];
  const jitterMultiplier = 0.85 + randomFn() * 0.3;
  return Math.round(baseMs * jitterMultiplier);
}

export interface KeyVerificationResult {
  valid: boolean;
  quotaExceeded?: boolean;
  status: number;
  errorCode?: "PROVIDER_KEY_MISMATCH" | "INVALID_API_KEY" | "QUOTA_EXCEEDED" | "VERIFICATION_FAILED";
  message: string;
  debugDetail?: string;
}

const VERIFY_KEY_ENDPOINTS: Record<AiProviderId, string> = {
  gemini: "https://generativelanguage.googleapis.com/v1beta/models",
  openai: "https://api.openai.com/v1/models",
  anthropic: "https://api.anthropic.com/v1/models",
  openrouter: "https://openrouter.ai/api/v1/auth/key",
  groq: "https://api.groq.com/openai/v1/models",
};

function buildVerifyErrorDetail(error: unknown, apiKey: string): {
  name: string;
  message: string;
  detail: string;
} {
  if (!error || typeof error !== "object") {
    const msg = redactSecrets(String(error ?? "Unknown error"), apiKey);
    return { name: "Error", message: msg, detail: `Error: ${msg}` };
  }

  const errObj = error as {
    name?: unknown;
    message?: unknown;
    code?: unknown;
    cause?: unknown;
  };
  const name =
    typeof errObj.name === "string" && errObj.name.trim() ? errObj.name.trim() : "Error";
  const baseMessage =
    typeof errObj.message === "string" && errObj.message.trim()
      ? errObj.message.replace(/\s+/g, " ").trim()
      : "Request failed";

  const causeParts: string[] = [];
  if (typeof errObj.code === "string" && errObj.code.trim()) {
    causeParts.push(errObj.code.trim());
  }
  if (errObj.cause && typeof errObj.cause === "object") {
    const causeObj = errObj.cause as { code?: unknown; message?: unknown };
    if (typeof causeObj.code === "string" && causeObj.code.trim()) {
      causeParts.push(causeObj.code.trim());
    }
    if (typeof causeObj.message === "string" && causeObj.message.trim()) {
      causeParts.push(causeObj.message.replace(/\s+/g, " ").trim());
    }
  }

  const combinedMsg =
    causeParts.length > 0 ? `${baseMessage} (${causeParts.join(" - ")})` : baseMessage;
  const safeMessage = redactSecrets(combinedMsg, apiKey);
  return {
    name,
    message: safeMessage,
    detail: `${name}: ${safeMessage}`,
  };
}

const LIST_MODELS_ENDPOINTS: Record<AiProviderId, string> = {
  gemini: "https://generativelanguage.googleapis.com/v1beta/models",
  openai: "https://api.openai.com/v1/models",
  anthropic: "https://api.anthropic.com/v1/models",
  openrouter: "https://openrouter.ai/api/v1/models",
  groq: "https://api.groq.com/openai/v1/models",
};

const EXCLUDED_NON_CHAT_MODEL_PATTERN =
  /(whisper|embedding|embed|tts|moderation|guard|prompt-guard|safeguard|audio|realtime|transcribe|transcription|image|dall-e|sora|imagen|veo|lyria|speech|playai|orpheus|allam|aqa|babbage|davinci|search-preview|vision-preview|computer-use|native-audio|learnlm|robotics)/i;

function buildProviderGetHeaders(
  provider: AiProviderId,
  apiKey: string
): Record<string, string> {
  if (provider === "gemini") {
    return { "x-goog-api-key": apiKey };
  }
  if (provider === "anthropic") {
    return {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    };
  }
  return { Authorization: `Bearer ${apiKey}` };
}

function scoreChatModelCandidate(
  provider: AiProviderId,
  id: string,
  createdTs?: number
): number {
  const lower = id.toLowerCase();
  let score = 0;

  if (/(instruct|chat|versatile)/i.test(lower)) score += 35;
  if (/(instant|mini|flash|haiku|fast|lite|turbo|small)/i.test(lower)) score += 30;
  if (!/(pro|ultra|opus|max|deep-research|reasoning|thinking|qwq|r1|codex)/i.test(lower)) {
    score += 20;
  }
  if (/(llama|gpt|claude|gemini|qwen|mistral|gemma)/i.test(lower)) score += 15;

  if (/(preview|exp|experimental|beta|alpha|test|deprecated|legacy|compound)/i.test(lower)) {
    score -= 25;
  }
  if (/(coder|code|vision|math|sql|\bvl\b)/i.test(lower)) {
    score -= 20;
  }
  if (provider === "openrouter" && /:free$/i.test(lower)) {
    score -= 5;
  }
  if (provider === "openai" && /^gpt-3\.5/i.test(lower)) {
    score -= 20;
  }
  if (typeof createdTs === "number" && Number.isFinite(createdTs) && createdTs > 0) {
    score += Math.min(12, Math.floor(createdTs / 100_000_000));
  }

  return score;
}

function extractRankedChatModelsFromPayload(
  provider: AiProviderId,
  payload: unknown
): string[] {
  if (!payload || typeof payload !== "object") return [];
  const json = payload as Record<string, unknown>;

  if (provider === "gemini") {
    const rawModels = Array.isArray(json.models)
      ? (json.models as Array<{ name?: unknown; supportedGenerationMethods?: unknown }>)
      : [];
    const candidates: Array<{ id: string; score: number }> = [];
    for (const item of rawModels) {
      const rawName = typeof item?.name === "string" ? item.name.trim() : "";
      const id = rawName.replace(/^models\//, "");
      if (!id || !/gemini/i.test(id)) continue;
      const methods = Array.isArray(item.supportedGenerationMethods)
        ? (item.supportedGenerationMethods as unknown[])
        : [];
      if (methods.length > 0 && !methods.includes("generateContent")) continue;
      if (EXCLUDED_NON_CHAT_MODEL_PATTERN.test(id) || /\bnano\b/i.test(id)) continue;
      candidates.push({ id, score: scoreChatModelCandidate(provider, id) });
    }
    candidates.sort((a, b) => b.score - a.score);
    return Array.from(new Set(candidates.map((c) => c.id)));
  }

  const rawList = Array.isArray(json.data)
    ? (json.data as Array<{
        id?: unknown;
        active?: unknown;
        created?: unknown;
        created_at?: unknown;
        architecture?: { output_modalities?: unknown };
      }>)
    : [];

  const candidates: Array<{ id: string; score: number; created: number }> = [];
  for (const item of rawList) {
    if (!item || typeof item.id !== "string") continue;
    if (item.active === false) continue;
    const id = item.id.trim();
    if (!id) continue;
    if (EXCLUDED_NON_CHAT_MODEL_PATTERN.test(id)) continue;

    if (provider === "openai") {
      if (!/^(gpt-|chatgpt-|o[1-9])/i.test(id)) continue;
      if (/gpt-3\.5-turbo-instruct/i.test(id)) continue;
    } else if (provider === "anthropic") {
      if (!/^claude/i.test(id)) continue;
    } else if (provider === "openrouter") {
      const outMods = item.architecture?.output_modalities;
      if (Array.isArray(outMods) && outMods.length > 0 && !outMods.includes("text")) {
        continue;
      }
      if (/:(thinking|extended)$/i.test(id)) continue;
    }

    let createdTs = 0;
    if (typeof item.created === "number" && Number.isFinite(item.created)) {
      createdTs = item.created;
    } else if (typeof item.created_at === "string") {
      const parsed = Date.parse(item.created_at);
      if (Number.isFinite(parsed)) createdTs = Math.floor(parsed / 1000);
    }

    candidates.push({
      id,
      score: scoreChatModelCandidate(provider, id, createdTs),
      created: createdTs,
    });
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.created - a.created;
  });

  return Array.from(new Set(candidates.map((c) => c.id)));
}

async function fetchLiveRankedModels(
  provider: AiProviderId,
  apiKey: string,
  abortSignal?: AbortSignal
): Promise<string[]> {
  const linked = createLinkedSignal(10_000, abortSignal);
  try {
    const resp = await fetch(LIST_MODELS_ENDPOINTS[provider], {
      method: "GET",
      signal: linked.signal,
      headers: buildProviderGetHeaders(provider, apiKey),
    });
    if (!resp.ok) {
      return [];
    }
    const json = (await resp.json().catch(() => null)) as unknown;
    return extractRankedChatModelsFromPayload(provider, json);
  } catch {
    return [];
  } finally {
    linked.cleanup();
  }
}

async function resolveUserProviderModel(
  provider: AiProviderId,
  apiKey: string,
  options: {
    forceRefresh?: boolean;
    exclude?: Set<string>;
    abortSignal?: AbortSignal;
  } = {}
): Promise<string | null> {
  const exclude = options.exclude;

  if (!options.forceRefresh) {
    const cached = getCachedProviderModelState(provider, apiKey);
    if (cached) {
      if (!exclude || !exclude.has(cached.selectedModel)) {
        return cached.selectedModel;
      }
      const nextFromCache = cached.rankedModels.find((m) => !exclude.has(m));
      if (nextFromCache) {
        setCachedProviderModelState(provider, apiKey, nextFromCache, cached.rankedModels);
        return nextFromCache;
      }
    }
  }

  const ranked = await fetchLiveRankedModels(provider, apiKey, options.abortSignal);
  if (ranked.length === 0) {
    return null;
  }
  const chosen =
    (exclude ? ranked.find((m) => !exclude.has(m)) : ranked[0]) ?? null;
  if (!chosen) {
    return null;
  }
  setCachedProviderModelState(provider, apiKey, chosen, ranked);
  return chosen;
}

export async function verifyProviderApiKey(
  provider: AiProviderId,
  apiKey: string
): Promise<KeyVerificationResult> {
  const providerLabel = PROVIDER_LABELS[provider];
  const detectedProvider = detectProviderFromKeyFormat(apiKey);
  if (detectedProvider !== null && detectedProvider !== provider) {
    return {
      valid: false,
      status: 400,
      errorCode: "PROVIDER_KEY_MISMATCH",
      message: `This key does not belong to ${providerLabel}. Please paste a valid ${providerLabel} API key, or select the correct provider.`,
    };
  }

  const endpoint = VERIFY_KEY_ENDPOINTS[provider];
  const headers = buildProviderGetHeaders(provider, apiKey);

  const linked = createLinkedSignal(10_000);
  try {
    const response = await fetch(endpoint, {
      method: "GET",
      signal: linked.signal,
      headers,
    });

    if (response.status === 200 || response.ok) {
      if (provider === "openrouter") {
        await resolveUserProviderModel("openrouter", apiKey, {
          forceRefresh: true,
        }).catch(() => null);
      } else {
        const json = (await response.json().catch(() => null)) as unknown;
        const ranked = extractRankedChatModelsFromPayload(provider, json);
        if (ranked.length > 0) {
          setCachedProviderModelState(provider, apiKey, ranked[0], ranked);
        }
      }
      return {
        valid: true,
        status: 200,
        message: "API key verified.",
      };
    }

    const rawBody = await response.text().catch(() => "");
    const safeBody = redactSecrets(rawBody.replace(/\s+/g, " ").trim().slice(0, 280), apiKey);
    const kind = classifyProviderFailure(response.status, rawBody);

    if (response.status === 401 || response.status === 403 || kind === "INVALID_API_KEY") {
      console.info(
        `[VerifyKeyFailed] provider=${provider} status=${response.status} name=ProviderAuthError message=${safeBody || "Unauthorized"}`
      );
      return {
        valid: false,
        status: 401,
        errorCode: "INVALID_API_KEY",
        message: `This API key is invalid for ${providerLabel}. Please paste a valid ${providerLabel} key.`,
      };
    }

    if (response.status === 429) {
      console.info(
        `[VerifyKeyRateLimited] provider=${provider} status=429 name=ProviderRateLimit message=${safeBody || "Rate limited"}`
      );
      if (provider === "openrouter") {
        await resolveUserProviderModel("openrouter", apiKey, {
          forceRefresh: true,
        }).catch(() => null);
      }
      return {
        valid: true,
        quotaExceeded: true,
        status: 429,
        errorCode: "QUOTA_EXCEEDED",
        message: "This key is valid but has no available quota right now.",
      };
    }

    const httpDetail = `HTTP ${response.status}${safeBody ? `: ${safeBody}` : ""}`;
    console.error(
      `[VerifyKeyError] provider=${provider} status=${response.status} name=ProviderHttpError message=${safeBody || "Unexpected HTTP status"}`
    );

    return {
      valid: false,
      status: 502,
      errorCode: "VERIFICATION_FAILED",
      message: "Could not verify this key right now. Please try again.",
      debugDetail: httpDetail,
    };
  } catch (err: unknown) {
    const timedOut = linked.signal.aborted;
    const info = buildVerifyErrorDetail(
      timedOut && isAbortError(err) ? new Error("Verification request timed out after 10 seconds") : err,
      apiKey
    );
    const logName = timedOut ? "TimeoutError" : info.name;
    const detail = `${logName}: ${info.message}`;

    console.error(
      `[VerifyKeyError] provider=${provider} status=none name=${logName} message=${info.message}`
    );

    return {
      valid: false,
      status: 502,
      errorCode: "VERIFICATION_FAILED",
      message: "Could not verify this key right now. Please try again.",
      debugDetail: detail,
    };
  } finally {
    linked.cleanup();
  }
}

export async function ensureVerifiedUserKey(auth: AuthContext): Promise<
  | { ok: true }
  | { ok: false; status: number; errorCode: string; message: string }
> {
  if (auth.isOwner) {
    return { ok: true };
  }
  if (isUserKeyVerifiedCached(auth.provider, auth.apiKey)) {
    return { ok: true };
  }
  const verification = await verifyProviderApiKey(auth.provider, auth.apiKey);
  if (verification.valid) {
    markUserKeyVerified(auth.provider, auth.apiKey);
    return { ok: true };
  }
  if (
    verification.errorCode === "INVALID_API_KEY" ||
    verification.errorCode === "PROVIDER_KEY_MISMATCH" ||
    verification.status === 401 ||
    verification.status === 400
  ) {
    return {
      ok: false,
      status: 401,
      errorCode: verification.errorCode ?? "INVALID_API_KEY",
      message: verification.message,
    };
  }
  // If provider had a temporary network/5xx error during pre-check, proceed to main call
  return { ok: true };
}

export function buildNotesSchema(lang: NotesLanguage) {
  const langLabel =
    lang === "english"
      ? "clear, professional English"
      : "conversational Roman Hinglish (no Devanagari script)";
  return {
    type: Type.OBJECT,
    properties: {
      videoTitle: {
        type: Type.STRING,
        description: "Concise title or main topic of the video.",
      },
      tldr: {
        type: Type.STRING,
        description: `One concise sentence overview in ${langLabel}.`,
      },
      summary: {
        type: Type.STRING,
        description: `Concise 1-2 short paragraphs summarizing the video in ${langLabel}.`,
      },
      importantNotes: {
        type: Type.ARRAY,
        description:
          "6 to 8 concise topic sections covering only the most critical notes.",
        items: {
          type: Type.OBJECT,
          properties: {
            heading: {
              type: Type.STRING,
              description: "Short topic heading.",
            },
            timestamp: {
              type: Type.STRING,
              description: "Timestamp like 01:45 or 1:05:20 if clear, otherwise empty string.",
            },
            points: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: `2 to 4 short bullet points in ${langLabel}.`,
            },
          },
          required: ["heading", "points"],
        },
      },
      keyTakeaways: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: `3 to 5 concise takeaways in ${langLabel}.`,
      },
      keyTerms: {
        type: Type.ARRAY,
        description: `Up to 5 essential terms from the video explained briefly in ${langLabel}.`,
        items: {
          type: Type.OBJECT,
          properties: {
            term: {
              type: Type.STRING,
              description: "Key term or concept.",
            },
            meaning: {
              type: Type.STRING,
              description: `Short 1-sentence meaning in ${langLabel}.`,
            },
          },
          required: ["term", "meaning"],
        },
      },
    },
    required: ["videoTitle", "tldr", "summary", "importantNotes", "keyTakeaways", "keyTerms"],
  };
}

export function buildTranscriptChunkSchema(lang: NotesLanguage) {
  const langLabel =
    lang === "english"
      ? "clear, professional English"
      : "natural Roman Hinglish (no Devanagari script)";
  return {
    type: Type.OBJECT,
    properties: {
      summary: {
        type: Type.STRING,
        description: `Brief 2 to 3 sentence summary of this part in ${langLabel}.`,
      },
      importantNotes: {
        type: Type.ARRAY,
        description: "Concise important note groups with timestamps from this part.",
        items: {
          type: Type.OBJECT,
          properties: {
            heading: {
              type: Type.STRING,
              description: "Short topic heading.",
            },
            timestamp: {
              type: Type.STRING,
              description:
                "Timestamp from the transcript like 04:15 or 1:12:30, or empty string if absent.",
            },
            points: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: `2 to 4 concise bullet points in ${langLabel}.`,
            },
          },
          required: ["heading", "points"],
        },
      },
      keyTakeaways: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: `2 to 4 concise key takeaways from this part in ${langLabel}.`,
      },
      keyTerms: {
        type: Type.ARRAY,
        description: `Up to 5 notable terms explained briefly in ${langLabel}.`,
        items: {
          type: Type.OBJECT,
          properties: {
            term: { type: Type.STRING },
            meaning: { type: Type.STRING },
          },
          required: ["term", "meaning"],
        },
      },
    },
    required: ["summary", "importantNotes", "keyTakeaways", "keyTerms"],
  };
}

export function buildOverallSummarySchema(lang: NotesLanguage) {
  const langLabel =
    lang === "english"
      ? "clear, professional English"
      : "natural Roman Hinglish (no Devanagari script)";
  return {
    type: Type.OBJECT,
    properties: {
      videoTitle: {
        type: Type.STRING,
        description: "Short, descriptive 4-to-10-word title summarizing the overall video topic.",
      },
      tldr: {
        type: Type.STRING,
        description: `One crisp sentence summarizing the whole video in ${langLabel}.`,
      },
      summary: {
        type: Type.STRING,
        description: `One short cohesive overall summary (1 to 2 concise paragraphs) in ${langLabel}.`,
      },
    },
    required: ["videoTitle", "tldr", "summary"],
  };
}

function getJsonPromptShapeInstructions(
  schemaKind: NotesSchemaKind,
  lang: NotesLanguage
): string {
  const langRule =
    lang === "english"
      ? "Write every text value in clear, professional English."
      : "Write every text value in conversational Roman Hinglish (Hindi + English mix in English/Roman letters only, NO Devanagari script).";

  if (schemaKind === "short") {
    return [
      "Return ONLY a valid JSON object matching this schema (no markdown fences, no extra text):",
      `{"videoTitle":"string","tldr":"string","summary":"string","importantNotes":[{"heading":"string","timestamp":"01:45 or empty string","points":["string"]}],"keyTakeaways":["string"],"keyTerms":[{"term":"string","meaning":"string"}]}`,
      "Use concise wording: 6-8 importantNotes sections (2-4 short bullets each), 3-5 keyTakeaways, up to 5 keyTerms.",
      langRule,
    ].join("\n");
  }

  if (schemaKind === "chunk") {
    return [
      "Return ONLY a valid JSON object matching this schema (no markdown fences, no extra text):",
      `{"summary":"string","importantNotes":[{"heading":"string","timestamp":"04:15 or empty string","points":["string"]}],"keyTakeaways":["string"],"keyTerms":[{"term":"string","meaning":"string"}]}`,
      "Keep concise wording with 2-4 bullets per section, 2-4 keyTakeaways, and up to 5 keyTerms.",
      langRule,
    ].join("\n");
  }

  return [
    "Return ONLY a valid JSON object matching this schema (no markdown fences, no extra text):",
    `{"videoTitle":"string","tldr":"string","summary":"string"}`,
    langRule,
  ].join("\n");
}

function stripAndParseJson<T>(rawText: string): T {
  let cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(cleaned);
  if (fenceMatch?.[1]) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(sliced) as T;
    }
    throw new Error("INVALID_JSON");
  }
}

function createGeminiSdkClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isGeminiRateLimit(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string };
  if (errObj?.status === 429) return true;
  const msg = typeof errObj?.message === "string" ? errObj.message.toUpperCase() : "";
  return msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429");
}

function isGeminiModelUnavailable(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string };
  if (errObj?.status === 404) return true;
  const msg = typeof errObj?.message === "string" ? errObj.message.toUpperCase() : "";
  return msg.includes("NOT_FOUND");
}

function buildGeminiThinkingAndMediaConfig(
  model: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>,
  options: { hasMedia?: boolean; abortSignal?: AbortSignal }
) {
  const baseConfig: Record<string, unknown> = {
    systemInstruction,
    responseMimeType: "application/json",
    responseSchema,
  };
  if (options.abortSignal) {
    baseConfig.abortSignal = options.abortSignal;
  }
  if (options.hasMedia) {
    baseConfig.mediaResolution = MediaResolution.MEDIA_RESOLUTION_LOW;
  }
  if (model.startsWith("gemini-4")) {
    baseConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  } else if (model.startsWith("gemini-3")) {
    baseConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
  } else if (model.startsWith("gemini-2.5")) {
    baseConfig.thinkingConfig = { thinkingBudget: 0 };
  }
  return baseConfig;
}

async function sleepWithAbort(delayMs: number, abortSignal?: AbortSignal): Promise<void> {
  if (delayMs <= 0) return;
  await new Promise<void>((resolve, reject) => {
    if (abortSignal?.aborted) {
      reject(createAbortError());
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };
    const timer = setTimeout(() => {
      abortSignal?.removeEventListener("abort", onAbort);
      resolve();
    }, delayMs);
    abortSignal?.addEventListener("abort", onAbort, { once: true });
  });
}

export interface OverloadRetryInfo {
  attempt: number;
  maxAttempts: number;
}

export interface OverloadFallbackInfo {
  fallbackModel: string;
  reason: "rate_limit" | "overload";
}

async function generateWithTransientRetry<T>(
  operation: () => Promise<T>,
  options: {
    maxRetries?: number;
    abortSignal?: AbortSignal;
    onRetryStatus?: (info: OverloadRetryInfo) => void;
  } = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (options.abortSignal?.aborted) {
      throw createAbortError();
    }
    try {
      return await operation();
    } catch (error: unknown) {
      if (options.abortSignal?.aborted) {
        throw createAbortError();
      }
      lastError = error;
      if (isRateLimitError(error)) {
        throw error;
      }
      if (!isProviderOverloadError(error) || attempt === maxRetries) {
        throw error;
      }
      options.onRetryStatus?.({
        attempt: attempt + 1,
        maxAttempts: maxRetries,
      });
      const delayMs = computeOverloadDelayMs(attempt);
      await sleepWithAbort(delayMs, options.abortSignal);
    }
  }
  throw lastError;
}

async function callOwnerGemini(params: {
  apiKey: string;
  contents: unknown;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
  hasMedia?: boolean;
  preferredModel?: string;
  maxRetriesPerModel?: number;
  abortSignal?: AbortSignal;
  onFallback?: (info: OverloadFallbackInfo) => void;
  onOverloadRetry?: (info: OverloadRetryInfo) => void;
}) {
  const ai = createGeminiSdkClient(params.apiKey);
  const preferred = params.preferredModel || OWNER_PRIMARY_MODEL;
  const primaryRetries = params.maxRetriesPerModel ?? 3;

  const stages: Array<{ model: string; retries: number }> =
    preferred === OWNER_PRIMARY_MODEL
      ? [
          { model: OWNER_PRIMARY_MODEL, retries: primaryRetries },
          ...OWNER_FALLBACK_MODELS.map((m) => ({ model: m, retries: 0 })),
          { model: OWNER_PRIMARY_MODEL, retries: 0 },
        ]
      : [
          { model: preferred, retries: primaryRetries },
          ...OWNER_FALLBACK_MODELS.filter((m) => m !== preferred).map((m) => ({
            model: m,
            retries: 0,
          })),
          { model: OWNER_PRIMARY_MODEL, retries: 0 },
        ];

  let lastError: unknown;
  for (let i = 0; i < stages.length; i++) {
    if (params.abortSignal?.aborted) {
      throw createAbortError();
    }
    const { model, retries } = stages[i];
    const hasNextStage = i < stages.length - 1;
    try {
      const response = await generateWithTransientRetry(
        async () => {
          if (params.abortSignal?.aborted) {
            throw createAbortError();
          }
          return await ai.models.generateContent({
            model,
            contents: params.contents as Parameters<
              GoogleGenAI["models"]["generateContent"]
            >[0]["contents"],
            config: buildGeminiThinkingAndMediaConfig(
              model,
              params.systemInstruction,
              params.responseSchema,
              { hasMedia: params.hasMedia, abortSignal: params.abortSignal }
            ),
          });
        },
        {
          maxRetries: retries,
          abortSignal: params.abortSignal,
          onRetryStatus: retries > 0 ? params.onOverloadRetry : undefined,
        }
      );
      return { text: (response.text ?? "").trim(), usedModel: model };
    } catch (error: unknown) {
      if (params.abortSignal?.aborted) {
        throw createAbortError();
      }
      lastError = error;
      const rateLimited = isGeminiRateLimit(error);
      const overloaded = isProviderOverloadError(error);
      const canFallback =
        hasNextStage &&
        (rateLimited ||
          overloaded ||
          (model !== OWNER_PRIMARY_MODEL && isGeminiModelUnavailable(error)));
      if (!canFallback) {
        throw error;
      }
      const nextModel = stages[i + 1].model;
      const reason: "rate_limit" | "overload" = rateLimited ? "rate_limit" : "overload";
      console.info(
        `[OwnerModelFallback] Model ${model} hit ${reason}; switching to ${nextModel}.`
      );
      params.onFallback?.({ fallbackModel: nextModel, reason });
    }
  }
  throw lastError;
}

async function callHttpJsonProvider(params: {
  provider: Exclude<AiProviderId, "gemini">;
  apiKey: string;
  model: string;
  systemInstruction: string;
  userPrompt: string;
  abortSignal?: AbortSignal;
}): Promise<string> {
  const linked = createLinkedSignal(110_000, params.abortSignal);
  try {
    let response: globalThis.Response;
    const selectedModel = params.model;

    if (params.provider === "anthropic") {
      response = await fetch(PROVIDER_ENDPOINTS.anthropic, {
        method: "POST",
        signal: linked.signal,
        headers: {
          "Content-Type": "application/json",
          "x-api-key": params.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: selectedModel,
          max_tokens: 4096,
          system: params.systemInstruction,
          messages: [{ role: "user", content: params.userPrompt }],
        }),
      });
    } else {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey}`,
      };
      if (params.provider === "openrouter") {
        headers["X-Title"] = "HinglishTube";
      }
      const makeOpenAiLikeRequest = (useJsonResponseFormat: boolean) => {
        const bodyPayload: Record<string, unknown> = {
          model: selectedModel,
          messages: [
            { role: "system", content: params.systemInstruction },
            { role: "user", content: params.userPrompt },
          ],
          ...(useJsonResponseFormat ? { response_format: { type: "json_object" } } : {}),
        };
        return fetch(PROVIDER_ENDPOINTS[params.provider], {
          method: "POST",
          signal: linked.signal,
          headers,
          body: JSON.stringify(bodyPayload),
        });
      };

      response = await makeOpenAiLikeRequest(true);
      if (response.status === 400) {
        const clonedText = await response
          .clone()
          .text()
          .catch(() => "");
        const lowerErr = clonedText.toLowerCase();
        if (lowerErr.includes("response_format") || lowerErr.includes("json_object")) {
          response = await makeOpenAiLikeRequest(false);
        }
      }
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      const kind = classifyProviderFailure(response.status, errText);
      const safeDetail = redactSecrets(errText.slice(0, 300), params.apiKey);
      const meta = { provider: params.provider, model: selectedModel };
      if (kind === "INVALID_API_KEY") {
        throw new TaggedProviderError(
          `Provider auth rejected (provider=${params.provider}, model=${selectedModel}, HTTP ${response.status})`,
          401,
          "INVALID_API_KEY",
          undefined,
          meta
        );
      }
      if (kind === "QUOTA_EXCEEDED") {
        const retryAfterSeconds =
          parseHeaderResetSeconds(response.headers) ?? parseBodyResetSeconds(errText);
        throw new TaggedProviderError(
          `Provider quota/rate limit reached (provider=${params.provider}, model=${selectedModel}, HTTP ${response.status})`,
          429,
          "QUOTA_EXCEEDED",
          retryAfterSeconds,
          meta
        );
      }
      throw new TaggedProviderError(
        `Provider request failed (provider=${params.provider}, model=${selectedModel}, HTTP ${response.status}): ${safeDetail}`,
        response.status,
        kind === "TRANSIENT" ? "TRANSIENT" : "PROVIDER_ERROR",
        undefined,
        meta
      );
    }

    const data = (await response.json()) as Record<string, unknown>;
    if (params.provider === "anthropic") {
      const content = Array.isArray(data.content)
        ? (data.content as Array<{ type?: string; text?: string }>)
        : [];
      return content
        .filter((part) => part.type === "text" && typeof part.text === "string")
        .map((part) => part.text ?? "")
        .join("")
        .trim();
    }

    const choices = Array.isArray(data.choices)
      ? (data.choices as Array<{ message?: { content?: string } }>)
      : [];
    return (choices[0]?.message?.content ?? "").trim();
  } catch (err: unknown) {
    if (params.abortSignal?.aborted) {
      throw createAbortError();
    }
    throw err;
  } finally {
    linked.cleanup();
  }
}

export interface RateLimitWaitInfo {
  waitSeconds: number;
  resetAt: string;
}

export interface GenerateNotesRequest {
  auth: AuthContext;
  prompt: string;
  systemInstruction: string;
  schemaKind: NotesSchemaKind;
  notesLanguage: NotesLanguage;
  mediaUrl?: string;
  preferredOwnerModel?: string;
  maxRetries?: number;
  onOwnerFallback?: (info: OverloadFallbackInfo) => void;
  onOverloadRetry?: (info: OverloadRetryInfo) => void;
  onRateLimitWait?: (info: RateLimitWaitInfo) => void;
  abortSignal?: AbortSignal;
}

export async function generateStructuredNotes<T>(
  req: GenerateNotesRequest
): Promise<{ data: T; usedModel: string }> {
  const { auth, schemaKind, notesLanguage, mediaUrl } = req;

  if (mediaUrl && auth.provider !== "gemini") {
    throw buildShortModeUnsupportedError();
  }

  const schema =
    schemaKind === "short"
      ? buildNotesSchema(notesLanguage)
      : schemaKind === "chunk"
        ? buildTranscriptChunkSchema(notesLanguage)
        : buildOverallSummarySchema(notesLanguage);

  const runUserProviderForModel = async (
    model: string,
    effectivePrompt: string,
    maxRetries: number,
    reportRetries: boolean
  ): Promise<{ rawText: string; usedModel: string }> => {
    if (auth.provider === "gemini") {
      const ai = createGeminiSdkClient(auth.apiKey);
      const contents = mediaUrl
        ? [{ fileData: { fileUri: mediaUrl } }, { text: effectivePrompt }]
        : effectivePrompt;

      const response = await generateWithTransientRetry(
        async () => {
          return await ai.models.generateContent({
            model,
            contents: contents as Parameters<
              GoogleGenAI["models"]["generateContent"]
            >[0]["contents"],
            config: buildGeminiThinkingAndMediaConfig(
              model,
              req.systemInstruction,
              schema,
              { hasMedia: Boolean(mediaUrl), abortSignal: req.abortSignal }
            ),
          });
        },
        {
          maxRetries,
          abortSignal: req.abortSignal,
          onRetryStatus: reportRetries ? req.onOverloadRetry : undefined,
        }
      );
      return { rawText: (response.text ?? "").trim(), usedModel: model };
    }

    const provider = auth.provider;
    const shapeGuide = getJsonPromptShapeInstructions(schemaKind, notesLanguage);
    const fullSystem = `${req.systemInstruction}\n\n${shapeGuide}`;
    const rawText = await generateWithTransientRetry(
      () =>
        callHttpJsonProvider({
          provider,
          apiKey: auth.apiKey,
          model,
          systemInstruction: fullSystem,
          userPrompt: effectivePrompt,
          abortSignal: req.abortSignal,
        }),
      {
        maxRetries,
        abortSignal: req.abortSignal,
        onRetryStatus: reportRetries ? req.onOverloadRetry : undefined,
      }
    );
    return { rawText, usedModel: model };
  };

  const runProviderOnce = async (
    extraJsonReminder: boolean
  ): Promise<{ rawText: string; usedModel: string }> => {
    if (req.abortSignal?.aborted) {
      throw createAbortError();
    }

    const effectivePrompt = extraJsonReminder
      ? `${req.prompt}\n\nIMPORTANT: Return ONLY a strictly valid JSON object with no markdown or extra prose.`
      : req.prompt;

    if (auth.isOwner) {
      const contents = mediaUrl
        ? [{ fileData: { fileUri: mediaUrl } }, { text: effectivePrompt }]
        : effectivePrompt;
      const res = await callOwnerGemini({
        apiKey: auth.apiKey,
        contents,
        systemInstruction: req.systemInstruction,
        responseSchema: schema,
        hasMedia: Boolean(mediaUrl),
        preferredModel: req.preferredOwnerModel,
        maxRetriesPerModel: req.maxRetries ?? 3,
        abortSignal: req.abortSignal,
        onFallback: req.onOwnerFallback,
        onOverloadRetry: req.onOverloadRetry,
      });
      return { rawText: res.text, usedModel: res.usedModel };
    }

    const isModelUnavailableError = (err: unknown): boolean => {
      if (!err || isAbortError(err) || isRateLimitError(err)) return false;
      const status = extractHttpStatus(err);
      if (status === 404) return true;
      const msg =
        err && typeof err === "object" && "message" in err && typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message.toLowerCase()
          : "";
      return (
        msg.includes("model_not_found") ||
        msg.includes("model_decommissioned") ||
        msg.includes("model not found") ||
        msg.includes("does not exist or you do not have access") ||
        msg.includes("is not found for api version") ||
        msg.includes("is not supported for generatecontent") ||
        msg.includes("no endpoints found")
      );
    };

    const primaryModel = await resolveUserProviderModel(auth.provider, auth.apiKey, {
      abortSignal: req.abortSignal,
    });

    if (!primaryModel) {
      throw new TaggedProviderError(
        `No suitable chat/text model found in live model list (provider=${auth.provider}, model=none, HTTP 404)`,
        404,
        "MODEL_NOT_FOUND",
        undefined,
        { provider: auth.provider, model: "none" }
      );
    }

    try {
      return await runUserProviderForModel(
        primaryModel,
        effectivePrompt,
        req.maxRetries ?? 3,
        true
      );
    } catch (primaryErr: unknown) {
      if (req.abortSignal?.aborted) {
        throw createAbortError();
      }

      const primaryUnavailable = isModelUnavailableError(primaryErr);
      const primaryOverloaded = isProviderOverloadError(primaryErr);
      if (!primaryUnavailable && !primaryOverloaded) {
        if (primaryErr && typeof primaryErr === "object") {
          const obj = primaryErr as { provider?: AiProviderId; model?: string };
          if (!obj.provider) obj.provider = auth.provider;
          if (!obj.model) obj.model = primaryModel;
        }
        throw primaryErr;
      }

      const primaryStatus = extractHttpStatus(primaryErr) ?? (primaryUnavailable ? 404 : 503);
      console.info(
        `[UserModelRetry] provider=${auth.provider} model=${primaryModel} status=${primaryStatus} reason=${primaryUnavailable ? "model_not_found" : "overload"} — refreshing model list and retrying once.`
      );

      const fallbackModel = await resolveUserProviderModel(auth.provider, auth.apiKey, {
        forceRefresh: true,
        exclude: new Set([primaryModel]),
        abortSignal: req.abortSignal,
      });

      if (!fallbackModel) {
        if (primaryUnavailable) {
          userProviderModelCache.delete(getVerifiedKeyCacheHash(auth.provider, auth.apiKey));
        }
        if (primaryErr && typeof primaryErr === "object") {
          const obj = primaryErr as { provider?: AiProviderId; model?: string };
          if (!obj.provider) obj.provider = auth.provider;
          if (!obj.model) obj.model = primaryModel;
        }
        throw primaryErr;
      }

      try {
        return await runUserProviderForModel(
          fallbackModel,
          effectivePrompt,
          primaryUnavailable ? (req.maxRetries ?? 3) : 0,
          primaryUnavailable
        );
      } catch (retryErr: unknown) {
        if (isModelUnavailableError(retryErr)) {
          userProviderModelCache.delete(getVerifiedKeyCacheHash(auth.provider, auth.apiKey));
        }
        if (retryErr && typeof retryErr === "object") {
          const obj = retryErr as { provider?: AiProviderId; model?: string };
          if (!obj.provider) obj.provider = auth.provider;
          if (!obj.model) obj.model = fallbackModel;
        }
        throw retryErr;
      }
    }
  };

  let waitedForShortRateLimit = false;
  const runWithRateLimitPolicy = async (
    extraJsonReminder: boolean
  ): Promise<{ rawText: string; usedModel: string }> => {
    while (true) {
      try {
        return await runProviderOnce(extraJsonReminder);
      } catch (err: unknown) {
        if (req.abortSignal?.aborted) {
          throw createAbortError();
        }
        if (!isRateLimitError(err)) {
          throw err;
        }
        const retryAfterSeconds = extractRetryAfterSeconds(err);
        if (
          !waitedForShortRateLimit &&
          retryAfterSeconds !== undefined &&
          retryAfterSeconds > 0 &&
          retryAfterSeconds < 60
        ) {
          waitedForShortRateLimit = true;
          const resetAt = new Date(Date.now() + retryAfterSeconds * 1000).toISOString();
          req.onRateLimitWait?.({ waitSeconds: retryAfterSeconds, resetAt });
          await sleepWithAbort(retryAfterSeconds * 1000, req.abortSignal);
          continue;
        }
        throw new TaggedProviderError(
          "Provider quota/rate limit reached.",
          429,
          "QUOTA_EXCEEDED",
          retryAfterSeconds
        );
      }
    }
  };

  let firstAttempt: { rawText: string; usedModel: string };
  try {
    firstAttempt = await runWithRateLimitPolicy(false);
    if (!firstAttempt.rawText) {
      throw new Error("EMPTY_RESPONSE");
    }
    const parsed = stripAndParseJson<T>(firstAttempt.rawText);
    return { data: parsed, usedModel: firstAttempt.usedModel };
  } catch (err: unknown) {
    if (req.abortSignal?.aborted) {
      throw createAbortError();
    }
    const isJsonOrEmpty =
      err instanceof Error &&
      (err.message === "INVALID_JSON" || err.message === "EMPTY_RESPONSE");
    if (!isJsonOrEmpty) {
      throw err;
    }
  }

  // Retry once if the provider returned malformed/empty JSON
  const retryAttempt = await runWithRateLimitPolicy(true);
  if (!retryAttempt.rawText) {
    throw new TaggedProviderError(
      "AI provider returned an empty response.",
      502,
      "EMPTY_AI_RESPONSE"
    );
  }
  try {
    const parsedRetry = stripAndParseJson<T>(retryAttempt.rawText);
    return { data: parsedRetry, usedModel: retryAttempt.usedModel };
  } catch {
    throw new TaggedProviderError(
      "AI provider returned malformed JSON after retry.",
      502,
      "INVALID_AI_JSON_RESPONSE"
    );
  }
}

export function mapProviderError(
  error: unknown,
  extraSecret?: string,
  provider?: AiProviderId,
  isOwner?: boolean
): {
  status: number;
  message: string;
  debugDetail: string;
  model?: string;
  errorCode?:
    | "AUTH_REQUIRED"
    | "INVALID_API_KEY"
    | "QUOTA_EXCEEDED"
    | "SERVICE_OVERLOADED"
    | "OWNER_KEY_INVALID";
  retryAfterSeconds?: number;
} {
  const errMeta =
    error && typeof error === "object"
      ? (error as { model?: unknown; provider?: unknown })
      : {};
  const errorModel =
    typeof errMeta.model === "string" && errMeta.model.trim()
      ? errMeta.model.trim()
      : undefined;
  const resolvedProvider =
    provider ??
    (typeof errMeta.provider === "string" && ALLOWED_PROVIDERS.has(errMeta.provider as AiProviderId)
      ? (errMeta.provider as AiProviderId)
      : undefined);

  let debugDetail = formatDiagnosticError(error, extraSecret);
  if (resolvedProvider && !debugDetail.includes(`provider=${resolvedProvider}`)) {
    const modelPart = errorModel ? `, model=${errorModel}` : "";
    debugDetail = `${debugDetail} [provider=${resolvedProvider}${modelPart}]`;
  }

  const ownerInvalidKeyMsg =
    "Your API key is deleted or expired. Go to Profile and create or paste a new Gemini key.";
  const invalidKeyMsg = resolvedProvider
    ? `This API key is invalid for ${PROVIDER_LABELS[resolvedProvider]}. Please paste a valid ${PROVIDER_LABELS[resolvedProvider]} key.`
    : "Your API key is invalid or unauthorized. Please check your key and selected provider in API key settings.";

  if (error instanceof TaggedProviderError) {
    if (error.codeTag === "SHORT_MODE_UNSUPPORTED_PROVIDER") {
      return {
        status: 400,
        message: error.message,
        debugDetail,
        model: errorModel,
      };
    }
    if (error.codeTag === "INVALID_API_KEY") {
      if (isOwner) {
        return {
          status: 401,
          errorCode: "OWNER_KEY_INVALID",
          message: ownerInvalidKeyMsg,
          debugDetail,
          model: errorModel,
        };
      }
      return {
        status: 401,
        errorCode: "INVALID_API_KEY",
        message: invalidKeyMsg,
        debugDetail,
        model: errorModel,
      };
    }
    if (error.codeTag === "QUOTA_EXCEEDED") {
      return {
        status: 429,
        errorCode: "QUOTA_EXCEEDED",
        message:
          "Limit reached. Please try again after your API key limit resets.",
        debugDetail,
        model: errorModel,
        retryAfterSeconds: error.retryAfterSeconds,
      };
    }
    if (error.codeTag === "EMPTY_AI_RESPONSE" || error.codeTag === "INVALID_AI_JSON_RESPONSE") {
      return {
        status: 502,
        message: "The AI provider returned an unexpected response. Please try again.",
        debugDetail,
        model: errorModel,
      };
    }
  }

  const status = extractHttpStatus(error) ?? 500;
  const errObj = error as { message?: string };
  const rawMessage = typeof errObj?.message === "string" ? errObj.message : "";
  const kind = classifyProviderFailure(status, rawMessage);

  if (kind === "INVALID_API_KEY") {
    if (isOwner) {
      return {
        status: 401,
        errorCode: "OWNER_KEY_INVALID",
        message: ownerInvalidKeyMsg,
        debugDetail,
      };
    }
    return {
      status: 401,
      errorCode: "INVALID_API_KEY",
      message: invalidKeyMsg,
      debugDetail,
    };
  }

  if (kind === "QUOTA_EXCEEDED") {
    return {
      status: 429,
      errorCode: "QUOTA_EXCEEDED",
      message:
        "Limit reached. Please try again after your API key limit resets.",
      debugDetail,
      retryAfterSeconds: extractRetryAfterSeconds(error),
    };
  }

  const upper = rawMessage.toUpperCase();
  if (
    status === 400 &&
    (upper.includes("VIDEO") ||
      upper.includes("YOUTUBE") ||
      upper.includes("UNAVAILABLE") ||
      upper.includes("PRIVATE") ||
      upper.includes("FILE"))
  ) {
    return {
      status: 400,
      message:
        "Could not process this YouTube video directly. Make sure the video is public, or switch to Long video mode and paste its transcript.",
      debugDetail,
    };
  }

  if (
    status === 404 ||
    upper.includes("MODEL_NOT_FOUND") ||
    upper.includes("NOT_FOUND")
  ) {
    if (
      upper.includes("MODEL") ||
      upper.includes("MODEL_NOT_FOUND") ||
      upper.includes("DOES NOT EXIST OR YOU DO NOT HAVE ACCESS")
    ) {
      return {
        status: 404,
        model: errorModel,
        message: resolvedProvider
          ? `No supported ${PROVIDER_LABELS[resolvedProvider]} model is available for this API key. Please check model permissions in your ${PROVIDER_LABELS[resolvedProvider]} account and try again.`
          : "No supported AI model was accessible for this API key. Please check your provider account model permissions and try again.",
        debugDetail,
      };
    }
    return {
      status: 404,
      model: errorModel,
      message:
        "The requested video or AI model endpoint could not be found. Please check that the YouTube video is public and try again.",
      debugDetail,
    };
  }

  if (isProviderOverloadError(error)) {
    return {
      status: 503,
      model: errorModel,
      errorCode: "SERVICE_OVERLOADED",
      message:
        "The AI service is currently busy. This is temporary and not caused by your link or API key. Please try again in a few minutes.",
      debugDetail,
    };
  }

  if (isAbortError(error) || upper.includes("TIMEOUT") || upper.includes("TIMED OUT")) {
    return {
      status: 504,
      model: errorModel,
      errorCode: "SERVICE_OVERLOADED",
      message:
        "The AI service is currently busy. This is temporary and not caused by your link or API key. Please try again in a few minutes.",
      debugDetail,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    model: errorModel,
    message: "Failed to generate notes. Please check your input and try again.",
    debugDetail,
  };
}
