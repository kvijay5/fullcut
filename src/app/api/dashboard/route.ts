import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  daysUntil,
  formatMoney,
  isDealStageActive,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";

export interface AttentionItem {
  id: string;
  dealId: string;
  tone: "red" | "amber" | "blue" | "emerald";
  title: string;
  subtitle: string;
  href: string;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view your workspace." },
      { status: 401 }
    );
  }

  try {
    const [deals, invoices] = await Promise.all([
      prisma.deal.findMany({
        where: { userId: user.id },
        include: {
          brand: true,
          deliverables: {
            select: {
              id: true,
              title: true,
              status: true,
              updatedAt: true,
            },
          },
          invoices: {
            select: {
              id: true,
              status: true,
              amountCents: true,
              dueAt: true,
              paidAt: true,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.invoice.findMany({
        where: { userId: user.id },
        include: {
          deal: {
            select: {
              id: true,
              title: true,
              currency: true,
              brand: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    const now = new Date();
    const startOfMonthUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );

    const activeDeals = deals.filter((deal) => isDealStageActive(deal.stage));

    const dealsWaitingCents = deals
      .filter((deal) => deal.stage === "SENT" || deal.stage === "INVOICED")
      .reduce((sum, deal) => sum + deal.amountCents, 0);

    const invoicesWaitingCents = invoices
      .filter((inv) => inv.status === "SENT" || inv.status === "LATE")
      .reduce((sum, inv) => sum + inv.amountCents, 0);

    const moneyWaitingCents = Math.max(dealsWaitingCents, invoicesWaitingCents);

    const lateInvoices = invoices.filter((inv) => inv.status === "LATE");
    const lateInvoiceDealIds = new Set(lateInvoices.map((inv) => inv.dealId));

    const overdueInvoicedDeals = deals.filter((deal) => {
      if (deal.stage !== "INVOICED") return false;
      if (lateInvoiceDealIds.has(deal.id)) return false;
      const days = daysUntil(deal.stageDueDate);
      return days !== null && days < 0;
    });

    const lateCount = lateInvoices.length + overdueInvoicedDeals.length;
    const lateAmountCents =
      lateInvoices.reduce((sum, inv) => sum + inv.amountCents, 0) +
      overdueInvoicedDeals.reduce((sum, deal) => sum + deal.amountCents, 0);

    const paidDealsThisMonth = deals.filter(
      (deal) => deal.stage === "PAID" && deal.updatedAt >= startOfMonthUtc
    );
    const paidDealIdsThisMonth = new Set(paidDealsThisMonth.map((d) => d.id));

    const extraPaidInvoicesThisMonth = invoices.filter(
      (inv) =>
        inv.status === "PAID" &&
        inv.paidAt !== null &&
        inv.paidAt >= startOfMonthUtc &&
        !paidDealIdsThisMonth.has(inv.dealId)
    );

    const earnedThisMonthCents =
      paidDealsThisMonth.reduce((sum, deal) => sum + deal.amountCents, 0) +
      extraPaidInvoicesThisMonth.reduce((sum, inv) => sum + inv.amountCents, 0);

    const adRightsEndingSoonDeals = deals.filter((deal) => {
      if (deal.stage === "LOST") return false;
      const remaining = daysUntil(deal.adRightsExpiryDate);
      return remaining !== null && remaining >= 0 && remaining <= 30;
    });

    const needsAttentionCandidates: Array<
      AttentionItem & { priority: number }
    > = [];

    for (const inv of lateInvoices) {
      const overdueDays = Math.abs(daysUntil(inv.dueAt) ?? 1);
      needsAttentionCandidates.push({
        id: `late-inv-${inv.id}`,
        dealId: inv.dealId,
        tone: "red",
        title: `${inv.deal.brand.name} payment is ${overdueDays}d late`,
        subtitle: `${formatMoney(inv.amountCents, inv.currency)} · ${inv.deal.title}`,
        href: `/deals?dealId=${inv.dealId}`,
        priority: 1,
      });
    }

    for (const deal of overdueInvoicedDeals) {
      const overdueDays = Math.abs(daysUntil(deal.stageDueDate) ?? 1);
      needsAttentionCandidates.push({
        id: `late-deal-${deal.id}`,
        dealId: deal.id,
        tone: "red",
        title: `${deal.brand.name} invoice looks ${overdueDays}d overdue`,
        subtitle: `${formatMoney(deal.amountCents, deal.currency)} · ${deal.title}`,
        href: `/deals?dealId=${deal.id}`,
        priority: 2,
      });
    }

    for (const deal of adRightsEndingSoonDeals) {
      const remaining = daysUntil(deal.adRightsExpiryDate);
      if (remaining !== null && remaining <= 14) {
        needsAttentionCandidates.push({
          id: `adrights-${deal.id}`,
          dealId: deal.id,
          tone: "amber",
          title:
            remaining === 0
              ? `${deal.brand.name} ad rights end today`
              : `${deal.brand.name} ad rights end in ${remaining}d`,
          subtitle: `Pitch a 90-day extension for ${deal.title}`,
          href: `/ad-rights`,
          priority: 3,
        });
      }
    }

    for (const deal of activeDeals) {
      if (deal.turnOwner === "BRAND") {
        const daysWaiting = Math.abs(daysUntil(deal.updatedAt) ?? 0);
        if (daysWaiting >= 5) {
          needsAttentionCandidates.push({
            id: `waiting-${deal.id}`,
            dealId: deal.id,
            tone: "amber",
            title: `Waiting ${daysWaiting}d on ${deal.brand.name}`,
            subtitle: `Follow up on ${deal.title}`,
            href: `/deals?dealId=${deal.id}`,
            priority: 4,
          });
        }
      }

      const approvedItem = deal.deliverables.find(
        (item) => item.status === "APPROVED"
      );
      if (approvedItem) {
        needsAttentionCandidates.push({
          id: `approved-${approvedItem.id}`,
          dealId: deal.id,
          tone: "emerald",
          title: `${deal.brand.name} approved "${approvedItem.title}"`,
          subtitle: `Ready to post live and send invoice`,
          href: `/deals?dealId=${deal.id}`,
          priority: 5,
        });
      }

      if (!deal.stageDueDate) {
        needsAttentionCandidates.push({
          id: `nodue-${deal.id}`,
          dealId: deal.id,
          tone: "blue",
          title: `Add a due date for ${deal.brand.name}`,
          subtitle: deal.title,
          href: `/deals?dealId=${deal.id}`,
          priority: 6,
        });
      }
    }

    needsAttentionCandidates.sort((a, b) => a.priority - b.priority);
    const needsAttention: AttentionItem[] = needsAttentionCandidates
      .slice(0, 4)
      .map(({ priority: _priority, ...item }) => {
        void _priority;
        return item;
      });

    const yourTurnDeals = activeDeals
      .filter((deal) => deal.turnOwner === "CREATOR")
      .sort((a, b) => {
        const aTime = a.stageDueDate ? a.stageDueDate.getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.stageDueDate ? b.stageDueDate.getTime() : Number.MAX_SAFE_INTEGER;
        if (aTime !== bTime) return aTime - bTime;
        return b.updatedAt.getTime() - a.updatedAt.getTime();
      })
      .slice(0, 6)
      .map((deal) => ({
        id: deal.id,
        title: deal.title,
        stage: deal.stage,
        amountCents: deal.amountCents,
        currency: deal.currency,
        stageDueDate: deal.stageDueDate,
        updatedAt: deal.updatedAt,
        brandName: deal.brand.name,
      }));

    const waitingOnBrandDeals = activeDeals
      .filter((deal) => deal.turnOwner === "BRAND")
      .sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime())
      .slice(0, 6)
      .map((deal) => ({
        id: deal.id,
        title: deal.title,
        stage: deal.stage,
        amountCents: deal.amountCents,
        currency: deal.currency,
        stageDueDate: deal.stageDueDate,
        updatedAt: deal.updatedAt,
        brandName: deal.brand.name,
      }));

    const firstName =
      (user.name?.trim().split(/\s+/)[0] ||
        user.email.split("@")[0] ||
        "Creator");

    return NextResponse.json({
      user: {
        firstName,
        name: user.name,
        handle: user.handle,
        planTier: user.planTier,
        defaultCurrency: user.defaultCurrency,
      },
      kpis: {
        moneyWaitingCents,
        lateCount,
        lateAmountCents,
        earnedThisMonthCents,
        adRightsEndingSoonCount: adRightsEndingSoonDeals.length,
        activeDealsCount: activeDeals.length,
      },
      needsAttention,
      yourTurnDeals,
      waitingOnBrandDeals,
    });
  } catch (error) {
    console.error("[Fullcut Dashboard API] Failed to load overview:", error);
    return NextResponse.json(
      { error: "Could not load your dashboard right now." },
      { status: 500 }
    );
  }
}
