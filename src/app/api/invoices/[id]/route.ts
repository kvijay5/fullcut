import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseOptionalDate } from "@/lib/validators/deals";
import { updateInvoiceSchema } from "@/lib/validators/invoices";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view this invoice." },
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

    return NextResponse.json({ invoice });
  } catch (error) {
    console.error("[Fullcut Invoice GET] Failed:", error);
    return NextResponse.json(
      { error: "Could not load this invoice right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to update this invoice." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send valid JSON in your request." },
      { status: 400 }
    );
  }

  const parsed = updateInvoiceSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Invalid invoice update payload." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  if (data.autoChaseEnabled === true && user.planTier === "FREE") {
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
    const existing = await prisma.invoice.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "We couldn't find that invoice." },
        { status: 404 }
      );
    }

    const parsedDueDate =
      data.dueDate !== undefined ? parseOptionalDate(data.dueDate) : undefined;

    if (data.status === "PAID") {
      const updated = await prisma.$transaction(async (tx) => {
        const inv = await tx.invoice.update({
          where: { id: existing.id },
          data: {
            status: "PAID",
            paidAt: new Date(),
            autoChaseEnabled: false,
            ...(parsedDueDate ? { dueAt: parsedDueDate } : {}),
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

        await tx.deal.update({
          where: { id: existing.dealId },
          data: {
            stage: "PAID",
            turnOwner: "CREATOR",
          },
        });

        await tx.activityLog.create({
          data: {
            dealId: existing.dealId,
            actorType: "CREATOR",
            message: `Marked invoice ${existing.invoiceNumber} as Paid`,
          },
        });

        return inv;
      });

      return NextResponse.json({ invoice: updated });
    }

    const updateData: Prisma.InvoiceUpdateInput = {};
    if (data.status !== undefined) updateData.status = data.status;
    if (parsedDueDate) updateData.dueAt = parsedDueDate;
    if (data.autoChaseEnabled !== undefined) {
      updateData.autoChaseEnabled = data.autoChaseEnabled;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.update({
        where: { id: existing.id },
        data: updateData,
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

      if (data.status && data.status !== existing.status) {
        await tx.activityLog.create({
          data: {
            dealId: existing.dealId,
            actorType: "CREATOR",
            message: `Updated invoice ${existing.invoiceNumber} status to ${data.status}`,
          },
        });
      }

      return inv;
    });

    return NextResponse.json({ invoice: updated });
  } catch (error) {
    console.error("[Fullcut Invoice PATCH] Failed:", error);
    return NextResponse.json(
      { error: "Could not update this invoice right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to delete this invoice." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  try {
    const existing = await prisma.invoice.findFirst({
      where: { id, userId: user.id },
      select: { id: true, dealId: true, invoiceNumber: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "We couldn't find that invoice." },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.invoice.delete({
        where: { id: existing.id },
      });

      await tx.activityLog.create({
        data: {
          dealId: existing.dealId,
          actorType: "CREATOR",
          message: `Removed invoice ${existing.invoiceNumber}`,
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Fullcut Invoice DELETE] Failed:", error);
    return NextResponse.json(
      { error: "Could not delete this invoice right now." },
      { status: 500 }
    );
  }
}
