import nodemailer from "nodemailer";
import { decryptSecret } from "@/lib/security/encryption";
import type { DbPlatformSmtpSettings, DbSmtpEncryption } from "@/lib/supabase/database.types";
import type { PlatformEmailKind } from "./email-constants";

export { GLOBAL_EMAIL_USE_CASES, type PlatformEmailKind } from "./email-constants";

export interface ResolvedSmtpConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  encryption: DbSmtpEncryption;
  senderName: string;
  senderEmail: string;
  source: "database" | "env";
}

function normalizeSmtpPassword(host: string, password: string | undefined): string | undefined {
  if (!password) return undefined;
  // Gmail App Passwords are often pasted with spaces (e.g. "abcd efgh ijkl mnop")
  if (host.toLowerCase().includes("gmail")) {
    return password.replace(/\s+/g, "");
  }
  return password;
}

export function resolveEnvSmtpConfig(): ResolvedSmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const senderEmail = process.env.SMTP_SENDER_EMAIL?.trim() || process.env.SMTP_USER?.trim();
  if (!host || !senderEmail || !Number.isFinite(port)) return null;

  const encRaw = (process.env.SMTP_ENCRYPTION || "starttls").trim().toLowerCase();
  const encryption: DbSmtpEncryption =
    encRaw === "ssl" ? "ssl" : encRaw === "none" ? "none" : "starttls";

  return {
    host,
    port,
    username: process.env.SMTP_USER?.trim() || undefined,
    password: normalizeSmtpPassword(host, process.env.SMTP_PASSWORD),
    encryption,
    senderName: process.env.SMTP_SENDER_NAME?.trim() || "ChitraSetu",
    senderEmail,
    source: "env",
  };
}

export function resolveDbSmtpConfig(row: DbPlatformSmtpSettings | null): ResolvedSmtpConfig | null {
  if (!row || !row.enabled || !row.host || !row.port || !row.sender_email) return null;
  const decrypted = row.encrypted_password ? decryptSecret(row.encrypted_password) : undefined;
  return {
    host: row.host,
    port: row.port,
    username: row.username || undefined,
    password: normalizeSmtpPassword(row.host, decrypted),
    encryption: row.encryption,
    senderName: row.sender_name || "ChitraSetu",
    senderEmail: row.sender_email,
    source: "database",
  };
}

export function createTransporterFromConfig(cfg: ResolvedSmtpConfig) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.encryption === "ssl" || cfg.port === 465,
    requireTLS: cfg.encryption === "starttls",
    auth: cfg.username
      ? {
          user: cfg.username,
          pass: cfg.password ?? "",
        }
      : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

export function createTransporterFromSmtpRow(row: DbPlatformSmtpSettings) {
  const cfg = resolveDbSmtpConfig(row);
  if (!cfg) {
    throw new Error("Global SMTP is disabled or missing required host/port/sender settings.");
  }
  return createTransporterFromConfig(cfg);
}

export async function verifySmtpRowConnection(row: DbPlatformSmtpSettings): Promise<void> {
  const transporter = createTransporterFromSmtpRow(row);
  await transporter.verify();
}

export async function sendEmailWithConfig(params: {
  config: ResolvedSmtpConfig;
  to: string;
  subject: string;
  text: string;
  html?: string;
  kind: PlatformEmailKind;
}) {
  const transporter = createTransporterFromConfig(params.config);
  return transporter.sendMail({
    from: `"${params.config.senderName}" <${params.config.senderEmail}>`,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html:
      params.html ??
      `<div style="font-family:Inter,system-ui,sans-serif;color:#172033;line-height:1.5">${params.text.replace(/\n/g, "<br/>")}</div>`,
    headers: { "X-ChitraSetu-Email-Kind": params.kind },
  });
}

export async function sendGlobalEmail(params: {
  smtpRow: DbPlatformSmtpSettings;
  to: string;
  subject: string;
  text: string;
  html?: string;
  kind: PlatformEmailKind;
}) {
  const cfg = resolveDbSmtpConfig(params.smtpRow);
  if (!cfg) {
    throw new Error("Global SMTP is disabled or missing required host/port/sender settings.");
  }
  return sendEmailWithConfig({
    config: cfg,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
    kind: params.kind,
  });
}
