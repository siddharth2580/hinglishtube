import type { AiProviderId } from "../types";

export interface ProviderOption {
  id: AiProviderId;
  label: string;
  keyHelpUrl: string;
  placeholder: string;
  supportsShortVideoUrl: boolean;
}

export const AI_PROVIDER_OPTIONS: ProviderOption[] = [
  {
    id: "gemini",
    label: "Google Gemini",
    keyHelpUrl: "https://aistudio.google.com/apikey",
    placeholder: "AIza...",
    supportsShortVideoUrl: true,
  },
  {
    id: "openai",
    label: "OpenAI",
    keyHelpUrl: "https://platform.openai.com/api-keys",
    placeholder: "sk-...",
    supportsShortVideoUrl: false,
  },
  {
    id: "anthropic",
    label: "Anthropic",
    keyHelpUrl: "https://console.anthropic.com/settings/keys",
    placeholder: "sk-ant-...",
    supportsShortVideoUrl: false,
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    keyHelpUrl: "https://openrouter.ai/keys",
    placeholder: "sk-or-...",
    supportsShortVideoUrl: false,
  },
  {
    id: "groq",
    label: "Groq",
    keyHelpUrl: "https://console.groq.com/keys",
    placeholder: "gsk_...",
    supportsShortVideoUrl: false,
  },
];

export const PROVIDER_LABEL_MAP: Record<AiProviderId, string> = {
  gemini: "Google Gemini",
  openai: "OpenAI",
  anthropic: "Anthropic",
  openrouter: "OpenRouter",
  groq: "Groq",
};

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

export function validateKeyMatchesProvider(
  selectedProvider: AiProviderId,
  apiKey: string
): { valid: true } | { valid: false; detectedProvider: AiProviderId } {
  const detected = detectProviderFromKeyFormat(apiKey);
  if (detected !== null && detected !== selectedProvider) {
    return { valid: false, detectedProvider: detected };
  }
  return { valid: true };
}

const USER_API_KEY_STORAGE = "hinglishtube_user_api_key_v1";
const USER_PROVIDER_STORAGE = "hinglishtube_user_ai_provider_v1";
const LEGACY_OWNER_CODE_STORAGE = "hinglishtube_owner_access_code_v1";

export interface StoredCredentials {
  provider: AiProviderId;
  apiKey: string;
  remember: boolean;
}

function isSupportedProvider(value: string | null): value is AiProviderId {
  return (
    value === "gemini" ||
    value === "openai" ||
    value === "anthropic" ||
    value === "openrouter" ||
    value === "groq"
  );
}

export function loadStoredCredentials(): StoredCredentials {
  try {
    localStorage.removeItem(LEGACY_OWNER_CODE_STORAGE);
  } catch {
    // Ignore storage cleanup errors
  }

  try {
    const sessionKey = (sessionStorage.getItem(USER_API_KEY_STORAGE) ?? "").trim();
    const sessionProvider = sessionStorage.getItem(USER_PROVIDER_STORAGE);
    if (sessionKey) {
      return {
        provider: isSupportedProvider(sessionProvider) ? sessionProvider : "gemini",
        apiKey: sessionKey,
        remember: false,
      };
    }
  } catch {
    // Ignore storage read errors
  }

  try {
    const localKey = (localStorage.getItem(USER_API_KEY_STORAGE) ?? "").trim();
    const localProvider = localStorage.getItem(USER_PROVIDER_STORAGE);
    if (localKey) {
      return {
        provider: isSupportedProvider(localProvider) ? localProvider : "gemini",
        apiKey: localKey,
        remember: true,
      };
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    provider: "gemini",
    apiKey: "",
    remember: false,
  };
}

export function saveUserApiKey(
  provider: AiProviderId,
  apiKey: string,
  remember: boolean
): StoredCredentials {
  const cleanKey = apiKey.trim();
  try {
    localStorage.removeItem(LEGACY_OWNER_CODE_STORAGE);
    sessionStorage.removeItem(USER_API_KEY_STORAGE);
    sessionStorage.removeItem(USER_PROVIDER_STORAGE);
    localStorage.removeItem(USER_API_KEY_STORAGE);
    localStorage.removeItem(USER_PROVIDER_STORAGE);

    const target = remember ? localStorage : sessionStorage;
    target.setItem(USER_API_KEY_STORAGE, cleanKey);
    target.setItem(USER_PROVIDER_STORAGE, provider);
  } catch {
    // Ignore storage quota errors
  }

  return {
    provider,
    apiKey: cleanKey,
    remember,
  };
}

export function removeUserApiKey(): StoredCredentials {
  try {
    sessionStorage.removeItem(USER_API_KEY_STORAGE);
    sessionStorage.removeItem(USER_PROVIDER_STORAGE);
    localStorage.removeItem(USER_API_KEY_STORAGE);
    localStorage.removeItem(USER_PROVIDER_STORAGE);
  } catch {
    // Ignore storage errors
  }
  return loadStoredCredentials();
}

export function hasUserApiKey(creds: StoredCredentials): boolean {
  return creds.apiKey.trim().length > 0;
}

export function buildAuthHeaders(creds: StoredCredentials): Record<string, string> {
  if (creds.apiKey) {
    return {
      "x-api-key": creds.apiKey,
      "x-ai-provider": creds.provider,
    };
  }
  return {};
}
