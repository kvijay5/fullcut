import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { kitInquirySchema } from "@/lib/validators/media-kit";

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const ipRequests = new Map<string, number[]>();

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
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

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ handle: string }> }
) {
  const ip = getClientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      {
        error:
          "You've sent a few inquiries in a row. Please wait 10 minutes before sending another.",
      },
      { status: 429 }
    );
  }

  const { handle } = await context.params;
  const normalizedHandle = handle.trim().toLowerCase();

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send valid JSON in your inquiry." },
      { status: 400 }
    );
  }

  const parsed = kitInquirySchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please check your inquiry details." },
      { status: 400 }
    );
  }

  const { brandName, contactName, contactEmail, budgetDollars, projectIdea } =
    parsed.data;

  try {
    const creator = await prisma.user.findUnique({
      where: { handle: normalizedHandle },
      include: { mediaKit: true },
    });

    if (!creator || !creator.mediaKit?.isPublished) {
      return NextResponse.json(
        { error: "This Media Kit isn't currently published." },
        { status: 404 }
      );
    }

    const amountCents = Math.round((budgetDollars ?? 0) * 100);
    const portalToken = randomBytes(32).toString("hex");

    const deal = await prisma.$transaction(async (tx) => {
      let brand = await tx.brand.findFirst({
        where: {
          userId: creator.id,
          name: { equals: brandName, mode: "insensitive" },
        },
      });

      if (!brand) {
        brand = await tx.brand.create({
          data: {
            userId: creator.id,
            name: brandName,
            contactName,
            contactEmail,
          },
        });
      } else {
        brand = await tx.brand.update({
          where: { id: brand.id },
          data: {
            contactName: brand.contactName || contactName,
            contactEmail: brand.contactEmail || contactEmail,
          },
        });
      }

      return tx.deal.create({
        data: {
          userId: creator.id,
          brandId: brand.id,
          title: `${brandName} — Media Kit Inquiry`,
          stage: "INQUIRY",
          turnOwner: "CREATOR",
          amountCents,
          currency: creator.defaultCurrency,
          paymentTermsDays: creator.defaultPaymentDays,
          agreedSummary: projectIdea,
          portalToken,
          activityLogs: {
            create: {
              actorType: "BRAND",
              message: `${contactName} (${brandName}) sent a collaboration inquiry via your Live Media Kit`,
            },
          },
        },
      });
    });

    try {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      await sendEmail({
        to: creator.email,
        replyTo: contactEmail,
        subject: `[Fullcut] New collaboration inquiry from ${brandName}`,
        text: [
          `Hi ${creator.name || "there"},`,
          "",
          `${contactName} from ${brandName} just reached out through your Live Media Kit.`,
          "",
          `Contact Email: ${contactEmail}`,
          budgetDollars
            ? `Estimated Budget: ${budgetDollars} ${creator.defaultCurrency}`
            : null,
          "",
          "What they have in mind:",
          projectIdea,
          "",
          `Open it in Your Brand Deals: ${appUrl}/deals?dealId=${deal.id}`,
          "You can reply directly to this email to message them back.",
        ]
          .filter((line): line is string => line !== null)
          .join("\n"),
      });
    } catch (emailErr) {
      console.warn(
        "[Fullcut Kit Inquiry] Creator email notification failed:",
        emailErr instanceof Error ? emailErr.message : String(emailErr)
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message: "Inquiry sent!",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[Fullcut Kit Inquiry POST] Failed:", error);
    return NextResponse.json(
      { error: "Could not send your inquiry right now. Please try again." },
      { status: 500 }
    );
  }
}
