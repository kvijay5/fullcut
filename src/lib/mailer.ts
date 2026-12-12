import nodemailer from "nodemailer";

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer;
    contentType?: string;
  }>;
}

function getConfiguredSmtpCreds(): { user: string; pass: string } | null {
  const user = (process.env.SMTP_USER ?? "").trim();
  const pass = (process.env.SMTP_PASS ?? "").replace(/\s+/g, "").trim();

  if (
    !user ||
    !pass ||
    user === "your-gmail-address@gmail.com" ||
    pass === "your-gmail-app-password"
  ) {
    return null;
  }

  return { user, pass };
}

export function isSmtpConfigured(): boolean {
  return getConfiguredSmtpCreds() !== null;
}

export async function sendEmail(
  input: SendEmailInput
): Promise<{ sent: boolean; mode: "smtp" | "console" }> {
  const creds = getConfiguredSmtpCreds();

  if (!creds) {
    console.log("[Fullcut Mailer — Dev Console Mode]", {
      to: input.to,
      replyTo: input.replyTo,
      subject: input.subject,
      preview: input.text.slice(0, 180),
    });
    return { sent: true, mode: "console" };
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: creds.user, pass: creds.pass },
  });

  await transporter.sendMail({
    from: `"Fullcut" <${creds.user}>`,
    to: input.to,
    replyTo: input.replyTo,
    subject: input.subject,
    text: input.text,
    html: input.html,
    attachments: input.attachments,
  });

  return { sent: true, mode: "smtp" };
}
