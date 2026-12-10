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

const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;

const transporter =
  smtpUser && smtpPass
    ? nodemailer.createTransport({
        service: "gmail",
        auth: { user: smtpUser, pass: smtpPass },
      })
    : null;

export async function sendEmail(
  input: SendEmailInput
): Promise<{ sent: boolean; mode: "smtp" | "console" }> {
  if (!transporter) {
    console.log("[Fullcut Mailer — Dev Console Mode]", {
      to: input.to,
      replyTo: input.replyTo,
      subject: input.subject,
      preview: input.text.slice(0, 180),
    });
    return { sent: true, mode: "console" };
  }

  await transporter.sendMail({
    from: `"Fullcut" <${smtpUser}>`,
    to: input.to,
    replyTo: input.replyTo,
    subject: input.subject,
    text: input.text,
    html: input.html,
    attachments: input.attachments,
  });

  return { sent: true, mode: "smtp" };
}
