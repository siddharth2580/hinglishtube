import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Request } from "express";
import { maskEmail } from "./mailer.ts";

export const OWNER_SESSION_COOKIE = "hinglishtube_owner_session";
export const OWNER_RESET_TICKET_COOKIE = "hinglishtube_owner_reset";
export const OWNER_SETUP_RESET_TICKET_COOKIE = "hinglishtube_owner_setup_reset";
export const OWNER_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const OTP_MAX_ATTEMPTS = 5;
export const RESET_TICKET_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const MIN_OWNER_PASSWORD_LENGTH = 10;
export const MIN_OWNER_SETUP_CODE_LENGTH = 6;

export interface OwnerAccountRecord {
  id: string;
  name: string;
  username: string;
  usernameLower: string;
  email: string;
  phone: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicOwnerProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface OwnerSessionRecord {
  tokenHash: string;
  ownerAccessEnabled: boolean;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string;
}

interface EncryptedKeyPayload {
  iv: string;
  tag: string;
  ciphertext: string;
  updatedAt: string;
}

interface HashedOtpRecord {
  salt: string;
  codeHash: string;
  expiresAt: string;
  lastSentAt: string;
  attempts: number;
  used: boolean;
}

interface EmailChangeOtpRecord extends HashedOtpRecord {
  newEmail: string;
}

interface PasswordResetTicketRecord {
  tokenHash: string;
  expiresAt: string;
  used: boolean;
}

interface OwnerStoreFile {
  version: 1;
  owner: OwnerAccountRecord | null;
  sessions: OwnerSessionRecord[];
  encryptedGeminiKey?: EncryptedKeyPayload | null;
  setupCodeHashOverride?: string | null;
  passwordResetOtp?: HashedOtpRecord | null;
  passwordResetTicket?: PasswordResetTicketRecord | null;
  emailChangeOtp?: EmailChangeOtpRecord | null;
  setupCodeResetOtp?: HashedOtpRecord | null;
  setupCodeResetTicket?: PasswordResetTicketRecord | null;
}

export interface ValidatedOwnerSession {
  owner: PublicOwnerProfile;
  ownerAccessEnabled: boolean;
  expiresAt: string;
}

export class OwnerEncryptionNotConfiguredError extends Error {
  code = "ENCRYPTION_NOT_CONFIGURED";
  constructor(
    message = "Encryption secret (OWNER_DATA_SECRET) is not configured on the server."
  ) {
    super(message);
    this.name = "OwnerEncryptionNotConfiguredError";
  }
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const OWNER_FILE_PATH = path.resolve(DATA_DIR, "owner.json");

function ensureSafeOwnerPath(): string {
  if (!OWNER_FILE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Invalid owner store path.");
  }
  return OWNER_FILE_PATH;
}

function emptyStore(): OwnerStoreFile {
  return {
    version: 1,
    owner: null,
    sessions: [],
    encryptedGeminiKey: null,
    setupCodeHashOverride: null,
    passwordResetOtp: null,
    passwordResetTicket: null,
    emailChangeOtp: null,
    setupCodeResetOtp: null,
    setupCodeResetTicket: null,
  };
}

function pruneExpiredSessions(sessions: OwnerSessionRecord[], nowMs: number): OwnerSessionRecord[] {
  return sessions
    .filter((s) => {
      if (!s || typeof s.tokenHash !== "string" || typeof s.expiresAt !== "string") {
        return false;
      }
      const exp = Date.parse(s.expiresAt);
      return Number.isFinite(exp) && exp > nowMs;
    })
    .slice(-20);
}

function readStoreSync(): OwnerStoreFile {
  const filePath = ensureSafeOwnerPath();
  if (!fs.existsSync(filePath)) {
    return emptyStore();
  }
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<OwnerStoreFile>;
    const nowMs = Date.now();
    return {
      version: 1,
      owner: parsed.owner && typeof parsed.owner.id === "string" ? parsed.owner : null,
      sessions: Array.isArray(parsed.sessions)
        ? pruneExpiredSessions(parsed.sessions, nowMs)
        : [],
      encryptedGeminiKey: parsed.encryptedGeminiKey ?? null,
      setupCodeHashOverride:
        typeof parsed.setupCodeHashOverride === "string" && parsed.setupCodeHashOverride
          ? parsed.setupCodeHashOverride
          : null,
      passwordResetOtp: parsed.passwordResetOtp ?? null,
      passwordResetTicket: parsed.passwordResetTicket ?? null,
      emailChangeOtp: parsed.emailChangeOtp ?? null,
      setupCodeResetOtp: parsed.setupCodeResetOtp ?? null,
      setupCodeResetTicket: parsed.setupCodeResetTicket ?? null,
    };
  } catch {
    return emptyStore();
  }
}

function writeStoreSync(store: OwnerStoreFile): void {
  const filePath = ensureSafeOwnerPath();
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  const cleaned: OwnerStoreFile = {
    version: 1,
    owner: store.owner,
    sessions: pruneExpiredSessions(store.sessions, Date.now()),
    encryptedGeminiKey: store.encryptedGeminiKey ?? null,
    setupCodeHashOverride: store.setupCodeHashOverride ?? null,
    passwordResetOtp: store.passwordResetOtp ?? null,
    passwordResetTicket: store.passwordResetTicket ?? null,
    emailChangeOtp: store.emailChangeOtp ?? null,
    setupCodeResetOtp: store.setupCodeResetOtp ?? null,
    setupCodeResetTicket: store.setupCodeResetTicket ?? null,
  };
  const tmpPath = path.resolve(
    DATA_DIR,
    `owner.${crypto.randomBytes(6).toString("hex")}.tmp`
  );
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Invalid temporary owner store path.");
  }
  fs.writeFileSync(tmpPath, JSON.stringify(cleaned, null, 2), {
    encoding: "utf8",
    mode: 0o600,
  });
  fs.renameSync(tmpPath, filePath);
}

let writeQueue: Promise<unknown> = Promise.resolve();

