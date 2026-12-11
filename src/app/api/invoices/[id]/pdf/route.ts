import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { renderInvoicePdfBuffer } from "@/lib/invoice-pdf";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to download this invoice PDF." },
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

    const pdfBuffer = await renderInvoicePdfBuffer({
      invoiceNumber: invoice.invoiceNumber,
      issuedAt: invoice.issuedAt,
      dueAt: invoice.dueAt,
      amountCents: invoice.amountCents,
      currency: invoice.currency,
      paymentTermsDays: invoice.deal.paymentTermsDays,
      creatorName: user.name || `@${user.handle}`,
      creatorEmail: user.email,
      planTier: user.planTier,
      brandName: invoice.deal.brand.name,
      brandContactName: invoice.deal.brand.contactName,
      brandContactEmail: invoice.deal.brand.contactEmail,
      dealTitle: invoice.deal.title,
      agreedSummary: invoice.deal.agreedSummary,
      deliverables: invoice.deal.deliverables,
      payoutInstructions: user.payoutInstructions,
    });

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Fullcut-${invoice.invoiceNumber}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[Fullcut Invoice PDF] Failed:", error);
    return NextResponse.json(
      { error: "Could not render that invoice PDF right now." },
      { status: 500 }
    );
  }
}
