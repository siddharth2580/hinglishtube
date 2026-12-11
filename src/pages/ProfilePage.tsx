import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import type { TranslationContent } from "../i18n";
import type { OwnerProfile, OwnerSessionState } from "../types";
import { NotFoundPage } from "./NotFoundPage";

interface ProfilePageProps {
  t: TranslationContent;
  ownerSession: OwnerSessionState;
  onSessionUpdate: (next: OwnerSessionState) => void;
  onToggleOwnerAccess: (nextEnabled?: boolean) => Promise<void>;
  onLogout: () => Promise<void>;
  onLoggedOutEverywhere: () => void;
  onOwnerKeyUpdated: () => void;
  onAccountDeleted: () => void;
  onToast: (message: string, tone?: "default" | "error") => void;
}

type CardOtpFlowStep = "idle" | "confirm" | "verify_otp" | "new_value";

function getOwnerInitials(name?: string, username?: string): string {
  const source = (name || username || "O").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function ProfilePage({
  t,
  ownerSession,
  onSessionUpdate,
  onToggleOwnerAccess,
  onLogout,
  onLoggedOutEverywhere,
  onOwnerKeyUpdated,
  onAccountDeleted,
  onToast,
}: ProfilePageProps) {
  const labels = t.profile;

  const [hasServerKey, setHasServerKey] = useState<boolean>(
    Boolean(ownerSession.hasServerKey)
  );
  const [hasSetupCodeOverride, setHasSetupCodeOverride] = useState(false);
  const [hasSetupCode, setHasSetupCode] = useState(true);
  const [emailConfigured, setEmailConfigured] = useState(true);

  // 1. Personal details
  const [name, setName] = useState(ownerSession.owner?.name ?? "");
  const [username, setUsername] = useState(ownerSession.owner?.username ?? "");
  const [phone, setPhone] = useState(ownerSession.owner?.phone ?? "");
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsSuccess, setDetailsSuccess] = useState<string | null>(null);

  // Email subsection inside Personal details
  const [editingEmail, setEditingEmail] = useState(false);
  const [emailCurrentPassword, setEmailCurrentPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [showEmailPassword, setShowEmailPassword] = useState(false);
  const [emailOtpPending, setEmailOtpPending] = useState(false);
  const [emailMaskedTarget, setEmailMaskedTarget] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailResendSeconds, setEmailResendSeconds] = useState(0);
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [verifyingEmailOtp, setVerifyingEmailOtp] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);

  // 2. Password card + Forgot password OTP flow
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [showPwFields, setShowPwFields] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const [pwForgotStep, setPwForgotStep] = useState<CardOtpFlowStep>("idle");
  const [pwForgotMaskedEmail, setPwForgotMaskedEmail] = useState("");
  const [pwForgotOtp, setPwForgotOtp] = useState("");
  const [pwForgotResendSeconds, setPwForgotResendSeconds] = useState(0);
  const [pwForgotNew, setPwForgotNew] = useState("");
  const [pwForgotConfirm, setPwForgotConfirm] = useState("");
  const [showPwForgotFields, setShowPwForgotFields] = useState(false);
  const [pwForgotBusy, setPwForgotBusy] = useState(false);

  // 3. API key card
  const [editingApiKey, setEditingApiKey] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [savingApiKey, setSavingApiKey] = useState(false);
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);
  const [apiKeySuccess, setApiKeySuccess] = useState<string | null>(null);

  // 4. Setup code card + Forgot setup code OTP flow
  const [setupCurrentPassword, setSetupCurrentPassword] = useState("");
  const [setupNewCode, setSetupNewCode] = useState("");
  const [setupConfirmCode, setSetupConfirmCode] = useState("");
  const [showSetupFields, setShowSetupFields] = useState(false);
  const [savingSetupCode, setSavingSetupCode] = useState(false);
  const [setupCodeError, setSetupCodeError] = useState<string | null>(null);
  const [setupCodeSuccess, setSetupCodeSuccess] = useState<string | null>(null);

  const [setupForgotStep, setSetupForgotStep] = useState<CardOtpFlowStep>("idle");
  const [setupForgotMaskedEmail, setSetupForgotMaskedEmail] = useState("");
  const [setupForgotOtp, setSetupForgotOtp] = useState("");
  const [setupForgotResendSeconds, setSetupForgotResendSeconds] = useState(0);
  const [setupForgotNew, setSetupForgotNew] = useState("");
  const [setupForgotConfirm, setSetupForgotConfirm] = useState("");
  const [showSetupForgotFields, setShowSetupForgotFields] = useState(false);
  const [setupForgotBusy, setSetupForgotBusy] = useState(false);

  // Header actions / Sessions
  const [togglingAccess, setTogglingAccess] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  // 5. Danger zone
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!ownerSession.owner) return;
    setName(ownerSession.owner.name);
    setUsername(ownerSession.owner.username);
    setPhone(ownerSession.owner.phone);
    if (typeof ownerSession.hasServerKey === "boolean") {
      setHasServerKey(ownerSession.hasServerKey);
    }
  }, [ownerSession.owner, ownerSession.hasServerKey]);

  useEffect(() => {
    if (!ownerSession.loggedIn) return;
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const res = await fetch("/api/owner/profile", {
          method: "GET",
          credentials: "same-origin",
        });
        if (cancelled) return;
        if (res.status === 401) {
          onLoggedOutEverywhere();
          return;
        }
        if (!res.ok) return;

        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          owner?: OwnerProfile;
          ownerAccessEnabled?: boolean;
          hasServerKey?: boolean;
          hasSetupCodeOverride?: boolean;
          hasSetupCode?: boolean;
          emailConfigured?: boolean;
        };

        if (data.ok && data.owner) {
          setHasServerKey(Boolean(data.hasServerKey));
          setHasSetupCodeOverride(Boolean(data.hasSetupCodeOverride));
          setHasSetupCode(data.hasSetupCode !== false);
          setEmailConfigured(data.emailConfigured !== false);
          onSessionUpdate({
            loading: false,
            loggedIn: true,
            owner: data.owner,
            ownerAccessEnabled: Boolean(data.ownerAccessEnabled),
            hasServerKey: Boolean(data.hasServerKey),
          });
        }
      } catch {
        // Keep current session state on transient network error
      }
    };

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [ownerSession.loggedIn]);

  useEffect(() => {
    if (emailResendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setEmailResendSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [emailResendSeconds]);

  useEffect(() => {
    if (pwForgotResendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setPwForgotResendSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pwForgotResendSeconds]);

  useEffect(() => {
    if (setupForgotResendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setSetupForgotResendSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [setupForgotResendSeconds]);

  if (ownerSession.loading) {
    return (
      <div className="w-full px-4 md:px-6 lg:px-12 py-24 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-zinc-400 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (!ownerSession.loggedIn || !ownerSession.owner) {
    return <NotFoundPage t={t} />;
  }

  const owner = ownerSession.owner;

  const resetPwForgotFlow = () => {
    setPwForgotStep("idle");
    setPwForgotMaskedEmail("");
    setPwForgotOtp("");
    setPwForgotResendSeconds(0);
    setPwForgotNew("");
    setPwForgotConfirm("");
    setShowPwForgotFields(false);
  };

  const resetSetupForgotFlow = () => {
    setSetupForgotStep("idle");
    setSetupForgotMaskedEmail("");
    setSetupForgotOtp("");
    setSetupForgotResendSeconds(0);
    setSetupForgotNew("");
    setSetupForgotConfirm("");
    setShowSetupForgotFields(false);
  };

  const handleSaveDetails = async (e: FormEvent) => {
    e.preventDefault();
    setDetailsError(null);
    setDetailsSuccess(null);
    setSavingDetails(true);

    try {
      const res = await fetch("/api/owner/profile", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          phone: phone.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        owner?: OwnerProfile;
        error?: string;
      };

      if (res.status === 401) {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok && data.owner) {
        onSessionUpdate({
          ...ownerSession,
          owner: data.owner,
        });
        setDetailsSuccess(labels.detailsSavedToast);
        onToast(labels.detailsSavedToast);
        return;
      }

      setDetailsError(data.error || labels.networkError);
    } catch {
      setDetailsError(labels.networkError);
    } finally {
      setSavingDetails(false);
    }
  };

  const handleRequestEmailOtp = async () => {
    setEmailError(null);
    setEmailSuccess(null);

    if (!emailConfigured) {
      setEmailError(labels.emailNotConfiguredMsg);
      return;
    }

    setSendingEmailOtp(true);
    try {
      const res = await fetch("/api/owner/profile/email/request-otp", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          currentPassword: emailCurrentPassword,
          newEmail: newEmail.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        maskedEmail?: string;
        resendAfterSeconds?: number;
        retryAfterSeconds?: number;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.status === 503 || data.errorCode === "EMAIL_NOT_CONFIGURED") {
        setEmailConfigured(false);
        setEmailError(data.error || labels.emailNotConfiguredMsg);
        return;
      }

      if (data.errorCode === "OTP_COOLDOWN" && typeof data.retryAfterSeconds === "number") {
        setEmailResendSeconds(data.retryAfterSeconds);
        setEmailError(data.error || labels.networkError);
        return;
      }

      if (res.ok && data.ok) {
        setEmailOtpPending(true);
        setEmailMaskedTarget(data.maskedEmail || newEmail.trim());
        setEmailOtp("");
        setEmailResendSeconds(
          typeof data.resendAfterSeconds === "number" ? data.resendAfterSeconds : 60
        );
        return;
      }

      setEmailError(data.error || labels.networkError);
    } catch {
      setEmailError(labels.networkError);
    } finally {
      setSendingEmailOtp(false);
    }
  };

  const handleRequestEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await handleRequestEmailOtp();
  };

  const handleConfirmEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setEmailSuccess(null);
    setVerifyingEmailOtp(true);

    try {
      const res = await fetch("/api/owner/profile/email/confirm", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          otp: emailOtp.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        owner?: OwnerProfile;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok && data.owner) {
        setEditingEmail(false);
        setEmailOtpPending(false);
        setEmailOtp("");
        setEmailCurrentPassword("");
        setNewEmail("");
        setEmailMaskedTarget("");
        setEmailResendSeconds(0);
        onSessionUpdate({
          ...ownerSession,
          owner: data.owner,
        });
        setEmailSuccess(labels.emailUpdatedToast);
        onToast(labels.emailUpdatedToast);
        return;
      }

      setEmailError(data.error || labels.networkError);
    } catch {
      setEmailError(labels.networkError);
    } finally {
      setVerifyingEmailOtp(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (pwNew.length < 10) {
      setPasswordError(labels.passwordMinError);
      return;
    }
    if (pwNew !== pwConfirm) {
      setPasswordError(labels.passwordMismatchError);
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/owner/profile/password", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          currentPassword: pwCurrent,
          newPassword: pwNew,
          confirmPassword: pwConfirm,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok) {
        setPwCurrent("");
        setPwNew("");
        setPwConfirm("");
        setPasswordSuccess(labels.passwordUpdatedToast);
        onToast(labels.passwordUpdatedToast);
        return;
      }

      setPasswordError(data.error || labels.networkError);
    } catch {
      setPasswordError(labels.networkError);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRequestPwForgotOtp = async () => {
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!emailConfigured) {
      setPasswordError(labels.emailNotConfiguredMsg);
      return;
    }

    setPwForgotBusy(true);
    try {
      const res = await fetch("/api/owner/profile/forgot-password/request", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({}),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        maskedEmail?: string;
        resendAfterSeconds?: number;
        retryAfterSeconds?: number;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.status === 503 || data.errorCode === "EMAIL_NOT_CONFIGURED") {
        setEmailConfigured(false);
        setPasswordError(data.error || labels.emailNotConfiguredMsg);
        return;
      }

      if (data.errorCode === "OTP_COOLDOWN" && typeof data.retryAfterSeconds === "number") {
        setPwForgotResendSeconds(data.retryAfterSeconds);
        setPasswordError(data.error || labels.networkError);
        return;
      }

      if (res.ok && data.ok) {
        setPwForgotMaskedEmail(data.maskedEmail || owner.email);
        setPwForgotOtp("");
        setPwForgotResendSeconds(
          typeof data.resendAfterSeconds === "number" ? data.resendAfterSeconds : 60
        );
        setPwForgotStep("verify_otp");
        return;
      }

      setPasswordError(data.error || labels.networkError);
    } catch {
      setPasswordError(labels.networkError);
    } finally {
      setPwForgotBusy(false);
    }
  };

  const handleVerifyPwForgotOtp = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);
    setPwForgotBusy(true);

    try {
      const res = await fetch("/api/owner/profile/forgot-password/verify-otp", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          otp: pwForgotOtp.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok) {
        setPwForgotOtp("");
        setPwForgotStep("new_value");
        return;
      }

      setPasswordError(data.error || labels.networkError);
    } catch {
      setPasswordError(labels.networkError);
    } finally {
      setPwForgotBusy(false);
    }
  };

  const handleCompletePwForgot = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (pwForgotNew.length < 10) {
      setPasswordError(labels.passwordMinError);
      return;
    }
    if (pwForgotNew !== pwForgotConfirm) {
      setPasswordError(labels.passwordMismatchError);
      return;
    }

    setPwForgotBusy(true);
    try {
      const res = await fetch("/api/owner/profile/forgot-password/complete", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          newPassword: pwForgotNew,
          confirmPassword: pwForgotConfirm,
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

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok && data.owner) {
        setPwCurrent("");
        setPwNew("");
        setPwConfirm("");
        resetPwForgotFlow();
        onSessionUpdate({
          loading: false,
          loggedIn: true,
          owner: data.owner,
          ownerAccessEnabled: Boolean(data.ownerAccessEnabled),
          hasServerKey: Boolean(data.hasServerKey),
        });
        setPasswordSuccess(labels.resetPasswordSuccessToast);
        onToast(labels.resetPasswordSuccessToast);
        return;
      }

      setPasswordError(data.error || labels.networkError);
    } catch {
      setPasswordError(labels.networkError);
    } finally {
      setPwForgotBusy(false);
    }
  };

  const handleSaveApiKey = async (e: FormEvent) => {
    e.preventDefault();
    setApiKeyError(null);
    setApiKeySuccess(null);
    setSavingApiKey(true);

    try {
      const res = await fetch("/api/owner/profile/key", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          apiKey: apiKeyInput.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        hasServerKey?: boolean;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok) {
        setHasServerKey(true);
        setApiKeyInput("");
        setShowApiKeyInput(false);
        setEditingApiKey(false);
        setApiKeySuccess(labels.apiKeyUpdatedToast);
        onOwnerKeyUpdated();
        onToast(labels.apiKeyUpdatedToast);
        return;
      }

      setApiKeyError(data.error || labels.networkError);
    } catch {
      setApiKeyError(labels.networkError);
    } finally {
      setSavingApiKey(false);
    }
  };

  const handleChangeSetupCode = async (e: FormEvent) => {
    e.preventDefault();
    setSetupCodeError(null);
    setSetupCodeSuccess(null);

    if (setupNewCode.trim().length < 6) {
      setSetupCodeError(labels.setupCodeMinError);
      return;
    }
    if (setupNewCode.trim() !== setupConfirmCode.trim()) {
      setSetupCodeError(labels.setupCodeMismatchError);
      return;
    }

    setSavingSetupCode(true);
    try {
      const res = await fetch("/api/owner/profile/setup-code", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          currentPassword: setupCurrentPassword,
          newSetupCode: setupNewCode.trim(),
          confirmSetupCode: setupConfirmCode.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        hasSetupCodeOverride?: boolean;
        hasSetupCode?: boolean;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok) {
        setHasSetupCodeOverride(Boolean(data.hasSetupCodeOverride));
        setHasSetupCode(data.hasSetupCode !== false);
        setSetupCurrentPassword("");
        setSetupNewCode("");
        setSetupConfirmCode("");
        setSetupCodeSuccess(labels.setupCodeUpdatedToast);
        onToast(labels.setupCodeUpdatedToast);
        return;
      }

      setSetupCodeError(data.error || labels.networkError);
    } catch {
      setSetupCodeError(labels.networkError);
    } finally {
      setSavingSetupCode(false);
    }
  };

  const handleRequestSetupForgotOtp = async () => {
    setSetupCodeError(null);
    setSetupCodeSuccess(null);

    if (!emailConfigured) {
      setSetupCodeError(labels.emailNotConfiguredMsg);
      return;
    }

    setSetupForgotBusy(true);
    try {
      const res = await fetch("/api/owner/profile/setup-code/forgot/request", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({}),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        maskedEmail?: string;
        resendAfterSeconds?: number;
        retryAfterSeconds?: number;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.status === 503 || data.errorCode === "EMAIL_NOT_CONFIGURED") {
        setEmailConfigured(false);
        setSetupCodeError(data.error || labels.emailNotConfiguredMsg);
        return;
      }

      if (data.errorCode === "OTP_COOLDOWN" && typeof data.retryAfterSeconds === "number") {
        setSetupForgotResendSeconds(data.retryAfterSeconds);
        setSetupCodeError(data.error || labels.networkError);
        return;
      }

      if (res.ok && data.ok) {
        setSetupForgotMaskedEmail(data.maskedEmail || owner.email);
        setSetupForgotOtp("");
        setSetupForgotResendSeconds(
          typeof data.resendAfterSeconds === "number" ? data.resendAfterSeconds : 60
        );
        setSetupForgotStep("verify_otp");
        return;
      }

      setSetupCodeError(data.error || labels.networkError);
    } catch {
      setSetupCodeError(labels.networkError);
    } finally {
      setSetupForgotBusy(false);
    }
  };

  const handleVerifySetupForgotOtp = async (e: FormEvent) => {
    e.preventDefault();
    setSetupCodeError(null);
    setSetupCodeSuccess(null);
    setSetupForgotBusy(true);

    try {
      const res = await fetch("/api/owner/profile/setup-code/forgot/verify-otp", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          otp: setupForgotOtp.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok) {
        setSetupForgotOtp("");
        setSetupForgotStep("new_value");
        return;
      }

      setSetupCodeError(data.error || labels.networkError);
    } catch {
      setSetupCodeError(labels.networkError);
    } finally {
      setSetupForgotBusy(false);
    }
  };

  const handleCompleteSetupForgot = async (e: FormEvent) => {
    e.preventDefault();
    setSetupCodeError(null);
    setSetupCodeSuccess(null);

    if (setupForgotNew.trim().length < 6) {
      setSetupCodeError(labels.setupCodeMinError);
      return;
    }
    if (setupForgotNew.trim() !== setupForgotConfirm.trim()) {
      setSetupCodeError(labels.setupCodeMismatchError);
      return;
    }

    setSetupForgotBusy(true);
    try {
      const res = await fetch("/api/owner/profile/setup-code/forgot/complete", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          newSetupCode: setupForgotNew.trim(),
          confirmSetupCode: setupForgotConfirm.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        hasSetupCodeOverride?: boolean;
        hasSetupCode?: boolean;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok) {
        setHasSetupCodeOverride(Boolean(data.hasSetupCodeOverride));
        setHasSetupCode(data.hasSetupCode !== false);
        setSetupCurrentPassword("");
        setSetupNewCode("");
        setSetupConfirmCode("");
        resetSetupForgotFlow();
        setSetupCodeSuccess(labels.setupCodeResetSuccessToast);
        onToast(labels.setupCodeResetSuccessToast);
        return;
      }

      setSetupCodeError(data.error || labels.networkError);
    } catch {
      setSetupCodeError(labels.networkError);
    } finally {
      setSetupForgotBusy(false);
    }
  };

  const handleLogoutAll = async () => {
    setSessionsError(null);
    setLoggingOutAll(true);
    try {
      const res = await fetch("/api/owner/logout-all", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({}),
      });

      if (res.status === 401 || res.ok) {
        onToast(labels.loggedOutAllToast);
        onLoggedOutEverywhere();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setSessionsError(data.error || labels.networkError);
    } catch {
      setSessionsError(labels.networkError);
    } finally {
      setLoggingOutAll(false);
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    setDeleteError(null);

    if (deleteConfirmText.trim() !== "DELETE") {
      setDeleteError(labels.deleteConfirmMismatchError);
      return;
    }

    setDeletingAccount(true);
    try {
      const res = await fetch("/api/owner/delete-account", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "HinglishTube",
        },
        body: JSON.stringify({
          currentPassword: deletePassword,
          confirmationText: deleteConfirmText.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        errorCode?: string;
      };

      if (res.status === 401 && data.errorCode === "AUTH_REQUIRED") {
        onLoggedOutEverywhere();
        return;
      }

      if (res.ok && data.ok) {
        setDeletePassword("");
        setDeleteConfirmText("");
        onToast(labels.accountDeletedToast);
        onAccountDeleted();
        return;
      }

      setDeleteError(data.error || labels.networkError);
    } catch {
      setDeleteError(labels.networkError);
    } finally {
      setDeletingAccount(false);
    }
  };

  const setupStatusLabel = hasSetupCodeOverride
    ? labels.setupCodeStatusOverride
    : hasSetupCode
      ? labels.setupCodeStatusEnv
      : labels.setupCodeStatusMissing;

  const setupStatusPositive = hasSetupCodeOverride || hasSetupCode;

  return (
    <div className="w-full px-4 md:px-6 lg:px-12 pt-8 md:pt-10 pb-12 md:pb-16 min-w-0 space-y-6">
      {/* Page Header */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            {labels.pageTitle}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
            {labels.pageSubtitle}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void onLogout()}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{labels.logoutBtn}</span>
          </button>

          <button
            type="button"
            disabled={loggingOutAll}
            onClick={() => void handleLogoutAll()}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {loggingOutAll ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{loggingOutAll ? labels.loggingOutAllBtn : labels.logoutAllBtn}</span>
          </button>
        </div>
      </header>

      {sessionsError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs sm:text-sm text-red-900 dark:text-red-200"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
          <span>{sessionsError}</span>
        </div>
      )}

      {/* Identity Strip */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-full bg-red-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
            {getOwnerInitials(owner.name, owner.username)}
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold text-zinc-950 dark:text-zinc-50 truncate">
              {owner.name}
            </p>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 truncate">
              {owner.email} · @{owner.username}
            </p>
          </div>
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
          className={`w-full sm:w-auto min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 shrink-0 ${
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
            {labels.ownerAccessLabel}:{" "}
            {ownerSession.ownerAccessEnabled ? t.nav.ownerOnBadge : t.nav.ownerOffBadge}
          </span>
        </button>
      </div>

      {/* Main 2-column grid (single column with 24px gap below lg) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start min-w-0">
        {/* LEFT COLUMN */}
        <div className="space-y-6 min-w-0">
          {/* Card 1: Personal details (Name, Username, Email, Phone) */}
          <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-8 shadow-xs space-y-6 min-w-0">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
              <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                {labels.detailsHeading}
              </h2>
            </div>

            {detailsSuccess && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{detailsSuccess}</span>
              </div>
            )}

            {detailsError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs sm:text-sm text-red-900 dark:text-red-200"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <span>{detailsError}</span>
              </div>
            )}

            <form onSubmit={handleSaveDetails} className="space-y-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  {labels.nameLabel}
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  disabled={savingDetails}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-username"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  {labels.usernameLabel}
                </label>
                <input
                  id="profile-username"
                  type="text"
                  required
                  disabled={savingDetails}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  {labels.phoneLabel}
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  required
                  disabled={savingDetails}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={savingDetails}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingDetails && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>{savingDetails ? labels.savingDetailsBtn : labels.saveDetailsBtn}</span>
                </button>
              </div>
            </form>

            {/* Email section inside Personal details */}
            <div className="pt-6 border-t border-zinc-200 dark:border-zinc-800 space-y-4 min-w-0">
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 min-w-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      {labels.emailHeading}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1 break-all">
                    {labels.currentEmailLabel}{" "}
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {owner.email}
                    </span>
                  </p>
                </div>

                {!editingEmail && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEmail(true);
                      setEmailError(null);
                      setEmailSuccess(null);
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 inline-flex items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {labels.changeEmailBtn}
                  </button>
                )}
              </div>

              {emailSuccess && (
                <div
                  role="status"
                  className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 min-w-0"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 break-words">{emailSuccess}</span>
                </div>
              )}

              {emailError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs sm:text-sm text-red-900 dark:text-red-200 min-w-0"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 break-words">{emailError}</span>
                </div>
              )}

              {editingEmail && !emailConfigured && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex items-center gap-2 text-xs sm:text-sm text-amber-900 dark:text-amber-200 min-w-0"
                >
                  <Mail className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 break-words">{labels.emailNotConfiguredMsg}</span>
                </div>
              )}

              {editingEmail && !emailOtpPending && (
                <form onSubmit={handleRequestEmailSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="profile-email-password"
                      className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                    >
                      {labels.currentPasswordLabel}
                    </label>
                    <div className="relative">
                      <input
                        id="profile-email-password"
                        type={showEmailPassword ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        disabled={sendingEmailOtp || !emailConfigured}
                        value={emailCurrentPassword}
                        onChange={(e) => setEmailCurrentPassword(e.target.value)}
                        className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 disabled:opacity-60"
                      />
                      <button
                        type="button"
                        aria-label={
                          showEmailPassword ? labels.hidePasswordAria : labels.showPasswordAria
                        }
                        onClick={() => setShowEmailPassword((prev) => !prev)}
                        className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                      >
                        {showEmailPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-new-email"
                      className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                    >
                      {labels.newEmailLabel}
                    </label>
                    <input
                      id="profile-new-email"
                      type="email"
                      required
                      autoComplete="email"
                      disabled={sendingEmailOtp || !emailConfigured}
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder={labels.newEmailPlaceholder}
                      className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 disabled:opacity-60"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                    <button
                      type="submit"
                      disabled={sendingEmailOtp || !emailConfigured}
                      className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {sendingEmailOtp && (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      )}
                      <span>
                        {sendingEmailOtp ? labels.sendingEmailOtpBtn : labels.sendEmailOtpBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={sendingEmailOtp}
                      onClick={() => {
                        setEditingEmail(false);
                        setEmailCurrentPassword("");
                        setNewEmail("");
                        setEmailError(null);
                      }}
                      className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
                    >
                      {labels.cancelEmailChangeBtn}
                    </button>
                  </div>
                </form>
              )}

              {editingEmail && emailOtpPending && (
                <form onSubmit={handleConfirmEmailSubmit} className="space-y-4">
                  <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 break-words">
                    {labels.emailOtpSentLabel.replace("{email}", emailMaskedTarget)}
                  </p>

                  <div>
                    <label
                      htmlFor="profile-email-otp"
                      className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                    >
                      {labels.emailOtpCodeLabel}
                    </label>
                    <input
                      id="profile-email-otp"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      autoComplete="one-time-code"
                      disabled={verifyingEmailOtp}
                      value={emailOtp}
                      onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="123456"
                      className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base tracking-[0.25em] text-center font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                    <button
                      type="submit"
                      disabled={verifyingEmailOtp || emailOtp.length !== 6}
                      className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {verifyingEmailOtp && (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      )}
                      <span>
                        {verifyingEmailOtp ? labels.verifyingEmailOtpBtn : labels.verifyEmailOtpBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={sendingEmailOtp || verifyingEmailOtp || emailResendSeconds > 0}
                      onClick={() => void handleRequestEmailOtp()}
                      className="w-full sm:w-auto min-h-[44px] px-3 inline-flex items-center justify-center text-xs font-semibold text-red-600 dark:text-red-400 hover:underline disabled:text-zinc-400 dark:disabled:text-zinc-500 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
                    >
                      {emailResendSeconds > 0
                        ? labels.resendCountdownLabel.replace("{seconds}", String(emailResendSeconds))
                        : labels.resendOtpBtn}
                    </button>

                    <button
                      type="button"
                      disabled={verifyingEmailOtp}
                      onClick={() => {
                        setEditingEmail(false);
                        setEmailOtpPending(false);
                        setEmailOtp("");
                        setEmailCurrentPassword("");
                        setEmailResendSeconds(0);
                        setEmailError(null);
                      }}
                      className="w-full sm:w-auto min-h-[44px] px-3 inline-flex items-center justify-center text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      {labels.cancelEmailChangeBtn}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>

          {/* Card 2: Password + Forgot password OTP flow */}
          <section className="min-w-0 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Lock className="w-5 h-5 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
              <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 break-words">
                {labels.passwordHeading}
              </h2>
            </div>

            {passwordSuccess && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 min-w-0"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{passwordSuccess}</span>
              </div>
            )}

            {passwordError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs sm:text-sm text-red-900 dark:text-red-200 min-w-0"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{passwordError}</span>
              </div>
            )}

            {pwForgotStep === "idle" && (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label
                    htmlFor="profile-pw-current"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.currentPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="profile-pw-current"
                      type={showPwFields ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      disabled={savingPassword}
                      value={pwCurrent}
                      onChange={(e) => setPwCurrent(e.target.value)}
                      className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                    />
                    <button
                      type="button"
                      aria-label={showPwFields ? labels.hidePasswordAria : labels.showPasswordAria}
                      onClick={() => setShowPwFields((prev) => !prev)}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      {showPwFields ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-pw-new"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.newPasswordLabel}
                  </label>
                  <input
                    id="profile-pw-new"
                    type={showPwFields ? "text" : "password"}
                    required
                    minLength={10}
                    autoComplete="new-password"
                    disabled={savingPassword}
                    value={pwNew}
                    onChange={(e) => setPwNew(e.target.value)}
                    className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-pw-confirm"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.confirmNewPasswordLabel}
                  </label>
                  <input
                    id="profile-pw-confirm"
                    type={showPwFields ? "text" : "password"}
                    required
                    minLength={10}
                    autoComplete="new-password"
                    disabled={savingPassword}
                    value={pwConfirm}
                    onChange={(e) => setPwConfirm(e.target.value)}
                    className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                  <div className="mt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPasswordError(null);
                        setPasswordSuccess(null);
                        setPwForgotStep("confirm");
                      }}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer text-left"
                    >
                      {labels.forgotPasswordLink}
                    </button>
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {savingPassword && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {savingPassword ? labels.changingPasswordBtn : labels.changePasswordBtn}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {pwForgotStep === "confirm" && (
              <div className="space-y-4">
                {!emailConfigured && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex items-center gap-2 text-xs sm:text-sm text-amber-900 dark:text-amber-200 min-w-0"
                  >
                    <Mail className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 flex-1 break-words">{labels.emailNotConfiguredMsg}</span>
                  </div>
                )}

                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                  {labels.forgotPwConfirmPrompt}
                </p>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                  <button
                    type="button"
                    disabled={pwForgotBusy || !emailConfigured}
                    onClick={() => void handleRequestPwForgotOtp()}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {pwForgotBusy && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>{pwForgotBusy ? labels.sendingOtpBtn : labels.sendOtpBtn}</span>
                  </button>

                  <button
                    type="button"
                    disabled={pwForgotBusy}
                    onClick={() => {
                      resetPwForgotFlow();
                      setPasswordError(null);
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
                  >
                    {labels.cancelForgotBtn}
                  </button>
                </div>
              </div>
            )}

            {pwForgotStep === "verify_otp" && (
              <form onSubmit={handleVerifyPwForgotOtp} className="space-y-4">
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 min-w-0">
                  <Mail className="w-4 h-4 text-zinc-500 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1 break-words">
                    <span className="text-zinc-500 dark:text-zinc-400">{labels.otpSentToLabel} </span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-mono break-all">
                      {pwForgotMaskedEmail}
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-pw-forgot-otp"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.otpCodeLabel}
                  </label>
                  <input
                    id="profile-pw-forgot-otp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    autoComplete="one-time-code"
                    disabled={pwForgotBusy}
                    value={pwForgotOtp}
                    onChange={(e) => setPwForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder={labels.otpCodePlaceholder}
                    className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base tracking-[0.25em] text-center font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                  <button
                    type="submit"
                    disabled={pwForgotBusy || pwForgotOtp.length !== 6}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {pwForgotBusy && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>{pwForgotBusy ? labels.verifyingOtpBtn : labels.verifyOtpBtn}</span>
                  </button>

                  <button
                    type="button"
                    disabled={pwForgotBusy || pwForgotResendSeconds > 0}
                    onClick={() => void handleRequestPwForgotOtp()}
                    className="w-full sm:w-auto min-h-[44px] px-3 inline-flex items-center justify-center text-xs font-semibold text-red-600 dark:text-red-400 hover:underline disabled:text-zinc-400 dark:disabled:text-zinc-500 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
                  >
                    {pwForgotResendSeconds > 0
                      ? labels.resendCountdownLabel.replace("{seconds}", String(pwForgotResendSeconds))
                      : labels.resendOtpBtn}
                  </button>

                  <button
                    type="button"
                    disabled={pwForgotBusy}
                    onClick={() => {
                      resetPwForgotFlow();
                      setPasswordError(null);
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-3 inline-flex items-center justify-center text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    {labels.cancelForgotBtn}
                  </button>
                </div>
              </form>
            )}

            {pwForgotStep === "new_value" && (
              <form
                onSubmit={handleCompletePwForgot}
                className="p-4 sm:p-5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4 min-w-0"
              >
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  {labels.createNewPasswordBtn}
                </h3>

                <div>
                  <label
                    htmlFor="profile-pw-forgot-new"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.newPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="profile-pw-forgot-new"
                      type={showPwForgotFields ? "text" : "password"}
                      required
                      minLength={10}
                      autoComplete="new-password"
                      disabled={pwForgotBusy}
                      value={pwForgotNew}
                      onChange={(e) => setPwForgotNew(e.target.value)}
                      className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                    />
                    <button
                      type="button"
                      aria-label={
                        showPwForgotFields ? labels.hidePasswordAria : labels.showPasswordAria
                      }
                      onClick={() => setShowPwForgotFields((prev) => !prev)}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      {showPwForgotFields ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-pw-forgot-confirm"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.confirmNewPasswordLabel}
                  </label>
                  <input
                    id="profile-pw-forgot-confirm"
                    type={showPwForgotFields ? "text" : "password"}
                    required
                    minLength={10}
                    autoComplete="new-password"
                    disabled={pwForgotBusy}
                    value={pwForgotConfirm}
                    onChange={(e) => setPwForgotConfirm(e.target.value)}
                    className="w-full min-h-[44px] h-11 px-3.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                  <button
                    type="submit"
                    disabled={pwForgotBusy}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {pwForgotBusy && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {pwForgotBusy ? labels.creatingNewPasswordBtn : labels.createNewPasswordBtn}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={pwForgotBusy}
                    onClick={() => {
                      resetPwForgotFlow();
                      setPasswordError(null);
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
                  >
                    {labels.cancelForgotBtn}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6 min-w-0">
          {/* Card 3: API key */}
          <section className="min-w-0 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <KeyRound className="w-5 h-5 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 break-words">
                  {labels.apiKeyHeading}
                </h2>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  hasServerKey
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800"
                    : "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    hasServerKey ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                  aria-hidden="true"
                />
                <span>{hasServerKey ? labels.serverKeyDetected : labels.noKeyFound}</span>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
              {labels.apiKeyPrivacyNote}
            </p>

            {apiKeySuccess && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 min-w-0"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{apiKeySuccess}</span>
              </div>
            )}

            {apiKeyError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs sm:text-sm text-red-900 dark:text-red-200 min-w-0"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{apiKeyError}</span>
              </div>
            )}

            {!editingApiKey ? (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingApiKey(true);
                    setApiKeyError(null);
                    setApiKeySuccess(null);
                  }}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>{labels.editApiKeyBtn}</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveApiKey} className="space-y-4">
                <div>
                  <label
                    htmlFor="profile-api-key"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.apiKeyInputLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="profile-api-key"
                      type={showApiKeyInput ? "text" : "password"}
                      required
                      autoComplete="off"
                      disabled={savingApiKey}
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder={labels.apiKeyInputPlaceholder}
                      className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm font-mono text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                    />
                    <button
                      type="button"
                      aria-label={
                        showApiKeyInput ? labels.hidePasswordAria : labels.showPasswordAria
                      }
                      onClick={() => setShowApiKeyInput((prev) => !prev)}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      {showApiKeyInput ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingApiKey}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {savingApiKey && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>{savingApiKey ? labels.savingApiKeyBtn : labels.saveApiKeyBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingApiKey}
                    onClick={() => {
                      setEditingApiKey(false);
                      setApiKeyInput("");
                      setShowApiKeyInput(false);
                      setApiKeyError(null);
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
                  >
                    {labels.cancelEditKeyBtn}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Card 4: Setup code + Forgot setup code OTP flow */}
          <section className="min-w-0 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-5 h-5 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 break-words">
                  {labels.setupCodeHeading}
                </h2>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  setupStatusPositive
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800"
                    : "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    setupStatusPositive ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                  aria-hidden="true"
                />
                <span>{setupStatusLabel}</span>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
              {labels.setupCodePrivacyNote}
            </p>

            {setupCodeSuccess && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 min-w-0"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{setupCodeSuccess}</span>
              </div>
            )}

            {setupCodeError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs sm:text-sm text-red-900 dark:text-red-200 min-w-0"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{setupCodeError}</span>
              </div>
            )}

            {setupForgotStep === "idle" && (
              <form onSubmit={handleChangeSetupCode} className="space-y-4">
                <div>
                  <label
                    htmlFor="profile-setup-current-pw"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.currentPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="profile-setup-current-pw"
                      type={showSetupFields ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      disabled={savingSetupCode}
                      value={setupCurrentPassword}
                      onChange={(e) => setSetupCurrentPassword(e.target.value)}
                      className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                    />
                    <button
                      type="button"
                      aria-label={
                        showSetupFields ? labels.hidePasswordAria : labels.showPasswordAria
                      }
                      onClick={() => setShowSetupFields((prev) => !prev)}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      {showSetupFields ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-setup-new"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.newSetupCodeLabel}
                  </label>
                  <input
                    id="profile-setup-new"
                    type={showSetupFields ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="off"
                    disabled={savingSetupCode}
                    value={setupNewCode}
                    onChange={(e) => setSetupNewCode(e.target.value)}
                    placeholder={labels.setupCodePlaceholder}
                    className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-setup-confirm"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.confirmSetupCodeLabel}
                  </label>
                  <input
                    id="profile-setup-confirm"
                    type={showSetupFields ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="off"
                    disabled={savingSetupCode}
                    value={setupConfirmCode}
                    onChange={(e) => setSetupConfirmCode(e.target.value)}
                    placeholder={labels.setupCodePlaceholder}
                    className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                  <div className="mt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSetupCodeError(null);
                        setSetupCodeSuccess(null);
                        setSetupForgotStep("confirm");
                      }}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer text-left"
                    >
                      {labels.forgotSetupCodeLink}
                    </button>
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={savingSetupCode}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {savingSetupCode && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {savingSetupCode ? labels.updatingSetupCodeBtn : labels.updateSetupCodeBtn}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {setupForgotStep === "confirm" && (
              <div className="space-y-4">
                {!emailConfigured && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex items-center gap-2 text-xs sm:text-sm text-amber-900 dark:text-amber-200 min-w-0"
                  >
                    <Mail className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 flex-1 break-words">{labels.emailNotConfiguredMsg}</span>
                  </div>
                )}

                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                  {labels.forgotSetupConfirmPrompt}
                </p>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                  <button
                    type="button"
                    disabled={setupForgotBusy || !emailConfigured}
                    onClick={() => void handleRequestSetupForgotOtp()}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {setupForgotBusy && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>{setupForgotBusy ? labels.sendingOtpBtn : labels.sendOtpBtn}</span>
                  </button>

                  <button
                    type="button"
                    disabled={setupForgotBusy}
                    onClick={() => {
                      resetSetupForgotFlow();
                      setSetupCodeError(null);
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
                  >
                    {labels.cancelForgotBtn}
                  </button>
                </div>
              </div>
            )}

            {setupForgotStep === "verify_otp" && (
              <form onSubmit={handleVerifySetupForgotOtp} className="space-y-4">
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 min-w-0">
                  <Mail className="w-4 h-4 text-zinc-500 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1 break-words">
                    <span className="text-zinc-500 dark:text-zinc-400">{labels.otpSentToLabel} </span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-mono break-all">
                      {setupForgotMaskedEmail}
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-setup-forgot-otp"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.otpCodeLabel}
                  </label>
                  <input
                    id="profile-setup-forgot-otp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    autoComplete="one-time-code"
                    disabled={setupForgotBusy}
                    value={setupForgotOtp}
                    onChange={(e) => setSetupForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder={labels.otpCodePlaceholder}
                    className="w-full min-h-[44px] h-11 px-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base tracking-[0.25em] text-center font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                  <button
                    type="submit"
                    disabled={setupForgotBusy || setupForgotOtp.length !== 6}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {setupForgotBusy && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>{setupForgotBusy ? labels.verifyingOtpBtn : labels.verifyOtpBtn}</span>
                  </button>

                  <button
                    type="button"
                    disabled={setupForgotBusy || setupForgotResendSeconds > 0}
                    onClick={() => void handleRequestSetupForgotOtp()}
                    className="w-full sm:w-auto min-h-[44px] px-3 inline-flex items-center justify-center text-xs font-semibold text-red-600 dark:text-red-400 hover:underline disabled:text-zinc-400 dark:disabled:text-zinc-500 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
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
                    disabled={setupForgotBusy}
                    onClick={() => {
                      resetSetupForgotFlow();
                      setSetupCodeError(null);
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-3 inline-flex items-center justify-center text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    {labels.cancelForgotBtn}
                  </button>
                </div>
              </form>
            )}

            {setupForgotStep === "new_value" && (
              <form
                onSubmit={handleCompleteSetupForgot}
                className="p-4 sm:p-5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4 min-w-0"
              >
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  {labels.setupCodeNewCardTitle}
                </h3>

                <div>
                  <label
                    htmlFor="profile-setup-forgot-new"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.newSetupCodeLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="profile-setup-forgot-new"
                      type={showSetupForgotFields ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="off"
                      disabled={setupForgotBusy}
                      value={setupForgotNew}
                      onChange={(e) => setSetupForgotNew(e.target.value)}
                      placeholder={labels.setupCodePlaceholder}
                      className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                    />
                    <button
                      type="button"
                      aria-label={
                        showSetupForgotFields ? labels.hidePasswordAria : labels.showPasswordAria
                      }
                      onClick={() => setShowSetupForgotFields((prev) => !prev)}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      {showSetupForgotFields ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-setup-forgot-confirm"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                  >
                    {labels.confirmSetupCodeLabel}
                  </label>
                  <input
                    id="profile-setup-forgot-confirm"
                    type={showSetupForgotFields ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="off"
                    disabled={setupForgotBusy}
                    value={setupForgotConfirm}
                    onChange={(e) => setSetupForgotConfirm(e.target.value)}
                    placeholder={labels.setupCodePlaceholder}
                    className="w-full min-h-[44px] h-11 px-3.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                  <button
                    type="submit"
                    disabled={setupForgotBusy}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {setupForgotBusy && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {setupForgotBusy ? labels.savingNewSetupCodeBtn : labels.saveNewSetupCodeBtn}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={setupForgotBusy}
                    onClick={() => {
                      resetSetupForgotFlow();
                      setSetupCodeError(null);
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
                  >
                    {labels.cancelForgotBtn}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Card 5: Danger zone */}
          <section className="min-w-0 bg-red-50/40 dark:bg-red-950/20 border border-red-300 dark:border-red-900/70 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
              <h2 className="text-lg font-bold text-red-950 dark:text-red-100 break-words">
                {labels.dangerHeading}
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-red-900/90 dark:text-red-200/90 leading-relaxed break-words">
              {labels.dangerDescription}
            </p>

            {deleteError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-100 dark:bg-red-950/60 border border-red-300 dark:border-red-800 flex items-center gap-2 text-xs sm:text-sm text-red-900 dark:text-red-200 min-w-0"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{deleteError}</span>
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="space-y-4">
              <div>
                <label
                  htmlFor="profile-delete-password"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  {labels.currentPasswordLabel}
                </label>
                <div className="relative">
                  <input
                    id="profile-delete-password"
                    type={showDeletePassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    disabled={deletingAccount}
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    className="w-full min-h-[44px] h-11 pl-3.5 pr-12 bg-white dark:bg-zinc-950 border border-red-300 dark:border-red-800 rounded-xl text-base sm:text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                  <button
                    type="button"
                    aria-label={
                      showDeletePassword ? labels.hidePasswordAria : labels.showPasswordAria
                    }
                    onClick={() => setShowDeletePassword((prev) => !prev)}
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    {showDeletePassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-delete-confirm"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  {labels.deleteConfirmLabel}
                </label>
                <input
                  id="profile-delete-confirm"
                  type="text"
                  required
                  autoComplete="off"
                  disabled={deletingAccount}
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={labels.deleteConfirmPlaceholder}
                  className="w-full min-h-[44px] h-11 px-3.5 bg-white dark:bg-zinc-950 border border-red-300 dark:border-red-800 rounded-xl text-base sm:text-sm font-mono text-zinc-950 dark:text-zinc-50 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={deletingAccount}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {deletingAccount ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{deletingAccount ? labels.deletingAccountBtn : labels.deleteAccountBtn}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