function withStoreLock<T>(task: () => Promise<T> | T): Promise<T> {
  const run = writeQueue.then(() => task());
  writeQueue = run.catch(() => undefined);
  return run;
}

export function toPublicOwnerProfile(owner: OwnerAccountRecord): PublicOwnerProfile {
  return {
    id: owner.id,
    name: owner.name,
    username: owner.username,
    email: owner.email,
    phone: owner.phone,
    createdAt: owner.createdAt,
  };
}

export function constantTimeEquals(a: string, b: string): boolean {
  if (!a || !b) return false;
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function getOwnerDataEncryptionKey(): Buffer | null {
  const rawSecret = (process.env.OWNER_DATA_SECRET ?? "").trim();
  if (!rawSecret) {
    return null;
  }
  return crypto.createHash("sha256").update(rawSecret, "utf8").digest();
}

export function isOwnerDataSecretConfigured(): boolean {
  return getOwnerDataEncryptionKey() !== null;
}

function encryptSecretValue(plainText: string): EncryptedKeyPayload {
  const key = getOwnerDataEncryptionKey();
  if (!key) {
    throw new OwnerEncryptionNotConfiguredError();
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
    updatedAt: new Date().toISOString(),
  };
}

function decryptSecretValue(payload: EncryptedKeyPayload | null | undefined): string | null {
  if (!payload || !payload.iv || !payload.tag || !payload.ciphertext) {
    return null;
  }
  const key = getOwnerDataEncryptionKey();
  if (!key) {
    return null;
  }
  try {
    const iv = Buffer.from(payload.iv, "base64");
    const tag = Buffer.from(payload.tag, "base64");
    const ciphertext = Buffer.from(payload.ciphertext, "base64");
    if (iv.length !== 12 || tag.length !== 16) {
      return null;
    }
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    const trimmed = decrypted.toString("utf8").trim();
    return trimmed || null;
  } catch {
    return null;
  }
}

export function getOwnerEncryptedGeminiKey(): string | null {
  const store = readStoreSync();
  return decryptSecretValue(store.encryptedGeminiKey);
}

export async function setOwnerEncryptedGeminiKey(apiKey: string): Promise<void> {
  const cleaned = apiKey.trim();
  if (!cleaned) {
    throw new Error("Owner API key cannot be empty.");
  }
  const payload = encryptSecretValue(cleaned);
  await withStoreLock(() => {
    const store = readStoreSync();
    if (!store.owner) {
      throw new Error("OWNER_NOT_FOUND");
    }
    store.encryptedGeminiKey = payload;
    writeStoreSync(store);
  });
}

export function isOwnerPortalEnabled(): boolean {
  return (process.env.OWNER_PORTAL_SLUG ?? "").trim().length > 0;
}

export function verifyOwnerPortalSlug(candidateSlug: string | undefined): boolean {
  const configured = (process.env.OWNER_PORTAL_SLUG ?? "").trim();
  const candidate = (candidateSlug ?? "").trim();
  if (!configured || !candidate) return false;
  return constantTimeEquals(configured, candidate);
}

export function hasSetupCodeOverride(): boolean {
  const store = readStoreSync();
  return Boolean(store.setupCodeHashOverride);
}

export function isSetupCodeConfigured(): boolean {
  const store = readStoreSync();
  return Boolean(store.setupCodeHashOverride || (process.env.OWNER_ACCESS_CODE ?? "").trim());
}

export async function verifyOwnerSetupCode(
  candidateCode: string | undefined
): Promise<boolean> {
  const candidate = (candidateCode ?? "").trim();
  const store = readStoreSync();
  if (store.setupCodeHashOverride) {
    if (!candidate) {
      await verifyOwnerPassword("dummy", null);
      return false;
    }
    return verifyOwnerPassword(candidate, store.setupCodeHashOverride);
  }
  const configured = (process.env.OWNER_ACCESS_CODE ?? "").trim();
  if (!configured || !candidate) return false;
  return constantTimeEquals(configured, candidate);
}

const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS: crypto.ScryptOptions = {
  N: 16384,
  r: 8,
  p: 1,
};

function scryptAsync(
  password: string,
  saltHex: string,
  keylen: number,
  options: crypto.ScryptOptions
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, saltHex, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

export async function hashOwnerPassword(password: string): Promise<string> {
  const saltHex = crypto.randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, saltHex, SCRYPT_KEYLEN, SCRYPT_OPTIONS);
  return `scrypt$${saltHex}$${derived.toString("hex")}`;
}

export async function verifyOwnerPassword(
  password: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (!storedHash || typeof storedHash !== "string") {
    // Run dummy scrypt so timing remains consistent when no account exists
    await scryptAsync(
      password || "dummy",
      "00112233445566778899aabbccddeeff",
      SCRYPT_KEYLEN,
      SCRYPT_OPTIONS
    );
    return false;
  }

  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const [, saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex) {
    return false;
  }

  const expectedBuf = Buffer.from(expectedHex, "hex");
  const derived = await scryptAsync(password, saltHex, expectedBuf.length, SCRYPT_OPTIONS);
  if (derived.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100_000, 1_000_000));
}

function hashOtpCode(code: string, salt: string): string {
  return crypto.createHmac("sha256", salt).update(code, "utf8").digest("hex");
}

