import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateMediaKitSchema } from "@/lib/validators/media-kit";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to edit your Live Media Kit." },
      { status: 401 }
    );
  }

  try {
    let mediaKit = await prisma.mediaKit.findUnique({
      where: { userId: user.id },
    });

    if (!mediaKit) {
      mediaKit = await prisma.mediaKit.create({
        data: {
          userId: user.id,
        },
      });
    }

    return NextResponse.json({
      mediaKit,
      user: {
        name: user.name,
        handle: user.handle,
        avatarUrl: user.avatarUrl,
        planTier: user.planTier,
      },
    });
  } catch (error) {
    console.error("[Fullcut Media Kit GET] Failed:", error);
    return NextResponse.json(
      { error: "Could not load your Live Media Kit right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to update your Live Media Kit." },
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

  const parsed = updateMediaKitSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please check your Media Kit fields." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const existing = await prisma.mediaKit.findUnique({
      where: { userId: user.id },
    });

    const existingStats =
      existing?.statsSnapshot &&
      typeof existing.statsSnapshot === "object" &&
      !Array.isArray(existing.statsSnapshot)
        ? (existing.statsSnapshot as Record<string, unknown>)
        : {};

    const mergedStats = data.statsSnapshot
      ? {
          ...existingStats,
          ...data.statsSnapshot,
        }
      : existingStats;

    const mediaKit = await prisma.mediaKit.upsert({
      where: { userId: user.id },
      update: {
        headline: data.headline,
        bio: data.bio,
        nicheTags: data.nicheTags,
        theme: data.theme,
        youtubeHandle: data.youtubeHandle || null,
        isPublished: data.isPublished,
        statsSnapshot: mergedStats as object,
        ratePackages: data.ratePackages,
        pastCollabs: data.pastCollabs,
      },
      create: {
        userId: user.id,
        headline: data.headline,
        bio: data.bio,
        nicheTags: data.nicheTags,
        theme: data.theme,
        youtubeHandle: data.youtubeHandle || null,
        isPublished: data.isPublished,
        statsSnapshot: mergedStats as object,
        ratePackages: data.ratePackages,
        pastCollabs: data.pastCollabs,
      },
    });

    return NextResponse.json({ mediaKit });
  } catch (error) {
    console.error("[Fullcut Media Kit PATCH] Failed:", error);
    return NextResponse.json(
      { error: "Could not save your Media Kit changes right now." },
      { status: 500 }
    );
  }
}
