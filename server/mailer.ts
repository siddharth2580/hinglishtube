import nodemailer from "nodemailer";

export class EmailNotConfiguredError extends Error {
  code = "EMAIL_NOT_CONFIGURED";
  constructor(message = "Email service not configured") {
    super(message);
    this.name = "EmailNotConfiguredError";
  }
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

function readSmtpConfig(): SmtpConfig | null {
  const host = (process.env.SMTP_HOST ?? "").trim();
  const rawPort = (process.env.SMTP_PORT ?? "").trim();
  const user = (process.env.SMTP_USER ?? "").trim();
  const pass = (process.env.SMTP_PASS ?? "").trim();
  const from = (process.env.MAIL_FROM ?? "").trim();

  if (!host || !rawPort || !user || !pass || !from) {
    return null;
  }

  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }

  return {
    host,
    port,
    secure: port === 465,
    user,
    pass,
    from,
  };
}

export function isEmailServiceConfigured(): boolean {
  return readSmtpConfig() !== null;
}

export function maskEmail(email: string): string {
  const trimmed = (email ?? "").trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) {
    return "****@****";
  }
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  if (!domain) {
    return "****@****";
  }

  let visible = "";
  if (local.length >= 3) {
    visible = local.slice(0, 2);
  } else if (local.length === 2) {
    visible = local.slice(0, 1);
  }

  return `${visible}****@${domain}`;
}

export type OtpEmailPurpose = "password_reset" | "email_change" | "setup_code_reset";

export async function sendOtpEmail(params: {
  to: string;
  code: string;
  purpose: OtpEmailPurpose;
}): Promise<void> {
  const config = readSmtpConfig();
  if (!config) {
    throw new EmailNotConfiguredError("Email service not configured");
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    tls: {
      rejectUnauthorized: true,
    },
  });

  const subject =
    params.purpose === "password_reset"
      ? "HinglishTube Owner Password Reset Code"
      : params.purpose === "setup_code_reset"
        ? "HinglishTube Owner Setup Code Reset"
        : "HinglishTube Owner Email Verification Code";

  const actionLine =
    params.purpose === "password_reset"
      ? "Use this 6-digit verification code to reset your HinglishTube owner password:"
      : params.purpose === "setup_code_reset"
        ? "Use this 6-digit verification code to reset your HinglishTube owner setup code:"
        : "Use this 6-digit verification code to confirm your new HinglishTube owner email address:";

  const text = [
    actionLine,
    "",
    params.code,
    "",
    "This code expires in 10 minutes and can only be used once.",
    "If you did not request this code, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #18181b;">
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">${actionLine}</p>
      <div style="background: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 10px; padding: 16px; text-align: center; margin: 0 0 16px;">
        <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #18181b;">${params.code}</span>
      </div>
      <p style="font-size: 12px; line-height: 1.5; color: #52525b; margin: 0;">This code expires in 10 minutes and can only be used once. If you did not request this code, you can safely ignore this email.</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: config.from,
      to: params.to,
      subject,
      text,
      html,
    });
  } catch (err: unknown) {
    const safeName = err instanceof Error ? err.name : "MailError";
    throw new Error(`Failed to send verification email (${safeName}).`);
  }
}