function verifyOtpHash(code: string, record: HashedOtpRecord): boolean {
  const expectedBuf = Buffer.from(record.codeHash, "hex");
  const actualBuf = Buffer.from(hashOtpCode(code, record.salt), "hex");
  if (expectedBuf.length === 0 || expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function parseRequestCookies(req: Request): Record<string, string> {
  const rawHeader = req.header("cookie");
  if (!rawHeader) return {};
  const result: Record<string, string> = {};
  for (const part of rawHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

export function getOwnerSessionTokenFromRequest(req: Request): string {
  const cookies = parseRequestCookies(req);
  const raw = cookies[OWNER_SESSION_COOKIE];
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!/^[a-f0-9]{64}$/i.test(trimmed)) return "";
  return trimmed;
}

export function getOwnerResetTicketFromRequest(req: Request): string {
  const cookies = parseRequestCookies(req);
  const raw = cookies[OWNER_RESET_TICKET_COOKIE];
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!/^[a-f0-9]{64}$/i.test(trimmed)) return "";
  return trimmed;
}

export function getOwnerSetupResetTicketFromRequest(req: Request): string {
  const cookies = parseRequestCookies(req);
  const raw = cookies[OWNER_SETUP_RESET_TICKET_COOKIE];
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!/^[a-f0-9]{64}$/i.test(trimmed)) return "";
  return trimmed;
}

export function ownerAccountExists(): boolean {
  const store = readStoreSync();
  return store.owner !== null;
}

export function getValidatedOwnerSession(
  rawToken: string | undefined
): ValidatedOwnerSession | null {
  if (!rawToken || !/^[a-f0-9]{64}$/i.test(rawToken)) {
    return null;
  }
  const store = readStoreSync();
  if (!store.owner) {
    return null;
  }
  const tokenHash = hashSessionToken(rawToken);
  const nowMs = Date.now();
  const match = store.sessions.find((s) => {
    if (s.tokenHash.length !== tokenHash.length) return false;
    return (
      crypto.timingSafeEqual(
        Buffer.from(s.tokenHash, "utf8"),
        Buffer.from(tokenHash, "utf8")
      ) && Date.parse(s.expiresAt) > nowMs
    );
  });

  if (!match) {
    return null;
  }

  return {
    owner: toPublicOwnerProfile(store.owner),
    ownerAccessEnabled: Boolean(match.ownerAccessEnabled),
    expiresAt: match.expiresAt,
  };
}

export function getValidatedOwnerSessionFromRequest(
  req: Request
): ValidatedOwnerSession | null {
  const rawToken = getOwnerSessionTokenFromRequest(req);
  return getValidatedOwnerSession(rawToken);
}

export async function createOwnerSession(): Promise<{
  rawToken: string;
  expiresAt: string;
  ownerAccessEnabled: boolean;
}> {
  return withStoreLock(() => {
    const store = readStoreSync();
    if (!store.owner) {
      throw new Error("OWNER_NOT_FOUND");
    }
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OWNER_SESSION_TTL_MS).toISOString();

    store.sessions.push({
      tokenHash,
      ownerAccessEnabled: false,
      createdAt: now.toISOString(),
      expiresAt,
      lastUsedAt: now.toISOString(),
    });
    writeStoreSync(store);
    return {
      rawToken,
      expiresAt,
      ownerAccessEnabled: false,
    };
  });
}

export async function setOwnerSessionAccessToggle(
  rawToken: string,
  enabled: boolean
): Promise<ValidatedOwnerSession | null> {
  return withStoreLock(() => {
    if (!rawToken || !/^[a-f0-9]{64}$/i.test(rawToken)) {
      return null;
    }
    const store = readStoreSync();
    if (!store.owner) {
      return null;
    }
    const tokenHash = hashSessionToken(rawToken);
    const nowMs = Date.now();
    const target = store.sessions.find(
      (s) => s.tokenHash === tokenHash && Date.parse(s.expiresAt) > nowMs
    );
    if (!target) {
      return null;
    }
    target.ownerAccessEnabled = Boolean(enabled);
    target.lastUsedAt = new Date(nowMs).toISOString();
    writeStoreSync(store);
    return {
      owner: toPublicOwnerProfile(store.owner),
      ownerAccessEnabled: target.ownerAccessEnabled,
      expiresAt: target.expiresAt,
    };
  });
}

export async function revokeOwnerSession(rawToken: string | undefined): Promise<void> {
  if (!rawToken || !/^[a-f0-9]{64}$/i.test(rawToken)) {
    return;
  }
  await withStoreLock(() => {
    const store = readStoreSync();
    const tokenHash = hashSessionToken(rawToken);
    store.sessions = store.sessions.filter((s) => s.tokenHash !== tokenHash);
    writeStoreSync(store);
  });
}

export async function revokeAllOwnerSessions(): Promise<void> {
  await withStoreLock(() => {
    const store = readStoreSync();
    store.sessions = [];
    writeStoreSync(store);
  });
}

export interface RegisterOwnerInput {
  name: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  setupCode: string;
  initialGeminiKey?: string;
}

export type RegisterOwnerResult =
  | { ok: true; owner: PublicOwnerProfile }
  | {
      ok: false;
      status: number;
      errorCode:
        | "OWNER_ALREADY_EXISTS"
        | "INVALID_SETUP_CODE"
        | "SETUP_DISABLED"
        | "VALIDATION_ERROR"
        | "ENCRYPTION_NOT_CONFIGURED";
      error: string;
    };

