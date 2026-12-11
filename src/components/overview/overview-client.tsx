"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  FileSearch,
  Receipt,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { DealStage } from "@/generated/prisma/client";
import { CreatorMascot } from "@/components/overview/creator-mascot";
import { DEAL_STAGE_META, daysUntil, formatMoney } from "@/lib/format";

interface DashboardResponse {
  user: {
    firstName: string;
    name: string | null;
    handle: string;
    planTier: "FREE" | "FOUNDING" | "PRO";
    defaultCurrency: string;
  };
  kpis: {
    moneyWaitingCents: number;
    lateCount: number;
    lateAmountCents: number;
    earnedThisMonthCents: number;
    adRightsEndingSoonCount: number;
    activeDealsCount: number;
  };
  needsAttention: Array<{
    id: string;
    dealId: string;
    tone: "red" | "amber" | "blue" | "emerald";
    title: string;
    subtitle: string;
    href: string;
  }>;
  yourTurnDeals: Array<{
    id: string;
    title: string;
    stage: DealStage;
    amountCents: number;
    currency: string;
    stageDueDate: string | null;
    updatedAt: string;
    brandName: string;
  }>;
  waitingOnBrandDeals: Array<{
    id: string;
    title: string;
    stage: DealStage;
    amountCents: number;
    currency: string;
    stageDueDate: string | null;
    updatedAt: string;
    brandName: string;
  }>;
}

async function fetchDashboard(): Promise<DashboardResponse> {
  const response = await fetch("/api/dashboard", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not load dashboard overview.");
  }
  return (await response.json()) as DashboardResponse;
}

function getToneClasses(tone: "red" | "amber" | "blue" | "emerald") {
  if (tone === "red") {
    return {
      bg: "bg-[#FEE2E2]",
      text: "text-[#EF4444]",
      icon: AlertTriangle,
    };
  }
  if (tone === "amber") {
    return {
      bg: "bg-[#FEF3C7]",
      text: "text-[#F59E0B]",
      icon: Clock,
    };
  }
  if (tone === "emerald") {
    return {
      bg: "bg-[#D1FAE5]",
      text: "text-[#10B981]",
      icon: CheckCircle2,
    };
  }
  return {
    bg: "bg-[#EFF6FF]",
    text: "text-[#3B82F6]",
    icon: Sparkles,
  };
}

function formatDueStamp(dateStr: string | null): string {
  const remaining = daysUntil(dateStr);
  if (remaining === null) return "NO DUE DATE";
  if (remaining < 0) return `OVERDUE ${Math.abs(remaining)}D`;
  if (remaining === 0) return "DUE TODAY";
  return `DUE IN ${remaining}D`;
}

function formatWaitingStamp(updatedAtStr: string): string {
  const diff = daysUntil(updatedAtStr);
  const daysAgo = diff === null ? 0 : Math.max(0, -diff);
  if (daysAgo === 0) return "UPDATED TODAY";
  return `WAITING ${daysAgo}D`;
}

