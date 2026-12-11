import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicMediaKit } from "@/components/kit/public-media-kit";
import { prisma } from "@/lib/prisma";
import {
  pastCollabSchema,
  ratePackageSchema,
  statsSnapshotSchema,
} from "@/lib/validators/media-kit";
import { z } from "zod";

function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  if (!url) return false;
  return (
    !url.includes("[PROJECT-REF]") &&
    !url.includes("[PASSWORD]") &&
    !url.includes("placeholder:placeholder")
  );
}

async function getPublishedCreatorKit(rawHandle: string) {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const handle = rawHandle.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { handle },
    include: { mediaKit: true },
  });

  if (!user || !user.mediaKit || !user.mediaKit.isPublished) {
    return null;
  }

  const parsedStats = statsSnapshotSchema.safeParse(
    user.mediaKit.statsSnapshot
  );
  const parsedPackages = z
    .array(ratePackageSchema)
    .safeParse(user.mediaKit.ratePackages);
  const parsedCollabs = z
    .array(pastCollabSchema)
    .safeParse(user.mediaKit.pastCollabs);

  return {
    creator: {
      name: user.name || `@${user.handle}`,
      handle: user.handle,
      avatarUrl: user.avatarUrl,
      planTier: user.planTier,
    },
    mediaKit: {
      headline: user.mediaKit.headline,
      bio: user.mediaKit.bio,
      nicheTags: user.mediaKit.nicheTags,
      theme: user.mediaKit.theme,
      youtubeHandle: user.mediaKit.youtubeHandle,
      statsSnapshot: parsedStats.success ? parsedStats.data : {},
      ratePackages: parsedPackages.success ? parsedPackages.data : [],
      pastCollabs: parsedCollabs.success ? parsedCollabs.data : [],
    },
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;

  try {
    const data = await getPublishedCreatorKit(handle);
    if (!data) {
      return {
        title: "Creator Media Kit",
        description: "Live Media Kit hosted on Fullcut.",
      };
    }

    return {
      title: `${data.creator.name} — Media Kit`,
      description: data.mediaKit.headline,
      openGraph: {
        title: `${data.creator.name} — Media Kit`,
        description: data.mediaKit.headline,
      },
    };
  } catch {
    return {
      title: "Creator Media Kit",
      description: "Live Media Kit hosted on Fullcut.",
    };
  }
}

async function KitContent({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const data = await getPublishedCreatorKit(handle);

  if (!data) {
    notFound();
  }

  return (
    <PublicMediaKit creator={data.creator} mediaKit={data.mediaKit} />
  );
}

export default function PublicMediaKitPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] text-sm text-[#64646A]">
          Loading media kit...
        </div>
      }
    >
      <KitContent params={params} />
    </Suspense>
  );
}
