import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import type { TranslationContent } from "../i18n";
import type { OwnerProfile, OwnerSessionState } from "../types";
import { NotFoundPage } from "./NotFoundPage";

interface OwnerPortalPageProps {
  t: TranslationContent;
  ownerSession: OwnerSessionState;
  onSessionUpdate: (next: OwnerSessionState) => void;
  onToggleOwnerAccess: (nextEnabled?: boolean) => Promise<void>;
  onLogout: () => Promise<void>;
  onToast: (message: string, tone?: "default" | "error") => void;
}

type PortalView = "login" | "create" | "forgot" | "forgot_setup";
type ForgotStep = "identifier" | "verify_otp" | "new_password";
type SetupForgotStep = "confirm" | "verify_otp" | "new_code";

function getOwnerInitials(name?: string, username?: string): string {
  const source = (name || username || "O").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function OwnerPortalPage({
  t,
  ownerSession,
  onSessionUpdate,
  onToggleOwnerAccess,
  onLogout,
  onToast,
}: OwnerPortalPageProps) {
  const { slug = "" } = useParams<{ slug: string }>();

  const [checkingPortal, setCheckingPortal] = useState(true);
  const [portalValid, setPortalValid] = useState(false);
  const [ownerExists, setOwnerExists] = useState(true);
  const [serverKeyDetected, setServerKeyDetected] = useState(true);
  const [emailConfigured, setEmailConfigured] = useState(true);
  const [view, setView] = useState<PortalView>("login");

  // Login fields
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Create account fields
  const [regName, setRegName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regSetupCode, setRegSetupCode] = useState("");
  const [regGeminiKey, setRegGeminiKey] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegGeminiKey, setShowRegGeminiKey] = useState(false);

  // Forgot password (OTP 3-step) fields
  const [forgotStep, setForgotStep] = useState<ForgotStep>("identifier");
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotMaskedEmail, setForgotMaskedEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotResendSeconds, setForgotResendSeconds] = useState(0);
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);

  // Forgot setup code (OTP 3-step) fields
  const [setupForgotStep, setSetupForgotStep] = useState<SetupForgotStep>("confirm");
  const [setupForgotMaskedEmail, setSetupForgotMaskedEmail] = useState("");
  const [setupForgotOtp, setSetupForgotOtp] = useState("");
  const [setupForgotResendSeconds, setSetupForgotResendSeconds] = useState(0);
  const [resetNewSetupCode, setResetNewSetupCode] = useState("");
  const [resetConfirmSetupCode, setResetConfirmSetupCode] = useState("");
  const [showResetSetupCode, setShowResetSetupCode] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [togglingAccess, setTogglingAccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setCheckingPortal(true);
    setPortalValid(false);
    setErrorMsg(null);
    setSuccessMsg(null);

    const checkPortal = async () => {
      try {
        const res = await fetch("/api/owner/portal/status", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "HinglishTube",
          },
          body: JSON.stringify({ slug }),
        });

        if (cancelled) return;

        if (!res.ok) {
          setPortalValid(false);
          setCheckingPortal(false);
          return;
        }

        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          ownerExists?: boolean;
          serverKeyDetected?: boolean;
          emailConfigured?: boolean;
        };

        if (!data.ok) {
          setPortalValid(false);
          setCheckingPortal(false);
          return;
        }

        const exists = Boolean(data.ownerExists);
        setOwnerExists(exists);
        setServerKeyDetected(data.serverKeyDetected !== false);
        setEmailConfigured(data.emailConfigured !== false);
        setPortalValid(true);
        setView((prev) => (prev === "create" && exists ? "login" : prev));
        setCheckingPortal(false);
      } catch {
        if (!cancelled) {
          setPortalValid(false);
          setCheckingPortal(false);
        }
      }
    };

    void checkPortal();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (forgotResendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setForgotResendSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [forgotResendSeconds]);

  useEffect(() => {
    if (setupForgotResendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setSetupForgotResendSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [setupForgotResendSeconds]);

  if (checkingPortal) {
    return (
      <div className="w-full px-4 md:px-6 lg:px-12 py-24 flex items-center justify-center min-w-0">
        <Loader2 className="w-6 h-6 text-zinc-400 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (!portalValid) {
    return <NotFoundPage t={t} />;
  }

  const labels = t.ownerPortal;

  const resetForgotFlow = () => {
    setForgotStep("identifier");
    setForgotMaskedEmail("");
    setForgotOtp("");
    setForgotResendSeconds(0);
    setResetNewPassword("");
    setResetConfirmPassword("");
  };

  const resetSetupForgotFlow = () => {
    setSetupForgotStep("confirm");
    setSetupForgotMaskedEmail("");
    setSetupForgotOtp("");
    setSetupForgotResendSeconds(0);
    setResetNewSetupCode("");
    setResetConfirmSetupCode("");
    setShowResetSetupCode(false);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/owner/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          slug,
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        owner?: OwnerProfile;
        ownerAccessEnabled?: boolean;
        hasServerKey?: boolean;
        error?: string;
      };

      if (res.ok && data.ok && data.owner) {
        setLoginPassword("");
        onSessionUpdate({
          loading: false,
          loggedIn: true,
          owner: data.owner,
          ownerAccessEnabled: Boolean(data.ownerAccessEnabled),
          hasServerKey: Boolean(data.hasServerKey),
        });
        onToast(labels.signedInToast);
        return;
      }

      setErrorMsg(data.error || labels.networkError);
    } catch {
      setErrorMsg(labels.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (regPassword.length < 10) {
      setErrorMsg(labels.passwordMinError);
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg(labels.passwordMismatchError);
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/owner/register", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          slug,
          name: regName.trim(),
          username: regUsername.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          password: regPassword,
          confirmPassword: regConfirmPassword,
          setupCode: regSetupCode.trim(),
          ...(!serverKeyDetected ? { geminiApiKey: regGeminiKey.trim() } : {}),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        owner?: OwnerProfile;
        ownerAccessEnabled?: boolean;
        hasServerKey?: boolean;
        error?: string;
        errorCode?: string;
      };

      if (res.ok && data.ok && data.owner) {
        setOwnerExists(true);
        setServerKeyDetected(Boolean(data.hasServerKey));
        setRegPassword("");
        setRegConfirmPassword("");
        setRegSetupCode("");
        setRegGeminiKey("");
        onSessionUpdate({
          loading: false,
          loggedIn: true,
          owner: data.owner,
          ownerAccessEnabled: Boolean(data.ownerAccessEnabled),
          hasServerKey: Boolean(data.hasServerKey),
        });
        onToast(labels.accountCreatedToast);
        return;
      }

      if (data.errorCode === "OWNER_ALREADY_EXISTS") {
        setOwnerExists(true);
        setView("login");
      }
      setErrorMsg(data.error || labels.networkError);
    } catch {
      setErrorMsg(labels.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestForgotOtp = async (isResend = false) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!emailConfigured) {
      setErrorMsg(labels.emailNotConfiguredMsg);
      return;
    }

    if (isResend) {
      setResendingOtp(true);
    } else {
      setSubmitting(true);
    }

    try {
      const res = await fetch("/api/owner/forgot-password/request", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          slug,
          identifier: forgotIdentifier.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        maskedEmail?: string;
        resendAfterSeconds?: number;
        retryAfterSeconds?: number;
        message?: string;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 503 || data.errorCode === "EMAIL_NOT_CONFIGURED") {
        setEmailConfigured(false);
        setErrorMsg(data.error || labels.emailNotConfiguredMsg);
        return;
      }

      if (data.errorCode === "OTP_COOLDOWN" && typeof data.retryAfterSeconds === "number") {
        setForgotResendSeconds(data.retryAfterSeconds);
        setErrorMsg(data.error || labels.networkError);
        return;
      }

      if (res.ok && data.ok) {
        setForgotMaskedEmail(data.maskedEmail || "");
        setForgotResendSeconds(
          typeof data.resendAfterSeconds === "number" ? data.resendAfterSeconds : 60
        );
        setForgotStep("verify_otp");
        setSuccessMsg(data.message || null);
        return;
      }

      setErrorMsg(data.error || labels.networkError);
    } catch {
      setErrorMsg(labels.networkError);
    } finally {
      setSubmitting(false);
      setResendingOtp(false);
    }
  };

  const handleForgotIdentifierSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await handleRequestForgotOtp(false);
  };

  const handleVerifyForgotOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/owner/forgot-password/verify-otp", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          slug,
          otp: forgotOtp.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (res.ok && data.ok) {
        setForgotOtp("");
        setForgotStep("new_password");
        return;
      }

      setErrorMsg(data.error || labels.networkError);
    } catch {
      setErrorMsg(labels.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteForgotPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (resetNewPassword.length < 10) {
      setErrorMsg(labels.passwordMinError);
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMsg(labels.passwordMismatchError);
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/owner/forgot-password/complete", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          slug,
          newPassword: resetNewPassword,
          confirmPassword: resetConfirmPassword,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        owner?: OwnerProfile;
        ownerAccessEnabled?: boolean;
        hasServerKey?: boolean;
        error?: string;
      };

      if (res.ok && data.ok && data.owner) {
        setResetNewPassword("");
        setResetConfirmPassword("");
        resetForgotFlow();
        setView("login");
        setSuccessMsg(labels.resetSuccessMsg);
        onSessionUpdate({
          loading: false,
          loggedIn: true,
          owner: data.owner,
          ownerAccessEnabled: Boolean(data.ownerAccessEnabled),
          hasServerKey: Boolean(data.hasServerKey),
        });
        onToast(labels.resetSuccessMsg);
        return;
      }

      setErrorMsg(data.error || labels.networkError);
    } catch {
      setErrorMsg(labels.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestSetupForgotOtp = async (isResend = false) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!emailConfigured) {
      setErrorMsg(labels.emailNotConfiguredMsg);
      return;
    }

    if (isResend) {
      setResendingOtp(true);
    } else {
      setSubmitting(true);
    }

    try {
      const res = await fetch("/api/owner/forgot-setup-code/request", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({ slug }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        maskedEmail?: string;
        resendAfterSeconds?: number;
        retryAfterSeconds?: number;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 503 || data.errorCode === "EMAIL_NOT_CONFIGURED") {
        setEmailConfigured(false);
        setErrorMsg(data.error || labels.emailNotConfiguredMsg);
        return;
      }

      if (data.errorCode === "OTP_COOLDOWN" && typeof data.retryAfterSeconds === "number") {
        setSetupForgotResendSeconds(data.retryAfterSeconds);
        setErrorMsg(data.error || labels.networkError);
        return;
      }

      if (res.ok && data.ok) {
        setSetupForgotMaskedEmail(data.maskedEmail || "");
        setSetupForgotResendSeconds(
          typeof data.resendAfterSeconds === "number" ? data.resendAfterSeconds : 60
        );
        setSetupForgotStep("verify_otp");
        return;
      }

      setErrorMsg(data.error || labels.networkError);
    } catch {
      setErrorMsg(labels.networkError);
    } finally {
      setSubmitting(false);
      setResendingOtp(false);
    }
  };

  const handleVerifySetupForgotOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/owner/forgot-setup-code/verify-otp", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          slug,
          otp: setupForgotOtp.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (res.ok && data.ok) {
        setSetupForgotOtp("");
        setSetupForgotStep("new_code");
        return;
      }

      setErrorMsg(data.error || labels.networkError);
    } catch {
      setErrorMsg(labels.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteSetupForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (resetNewSetupCode.trim().length < 6) {
      setErrorMsg(labels.setupCodeMinError);
      return;
    }
    if (resetNewSetupCode.trim() !== resetConfirmSetupCode.trim()) {
      setErrorMsg(labels.setupCodeMismatchError);
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/owner/forgot-setup-code/complete", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          slug,
          newSetupCode: resetNewSetupCode.trim(),
          confirmSetupCode: resetConfirmSetupCode.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (res.ok && data.ok) {
        resetSetupForgotFlow();
        setView(ownerExists ? "login" : "create");
        setSuccessMsg(labels.setupCodeResetSuccessMsg);
        onToast(labels.setupCodeResetSuccessMsg);
        return;
      }

      setErrorMsg(data.error || labels.networkError);
    } catch {
      setErrorMsg(labels.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  if (ownerSession.loggedIn && ownerSession.owner) {
    const owner = ownerSession.owner;
    return (
      <div className="w-full px-4 md:px-6 lg:px-12 py-12 md:py-16 flex items-center justify-center min-w-0">
        <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-8 shadow-xs space-y-6 min-w-0">
          {successMsg && (
            <div
              role="status"
              className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-start gap-2.5 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 min-w-0"
            >
              <CheckCircle2
                className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="flex-1 min-w-0 break-words leading-relaxed">{successMsg}</span>
            </div>
          )}

          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-red-600 text-white font-semibold text-base flex items-center justify-center shrink-0">
              {getOwnerInitials(owner.name, owner.username)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{labels.loggedInHeading}</span>
              </p>
              <h1 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 truncate">
                {owner.name}
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                @{owner.username} · {owner.email}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 break-words">
                {labels.ownerAccessToggleLabel}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 break-words">
                {ownerSession.ownerAccessEnabled ? t.nav.ownerOnBadge : t.nav.ownerOffBadge}
              </p>
            </div>
            <button
              type="button"
              disabled={togglingAccess}
              onClick={async () => {
                setTogglingAccess(true);
                try {
                  await onToggleOwnerAccess();
                } finally {
                  setTogglingAccess(false);
                }
              }}
              className={`w-full sm:w-auto min-h-[44px] px-4 py-1.5 inline-flex items-center justify-center gap-2 rounded-full text-xs font-semibold border transition-colors shrink-0 cursor-pointer disabled:opacity-60 ${
                ownerSession.ownerAccessEnabled
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  ownerSession.ownerAccessEnabled ? "bg-emerald-500" : "bg-zinc-400"
                }`}
                aria-hidden="true"
              />
              <span>
                {ownerSession.ownerAccessEnabled ? t.nav.ownerOnBadge : t.nav.ownerOffBadge}
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <Link
              to="/"
              className="flex-1 min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
            >
              <span>{labels.goHomeBtn}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/profile"
              className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-sm font-medium transition-colors"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span>{labels.goProfileBtn}</span>
            </Link>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-100 text-sm font-medium transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{labels.logoutBtn}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const cardHeading =
    view === "forgot"
      ? forgotStep === "new_password"
        ? labels.resetStep3Title
        : labels.resetTitle
      : view === "forgot_setup"
        ? setupForgotStep === "new_code"
          ? labels.resetSetupStep3Title
          : labels.resetSetupTitle
        : labels.title;

  const cardSubtitle =
    view === "forgot"
      ? forgotStep === "identifier"
        ? labels.resetStep1Subtitle
        : forgotStep === "verify_otp"
          ? labels.resetStep2Subtitle
          : labels.resetStep3Subtitle
      : view === "forgot_setup"
        ? setupForgotStep === "confirm"
          ? labels.resetSetupConfirmSubtitle
          : setupForgotStep === "verify_otp"
            ? labels.resetSetupStep2Subtitle
            : labels.resetSetupStep3Subtitle
        : labels.subtitle;

  return (
    <div className="w-full px-4 md:px-6 lg:px-12 py-12 md:py-16 flex items-center justify-center min-w-0">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-8 shadow-xs space-y-5 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 break-words">
            {cardHeading}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
            {cardSubtitle}
          </p>
        </div>

        {view !== "forgot" && view !== "forgot_setup" && (
          <div
            role="tablist"
            className={`grid ${ownerExists ? "grid-cols-1" : "grid-cols-2"} p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === "login"}
              onClick={() => {
                setView("login");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`min-h-[44px] px-3 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                view === "login"
                  ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-2xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
              }`}
            >
              {labels.loginTab}
            </button>
            {!ownerExists && (
              <button
                type="button"
                role="tab"
                aria-selected={view === "create"}
                onClick={() => {
                  setView("create");
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`min-h-[44px] px-3 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  view === "create"
                    ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-2xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                }`}
              >
                {labels.createTab}
              </button>
            )}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-start gap-2.5 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 min-w-0"
          >
            <CheckCircle2
              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span className="flex-1 min-w-0 break-words leading-relaxed">{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2.5 text-xs sm:text-sm text-red-900 dark:text-red-200 min-w-0"
          >
            <AlertCircle
              className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span className="flex-1 min-w-0 break-words leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {view === "login" && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="owner-login-username"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                {labels.usernameLabel}
              </label>
              <input
                id="owner-login-username"
                type="text"
                required
                autoComplete="username"
                disabled={submitting}
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder={labels.usernamePlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="owner-login-password"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                {labels.passwordLabel}
              </label>
              <div className="relative">
                <input
                  id="owner-login-password"
                  type={showLoginPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  disabled={submitting}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder={labels.passwordPlaceholder}
                  className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
                <button
                  type="button"
                  aria-label={showLoginPassword ? labels.hidePasswordAria : labels.showPasswordAria}
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  {showLoginPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <div className="mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setView("forgot");
                    resetForgotFlow();
                    setForgotIdentifier(loginUsername);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer text-left"
                >
                  {labels.forgotPasswordLink}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? labels.loggingInBtn : labels.loginBtn}</span>
            </button>
          </form>
        )}

        {view === "create" && !ownerExists && (
          <form onSubmit={handleCreateSubmit} className="space-y-3.5">
            {serverKeyDetected ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{labels.serverKeyDetectedLabel}</span>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                <KeyRound className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed">{labels.serverKeyMissingNotice}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="owner-reg-name"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
              >
                {labels.nameLabel}
              </label>
              <input
                id="owner-reg-name"
                type="text"
                required
                autoComplete="name"
                disabled={submitting}
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder={labels.namePlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="owner-reg-username"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
              >
                {labels.usernameLabel}
              </label>
              <input
                id="owner-reg-username"
                type="text"
                required
                autoComplete="username"
                disabled={submitting}
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder={labels.usernamePlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="owner-reg-email"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
                >
                  {labels.emailLabel}
                </label>
                <input
                  id="owner-reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  disabled={submitting}
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder={labels.emailPlaceholder}
                  className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="owner-reg-phone"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
                >
                  {labels.phoneLabel}
                </label>
                <input
                  id="owner-reg-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  disabled={submitting}
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder={labels.phonePlaceholder}
                  className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="owner-reg-password"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
              >
                {labels.passwordLabel}
              </label>
              <div className="relative">
                <input
                  id="owner-reg-password"
                  type={showRegPassword ? "text" : "password"}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  disabled={submitting}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder={labels.passwordPlaceholder}
                  className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
                <button
                  type="button"
                  aria-label={showRegPassword ? labels.hidePasswordAria : labels.showPasswordAria}
                  onClick={() => setShowRegPassword((prev) => !prev)}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  {showRegPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="owner-reg-confirm-password"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
              >
                {labels.confirmPasswordLabel}
              </label>
              <input
                id="owner-reg-confirm-password"
                type={showRegPassword ? "text" : "password"}
                required
                minLength={10}
                autoComplete="new-password"
                disabled={submitting}
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                placeholder={labels.confirmPasswordPlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="owner-reg-setup-code"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
              >
                {labels.setupCodeLabel}
              </label>
              <input
                id="owner-reg-setup-code"
                type="password"
                required
                autoComplete="off"
                disabled={submitting}
                value={regSetupCode}
                onChange={(e) => setRegSetupCode(e.target.value)}
                placeholder={labels.setupCodePlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
              />
              <div className="mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSuccessMsg(null);
                    if (!ownerExists) {
                      setErrorMsg(labels.noOwnerForSetupResetMsg);
                      return;
                    }
                    setErrorMsg(null);
                    resetSetupForgotFlow();
                    setView("forgot_setup");
                  }}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer text-left"
                >
                  {labels.forgotSetupCodeLink}
                </button>
              </div>
            </div>

            {!serverKeyDetected && (
              <div>
                <label
                  htmlFor="owner-reg-gemini-key"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
                >
                  {labels.geminiKeyLabel}
                </label>
                <div className="relative">
                  <input
                    id="owner-reg-gemini-key"
                    type={showRegGeminiKey ? "text" : "password"}
                    required
                    autoComplete="off"
                    disabled={submitting}
                    value={regGeminiKey}
                    onChange={(e) => setRegGeminiKey(e.target.value)}
                    placeholder={labels.geminiKeyPlaceholder}
                    className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 font-mono"
                  />
                  <button
                    type="button"
                    aria-label={showRegGeminiKey ? labels.hidePasswordAria : labels.showPasswordAria}
                    onClick={() => setShowRegGeminiKey((prev) => !prev)}
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    {showRegGeminiKey ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? labels.creatingAccountBtn : labels.createAccountBtn}</span>
            </button>
          </form>
        )}

        {view === "forgot" && forgotStep === "identifier" && (
          <form onSubmit={handleForgotIdentifierSubmit} className="space-y-4">
            {!emailConfigured && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200 min-w-0"
              >
                <Mail className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="flex-1 min-w-0 break-words leading-relaxed">{labels.emailNotConfiguredMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="owner-forgot-identifier"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                {labels.identifierLabel}
              </label>
              <input
                id="owner-forgot-identifier"
                type="text"
                required
                autoComplete="username"
                disabled={submitting || !emailConfigured}
                value={forgotIdentifier}
                onChange={(e) => setForgotIdentifier(e.target.value)}
                placeholder={labels.identifierPlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !emailConfigured}
              className="w-full min-h-[44px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? labels.sendingOtpBtn : labels.sendOtpBtn}</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setView("login");
                resetForgotFlow();
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
            >
              {labels.backToLoginLink}
            </button>
          </form>
        )}

        {view === "forgot" && forgotStep === "verify_otp" && (
          <form onSubmit={handleVerifyForgotOtpSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 min-w-0">
              <Mail className="w-4 h-4 text-zinc-500 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-zinc-500 dark:text-zinc-400">{labels.otpSentToLabel} </span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-mono break-all">
                  {forgotMaskedEmail}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="owner-forgot-otp"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                {labels.otpCodeLabel}
              </label>
              <input
                id="owner-forgot-otp"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoComplete="one-time-code"
                disabled={submitting}
                value={forgotOtp}
                onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder={labels.otpCodePlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base tracking-[0.25em] text-center font-mono text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || forgotOtp.length !== 6}
              className="w-full min-h-[44px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? labels.verifyingOtpBtn : labels.verifyOtpBtn}</span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={submitting || resendingOtp || forgotResendSeconds > 0}
                onClick={() => void handleRequestForgotOtp(true)}
                className="min-h-[44px] inline-flex items-center px-1 text-xs font-medium text-red-600 dark:text-red-400 hover:underline disabled:text-zinc-400 dark:disabled:text-zinc-500 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
              >
                {forgotResendSeconds > 0
                  ? labels.resendCountdownLabel.replace("{seconds}", String(forgotResendSeconds))
                  : labels.resendOtpBtn}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setView("login");
                  resetForgotFlow();
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className="min-h-[44px] inline-flex items-center px-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
              >
                {labels.backToLoginLink}
              </button>
            </div>
          </form>
        )}

        {view === "forgot" && forgotStep === "new_password" && (
          <form onSubmit={handleCompleteForgotPasswordSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="owner-reset-password"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
              >
                {labels.newPasswordLabel}
              </label>
              <div className="relative">
                <input
                  id="owner-reset-password"
                  type={showResetPassword ? "text" : "password"}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  disabled={submitting}
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder={labels.passwordPlaceholder}
                  className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
                <button
                  type="button"
                  aria-label={showResetPassword ? labels.hidePasswordAria : labels.showPasswordAria}
                  onClick={() => setShowResetPassword((prev) => !prev)}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  {showResetPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="owner-reset-confirm"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
              >
                {labels.confirmPasswordLabel}
              </label>
              <input
                id="owner-reset-confirm"
                type={showResetPassword ? "text" : "password"}
                required
                minLength={10}
                autoComplete="new-password"
                disabled={submitting}
                value={resetConfirmPassword}
                onChange={(e) => setResetConfirmPassword(e.target.value)}
                placeholder={labels.confirmPasswordPlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? labels.creatingNewPasswordBtn : labels.createNewPasswordBtn}</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setView("login");
                resetForgotFlow();
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
            >
              {labels.backToLoginLink}
            </button>
          </form>
        )}

        {view === "forgot_setup" && setupForgotStep === "confirm" && (
          <div className="space-y-4">
            {!emailConfigured && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200 min-w-0"
              >
                <Mail className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="flex-1 min-w-0 break-words leading-relaxed">{labels.emailNotConfiguredMsg}</span>
              </div>
            )}

            <button
              type="button"
              disabled={submitting || !emailConfigured}
              onClick={() => void handleRequestSetupForgotOtp(false)}
              className="w-full min-h-[44px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? labels.sendingOtpBtn : labels.sendOtpBtn}</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setView(ownerExists ? "login" : "create");
                resetSetupForgotFlow();
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
            >
              {ownerExists ? labels.backToLoginLink : labels.backToCreateAccountLink}
            </button>
          </div>
        )}

        {view === "forgot_setup" && setupForgotStep === "verify_otp" && (
          <form onSubmit={handleVerifySetupForgotOtpSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 min-w-0">
              <Mail className="w-4 h-4 text-zinc-500 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-zinc-500 dark:text-zinc-400">{labels.otpSentToLabel} </span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-mono break-all">
                  {setupForgotMaskedEmail}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="owner-setup-forgot-otp"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                {labels.otpCodeLabel}
              </label>
              <input
                id="owner-setup-forgot-otp"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoComplete="one-time-code"
                disabled={submitting}
                value={setupForgotOtp}
                onChange={(e) => setSetupForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder={labels.otpCodePlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base tracking-[0.25em] text-center font-mono text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || setupForgotOtp.length !== 6}
              className="w-full min-h-[44px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? labels.verifyingOtpBtn : labels.verifyOtpBtn}</span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={submitting || resendingOtp || setupForgotResendSeconds > 0}
                onClick={() => void handleRequestSetupForgotOtp(true)}
                className="min-h-[44px] inline-flex items-center px-1 text-xs font-medium text-red-600 dark:text-red-400 hover:underline disabled:text-zinc-400 dark:disabled:text-zinc-500 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
              >
                {setupForgotResendSeconds > 0
                  ? labels.resendCountdownLabel.replace(
                      "{seconds}",
                      String(setupForgotResendSeconds)
                    )
                  : labels.resendOtpBtn}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setView(ownerExists ? "login" : "create");
                  resetSetupForgotFlow();
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className="min-h-[44px] inline-flex items-center px-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
              >
                {ownerExists ? labels.backToLoginLink : labels.backToCreateAccountLink}
              </button>
            </div>
          </form>
        )}

        {view === "forgot_setup" && setupForgotStep === "new_code" && (
          <form onSubmit={handleCompleteSetupForgotSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="owner-reset-setup-new"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
              >
                {labels.newSetupCodeLabel}
              </label>
              <div className="relative">
                <input
                  id="owner-reset-setup-new"
                  type={showResetSetupCode ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="off"
                  disabled={submitting}
                  value={resetNewSetupCode}
                  onChange={(e) => setResetNewSetupCode(e.target.value)}
                  placeholder={labels.newSetupCodePlaceholder}
                  className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
                <button
                  type="button"
                  aria-label={
                    showResetSetupCode ? labels.hidePasswordAria : labels.showPasswordAria
                  }
                  onClick={() => setShowResetSetupCode((prev) => !prev)}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  {showResetSetupCode ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="owner-reset-setup-confirm"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1"
              >
                {labels.confirmSetupCodeLabel}
              </label>
              <input
                id="owner-reset-setup-confirm"
                type={showResetSetupCode ? "text" : "password"}
                required
                minLength={6}
                autoComplete="off"
                disabled={submitting}
                value={resetConfirmSetupCode}
                onChange={(e) => setResetConfirmSetupCode(e.target.value)}
                placeholder={labels.confirmSetupCodePlaceholder}
                className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? labels.savingNewSetupCodeBtn : labels.saveNewSetupCodeBtn}</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setView(ownerExists ? "login" : "create");
                resetSetupForgotFlow();
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
            >
              {ownerExists ? labels.backToLoginLink : labels.backToCreateAccountLink}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
