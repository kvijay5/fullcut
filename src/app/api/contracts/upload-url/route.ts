import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAiQuotaStatus } from "@/lib/ai-quota";
import { getCurrentUser } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { uploadUrlRequestSchema } from "@/lib/validators/ai";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to upload a contract." },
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

  const parsed = uploadUrlRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please select a valid PDF under 10 MB." },
      { status: 400 }
    );
  }

  try {
    const quota = await getAiQuotaStatus(user);
    if (quota.exceeded) {
      return NextResponse.json(
        {
          code: "AI_LIMIT_REACHED",
          error:
            "You've used your monthly AI helper limit. Upgrade to Founding Creator ($9/mo) or Pro for 50 scans/month.",
          quota,
        },
        { status: 403 }
      );
    }

    const fileKey = `${user.id}/${randomUUID()}.pdf`;
    const admin = createAdminSupabaseClient();
    const { data, error } = await admin.storage
      .from("contracts-private")
      .createSignedUploadUrl(fileKey);

    if (error || !data) {
      console.error("[Fullcut Upload URL] Supabase Storage error:", error);
      return NextResponse.json(
        {
          error:
            "Private contract storage isn't ready yet. Confirm the contracts-private bucket exists in Supabase.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      fileKey,
      signedUrl: data.signedUrl,
      token: data.token,
    });
  } catch (error) {
    console.error("[Fullcut Upload URL] Failed:", error);
    return NextResponse.json(
      {
        error:
          "Could not prepare your private upload. Check your Supabase configuration.",
      },
      { status: 503 }
    );
  }
}
