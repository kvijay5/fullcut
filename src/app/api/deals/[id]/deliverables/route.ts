import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createDeliverableSchema,
  parseOptionalDate,
} from "@/lib/validators/deals";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to add deliverables." },
      { status: 401 }
    );
  }

  const { id: dealId } = await context.params;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send valid JSON in your request." },
      { status: 400 }
    );
  }

  const parsed = createDeliverableSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please check the deliverable details." },
      { status: 400 }
    );
  }

  try {
    const deal = await prisma.deal.findFirst({
      where: { id: dealId, userId: user.id },
      select: { id: true },
    });

    if (!deal) {
      return NextResponse.json(
        { error: "We couldn't find that brand deal." },
        { status: 404 }
      );
    }

    const data = parsed.data;

    const deliverable = await prisma.$transaction(async (tx) => {
      const created = await tx.deliverable.create({
        data: {
          dealId: deal.id,
          platform: data.platform,
          title: data.title,
          dueDate: parseOptionalDate(data.dueDate),
          draftUrl: data.draftUrl || null,
          liveUrl: data.liveUrl || null,
          status: data.status,
        },
      });

      await tx.activityLog.create({
        data: {
          dealId: deal.id,
          actorType: "CREATOR",
          message: `Added "${created.title}" (${created.platform}) to What You Promised to Post`,
        },
      });

      return created;
    });

    return NextResponse.json({ deliverable }, { status: 201 });
  } catch (error) {
    console.error("[Fullcut Deliverables API] POST failed:", error);
    return NextResponse.json(
      { error: "Could not add this deliverable right now." },
      { status: 500 }
    );
  }
}
