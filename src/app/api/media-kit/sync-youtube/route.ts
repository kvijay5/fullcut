import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fetchYouTubeChannelStats, YouTubeServiceError } from "@/lib/youtube";

const syncRequestSchema = z.object({
  youtubeInput: z
    .string()
    .trim()
    .min(1, "Enter your YouTube @handle or channel URL first.")
    .max(200),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to sync YouTube stats." },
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

  const parsed = syncRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Enter a valid YouTube @handle or URL." },
      { status: 400 }
    );
  }

  try {
    const stats = await fetchYouTubeChannelStats(parsed.data.youtubeInput);

    const existing = await prisma.mediaKit.findUnique({
      where: { userId: user.id },
    });

    const existingStats =
      existing?.statsSnapshot &&
      typeof existing.statsSnapshot === "object" &&
      !Array.isArray(existing.statsSnapshot)
        ? (existing.statsSnapshot as Record<string, unknown>)
        : {};

    const mergedStats = {
      ...existingStats,
      subscribers: stats.subscribers,
      avgViewsLast10: stats.avgViewsLast10,
      totalViews: stats.totalViews,
      channelTitle: stats.channelTitle,
      channelAvatar: stats.channelAvatar,
    };

    const now = new Date();
    const mediaKit = await prisma.mediaKit.upsert({
      where: { userId: user.id },
      update: {
        youtubeHandle: stats.youtubeHandle,
        youtubeChannelId: stats.channelId,
        statsSnapshot: mergedStats,
        statsSyncedAt: now,
      },
      create: {
        userId: user.id,
        youtubeHandle: stats.youtubeHandle,
        youtubeChannelId: stats.channelId,
        statsSnapshot: mergedStats,
        statsSyncedAt: now,
      },
    });

    return NextResponse.json({ mediaKit });
  } catch (error) {
    if (error instanceof YouTubeServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("[Fullcut YouTube Sync] Failed:", error);
    return NextResponse.json(
      { error: "Could not sync YouTube stats right now." },
      { status: 500 }
    );
  }
}
