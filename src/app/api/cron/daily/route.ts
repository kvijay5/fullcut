import { NextRequest, NextResponse } from "next/server";
import {
  buildAdRightsRenewalPitch,
  daysUntil,
  formatShortDate,
} from "@/lib/format";
import { buildPoliteChaseEmail } from "@/lib/invoice-pdf";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";

const TWENTY_HOURS_MS = 20 * 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const now = new Date();
  const startOfTodayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const fourteenDaysAhead = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  let markedLate = 0;
  let remindersSent = 0;
  let adRightsAlertsSent = 0;

  try {
    /* Step A — Mark Overdue Invoices */
    const overdueInvoices = await prisma.invoice.findMany({
      where: {
        status: "SENT",
        dueAt: { lt: startOfTodayUtc },
      },
      select: {
        id: true,
        dealId: true,
        invoiceNumber: true,
      },
    });

    for (const inv of overdueInvoices) {
      await prisma.$transaction(async (tx) => {
        await tx.invoice.update({
          where: { id: inv.id },
          data: { status: "LATE" },
        });
        await tx.activityLog.create({
          data: {
            dealId: inv.dealId,
            actorType: "SYSTEM",
            message: `Invoice ${inv.invoiceNumber} is now past due`,
          },
        });
      });
      markedLate += 1;
    }

    /* Step B — Auto-Remind Late Invoices (Strictly Idempotent) */
    const lateAutoChaseInvoices = await prisma.invoice.findMany({
      where: {
        status: "LATE",
        autoChaseEnabled: true,
        reminderCount: { lt: 3 },
        user: {
          planTier: { in: ["FOUNDING", "PRO"] },
        },
      },
      include: {
        user: true,
        deal: {
          include: {
            brand: true,
          },
        },
      },
    });

    for (const inv of lateAutoChaseInvoices) {
      const contactEmail = inv.deal.brand.contactEmail?.trim();
      if (!contactEmail) continue;

      if (
        inv.lastReminderSentAt &&
        now.getTime() - inv.lastReminderSentAt.getTime() < TWENTY_HOURS_MS
      ) {
        continue;
      }

      const daysDiff = daysUntil(inv.dueAt) ?? 0;
      const daysLate = Math.max(0, -daysDiff);

      let step: 1 | 2 | 3 | null = null;
      if (inv.reminderCount === 0 && daysLate >= 1) {
        step = 1;
      } else if (inv.reminderCount === 1 && daysLate >= 7) {
        step = 2;
      } else if (inv.reminderCount === 2 && daysLate >= 14) {
        step = 3;
      }

      if (!step) continue;

      try {
        const emailCopy = buildPoliteChaseEmail({
          step,
          creatorName: inv.user.name || `@${inv.user.handle}`,
          brandName: inv.deal.brand.name,
          brandContactName: inv.deal.brand.contactName,
          dealTitle: inv.deal.title,
          invoiceNumber: inv.invoiceNumber,
          amountCents: inv.amountCents,
          currency: inv.currency,
          dueAt: inv.dueAt,
          daysLate,
          payoutInstructions: inv.user.payoutInstructions,
        });

        await sendEmail({
          to: contactEmail,
          replyTo: inv.user.email,
          subject: emailCopy.subject,
          text: emailCopy.text,
        });

        await prisma.$transaction(async (tx) => {
          await tx.invoice.update({
            where: { id: inv.id },
            data: {
              reminderCount: { increment: 1 },
              lastReminderSentAt: now,
            },
          });
          await tx.activityLog.create({
            data: {
              dealId: inv.dealId,
              actorType: "SYSTEM",
              message: `Sent automatic reminder #${step} for invoice ${inv.invoiceNumber} to ${contactEmail}`,
            },
          });
        });

        remindersSent += 1;
      } catch (err) {
        console.error(
          `[Fullcut Cron] Failed reminder for invoice ${inv.id}:`,
          err instanceof Error ? err.message : String(err)
        );
      }
    }

    /* Step C — 14-Day Ad Rights Expiry Alerts (Strictly Idempotent) */
    const expiringAdDeals = await prisma.deal.findMany({
      where: {
        adRightsExpiryDate: {
          gte: now,
          lte: fourteenDaysAhead,
        },
        adRightsAlertSentAt: null,
        stage: { not: "LOST" },
      },
      include: {
        user: true,
        brand: true,
      },
    });

    for (const deal of expiringAdDeals) {
      if (!deal.adRightsExpiryDate) continue;

      const expiryLabel = `ends on ${formatShortDate(deal.adRightsExpiryDate)}`;
      const pitch = buildAdRightsRenewalPitch(
        deal.brand.name,
        deal.title,
        expiryLabel
      );

      try {
        await sendEmail({
          to: deal.user.email,
          subject: `[Fullcut] ${deal.brand.name} paid ad rights end on ${formatShortDate(deal.adRightsExpiryDate)}`,
          text: [
            `Hi ${deal.user.name || "there"},`,
            "",
            `Heads up: ${deal.brand.name}'s paid ad rights for "${deal.title}" end on ${formatShortDate(deal.adRightsExpiryDate)}.`,
            "",
            "You can copy and send this note to pitch a paid 90-day extension (or remind them to pause ads):",
            "",
            "---",
            pitch,
            "---",
          ].join("\n"),
        });

        await prisma.$transaction(async (tx) => {
          await tx.deal.update({
            where: { id: deal.id },
            data: { adRightsAlertSentAt: now },
          });
          await tx.activityLog.create({
            data: {
              dealId: deal.id,
              actorType: "SYSTEM",
              message: `Sent 14-day Ad Rights expiry alert (${formatShortDate(deal.adRightsExpiryDate)})`,
            },
          });
        });

        adRightsAlertsSent += 1;
      } catch (err) {
        console.error(
          `[Fullcut Cron] Failed ad-rights alert for deal ${deal.id}:`,
          err instanceof Error ? err.message : String(err)
        );
      }
    }

    return NextResponse.json({
      ok: true,
      markedLate,
      remindersSent,
      adRightsAlertsSent,
      ranAt: now.toISOString(),
    });
  } catch (error) {
    console.error("[Fullcut Cron Daily] Failed:", error);
    return NextResponse.json(
      { error: "Daily cron execution failed." },
      { status: 500 }
    );
  }
}