export async function registerOwnerAccount(
  input: RegisterOwnerInput
): Promise<RegisterOwnerResult> {
  if (!isSetupCodeConfigured()) {
    return {
      ok: false,
      status: 403,
      errorCode: "SETUP_DISABLED",
      error: "Owner setup code is not configured on the server.",
    };
  }

  const name = (input.name ?? "").trim();
  const username = (input.username ?? "").trim();
  const email = (input.email ?? "").trim();
  const phone = (input.phone ?? "").trim();
  const password = input.password ?? "";
  const confirmPassword = input.confirmPassword ?? "";
  const setupCode = (input.setupCode ?? "").trim();
  const initialGeminiKey = (input.initialGeminiKey ?? "").trim();

  if (name.length < 1 || name.length > 100) {
    return {
      ok: false,
      status: 400,
      errorCode: "VALIDATION_ERROR",
      error: "Please enter your name.",
    };
  }
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
    return {
      ok: false,
      status: 400,
      errorCode: "VALIDATION_ERROR",
      error: "Username must be 3-40 characters (letters, numbers, ., _, -).",
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    return {
      ok: false,
      status: 400,
      errorCode: "VALIDATION_ERROR",
      error: "Please enter a valid email address.",
    };
  }
  if (!/^[+0-9()\s-]{7,25}$/.test(phone)) {
    return {
      ok: false,
      status: 400,
      errorCode: "VALIDATION_ERROR",
      error: "Please enter a valid phone number.",
    };
  }
  if (password.length < MIN_OWNER_PASSWORD_LENGTH || password.length > 128) {
    return {
      ok: false,
      status: 400,
      errorCode: "VALIDATION_ERROR",
      error: `Password must be at least ${MIN_OWNER_PASSWORD_LENGTH} characters long.`,
    };
  }
  if (password !== confirmPassword) {
    return {
      ok: false,
      status: 400,
      errorCode: "VALIDATION_ERROR",
      error: "Passwords do not match.",
    };
  }
  if (!(await verifyOwnerSetupCode(setupCode))) {
    return {
      ok: false,
      status: 401,
      errorCode: "INVALID_SETUP_CODE",
      error: "Invalid setup code.",
    };
  }

  let encryptedKeyPayload: EncryptedKeyPayload | null = null;
  if (initialGeminiKey) {
    if (!isOwnerDataSecretConfigured()) {
      return {
        ok: false,
        status: 500,
        errorCode: "ENCRYPTION_NOT_CONFIGURED",
        error: "Encryption secret (OWNER_DATA_SECRET) is not configured on the server.",
      };
    }
    encryptedKeyPayload = encryptSecretValue(initialGeminiKey);
  }

  const passwordHash = await hashOwnerPassword(password);

  return withStoreLock(() => {
    const store = readStoreSync();
    if (store.owner !== null) {
      return {
        ok: false,
        status: 409,
        errorCode: "OWNER_ALREADY_EXISTS",
        error: "An owner account already exists.",
      };
    }

    const now = new Date().toISOString();
    const newOwner: OwnerAccountRecord = {
      id: crypto.randomUUID(),
      name,
      username,
      usernameLower: username.toLowerCase(),
      email,
      phone,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };

    store.owner = newOwner;
    if (encryptedKeyPayload) {
      store.encryptedGeminiKey = encryptedKeyPayload;
    }
    writeStoreSync(store);
    return {
      ok: true,
      owner: toPublicOwnerProfile(newOwner),
    };
  });
}

export async function authenticateOwnerLogin(
  username: string,
  password: string
): Promise<PublicOwnerProfile | null> {
  const cleanUser = (username ?? "").trim().toLowerCase();
  const rawPass = password ?? "";
  const store = readStoreSync();
  const owner = store.owner;

  if (!owner || !cleanUser || !rawPass) {
    // Always run scrypt check to equalize timing
    await verifyOwnerPassword(rawPass, null);
    return null;
  }

  const usernameMatches = constantTimeEquals(owner.usernameLower, cleanUser);
  const passwordMatches = await verifyOwnerPassword(rawPass, owner.passwordHash);
  if (!usernameMatches || !passwordMatches) {
    return null;
  }
  return toPublicOwnerProfile(owner);
}

function buildSyntheticMaskedEmail(identifier: string): string {
  const trimmed = identifier.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return maskEmail(trimmed);
  }
  const digest = crypto
    .createHash("sha256")
    .update(`mask:${trimmed.toLowerCase()}`, "utf8")
    .digest("hex");
  const prefix = digest.slice(0, 2);
  return `${prefix}****@gmail.com`;
}

export async function requestPasswordResetOtp(identifier: string): Promise<
  | {
      ok: true;
      matched: boolean;
      toEmail?: string;
      maskedEmail: string;
      otpCode?: string;
    }
  | { ok: false; retryAfterSeconds: number; error: string }
> {
  const cleanId = (identifier ?? "").trim().toLowerCase();
  return withStoreLock(() => {
    const store = readStoreSync();
    const owner = store.owner;
    const nowMs = Date.now();

    const matchedUsername =
      Boolean(owner) &&
      Boolean(cleanId) &&
      constantTimeEquals(owner!.usernameLower, cleanId);
    const matchedEmail =
      Boolean(owner) &&
      Boolean(cleanId) &&
      constantTimeEquals(owner!.email.toLowerCase(), cleanId);
    const matched = matchedUsername || matchedEmail;

    if (matched && owner && store.passwordResetOtp && !store.passwordResetOtp.used) {
      const sentMs = Date.parse(store.passwordResetOtp.lastSentAt);
      const expMs = Date.parse(store.passwordResetOtp.expiresAt);
      if (
        Number.isFinite(sentMs) &&
        Number.isFinite(expMs) &&
        expMs > nowMs &&
        nowMs - sentMs < OTP_RESEND_COOLDOWN_MS
      ) {
        const waitSec = Math.max(
          1,
          Math.ceil((sentMs + OTP_RESEND_COOLDOWN_MS - nowMs) / 1000)
        );
        return {
          ok: false,
          retryAfterSeconds: waitSec,
          error: `Please wait ${waitSec} seconds before requesting another verification code.`,
        };
      }
    }

    const code = generateSixDigitOtp();
    const salt = crypto.randomBytes(16).toString("hex");
    const codeHash = hashOtpCode(code, salt);

    if (!matched || !owner) {
      return {
        ok: true,
        matched: false,
        maskedEmail: buildSyntheticMaskedEmail(cleanId),
      };
    }

    store.passwordResetOtp = {
      salt,
      codeHash,
      expiresAt: new Date(nowMs + OTP_TTL_MS).toISOString(),
      lastSentAt: new Date(nowMs).toISOString(),
      attempts: 0,
      used: false,
    };
    store.passwordResetTicket = null;
    writeStoreSync(store);

    return {
      ok: true,
      matched: true,
      toEmail: owner.email,
      maskedEmail: maskEmail(owner.email),
      otpCode: code,
    };
  });
}

export async function clearPasswordResetOtp(): Promise<void> {
  await withStoreLock(() => {
    const store = readStoreSync();
    store.passwordResetOtp = null;
    writeStoreSync(store);
  });
}

