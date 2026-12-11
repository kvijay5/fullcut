import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { DELIVERABLE_STATUS_META } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  parseOptionalDate,
  updateDeliverableSchema,
} from "@/lib/validators/deals";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; deliverableId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to update deliverables." },
      { status: 401 }
    );
  }

  const { id: dealId, deliverableId } = await context.params;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send valid JSON in your request." },
      { status: 400 }
    );
  }

  const parsed = updateDeliverableSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please check the deliverable details." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.deliverable.findFirst({
      where: {
        id: deliverableId,
        dealId,
        deal: { userId: user.id },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "We couldn't find that deliverable." },
        { status: 404 }
      );
    }

    const data = parsed.data;
    const updateData: Prisma.DeliverableUpdateInput = {};

    if (data.platform !== undefined) updateData.platform = data.platform;
    if (data.title !== undefined) updateData.title = data.title;
    if (data.dueDate !== undefined) {
      updateData.dueDate = parseOptionalDate(data.dueDate);
    }
    if (data.draftUrl !== undefined) updateData.draftUrl = data.draftUrl || null;
    if (data.liveUrl !== undefined) updateData.liveUrl = data.liveUrl || null;
    if (data.status !== undefined) updateData.status = data.status;

    const deliverable = await prisma.$transaction(async (tx) => {
      const updated = await tx.deliverable.update({
        where: { id: existing.id },
        data: updateData,
      });

      if (data.status !== undefined && data.status !== existing.status) {
        await tx.activityLog.create({
          data: {
            dealId,
            actorType: "CREATOR",
            message: `Marked '${updated.title}' as ${DELIVERABLE_STATUS_META[updated.status].label}`,
          },
        });
      }

      return updated;
    });

    return NextResponse.json({ deliverable });
  } catch (error) {
    console.error("[Fullcut Deliverable API] PATCH failed:", error);
    return NextResponse.json(
      { error: "Could not update this deliverable right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string; deliverableId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to remove deliverables." },
      { status: 401 }
    );
  }

  const { id: dealId, deliverableId } = await context.params;

  try {
    const existing = await prisma.deliverable.findFirst({
      where: {
        id: deliverableId,
        dealId,
        deal: { userId: user.id },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "We couldn't find that deliverable." },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.deliverable.delete({
        where: { id: existing.id },
      });

      await tx.activityLog.create({
        data: {
          dealId,
          actorType: "CREATOR",
          message: `Removed '${existing.title}' from What You Promised to Post`,
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Fullcut Deliverable API] DELETE failed:", error);
    return NextResponse.json(
      { error: "Could not delete this deliverable right now." },
      { status: 500 }
    );
  }
}
