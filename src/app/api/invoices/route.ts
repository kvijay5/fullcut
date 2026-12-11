import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import {
  formatPayoutSummary,
  generateNextInvoiceNumber,
} from "@/lib/invoice-pdf";
import { prisma } from "@/lib/prisma";
import { parseOptionalDate } from "@/lib/validators/deals";
import { createInvoiceSchema } from "@/lib/validators/invoices";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view your invoices." },
      { status: 401 }
    );
  }

  try {
    const [invoices, rawDeals] = await Promise.all([
      prisma.invoice.findMany({
        where: { userId: user.id },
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
        orderBy: { createdAt: "desc" },
      }),
      prisma.deal.findMany({
        where: {
          userId: user.id,
          stage: { not: "LOST" },
        },
        include: {
          brand: {
            select: {
              name: true,
              contactEmail: true,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    const waitingCents = invoices
      .filter((inv) => inv.status === "SENT" || inv.status === "LATE")
      .reduce((sum, inv) => sum + inv.amountCents, 0);

    const lateInvoices = invoices.filter((inv) => inv.status === "LATE");
    const lateCents = lateInvoices.reduce(
      (sum, inv) => sum + inv.amountCents,
      0
    );

    const paidCents = invoices
      .filter((inv) => inv.status === "PAID")
      .reduce((sum, inv) => sum + inv.amountCents, 0);

    const draftCount = invoices.filter((inv) => inv.status === "DRAFT").length;

    const deals = rawDeals.map((deal) => ({
      id: deal.id,
      title: deal.title,
      brandName: deal.brand.name,
      brandEmail: deal.brand.contactEmail,
      amountCents: deal.amountCents,
      currency: deal.currency,
      paymentTermsDays: deal.paymentTermsDays,
    }));

    const hasPayoutDetails = formatPayoutSummary(
      user.payoutInstructions
    ).hasDetails;

    return NextResponse.json({
      invoices,
      deals,
      summary: {
        waitingCents,
        lateCents,
        paidCents,
        draftCount,
        lateCount: lateInvoices.length,
      },
      user: {
        planTier: user.planTier,
        hasPayoutDetails,
        defaultCurrency: user.defaultCurrency,
      },
    });
  } catch (error) {
    console.error("[Fullcut Invoices GET] Failed:", error);
    return NextResponse.json(
      { error: "Could not load your invoices right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to create an invoice." },
      { status: 401 }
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

  const parsed = createInvoiceSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please check your invoice details." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  if (data.autoChaseEnabled && user.planTier === "FREE") {
    return NextResponse.json(
      {
        code: "PRO_REQUIRED",
        error:
          "Automatic late-payment reminders are included in Founding Creator ($9/mo) and Creator Pro.",
      },
      { status: 403 }
    );
  }

  try {
    const deal = await prisma.deal.findFirst({
      where: { id: data.dealId, userId: user.id },
      include: {
        brand: { select: { name: true } },
      },
    });

    if (!deal) {
      return NextResponse.json(
        { error: "We couldn't find that brand deal on your account." },
        { status: 404 }
      );
    }

    const amountCents =
      data.amountDollars !== undefined
        ? Math.round(data.amountDollars * 100)
        : deal.amountCents;

    const customDueDate = parseOptionalDate(data.dueDate);
    const dueAt =
      customDueDate ??
      new Date(Date.now() + deal.paymentTermsDays * 24 * 60 * 60 * 1000);

    const baseNumber = await generateNextInvoiceNumber(user.id);

    const createWithNumber = async (invoiceNumber: string) =>
      prisma.$transaction(async (tx) => {
        const created = await tx.invoice.create({
          data: {
            userId: user.id,
            dealId: deal.id,
            invoiceNumber,
            amountCents,
            currency: deal.currency,
            dueAt,
            status: "DRAFT",
            autoChaseEnabled: data.autoChaseEnabled,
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
            dealId: deal.id,
            actorType: "CREATOR",
            message: `Created invoice ${invoiceNumber} for ${formatMoney(amountCents, deal.currency)}`,
          },
        });

        return created;
      });

    try {
      const invoice = await createWithNumber(baseNumber);
      return NextResponse.json({ invoice }, { status: 201 });
    } catch (error) {
      const isUniqueCollision =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === "P2002";

      if (!isUniqueCollision) {
        throw error;
      }

      const fallbackNumber = `${baseNumber}-${randomBytes(2).toString("hex").toUpperCase()}`;
      const invoice = await createWithNumber(fallbackNumber);
      return NextResponse.json({ invoice }, { status: 201 });
    }
  } catch (error) {
    console.error("[Fullcut Invoices POST] Failed:", error);
    return NextResponse.json(
      { error: "Could not create that invoice right now." },
      { status: 500 }
    );
  }
}
