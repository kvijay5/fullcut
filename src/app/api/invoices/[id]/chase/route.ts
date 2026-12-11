import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { daysUntil } from "@/lib/format";
import { buildPoliteChaseEmail } from "@/lib/invoice-pdf";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to send an invoice reminder." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id, userId: user.id },
      include: {
        deal: {
          include: {
            brand: true,
          },
        },
      },
    });

    if (!invoice) {
      return NextResponse.json(
        { error: "We couldn't find that invoice." },
        { status: 404 }
      );
    }

    const targetEmail = invoice.deal.brand.contactEmail?.trim() || "";
    if (!targetEmail) {
      return NextResponse.json(
        {
          error:
            "Add the brand's email address on this deal before sending a reminder.",
        },
        { status: 400 }
      );
    }

    const daysDiff = daysUntil(invoice.dueAt) ?? 0;
    const daysLate = Math.max(0, -daysDiff);
    const step = Math.min(3, invoice.reminderCount + 1) as 1 | 2 | 3;

    const emailCopy = buildPoliteChaseEmail({
      step,
      creatorName: user.name || `@${user.handle}`,
      brandName: invoice.deal.brand.name,
      brandContactName: invoice.deal.brand.contactName,
      dealTitle: invoice.deal.title,
      invoiceNumber: invoice.invoiceNumber,
      amountCents: invoice.amountCents,
      currency: invoice.currency,
      dueAt: invoice.dueAt,
      daysLate,
      payoutInstructions: user.payoutInstructions,
    });

    await sendEmail({
      to: targetEmail,
      replyTo: user.email,
      subject: emailCopy.subject,
      text: emailCopy.text,
    });

    const updated = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          reminderCount: { increment: 1 },
          lastReminderSentAt: new Date(),
        },
        include: {
          deal: {
            select: {
              id: true,
              title: true,
              stage: true,
              paymentTermsDays: true,
              brand: {
                select: {
                  name: true,
                  contactName: true,
                  contactEmail: true,
                },
              },
            },
          },
        },
      });

      await tx.activityLog.create({
        data: {
          dealId: invoice.dealId,
          actorType: "CREATOR",
          message: `Sent polite reminder #${step} for invoice ${invoice.invoiceNumber} to ${targetEmail}`,
        },
      });

      return inv;
    });

    return NextResponse.json({
      ok: true,
      invoice: updated,
      sentTo: targetEmail,
    });
  } catch (error) {
    console.error("[Fullcut Invoice Chase] Failed:", error);
    return NextResponse.json(
      { error: "Could not send that reminder right now. Please try again." },
      { status: 500 }
    );
  }
}
