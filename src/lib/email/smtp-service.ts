import nodemailer from "nodemailer";
import { decryptSecret } from "@/lib/security/encryption";
import type { DbPlatformSmtpSettings } from "@/lib/supabase/database.types";
import type { PlatformEmailKind } from "./email-constants";

export { GLOBAL_EMAIL_USE_CASES, type PlatformEmailKind } from "./email-constants";

export function createTransporterFromSmtpRow(row: DbPlatformSmtpSettings) {
  if (!row.enabled || !row.host || !row.port || !row.sender_email) {
    throw new Error("Global SMTP is disabled or missing required host/port/sender settings.");
  }

  const password = row.encrypted_password ? decryptSecret(row.encrypted_password) : undefined;

  return nodemailer.createTransport({
    host: row.host,
    port: row.port,
    secure: row.encryption === "ssl" || row.port === 465,
    requireTLS: row.encryption === "starttls",
    auth: row.username
      ? {
          user: row.username,
          pass: password ?? "",
        }
      : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

export async function verifySmtpRowConnection(row: DbPlatformSmtpSettings): Promise<void> {
  const transporter = createTransporterFromSmtpRow(row);
  await transporter.verify();
}

export async function sendGlobalEmail(params: {
  smtpRow: DbPlatformSmtpSettings;
  to: string;
  subject: string;
  text: string;
  html?: string;
  kind: PlatformEmailKind;
}) {
  const transporter = createTransporterFromSmtpRow(params.smtpRow);
  const fromName = params.smtpRow.sender_name || "ChitraSetu";
  const fromAddress = params.smtpRow.sender_email!;

  return transporter.sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html ?? `<div style="font-family:Inter,system-ui,sans-serif;color:#172033;line-height:1.5">${params.text.replace(/\n/g, "<br/>")}</div>`,
    headers: { "X-ChitraSetu-Email-Kind": params.kind },
  });
}