export async function verifyPasswordResetOtp(
  otpCode: string
): Promise<
  | { ok: true; ticketToken: string }
  | { ok: false; status: number; error: string }
> {
  const cleanCode = (otpCode ?? "").trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return {
      ok: false,
      status: 400,
      error: "Please enter the 6-digit verification code.",
    };
  }

  return withStoreLock(() => {
    const store = readStoreSync();
    const record = store.passwordResetOtp;
    const nowMs = Date.now();

    if (!store.owner || !record || record.used) {
      return {
        ok: false,
        status: 401,
        error: "Verification code is invalid or has already been used.",
      };
    }

    const expMs = Date.parse(record.expiresAt);
    if (!Number.isFinite(expMs) || expMs <= nowMs) {
      store.passwordResetOtp = { ...record, used: true };
      writeStoreSync(store);
      return {
        ok: false,
        status: 401,
        error: "Verification code has expired. Please request a new code.",
      };
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      store.passwordResetOtp = { ...record, used: true };
      writeStoreSync(store);
      return {
        ok: false,
        status: 401,
        error: "Too many incorrect attempts. Please request a new verification code.",
      };
    }

    const matches = verifyOtpHash(cleanCode, record);
    if (!matches) {
      const nextAttempts = record.attempts + 1;
      const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;
      store.passwordResetOtp = {
        ...record,
        attempts: nextAttempts,
        used: exhausted,
      };
      writeStoreSync(store);
      return {
        ok: false,
        status: 401,
        error: exhausted
          ? "Too many incorrect attempts. Please request a new verification code."
          : `Invalid verification code (${OTP_MAX_ATTEMPTS - nextAttempts} attempts left).`,
      };
    }

    const ticketToken = crypto.randomBytes(32).toString("hex");
    store.passwordResetOtp = { ...record, used: true };
    store.passwordResetTicket = {
      tokenHash: hashSessionToken(ticketToken),
      expiresAt: new Date(nowMs + RESET_TICKET_TTL_MS).toISOString(),
      used: false,
    };
    writeStoreSync(store);

    return { ok: true, ticketToken };
  });
}

export async function completePasswordResetWithTicket(params: {
  ticketToken: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<
  | { ok: true; owner: PublicOwnerProfile }
  | { ok: false; status: number; error: string }
> {
  const token = (params.ticketToken ?? "").trim();
  const newPassword = params.newPassword ?? "";
  const confirmPassword = params.confirmPassword ?? "";

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return {
      ok: false,
      status: 401,
      error: "Password reset session expired or invalid. Please verify your code again.",
    };
  }
  if (newPassword.length < MIN_OWNER_PASSWORD_LENGTH || newPassword.length > 128) {
    return {
      ok: false,
      status: 400,
      error: `Password must be at least ${MIN_OWNER_PASSWORD_LENGTH} characters long.`,
    };
  }
  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      status: 400,
      error: "Passwords do not match.",
    };
  }

  const newHash = await hashOwnerPassword(newPassword);

  return withStoreLock(() => {
    const store = readStoreSync();
    const ticket = store.passwordResetTicket;
    const nowMs = Date.now();
    const tokenHash = hashSessionToken(token);

    if (
      !store.owner ||
      !ticket ||
      ticket.used ||
      ticket.tokenHash.length !== tokenHash.length ||
      !crypto.timingSafeEqual(
        Buffer.from(ticket.tokenHash, "utf8"),
        Buffer.from(tokenHash, "utf8")
      ) ||
      Date.parse(ticket.expiresAt) <= nowMs
    ) {
      return {
        ok: false,
        status: 401,
        error: "Password reset session expired or invalid. Please verify your code again.",
      };
    }

    store.owner.passwordHash = newHash;
    store.owner.updatedAt = new Date(nowMs).toISOString();
    store.passwordResetOtp = null;
    store.passwordResetTicket = null;
    // Invalidate all existing sessions
    store.sessions = [];
    writeStoreSync(store);

    return { ok: true, owner: toPublicOwnerProfile(store.owner) };
  });
}

export async function updateOwnerProfileDetails(input: {
  name: string;
  username: string;
  phone: string;
}): Promise<
  | { ok: true; owner: PublicOwnerProfile }
  | { ok: false; status: number; error: string }
> {
  const name = (input.name ?? "").trim();
  const username = (input.username ?? "").trim();
  const phone = (input.phone ?? "").trim();

  if (name.length < 1 || name.length > 100) {
    return { ok: false, status: 400, error: "Please enter your name." };
  }
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
    return {
      ok: false,
      status: 400,
      error: "Username must be 3-40 characters (letters, numbers, ., _, -).",
    };
  }
  if (!/^[+0-9()\s-]{7,25}$/.test(phone)) {
    return { ok: false, status: 400, error: "Please enter a valid phone number." };
  }

  return withStoreLock(() => {
    const store = readStoreSync();
    if (!store.owner) {
      return { ok: false, status: 404, error: "Owner account not found." };
    }
    store.owner.name = name;
    store.owner.username = username;
    store.owner.usernameLower = username.toLowerCase();
    store.owner.phone = phone;
    store.owner.updatedAt = new Date().toISOString();
    writeStoreSync(store);
    return { ok: true, owner: toPublicOwnerProfile(store.owner) };
  });
}

export async function requestOwnerEmailChangeOtp(params: {
  currentPassword: string;
  newEmail: string;
}): Promise<
  | {
      ok: true;
      newEmail: string;
      maskedEmail: string;
      otpCode: string;
    }
  | {
      ok: false;
      status: number;
      error: string;
      retryAfterSeconds?: number;
    }
