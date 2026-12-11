import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const attachDealSchema = z.object({
  dealId: z.string().uuid().nullable(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view this contract check." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  try {
    const scan = await prisma.contractScan.findFirst({
      where: { id, userId: user.id },
      include: {
        deal: {
          select: {
            id: true,
            title: true,
            brand: { select: { name: true } },
          },
        },
      },
    });

    if (!scan) {
      return NextResponse.json(
        { error: "We couldn't find that contract check." },
        { status: 404 }
      );
    }

    return NextResponse.json({ scan });
  } catch (error) {
    console.error("[Fullcut Contract GET] Failed:", error);
    return NextResponse.json(
      { error: "Could not load that contract check right now." },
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
      { error: "Please sign in to update this contract check." },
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

  const parsed = attachDealSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please select a valid brand deal." },
      { status: 400 }
    );
  }

  const { dealId } = parsed.data;

  try {
    const existing = await prisma.contractScan.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "We couldn't find that contract check." },
        { status: 404 }
      );
    }

    if (dealId) {
      const ownedDeal = await prisma.deal.findFirst({
        where: { id: dealId, userId: user.id },
        select: { id: true },
      });
      if (!ownedDeal) {
        return NextResponse.json(
          { error: "We couldn't find that brand deal on your account." },
          { status: 404 }
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const scan = await tx.contractScan.update({
        where: { id: existing.id },
        data: { dealId },
        include: {
          deal: {
            select: {
              id: true,
              title: true,
              brand: { select: { name: true } },
            },
          },
        },
      });

      if (dealId && dealId !== existing.dealId) {
        await tx.activityLog.create({
          data: {
            dealId,
            actorType: "CREATOR",
            message: `Attached contract check (${existing.fileName}) — Result: ${existing.overallRisk}`,
          },
        });
      }

      return scan;
    });

    return NextResponse.json({ scan: updated });
  } catch (error) {
    console.error("[Fullcut Contract PATCH] Failed:", error);
    return NextResponse.json(
      { error: "Could not update this contract check right now." },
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
      { error: "Please sign in to delete this contract check." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  try {
    const existing = await prisma.contractScan.findFirst({
      where: { id, userId: user.id },
      select: { id: true, fileKey: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "We couldn't find that contract check." },
        { status: 404 }
      );
    }

    try {
      const admin = createAdminSupabaseClient();
      await admin.storage
        .from("contracts-private")
        .remove([existing.fileKey]);
    } catch {
      // Best-effort storage removal if already deleted or storage unavailable
    }

    await prisma.contractScan.delete({
      where: { id: existing.id },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Fullcut Contract DELETE] Failed:", error);
    return NextResponse.json(
      { error: "Could not delete this contract check right now." },
      { status: 500 }
    );
  }
}
