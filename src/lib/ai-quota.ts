import type { PlanTier, User } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const FREE_AI_LIMIT = 2;
export const PRO_AI_LIMIT = 50;

export interface AiQuotaStatus {
  used: number;
  limit: number;
  remaining: number;
  exceeded: boolean;
}

export function getAiLimitForTier(planTier: PlanTier): number {
  return planTier === "FREE" ? FREE_AI_LIMIT : PRO_AI_LIMIT;
}

export async function getAiQuotaStatus(user: User): Promise<AiQuotaStatus> {
  const limit = getAiLimitForTier(user.planTier);
  const now = new Date();
  const resetAt = user.aiCreditsResetAt;

  const isPreviousMonth =
    resetAt.getUTCFullYear() !== now.getUTCFullYear() ||
    resetAt.getUTCMonth() !== now.getUTCMonth();

  if (isPreviousMonth) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        aiCreditsUsedMonth: 0,
        aiCreditsResetAt: now,
      },
    });

    return {
      used: 0,
      limit,
      remaining: limit,
      exceeded: false,
    };
  }

  const used = Math.max(0, user.aiCreditsUsedMonth);
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    exceeded: used >= limit,
  };
}

export async function incrementAiQuota(userId: string): Promise<AiQuotaStatus> {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      aiCreditsUsedMonth: { increment: 1 },
    },
  });

  const limit = getAiLimitForTier(updated.planTier);
  const used = Math.max(0, updated.aiCreditsUsedMonth);

  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    exceeded: used >= limit,
  };
}
