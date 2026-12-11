import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view Ad Rights tracking." },
      { status: 401 }
    );
  }

  try {
    const deals = await prisma.deal.findMany({
      where: {
        userId: user.id,
        OR: [
          { adRightsType: { not: "ORGANIC_ONLY" } },
          { adRightsExpiryDate: { not: null } },
          { exclusivityNotes: { not: null } },
        ],
      },
      include: {
        brand: true,
      },
    });

    const filtered = deals.filter(
      (deal) =>
        deal.adRightsType !== "ORGANIC_ONLY" ||
        deal.adRightsExpiryDate !== null ||
        (deal.exclusivityNotes !== null && deal.exclusivityNotes.trim() !== "")
    );

    filtered.sort((a, b) => {
      if (a.adRightsType === "FOREVER" && b.adRightsType !== "FOREVER") {
        return -1;
      }
      if (b.adRightsType === "FOREVER" && a.adRightsType !== "FOREVER") {
        return 1;
      }

      const aTime = a.adRightsExpiryDate
        ? a.adRightsExpiryDate.getTime()
        : Number.MAX_SAFE_INTEGER;
      const bTime = b.adRightsExpiryDate
        ? b.adRightsExpiryDate.getTime()
        : Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

    return NextResponse.json({ deals: filtered });
  } catch (error) {
    console.error("[Fullcut Ad Rights API] GET failed:", error);
    return NextResponse.json(
      { error: "Could not load Ad Rights deals right now." },
      { status: 500 }
    );
  }
}
