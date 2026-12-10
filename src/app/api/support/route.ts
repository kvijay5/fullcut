import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";

const supportSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please tell us your name (at least 2 characters).")
    .max(100, "Name must be 100 characters or fewer."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address so we can reply.")
    .max(200),
  topic: z
    .string()
    .trim()
    .min(2, "Please pick a topic.")
    .max(100),
  message: z
    .string()
    .trim()
    .min(10, "Please share a few more details (at least 10 characters).")
    .max(2000, "Message must be 2,000 characters or fewer."),
  pageUrl: z.string().trim().max(500).optional(),
});

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const ipRequests = new Map<string, number[]>();

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  for (const [key, timestamps] of ipRequests.entries()) {
    const recent = timestamps.filter((ts) => ts > windowStart);
    if (recent.length === 0) {
      ipRequests.delete(key);
    } else {
      ipRequests.set(key, recent);
    }
  }

  const existing = ipRequests.get(ip) ?? [];
  if (existing.length >= RATE_LIMIT_MAX) {
    return true;
  }

  ipRequests.set(ip, [...existing, now]);
  return false;
}

function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  if (!url) return false;
  return (
    !url.includes("[PROJECT-REF]") &&
    !url.includes("[PASSWORD]") &&
    !url.includes("placeholder:placeholder")
  );
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      {
        error:
          "You've sent a few messages in a row. Please wait 10 minutes before sending another one.",
      },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send valid JSON in your message request." },
      { status: 400 }
    );
  }

  const parsed = supportSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Please check your message details.",
      },
      { status: 400 }
    );
  }

  const { name, email, topic, message, pageUrl } = parsed.data;

  let authenticatedUserId: string | null = null;
  if (isDatabaseConfigured()) {
    try {
      const currentUser = await getCurrentUser();
      authenticatedUserId = currentUser?.id ?? null;
    } catch {
      // Public support submissions should never fail if auth lookup errors
      authenticatedUserId = null;
    }
  }

  let savedToDatabase = false;
  if (isDatabaseConfigured()) {
    try {
      await prisma.supportMessage.create({
        data: {
          userId: authenticatedUserId,
          name,
          email,
          topic,
          message,
          pageUrl: pageUrl || null,
        },
      });
      savedToDatabase = true;
    } catch (error) {
      console.warn(
        "[Fullcut Support] Could not persist message to database; continuing with email fallback.",
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  const recipient =
    process.env.FOUNDER_EMAIL && !process.env.FOUNDER_EMAIL.includes("example.com")
      ? process.env.FOUNDER_EMAIL
      : process.env.SMTP_USER || "founder@fullcut.app";

  try {
    await sendEmail({
      to: recipient,
      replyTo: email,
      subject: `[Fullcut Contact] ${topic} — ${name}`,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        authenticatedUserId ? `User ID: ${authenticatedUserId}` : null,
        `Topic: ${topic}`,
        pageUrl ? `Page: ${pageUrl}` : null,
        `Saved to DB: ${savedToDatabase ? "yes" : "no (dev fallback)"}`,
        "",
        "Message:",
        message,
      ]
        .filter((line): line is string => line !== null)
        .join("\n"),
    });
  } catch (error) {
    console.error(
      "[Fullcut Support] Email notification failed:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      {
        error:
          "We couldn't send your message right now. Please try again in a minute.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    savedToDatabase,
    message: "Thanks for reaching out—we got your note and will reply soon.",
  });
}