> {
  const currentPassword = params.currentPassword ?? "";
  const newEmail = (params.newEmail ?? "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail) || newEmail.length > 120) {
    return { ok: false, status: 400, error: "Please enter a valid email address." };
  }

  const snapshot = readStoreSync();
  if (!snapshot.owner) {
    await verifyOwnerPassword(currentPassword, null);
    return { ok: false, status: 404, error: "Owner account not found." };
  }

  const passwordValid = await verifyOwnerPassword(
    currentPassword,
    snapshot.owner.passwordHash
  );
  if (!passwordValid) {
    return { ok: false, status: 401, error: "Current password is incorrect." };
  }

  if (snapshot.owner.email.toLowerCase() === newEmail.toLowerCase()) {
    return {
      ok: false,
      status: 400,
      error: "Please enter a different email address from your current email.",
    };
  }

  return withStoreLock(() => {
    const store = readStoreSync();
    if (!store.owner) {
      return { ok: false, status: 404, error: "Owner account not found." };
    }
    const nowMs = Date.now();
    if (store.emailChangeOtp && !store.emailChangeOtp.used) {
      const sentMs = Date.parse(store.emailChangeOtp.lastSentAt);
      const expMs = Date.parse(store.emailChangeOtp.expiresAt);
      if (
        Number.isFinite(sentMs) &&
        Number.isFinite(expMs) &&
        expMs > nowMs &&
        nowMs - sentMs < OTP_RESEND_COOLDOWN_MS
      ) {
        const waitSec = Math.max(
          1,
          Math.ceil((sentMs + OTP_RESEND_COOLDOWN_MS - nowMs) / 1000)
        );
        return {
          ok: false,
          status: 429,
          retryAfterSeconds: waitSec,
          error: `Please wait ${waitSec} seconds before requesting another verification code.`,
        };
      }
    }

    const code = generateSixDigitOtp();
    const salt = crypto.randomBytes(16).toString("hex");
    const codeHash = hashOtpCode(code, salt);

    store.emailChangeOtp = {
      newEmail,
      salt,
      codeHash,
      expiresAt: new Date(nowMs + OTP_TTL_MS).toISOString(),
      lastSentAt: new Date(nowMs).toISOString(),
      attempts: 0,
      used: false,
    };
    writeStoreSync(store);

    return {
      ok: true,
      newEmail,
      maskedEmail: maskEmail(newEmail),
      otpCode: code,
    };
  });
}

export async function clearOwnerEmailChangeOtp(): Promise<void> {
  await withStoreLock(() => {
    const store = readStoreSync();
    store.emailChangeOtp = null;
    writeStoreSync(store);
  });
}

export async function confirmOwnerEmailChangeOtp(
  otpCode: string
): Promise<
  | { ok: true; owner: PublicOwnerProfile }
  | { ok: false; status: number; error: string }
> {
  const cleanCode = (otpCode ?? "").trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return {
      ok: false,
      status: 400,
      error: "Please enter the 6-digit verification code.",
    };
  }

  return withStoreLock(() => {
    const store = readStoreSync();
    const record = store.emailChangeOtp;
    const nowMs = Date.now();

    if (!store.owner || !record || record.used) {
      return {
        ok: false,
        status: 401,
        error: "Verification code is invalid or has already been used.",
      };
    }

    const expMs = Date.parse(record.expiresAt);
    if (!Number.isFinite(expMs) || expMs <= nowMs) {
      store.emailChangeOtp = null;
      writeStoreSync(store);
      return {
        ok: false,
        status: 401,
        error: "Verification code has expired. Please request a new code.",
      };
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      store.emailChangeOtp = null;
      writeStoreSync(store);
      return {
        ok: false,
        status: 401,
        error: "Too many incorrect attempts. Please request a new verification code.",
      };
    }

    const matches = verifyOtpHash(cleanCode, record);
    if (!matches) {
      const nextAttempts = record.attempts + 1;
      const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;
      store.emailChangeOtp = exhausted
        ? null
        : { ...record, attempts: nextAttempts };
      writeStoreSync(store);
      return {
        ok: false,
        status: 401,
        error: exhausted
          ? "Too many incorrect attempts. Please request a new verification code."
          : `Invalid verification code (${OTP_MAX_ATTEMPTS - nextAttempts} attempts left).`,
      };
    }

    store.owner.email = record.newEmail;
    store.owner.updatedAt = new Date(nowMs).toISOString();
    store.emailChangeOtp = null;
    writeStoreSync(store);

    return { ok: true, owner: toPublicOwnerProfile(store.owner) };
  });
}

export async function changeOwnerPassword(params: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  keepSessionToken?: string;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const currentPassword = params.currentPassword ?? "";
  const newPassword = params.newPassword ?? "";
  const confirmPassword = params.confirmPassword ?? "";

  if (newPassword.length < MIN_OWNER_PASSWORD_LENGTH || newPassword.length > 128) {
    return {
      ok: false,
      status: 400,
      error: `Password must be at least ${MIN_OWNER_PASSWORD_LENGTH} characters long.`,
    };
  }
  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      status: 400,
      error: "Passwords do not match.",
    };
  }

  const snapshot = readStoreSync();
  if (!snapshot.owner) {
    await verifyOwnerPassword(currentPassword, null);
    return { ok: false, status: 404, error: "Owner account not found." };
  }

  const passwordValid = await verifyOwnerPassword(
    currentPassword,
    snapshot.owner.passwordHash
  );
  if (!passwordValid) {
    return { ok: false, status: 401, error: "Current password is incorrect." };
  }

  const newHash = await hashOwnerPassword(newPassword);
  const keepHash =
    params.keepSessionToken && /^[a-f0-9]{64}$/i.test(params.keepSessionToken)
      ? hashSessionToken(params.keepSessionToken)
      : "";

  return withStoreLock(() => {
    const store = readStoreSync();
    if (!store.owner) {
      return { ok: false, status: 404, error: "Owner account not found." };
    }
    store.owner.passwordHash = newHash;
    store.owner.updatedAt = new Date().toISOString();
    // Keep only the current device session active
    if (keepHash) {
      store.sessions = store.sessions.filter((s) => s.tokenHash === keepHash);
    }
    writeStoreSync(store);
    return { ok: true };
  });
}

