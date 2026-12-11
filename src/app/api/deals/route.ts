import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { DealStage, Prisma, TurnOwner } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import {
  FREE_ACTIVE_DEAL_LIMIT,
  isDealStageActive,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  createDealSchema,
  DEAL_STAGE_VALUES,
  parseOptionalDate,
  TURN_OWNER_VALUES,
} from "@/lib/validators/deals";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view Your Brand Deals." },
      { status: 401 }
    );
  }

  const { searchParams } = request.nextUrl;
  const query = searchParams.get("q")?.trim() ?? "";
  const turnOwnerParam = searchParams.get("turnOwner")?.trim() ?? "";
  const stageParam = searchParams.get("stage")?.trim() ?? "";

  const where: Prisma.DealWhereInput = {
    userId: user.id,
  };

  if (
    turnOwnerParam &&
    (TURN_OWNER_VALUES as readonly string[]).includes(turnOwnerParam)
  ) {
    where.turnOwner = turnOwnerParam as TurnOwner;
  }

  if (
    stageParam &&
    (DEAL_STAGE_VALUES as readonly string[]).includes(stageParam)
  ) {
    where.stage = stageParam as DealStage;
  }

  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { agreedSummary: { contains: query, mode: "insensitive" } },
      { brand: { name: { contains: query, mode: "insensitive" } } },
    ];
  }

  try {
    const [deals, activeDealsCount] = await Promise.all([
      prisma.deal.findMany({
        where,
        include: {
          brand: true,
          deliverables: {
            orderBy: { createdAt: "asc" },
          },
          _count: {
            select: {
              invoices: true,
              contractScans: true,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.deal.count({
        where: {
          userId: user.id,
          stage: { notIn: ["PAID", "LOST"] },
        },
      }),
    ]);

    return NextResponse.json({
      deals,
      activeDealsCount,
      planTier: user.planTier,
      dealLimit: user.planTier === "FREE" ? FREE_ACTIVE_DEAL_LIMIT : null,
    });
  } catch (error) {
    console.error("[Fullcut Deals API] GET failed:", error);
    return NextResponse.json(
      { error: "Could not load your brand deals right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to create a brand deal." },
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

  const parsed = createDealSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please check your deal details." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    if (user.planTier === "FREE" && isDealStageActive(data.stage)) {
      const existingActiveCount = await prisma.deal.count({
        where: {
          userId: user.id,
          stage: { notIn: ["PAID", "LOST"] },
        },
      });

      if (existingActiveCount >= FREE_ACTIVE_DEAL_LIMIT) {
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

    const portalToken = randomBytes(32).toString("hex");
    const amountCents = Math.round(data.amountDollars * 100);

    const createdDeal = await prisma.$transaction(async (tx) => {
      let brand = await tx.brand.findFirst({
        where: {
          userId: user.id,
          name: { equals: data.brandName, mode: "insensitive" },
        },
      });

      if (!brand) {
        brand = await tx.brand.create({
          data: {
            userId: user.id,
            name: data.brandName,
            contactName: data.contactName || null,
            contactEmail: data.contactEmail || null,
          },
        });
      } else if (
        (data.contactName && !brand.contactName) ||
        (data.contactEmail && !brand.contactEmail)
      ) {
        brand = await tx.brand.update({
          where: { id: brand.id },
          data: {
            contactName: brand.contactName || data.contactName || null,
            contactEmail: brand.contactEmail || data.contactEmail || null,
          },
        });
      }

      const deal = await tx.deal.create({
        data: {
          userId: user.id,
          brandId: brand.id,
          title: data.title,
          stage: data.stage,
          turnOwner: data.turnOwner,
          nextActionNote: data.nextActionNote || null,
          stageDueDate: parseOptionalDate(data.stageDueDate),
          agreedSummary: data.agreedSummary || null,
          amountCents,
          currency: data.currency,
          paymentTermsDays: data.paymentTermsDays,
          adRightsType: data.adRightsType,
          adRightsExpiryDate: parseOptionalDate(data.adRightsExpiryDate),
          exclusivityNotes: data.exclusivityNotes || null,
          exclusivityExpiryDate: parseOptionalDate(data.exclusivityExpiryDate),
          portalToken,
          deliverables:
            data.deliverables && data.deliverables.length > 0
              ? {
                  create: data.deliverables.map((item) => ({
                    platform: item.platform,
                    title: item.title,
                    dueDate: parseOptionalDate(item.dueDate),
                  })),
                }
              : undefined,
          activityLogs: {
            create: {
              actorType: "CREATOR",
              message: `Created brand deal with ${brand.name}`,
            },
          },
        },
        include: {
          brand: true,
          deliverables: {
            orderBy: { createdAt: "asc" },
          },
          _count: {
            select: {
              invoices: true,
              contractScans: true,
            },
          },
        },
      });

      return deal;
    });

    return NextResponse.json({ deal: createdDeal }, { status: 201 });
  } catch (error) {
    console.error("[Fullcut Deals API] POST failed:", error);
    return NextResponse.json(
      { error: "Could not save this brand deal right now." },
      { status: 500 }
    );
  }
}
