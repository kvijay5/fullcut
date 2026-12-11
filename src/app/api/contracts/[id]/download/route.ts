import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to download this contract." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  try {
    const scan = await prisma.contractScan.findFirst({
      where: { id, userId: user.id },
      select: { fileKey: true },
    });

    if (!scan) {
      return NextResponse.json(
        { error: "We couldn't find that contract." },
        { status: 404 }
      );
    }

    const admin = createAdminSupabaseClient();
    const { data, error } = await admin.storage
      .from("contracts-private")
      .createSignedUrl(scan.fileKey, 300);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { error: "Could not create a private download link right now." },
        { status: 503 }
      );
    }

    return NextResponse.json({ url: data.signedUrl });
  } catch (error) {
    console.error("[Fullcut Contract Download] Failed:", error);
    return NextResponse.json(
      { error: "Could not generate a download link right now." },
      { status: 503 }
    );
  }
}
