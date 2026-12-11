import { NextRequest, NextResponse } from "next/server";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { portalReviewSchema } from "@/lib/validators/media-kit";

const RATE_LIMIT_MAX = 20;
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

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 16) {
    return NextResponse.json(
      { error: "This Brand Approval Link is invalid." },
      { status: 404 }
    );
  }

  try {
    const deal = await prisma.deal.findUnique({
      where: { portalToken: token },
      include: {
        user: {
          select: {
            name: true,
            handle: true,
            planTier: true,
          },
        },
        brand: {
          select: {
            name: true,
            contactEmail: true,
          },
        },
        deliverables: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            platform: true,
            title: true,
            dueDate: true,
            draftUrl: true,
            liveUrl: true,
            status: true,
            approvedAt: true,
            brandFeedback: true,
          },
        },
        invoices: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            invoiceNumber: true,
            status: true,
            dueAt: true,
          },
        },
        activityLogs: {
          where: { actorType: "BRAND" },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            message: true,
            createdAt: true,
          },
        },
      },
    });

    if (!deal) {
      return NextResponse.json(
        { error: "We couldn't find a brand approval link at this address." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      creatorName: deal.user.name || `@${deal.user.handle}`,
      creatorHandle: deal.user.handle,
      creatorPlanTier: deal.user.planTier,
      brandName: deal.brand.name,
      brandContactEmail: deal.brand.contactEmail,
      dealTitle: deal.title,
      stage: deal.stage,
      agreedSummary: deal.agreedSummary,
      amountCents: deal.amountCents,
      currency: deal.currency,
      paymentTermsDays: deal.paymentTermsDays,
      deliverables: deal.deliverables,
      latestInvoice: deal.invoices[0] ?? null,
      recentApprovals: deal.activityLogs,
    });
  } catch (error) {
    console.error("[Fullcut Public Portal GET] Failed:", error);
    return NextResponse.json(
      { error: "Could not load this Brand Approval Link right now." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      {
        error:
          "Too many review updates in a short window. Please wait a few minutes and try again.",
      },
      { status: 429 }
    );
  }

  const { token } = await context.params;
  if (!token || token.length < 16) {
    return NextResponse.json(
      { error: "This Brand Approval Link is invalid." },
      { status: 404 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send valid JSON in your request." },
      { status: 400 }
    );
  }

  const parsed = portalReviewSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please check your review details." },
      { status: 400 }
    );
  }

  const { deliverableId, action, reviewerEmail, feedback } = parsed.data;

  try {
    const deal = await prisma.deal.findUnique({
      where: { portalToken: token },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        brand: {
          select: {
            name: true,
            contactEmail: true,
          },
        },
        deliverables: {
          where: { id: deliverableId },
          take: 1,
        },
      },
    });

    if (!deal) {
      return NextResponse.json(
        { error: "We couldn't find that Brand Approval Link." },
        { status: 404 }
      );
    }

    const deliverable = deal.deliverables[0];
    if (!deliverable) {
      return NextResponse.json(
        { error: "That deliverable does not belong to this deal." },
        { status: 404 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    if (action === "APPROVE") {
      const updated = await prisma.$transaction(async (tx) => {
        const nextDeliverable = await tx.deliverable.update({
          where: { id: deliverable.id },
          data: {
            status: "APPROVED",
            approvedAt: new Date(),
            approvedByEmail:
              reviewerEmail || deal.brand.contactEmail || null,
            brandFeedback: feedback || null,
          },
          select: {
            id: true,
            platform: true,
            title: true,
            dueDate: true,
            draftUrl: true,
            liveUrl: true,
            status: true,
            approvedAt: true,
            brandFeedback: true,
          },
        });

        await tx.activityLog.create({
          data: {
            dealId: deal.id,
            actorType: "BRAND",
            message: `Approved '${deliverable.title}' via Brand Approval Link`,
          },
        });

        return nextDeliverable;
      });

      try {
        await sendEmail({
          to: deal.user.email,
          replyTo: reviewerEmail || deal.brand.contactEmail || undefined,
          subject: `[Fullcut] ${deal.brand.name} approved "${deliverable.title}"`,
          text: [
            `Hi ${deal.user.name || "there"},`,
            "",
            `${deal.brand.name} approved "${deliverable.title}" on your Brand Approval Link.`,
            feedback ? `Note from brand: ${feedback}` : null,
            "",
            `Open your deal: ${appUrl}/deals?dealId=${deal.id}`,
          ]
            .filter((line): line is string => line !== null)
            .join("\n"),
        });
      } catch (emailErr) {
        console.warn(
          "[Fullcut Portal Approve] Creator email failed:",
          emailErr instanceof Error ? emailErr.message : String(emailErr)
        );
      }

      return NextResponse.json({ ok: true, deliverable: updated });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextDeliverable = await tx.deliverable.update({
        where: { id: deliverable.id },
        data: {
          status: "CHANGES_ASKED",
          brandFeedback: feedback || null,
        },
        select: {
          id: true,
          platform: true,
          title: true,
          dueDate: true,
          draftUrl: true,
          liveUrl: true,
          status: true,
          approvedAt: true,
          brandFeedback: true,
        },
      });

      await tx.deal.update({
        where: { id: deal.id },
        data: { turnOwner: "CREATOR" },
      });

      await tx.activityLog.create({
        data: {
          dealId: deal.id,
          actorType: "BRAND",
          message: `Asked for changes on '${deliverable.title}': ${feedback ?? ""}`,
        },
      });

      return nextDeliverable;
    });

    try {
      await sendEmail({
        to: deal.user.email,
        replyTo: reviewerEmail || deal.brand.contactEmail || undefined,
        subject: `[Fullcut] ${deal.brand.name} asked for changes on "${deliverable.title}"`,
        text: [
          `Hi ${deal.user.name || "there"},`,
          "",
          `${deal.brand.name} requested changes on "${deliverable.title}" via your Brand Approval Link:`,
          "",
          feedback || "",
          "",
          `We switched this deal back to Your Turn: ${appUrl}/deals?dealId=${deal.id}`,
        ].join("\n"),
      });
    } catch (emailErr) {
      console.warn(
        "[Fullcut Portal Changes] Creator email failed:",
        emailErr instanceof Error ? emailErr.message : String(emailErr)
      );
    }

    return NextResponse.json({ ok: true, deliverable: updated });
  } catch (error) {
    console.error("[Fullcut Public Portal POST] Failed:", error);
    return NextResponse.json(
      { error: "Could not save your review right now. Please try again." },
      { status: 500 }
    );
  }
}
