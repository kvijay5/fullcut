import { NextRequest, NextResponse } from "next/server";
import { getAiQuotaStatus, incrementAiQuota } from "@/lib/ai-quota";
import { getCurrentUser } from "@/lib/auth";
import { AiServiceError, parseDmToDeal } from "@/lib/gemini";
import { parseDmInputSchema } from "@/lib/validators/ai";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to use the DM helper." },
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

  const parsedInput = parseDmInputSchema.safeParse(rawBody);
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please paste a valid DM or email." },
      { status: 400 }
    );
  }

  try {
    const quotaStatus = await getAiQuotaStatus(user);
    if (quotaStatus.exceeded) {
      return NextResponse.json(
        {
          code: "AI_LIMIT_REACHED",
          error:
            "You've used your monthly AI helper limit. Upgrade to Founding Creator ($9/mo) or Pro for 50 scans/month.",
          quota: quotaStatus,
        },
        { status: 403 }
      );
    }

    const parsed = await parseDmToDeal(parsedInput.data.rawText);
    const updatedQuota = await incrementAiQuota(user.id);

    return NextResponse.json({
      parsed,
      quota: updatedQuota,
    });
  } catch (error) {
    if (error instanceof AiServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("[Fullcut Parse DM API] Failed:", error);
    return NextResponse.json(
      { error: "Could not read that message right now. Please try again." },
      { status: 500 }
    );
  }
}