export async function changeOwnerSetupCode(params: {
  currentPassword: string;
  newSetupCode: string;
  confirmSetupCode: string;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const currentPassword = params.currentPassword ?? "";
  const newSetupCode = (params.newSetupCode ?? "").trim();
  const confirmSetupCode = (params.confirmSetupCode ?? "").trim();

  if (newSetupCode.length < MIN_OWNER_SETUP_CODE_LENGTH || newSetupCode.length > 128) {
    return {
      ok: false,
      status: 400,
      error: `Setup code must be at least ${MIN_OWNER_SETUP_CODE_LENGTH} characters long.`,
    };
  }
  if (newSetupCode !== confirmSetupCode) {
    return {
      ok: false,
      status: 400,
      error: "Setup codes do not match.",
    };
  }

  const snapshot = readStoreSync();
  if (!snapshot.owner) {
    await verifyOwnerPassword(currentPassword, null);
    return { ok: false, status: 404, error: "Owner account not found." };
  }

  const passwordValid = await verifyOwnerPassword(
    currentPassword,
    snapshot.owner.passwordHash
  );
  if (!passwordValid) {
    return { ok: false, status: 401, error: "Current password is incorrect." };
  }

  const setupCodeHash = await hashOwnerPassword(newSetupCode);

  return withStoreLock(() => {
    const store = readStoreSync();
    if (!store.owner) {
      return { ok: false, status: 404, error: "Owner account not found." };
    }
    store.setupCodeHashOverride = setupCodeHash;
    store.setupCodeResetOtp = null;
    store.setupCodeResetTicket = null;
    store.owner.updatedAt = new Date().toISOString();
    writeStoreSync(store);
    return { ok: true };
  });
}

export async function requestSetupCodeResetOtp(): Promise<
  | {
      ok: true;
      toEmail: string;
      maskedEmail: string;
      otpCode: string;
    }
  | {
      ok: false;
      status: number;
      errorCode?: "NO_OWNER_ACCOUNT" | "OTP_COOLDOWN";
      retryAfterSeconds?: number;
      error: string;
    }
> {
  return withStoreLock(() => {
    const store = readStoreSync();
    const owner = store.owner;
    if (!owner) {
      return {
        ok: false,
        status: 400,
        errorCode: "NO_OWNER_ACCOUNT",
        error: "No owner account exists yet. Use your configured setup code.",
      };
    }

    const nowMs = Date.now();
    if (store.setupCodeResetOtp && !store.setupCodeResetOtp.used) {
      const sentMs = Date.parse(store.setupCodeResetOtp.lastSentAt);
      const expMs = Date.parse(store.setupCodeResetOtp.expiresAt);
      if (
        Number.isFinite(sentMs) &&
        Number.isFinite(expMs) &&
        expMs > nowMs &&
        nowMs - sentMs < OTP_RESEND_COOLDOWN_MS
      ) {
        const waitSec = Math.max(
          1,
          Math.ceil((sentMs + OTP_RESEND_COOLDOWN_MS - nowMs) / 1000)
        );
        return {
          ok: false,
          status: 429,
          errorCode: "OTP_COOLDOWN",
          retryAfterSeconds: waitSec,
          error: `Please wait ${waitSec} seconds before requesting another verification code.`,
        };
      }
    }

    const code = generateSixDigitOtp();
    const salt = crypto.randomBytes(16).toString("hex");
    const codeHash = hashOtpCode(code, salt);

    store.setupCodeResetOtp = {
      salt,
      codeHash,
      expiresAt: new Date(nowMs + OTP_TTL_MS).toISOString(),
      lastSentAt: new Date(nowMs).toISOString(),
      attempts: 0,
      used: false,
    };
    store.setupCodeResetTicket = null;
    writeStoreSync(store);

    return {
      ok: true,
      toEmail: owner.email,
      maskedEmail: maskEmail(owner.email),
      otpCode: code,
    };
  });
}

export async function clearSetupCodeResetOtp(): Promise<void> {
  await withStoreLock(() => {
    const store = readStoreSync();
    store.setupCodeResetOtp = null;
    writeStoreSync(store);
  });
}

export async function verifySetupCodeResetOtp(
  otpCode: string
): Promise<
  | { ok: true; ticketToken: string }
  | { ok: false; status: number; error: string }
> {
  const cleanCode = (otpCode ?? "").trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return {
      ok: false,
      status: 400,
      error: "Please enter the 6-digit verification code.",
    };
  }

  return withStoreLock(() => {
    const store = readStoreSync();
    const record = store.setupCodeResetOtp;
    const nowMs = Date.now();

    if (!store.owner || !record || record.used) {
      return {
        ok: false,
        status: 401,
        error: "Verification code is invalid or has already been used.",
      };
    }

    const expMs = Date.parse(record.expiresAt);
    if (!Number.isFinite(expMs) || expMs <= nowMs) {
      store.setupCodeResetOtp = { ...record, used: true };
      writeStoreSync(store);
      return {
        ok: false,
        status: 401,
        error: "Verification code has expired. Please request a new code.",
      };
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      store.setupCodeResetOtp = { ...record, used: true };
      writeStoreSync(store);
      return {
        ok: false,
        status: 401,
        error: "Too many incorrect attempts. Please request a new verification code.",
      };
    }

    const matches = verifyOtpHash(cleanCode, record);
    if (!matches) {
      const nextAttempts = record.attempts + 1;
      const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;
      store.setupCodeResetOtp = {
        ...record,
        attempts: nextAttempts,
        used: exhausted,
      };
      writeStoreSync(store);
      return {
        ok: false,
        status: 401,
        error: exhausted
          ? "Too many incorrect attempts. Please request a new verification code."
          : `Invalid verification code (${OTP_MAX_ATTEMPTS - nextAttempts} attempts left).`,
      };
    }

    const ticketToken = crypto.randomBytes(32).toString("hex");
    store.setupCodeResetOtp = { ...record, used: true };
    store.setupCodeResetTicket = {
      tokenHash: hashSessionToken(ticketToken),
      expiresAt: new Date(nowMs + RESET_TICKET_TTL_MS).toISOString(),
      used: false,
    };
    writeStoreSync(store);

    return { ok: true, ticketToken };
  });
}

