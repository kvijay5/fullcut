import { NextResponse } from "next/server";
import { getAiQuotaStatus } from "@/lib/ai-quota";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view your contract checks." },
      { status: 401 }
    );
  }

  try {
    const [scans, quota, rawDeals] = await Promise.all([
      prisma.contractScan.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        include: {
          deal: {
            select: {
              id: true,
              title: true,
              brand: { select: { name: true } },
            },
          },
        },
      }),
      getAiQuotaStatus(user),
      prisma.deal.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          title: true,
          brand: { select: { name: true } },
        },
      }),
    ]);

    const deals = rawDeals.map((deal) => ({
      id: deal.id,
      title: deal.title,
      brandName: deal.brand.name,
    }));

    return NextResponse.json({ scans, quota, deals });
  } catch (error) {
    console.error("[Fullcut Contracts API] GET failed:", error);
    return NextResponse.json(
      { error: "Could not load your contract checks right now." },
      { status: 500 }
    );
  }
}