export function OverviewClient() {
  const [copiedKit, setCopiedKit] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: fetchDashboard,
  });

  async function handleCopyMediaKit(handle: string) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/kit/${handle}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKit(true);
      window.setTimeout(() => setCopiedKit(false), 2000);
    } catch {
      setCopiedKit(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card-soft h-56 animate-pulse bg-white/80 lg:col-span-8" />
          <div className="card-soft h-56 animate-pulse bg-white/80 lg:col-span-4" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="card-soft h-28 animate-pulse bg-white/80"
            />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="card-soft p-8 text-center">
        <p className="text-base font-bold text-[#111111]">
          Couldn&apos;t load your workspace right now
        </p>
        <p className="mt-1 text-sm text-[#64646A]">
          Make sure your database connection is running, or try refreshing.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 inline-flex items-center rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
        >
          Try again
        </button>
      </div>
    );
  }

  const { user, kpis, needsAttention, yourTurnDeals, waitingOnBrandDeals } =
    data;
  const currency = user.defaultCurrency || "USD";
  const topAttention = needsAttention.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Top Row: Hero + Needs Attention */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Hero Card (8 cols) */}
        <section className="card-soft flex flex-col justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-8 lg:col-span-8">
          <div className="min-w-0 flex-1 space-y-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111111]">
                Hi, {user.firstName}!
              </h1>
              <p className="mt-1 text-sm text-[#64646A]">
                What are we tackling today?
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href="/deals?pasteDm=1"
                className="group flex items-center justify-between gap-3 rounded-2xl bg-[#F4F6FA]/70 px-4 py-3 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#EFF6FF]"
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#3B82F6]" />
                  <span className="truncate">Paste a DM to add deal</span>
                </span>
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#3B82F6] text-white transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>

              <Link
                href="/contracts"
                className="group flex items-center justify-between gap-3 rounded-2xl bg-[#F4F6FA]/70 px-4 py-3 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#FEE2E2]/60"
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <FileSearch className="h-4 w-4 shrink-0 text-[#EF4444]" />
                  <span className="truncate">Check a contract PDF</span>
                </span>
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EF4444] text-white transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>

              <button
                type="button"
                onClick={() => handleCopyMediaKit(user.handle)}
                className="group flex items-center justify-between gap-3 rounded-2xl bg-[#F4F6FA]/70 px-4 py-3 text-left text-sm font-semibold text-[#111111] transition-colors hover:bg-[#FEF3C7]/70"
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  {copiedKit ? (
                    <Check className="h-4 w-4 shrink-0 text-[#10B981]" />
                  ) : (
                    <Copy className="h-4 w-4 shrink-0 text-[#F59E0B]" />
                  )}
                  <span className="truncate">
                    {copiedKit ? "Copied Media Kit link!" : "Copy Live Media Kit link"}
                  </span>
                </span>
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-white transition-transform group-hover:translate-x-0.5">
                  {copiedKit ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5" />
                  )}
                </span>
              </button>

              <Link
                href="/ad-rights"
                className="group flex items-center justify-between gap-3 rounded-2xl bg-[#F4F6FA]/70 px-4 py-3 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#D1FAE5]/60"
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Clock className="h-4 w-4 shrink-0 text-[#10B981]" />
                  <span className="truncate">Check expiring ad rights</span>
                </span>
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-white transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </div>
          </div>

          <div className="hidden justify-center sm:flex">
            <CreatorMascot />
          </div>
        </section>

        {/* Needs Attention Stack (4 cols) */}
        <section className="flex flex-col justify-between gap-3 lg:col-span-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-bold tracking-[-0.02em] text-[#111111]">
              Needs attention
            </h2>
            <Link
              href="/deals"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View all
            </Link>
          </div>

          {topAttention.length === 0 ? (
            <div className="card-soft flex flex-1 flex-col items-center justify-center p-6 text-center">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#D1FAE5] text-[#10B981]">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#111111]">
                All caught up
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#64646A]">
                All quiet—no late invoices or urgent deadlines today.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-3">
              {topAttention.map((item) => {
                const tone = getToneClasses(item.tone);
                const ToneIcon = tone.icon;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="group flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition-transform hover:-translate-y-0.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tone.bg} ${tone.text}`}
                      >
                        <ToneIcon className="h-5 w-5" strokeWidth={1.9} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#111111]">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-[#64646A]">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#64646A] transition-transform group-hover:translate-x-0.5" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Middle Row: 4 Floating Metric Cards */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-soft p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEE2E2]/70 text-[#EF4444]">
              <Wallet className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
              0% CUT
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-[#64646A]">
            Money Waiting
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
            {formatMoney(kpis.moneyWaitingCents, currency)}
          </p>
        </div>

        <div className="card-soft p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#3B82F6]">
              <Receipt className="h-5 w-5" strokeWidth={1.8} />
            </span>
            {kpis.lateAmountCents > 0 ? (
              <span className="font-mono text-[11px] font-medium tabular-nums text-[#EF4444]">
                {formatMoney(kpis.lateAmountCents, currency)}
              </span>
            ) : null}
          </div>
          <p className="mt-4 text-xs font-medium text-[#64646A]">
            Late Payments
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
            {kpis.lateCount}
          </p>
        </div>

        <div className="card-soft p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#D1FAE5]/70 text-[#10B981]">
              <TrendingUp className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
              THIS MONTH
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-[#64646A]">
            Earned This Month
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
            {formatMoney(kpis.earnedThisMonthCents, currency)}
          </p>
        </div>

        <div className="card-soft p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#F59E0B]">
              <CalendarClock className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
              NEXT 30D
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-[#64646A]">
            Ad Rights Ending Soon
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
            {kpis.adRightsEndingSoonCount}
          </p>
        </div>
      </section>

      {/* Bottom Split Row: Your Turn vs Waiting on Brands */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Your Turn */}
        <div className="card-soft p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold tracking-[-0.02em] text-[#111111]">
                Your Turn
              </h2>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#2563EB]">
                {yourTurnDeals.length}
              </span>
            </div>
            <Link
              href="/deals?turnOwner=CREATOR"
              className="text-xs font-semibold text-[#64646A] hover:text-[#111111]"
            >
              See all →
            </Link>
          </div>

          {yourTurnDeals.length === 0 ? (
            <div className="mt-5 rounded-2xl bg-[#F4F6FA]/70 p-6 text-center text-sm text-[#64646A]">
              Nothing waiting on you right now.{" "}
              <Link
                href="/deals?new=1"
                className="font-semibold text-[#2563EB] hover:underline"
              >
                Add a brand deal
              </Link>{" "}
              whenever a new pitch arrives.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {yourTurnDeals.map((deal) => {
                const stageMeta = DEAL_STAGE_META[deal.stage];
                const dueLabel = formatDueStamp(deal.stageDueDate);
                const isOverdue = dueLabel.startsWith("OVERDUE");
                return (
                  <Link
                    key={deal.id}
                    href={`/deals?dealId=${deal.id}`}
                    className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-[#F4F6FA]/50 sm:px-2 sm:rounded-xl"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[#64646A]">
                          {deal.brandName}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${stageMeta.pillClass}`}
                        >
                          {stageMeta.label}
                        </span>
                      </div>
                      <p className="truncate text-sm font-semibold text-[#111111]">
                        {deal.title}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-semibold tabular-nums text-[#111111]">
                        {formatMoney(deal.amountCents, deal.currency)}
                      </p>
                      <p
                        className={`mt-0.5 font-mono text-[11px] uppercase tracking-[0.04em] ${
                          isOverdue ? "text-[#EF4444]" : "text-[#64646A]"
                        }`}
                      >
                        {dueLabel}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Waiting on Brands */}
        <div className="card-soft p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold tracking-[-0.02em] text-[#111111]">
                Waiting on Brands
              </h2>
              <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#B45309]">
                {waitingOnBrandDeals.length}
              </span>
            </div>
            <Link
              href="/deals?turnOwner=BRAND"
              className="text-xs font-semibold text-[#64646A] hover:text-[#111111]"
            >
              See all →
            </Link>
          </div>

          {waitingOnBrandDeals.length === 0 ? (
            <div className="mt-5 rounded-2xl bg-[#F4F6FA]/70 p-6 text-center text-sm text-[#64646A]">
              No deals stuck waiting on a brand reply right now.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {waitingOnBrandDeals.map((deal) => {
                const stageMeta = DEAL_STAGE_META[deal.stage];
                return (
                  <Link
                    key={deal.id}
                    href={`/deals?dealId=${deal.id}`}
                    className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-[#F4F6FA]/50 sm:px-2 sm:rounded-xl"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[#64646A]">
                          {deal.brandName}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${stageMeta.pillClass}`}
                        >
                          {stageMeta.label}
                        </span>
                      </div>
                      <p className="truncate text-sm font-semibold text-[#111111]">
                        {deal.title}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-semibold tabular-nums text-[#111111]">
                        {formatMoney(deal.amountCents, deal.currency)}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.04em] text-[#B45309]">
                        {formatWaitingStamp(deal.updatedAt)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