export async function completeSetupCodeResetWithTicket(params: {
  ticketToken: string;
  newSetupCode: string;
  confirmSetupCode: string;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const token = (params.ticketToken ?? "").trim();
  const newSetupCode = (params.newSetupCode ?? "").trim();
  const confirmSetupCode = (params.confirmSetupCode ?? "").trim();

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return {
      ok: false,
      status: 401,
      error: "Setup code reset session expired or invalid. Please verify your code again.",
    };
  }
  if (newSetupCode.length < MIN_OWNER_SETUP_CODE_LENGTH || newSetupCode.length > 128) {
    return {
      ok: false,
      status: 400,
      error: `Setup code must be at least ${MIN_OWNER_SETUP_CODE_LENGTH} characters long.`,
    };
  }
  if (newSetupCode !== confirmSetupCode) {
    return {
      ok: false,
      status: 400,
      error: "Setup codes do not match.",
    };
  }

  const newHash = await hashOwnerPassword(newSetupCode);

  return withStoreLock(() => {
    const store = readStoreSync();
    const ticket = store.setupCodeResetTicket;
    const nowMs = Date.now();
    const tokenHash = hashSessionToken(token);

    if (
      !store.owner ||
      !ticket ||
      ticket.used ||
      ticket.tokenHash.length !== tokenHash.length ||
      !crypto.timingSafeEqual(
        Buffer.from(ticket.tokenHash, "utf8"),
        Buffer.from(tokenHash, "utf8")
      ) ||
      Date.parse(ticket.expiresAt) <= nowMs
    ) {
      return {
        ok: false,
        status: 401,
        error: "Setup code reset session expired or invalid. Please verify your code again.",
      };
    }

    store.setupCodeHashOverride = newHash;
    store.owner.updatedAt = new Date(nowMs).toISOString();
    store.setupCodeResetOtp = null;
    store.setupCodeResetTicket = null;
    writeStoreSync(store);

    return { ok: true };
  });
}

export async function deleteOwnerAccount(params: {
  currentPassword: string;
  confirmationText: string;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const currentPassword = params.currentPassword ?? "";
  const confirmationText = (params.confirmationText ?? "").trim();

  if (confirmationText !== "DELETE") {
    return {
      ok: false,
      status: 400,
      error: 'Please type DELETE in all caps to confirm account deletion.',
    };
  }

  const snapshot = readStoreSync();
  if (!snapshot.owner) {
    await verifyOwnerPassword(currentPassword, null);
    return { ok: false, status: 404, error: "Owner account not found." };
  }

  const passwordValid = await verifyOwnerPassword(
    currentPassword,
    snapshot.owner.passwordHash
  );
  if (!passwordValid) {
    return { ok: false, status: 401, error: "Current password is incorrect." };
  }

  return withStoreLock(() => {
    const filePath = ensureSafeOwnerPath();
    writeStoreSync(emptyStore());
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch {
      // Empty store already written cleanly
    }
    return { ok: true };
  });
}

interface FailureBucket {
  failures: number[];
  lockUntil: number;
}

export function createLoginAttemptGuard(options?: {
  maxFailures?: number;
  windowMs?: number;
  lockMs?: number;
}) {
  const maxFailures = options?.maxFailures ?? 5;
  const windowMs = options?.windowMs ?? 15 * 60 * 1000;
  const lockMs = options?.lockMs ?? 15 * 60 * 1000;

  const ipBuckets = new Map<string, FailureBucket>();
  const userBuckets = new Map<string, FailureBucket>();

  const checkBucket = (map: Map<string, FailureBucket>, key: string, now: number) => {
    if (!key) return { allowed: true, retryAfterSeconds: 0 };
    const entry = map.get(key);
    if (!entry) return { allowed: true, retryAfterSeconds: 0 };
    if (entry.lockUntil > now) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.lockUntil - now) / 1000)),
      };
    }
    entry.failures = entry.failures.filter((ts) => now - ts < windowMs);
    if (entry.failures.length === 0 && entry.lockUntil <= now) {
      map.delete(key);
    }
    return { allowed: true, retryAfterSeconds: 0 };
  };

  const recordBucketFailure = (
    map: Map<string, FailureBucket>,
    key: string,
    now: number
  ) => {
    if (!key) return;
    const entry = map.get(key) ?? { failures: [], lockUntil: 0 };
    entry.failures = entry.failures.filter((ts) => now - ts < windowMs);
    entry.failures.push(now);
    if (entry.failures.length >= maxFailures) {
      entry.lockUntil = now + lockMs;
    }
    map.set(key, entry);
  };

  return {
    check(ip: string, username: string): { allowed: boolean; retryAfterSeconds: number } {
      const now = Date.now();
      const normalizedUser = (username ?? "").trim().toLowerCase() || "__empty__";
      const ipCheck = checkBucket(ipBuckets, ip, now);
      if (!ipCheck.allowed) return ipCheck;
      const userCheck = checkBucket(userBuckets, normalizedUser, now);
      if (!userCheck.allowed) return userCheck;
      return { allowed: true, retryAfterSeconds: 0 };
    },
    recordFailure(ip: string, username: string): void {
      const now = Date.now();
      const normalizedUser = (username ?? "").trim().toLowerCase() || "__empty__";
      recordBucketFailure(ipBuckets, ip, now);
      recordBucketFailure(userBuckets, normalizedUser, now);
    },
    recordSuccess(ip: string, username: string): void {
      const normalizedUser = (username ?? "").trim().toLowerCase();
      ipBuckets.delete(ip);
      if (normalizedUser) {
        userBuckets.delete(normalizedUser);
      }
    },
  };
}
