import { NextRequest, NextResponse } from "next/server";
import { getAiQuotaStatus, incrementAiQuota } from "@/lib/ai-quota";
import { getCurrentUser } from "@/lib/auth";
import { AiServiceError, scanContractPdf } from "@/lib/gemini";
import { prisma } from "@/lib/prisma";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { analyzeContractRequestSchema } from "@/lib/validators/ai";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

function isSafeUserFileKey(userId: string, fileKey: string): boolean {
  if (!fileKey.startsWith(`${userId}/`)) return false;
  if (fileKey.includes("..") || fileKey.includes("\\")) return false;
  return true;
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to check a contract." },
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

  const parsed = analyzeContractRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Invalid contract analysis request." },
      { status: 400 }
    );
  }

  const { fileKey, fileName, dealId } = parsed.data;

  if (!isSafeUserFileKey(user.id, fileKey)) {
    return NextResponse.json(
      { error: "You don't have access to that uploaded file." },
      { status: 403 }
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

    if (dealId) {
      const ownedDeal = await prisma.deal.findFirst({
        where: { id: dealId, userId: user.id },
        select: { id: true },
      });
      if (!ownedDeal) {
        return NextResponse.json(
          { error: "We couldn't find that brand deal on your account." },
          { status: 404 }
        );
      }
    }

    const admin = createAdminSupabaseClient();
    const { data: downloadedBlob, error: downloadError } = await admin.storage
      .from("contracts-private")
      .download(fileKey);

    if (downloadError || !downloadedBlob) {
      console.error("[Fullcut Contract Analyze] Storage download failed:", downloadError);
      return NextResponse.json(
        { error: "We couldn't read your uploaded PDF. Please upload it again." },
        { status: 400 }
      );
    }

    const pdfBuffer = Buffer.from(await downloadedBlob.arrayBuffer());
    const hasPdfHeader =
      pdfBuffer.byteLength >= 5 &&
      pdfBuffer.subarray(0, 5).toString("ascii") === "%PDF-";

    if (pdfBuffer.byteLength > MAX_PDF_BYTES || !hasPdfHeader) {
      try {
        await admin.storage.from("contracts-private").remove([fileKey]);
      } catch {
        // Best-effort cleanup of invalid file
      }
      return NextResponse.json(
        { error: "That file doesn't look like a valid PDF." },
        { status: 400 }
      );
    }

    const { report, modelUsed } = await scanContractPdf(pdfBuffer, fileName);

    const scan = await prisma.$transaction(async (tx) => {
      const created = await tx.contractScan.create({
        data: {
          userId: user.id,
          dealId: dealId ?? null,
          fileKey,
          fileName,
          overallRisk: report.overallRisk,
          plainSummary: report.plainSummary,
          extractedTerms: report.extractedTerms,
          flags: report.flags,
          modelUsed,
        },
        include: {
          deal: {
            select: {
              id: true,
              title: true,
              brand: { select: { name: true } },
            },
          },
        },
      });

      if (dealId) {
        await tx.activityLog.create({
          data: {
            dealId,
            actorType: "CREATOR",
            message: `Scanned brand contract (${fileName}) — Result: ${report.overallRisk}`,
          },
        });
      }

      return created;
    });

    const updatedQuota = await incrementAiQuota(user.id);

    return NextResponse.json(
      { scan, quota: updatedQuota },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AiServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("[Fullcut Contract Analyze] Failed:", error);
    return NextResponse.json(
      { error: "Could not finish checking that contract right now." },
      { status: 500 }
    );
  }
}
