import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import {
  DEAL_STAGE_META,
  formatMoney,
  FREE_ACTIVE_DEAL_LIMIT,
  isDealStageActive,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { parseOptionalDate, updateDealSchema } from "@/lib/validators/deals";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view this brand deal." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  try {
    const deal = await prisma.deal.findFirst({
      where: { id, userId: user.id },
      include: {
        brand: true,
        deliverables: {
          orderBy: { createdAt: "asc" },
        },
        invoices: {
          orderBy: { createdAt: "desc" },
        },
        contractScans: {
          orderBy: { createdAt: "desc" },
        },
        activityLogs: {
          orderBy: { createdAt: "desc" },
          take: 30,
        },
      },
    });

    if (!deal) {
      return NextResponse.json(
        { error: "We couldn't find that brand deal." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deal });
  } catch (error) {
    console.error("[Fullcut Deal API] GET failed:", error);
    return NextResponse.json(
      { error: "Could not load this brand deal right now." },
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
      { error: "Please sign in to update this brand deal." },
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

  const parsed = updateDealSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please check your deal update fields." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const existing = await prisma.deal.findFirst({
      where: { id, userId: user.id },
      include: { brand: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "We couldn't find that brand deal." },
        { status: 404 }
      );
    }

    if (
      user.planTier === "FREE" &&
      data.stage !== undefined &&
      !isDealStageActive(existing.stage) &&
      isDealStageActive(data.stage)
    ) {
      const activeCount = await prisma.deal.count({
        where: {
          userId: user.id,
          stage: { notIn: ["PAID", "LOST"] },
        },
      });

      if (activeCount >= FREE_ACTIVE_DEAL_LIMIT) {
        return NextResponse.json(
          {
            code: "DEAL_LIMIT_REACHED",
            error:
              "Free plan includes up to 3 active brand deals. Upgrade to Founding Creator ($9/mo) or Pro for unlimited deals.",
          },
          { status: 403 }
        );
      }
    }

    const updatedDeal = await prisma.$transaction(async (tx) => {
      let targetBrandId = existing.brandId;

      if (data.brandId && data.brandId !== existing.brandId) {
        const ownedBrand = await tx.brand.findFirst({
          where: { id: data.brandId, userId: user.id },
        });
        if (ownedBrand) {
          targetBrandId = ownedBrand.id;
        }
      }

      if (
        data.brandName !== undefined ||
        data.contactName !== undefined ||
        data.contactEmail !== undefined
      ) {
        await tx.brand.update({
          where: { id: targetBrandId },
          data: {
            ...(data.brandName !== undefined ? { name: data.brandName } : {}),
            ...(data.contactName !== undefined
              ? { contactName: data.contactName || null }
              : {}),
            ...(data.contactEmail !== undefined
              ? { contactEmail: data.contactEmail || null }
              : {}),
          },
        });
      }

      const updateData: Prisma.DealUpdateInput = {
        ...(targetBrandId !== existing.brandId
          ? { brand: { connect: { id: targetBrandId } } }
          : {}),
      };

      if (data.title !== undefined) updateData.title = data.title;
      if (data.stage !== undefined) updateData.stage = data.stage;
      if (data.turnOwner !== undefined) updateData.turnOwner = data.turnOwner;
      if (data.nextActionNote !== undefined) {
        updateData.nextActionNote = data.nextActionNote || null;
      }
      if (data.stageDueDate !== undefined) {
        updateData.stageDueDate = parseOptionalDate(data.stageDueDate);
      }
      if (data.agreedSummary !== undefined) {
        updateData.agreedSummary = data.agreedSummary || null;
      }
      if (data.amountDollars !== undefined) {
        updateData.amountCents = Math.round(data.amountDollars * 100);
      }
      if (data.currency !== undefined) updateData.currency = data.currency;
      if (data.paymentTermsDays !== undefined) {
        updateData.paymentTermsDays = data.paymentTermsDays;
      }
      if (data.adRightsType !== undefined) {
        updateData.adRightsType = data.adRightsType;
      }
      if (data.adRightsExpiryDate !== undefined) {
        updateData.adRightsExpiryDate = parseOptionalDate(data.adRightsExpiryDate);
      }
      if (data.exclusivityNotes !== undefined) {
        updateData.exclusivityNotes = data.exclusivityNotes || null;
      }
      if (data.exclusivityExpiryDate !== undefined) {
        updateData.exclusivityExpiryDate = parseOptionalDate(
          data.exclusivityExpiryDate
        );
      }

      const logsToWrite: Array<{ actorType: string; message: string }> = [];

      if (data.stage !== undefined && data.stage !== existing.stage) {
        logsToWrite.push({
          actorType: "CREATOR",
          message: `Moved deal from ${DEAL_STAGE_META[existing.stage].label} to ${DEAL_STAGE_META[data.stage].label}`,
        });
      }

      if (
        data.turnOwner !== undefined &&
        data.turnOwner !== existing.turnOwner
      ) {
        logsToWrite.push({
          actorType: "CREATOR",
          message: `Switched turn to ${
            data.turnOwner === "CREATOR" ? "Your Turn" : "Waiting on Brand"
          }`,
        });
      }

      if (data.amountDollars !== undefined) {
        const nextAmountCents = Math.round(data.amountDollars * 100);
        const nextCurrency = data.currency ?? existing.currency;
        if (nextAmountCents !== existing.amountCents) {
          logsToWrite.push({
            actorType: "CREATOR",
            message: `Updated deal fee from ${formatMoney(existing.amountCents, existing.currency)} to ${formatMoney(nextAmountCents, nextCurrency)}`,
          });
        }
      }

      if (logsToWrite.length > 0) {
        updateData.activityLogs = {
          create: logsToWrite,
        };
      }

      return tx.deal.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          brand: true,
          deliverables: {
            orderBy: { createdAt: "asc" },
          },
          invoices: {
            orderBy: { createdAt: "desc" },
          },
          contractScans: {
            orderBy: { createdAt: "desc" },
          },
          activityLogs: {
            orderBy: { createdAt: "desc" },
            take: 30,
          },
        },
      });
    });

    return NextResponse.json({ deal: updatedDeal });
  } catch (error) {
    console.error("[Fullcut Deal API] PATCH failed:", error);
    return NextResponse.json(
      { error: "Could not save changes to this brand deal." },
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
      { error: "Please sign in to delete this brand deal." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  try {
    const existing = await prisma.deal.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "We couldn't find that brand deal." },
        { status: 404 }
      );
    }

    await prisma.deal.delete({
      where: { id: existing.id },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Fullcut Deal API] DELETE failed:", error);
    return NextResponse.json(
      { error: "Could not delete this brand deal right now." },
      { status: 500 }
    );
  }
}
