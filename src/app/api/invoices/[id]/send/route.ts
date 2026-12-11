import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { formatMoney, formatShortDate } from "@/lib/format";
import {
  formatPayoutSummary,
  renderInvoicePdfBuffer,
} from "@/lib/invoice-pdf";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { sendInvoiceSchema } from "@/lib/validators/invoices";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to email this invoice." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  let rawBody: unknown = {};
  try {
    rawBody = await request.json();
  } catch {
    rawBody = {};
  }

  const parsed = sendInvoiceSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please enter a valid brand email." },
      { status: 400 }
    );
  }

  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id, userId: user.id },
      include: {
        deal: {
          include: {
            brand: true,
            deliverables: {
              orderBy: { createdAt: "asc" },
              select: {
                platform: true,
                title: true,
              },
            },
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

    const targetEmail =
      parsed.data.recipientEmail?.trim() ||
      invoice.deal.brand.contactEmail?.trim() ||
      "";

    if (!targetEmail) {
      return NextResponse.json(
        {
          error:
            "Add the brand's email address first so we know where to send this invoice.",
        },
        { status: 400 }
      );
    }

    const creatorName = user.name || `@${user.handle}`;
    const pdfBuffer = await renderInvoicePdfBuffer({
      invoiceNumber: invoice.invoiceNumber,
      issuedAt: invoice.issuedAt,
      dueAt: invoice.dueAt,
      amountCents: invoice.amountCents,
      currency: invoice.currency,
      paymentTermsDays: invoice.deal.paymentTermsDays,
      creatorName,
      creatorEmail: user.email,
      planTier: user.planTier,
      brandName: invoice.deal.brand.name,
      brandContactName: invoice.deal.brand.contactName,
      brandContactEmail: targetEmail,
      dealTitle: invoice.deal.title,
      agreedSummary: invoice.deal.agreedSummary,
      deliverables: invoice.deal.deliverables,
      payoutInstructions: user.payoutInstructions,
    });

    const amountLabel = formatMoney(invoice.amountCents, invoice.currency);
    const dueLabel = formatShortDate(invoice.dueAt);
    const payout = formatPayoutSummary(user.payoutInstructions);
    const greetingName =
      invoice.deal.brand.contactName?.trim() ||
      `${invoice.deal.brand.name} team`;

    await sendEmail({
      to: targetEmail,
      replyTo: user.email,
      subject: `Invoice ${invoice.invoiceNumber} from ${creatorName} — ${invoice.deal.title} (${amountLabel})`,
      text: [
        `Hi ${greetingName},`,
        "",
        parsed.data.personalNote?.trim()
          ? parsed.data.personalNote.trim()
          : `Attached is Invoice ${invoice.invoiceNumber} for "${invoice.deal.title}" (${amountLabel}), due by ${dueLabel} (NET-${invoice.deal.paymentTermsDays}).`,
        "",
        `Amount Due: ${amountLabel}`,
        `Due Date: ${dueLabel}`,
        "",
        "How to pay directly (0% platform cut):",
        payout.textBlock,
        "",
        "Thank you!",
        creatorName,
      ].join("\n"),
      attachments: [
        {
          filename: `Invoice-${invoice.invoiceNumber}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });

    const nextStatus = invoice.status === "LATE" ? "LATE" : "SENT";

    const updated = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: nextStatus },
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

      await tx.deal.update({
        where: { id: invoice.dealId },
        data: {
          stage: "INVOICED",
          turnOwner: "BRAND",
        },
      });

      if (!invoice.deal.brand.contactEmail) {
        await tx.brand.update({
          where: { id: invoice.deal.brandId },
          data: { contactEmail: targetEmail },
        });
      }

      await tx.activityLog.create({
        data: {
          dealId: invoice.dealId,
          actorType: "CREATOR",
          message: `Emailed invoice ${invoice.invoiceNumber} to ${targetEmail}`,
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
    console.error("[Fullcut Invoice Send] Failed:", error);
    return NextResponse.json(
      { error: "Could not email that invoice right now. Please try again." },
      { status: 500 }
    );
  }
}
