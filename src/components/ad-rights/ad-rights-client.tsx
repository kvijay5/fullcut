"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";
import type { AdRightsType, DealStage } from "@/generated/prisma/client";
import {
  AD_RIGHTS_META,
  DEAL_STAGE_META,
  buildAdRightsRenewalPitch,
  daysUntil,
  formatMoney,
  formatShortDate,
} from "@/lib/format";

interface AdRightsDeal {
  id: string;
  title: string;
  stage: DealStage;
  amountCents: number;
  currency: string;
  adRightsType: AdRightsType;
  adRightsExpiryDate: string | null;
  exclusivityNotes: string | null;
  exclusivityExpiryDate: string | null;
  brand: {
    id: string;
    name: string;
    contactName: string | null;
    contactEmail: string | null;
  };
}

type FilterTab = "ALL" | "ENDING_SOON" | "FOREVER" | "EXPIRED";

async function fetchAdRightsDeals(): Promise<AdRightsDeal[]> {
  const response = await fetch("/api/ad-rights", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not load Ad Rights deals.");
  }
  const data = (await response.json()) as { deals: AdRightsDeal[] };
  return data.deals;
}

function getCountdownBadge(deal: AdRightsDeal): {
  label: string;
  pillClass: string;
  expiryDescription: string;
} {
  if (deal.adRightsType === "FOREVER") {
    return {
      label: "FOREVER RIGHTS",
      pillClass: "bg-[#FEE2E2] text-[#B91C1C]",
      expiryDescription: "listed as perpetual / forever usage",
    };
  }

  const remaining = daysUntil(deal.adRightsExpiryDate);
  if (remaining === null) {
    return {
      label: AD_RIGHTS_META[deal.adRightsType].shortLabel.toUpperCase(),
      pillClass: AD_RIGHTS_META[deal.adRightsType].pillClass,
      expiryDescription: "no end date set yet",
    };
  }

  if (remaining < 0) {
    const daysAgo = Math.abs(remaining);
    return {
      label: `EXPIRED ${daysAgo} ${daysAgo === 1 ? "DAY" : "DAYS"} AGO`,
      pillClass: "bg-[#FEE2E2] text-[#B91C1C]",
      expiryDescription: `ended ${formatShortDate(deal.adRightsExpiryDate)}`,
    };
  }

  if (remaining === 0) {
    return {
      label: "ENDS TODAY",
      pillClass: "bg-[#FEF3C7] text-[#B45309]",
      expiryDescription: `ends today (${formatShortDate(deal.adRightsExpiryDate)})`,
    };
  }

  if (remaining <= 30) {
    return {
      label: `ENDS IN ${remaining} ${remaining === 1 ? "DAY" : "DAYS"}`,
      pillClass: "bg-[#FEF3C7] text-[#B45309]",
      expiryDescription: `ends on ${formatShortDate(deal.adRightsExpiryDate)}`,
    };
  }

  return {
    label: `ENDS IN ${remaining} DAYS`,
    pillClass: "bg-[#D1FAE5] text-[#047857]",
    expiryDescription: `ends on ${formatShortDate(deal.adRightsExpiryDate)}`,
  };
}

export function AdRightsClient() {
  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: deals = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["ad-rights"],
    queryFn: fetchAdRightsDeals,
  });

  const filteredDeals = deals.filter((deal) => {
    const remaining = daysUntil(deal.adRightsExpiryDate);
    if (filter === "FOREVER") {
      return deal.adRightsType === "FOREVER";
    }
    if (filter === "ENDING_SOON") {
      return (
        deal.adRightsType !== "FOREVER" &&
        remaining !== null &&
        remaining >= 0 &&
        remaining <= 30
      );
    }
    if (filter === "EXPIRED") {
      return (
        deal.adRightsType !== "FOREVER" && remaining !== null && remaining < 0
      );
    }
    return true;
  });

  async function handleCopyPitch(deal: AdRightsDeal, expiryDescription: string) {
    const pitch = buildAdRightsRenewalPitch(
      deal.brand.name,
      deal.title,
      expiryDescription
    );
    try {
      await navigator.clipboard.writeText(pitch);
      setCopiedId(deal.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === deal.id ? null : prev));
      }, 2200);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
            When Brands Must Stop Running Your Ad
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#64646A]">
            Brands often ask to boost your post as a paid ad for 30 or 90 days.
            Track when those Ad Rights end here so you can ask them to pause ads
            or sell a paid 90-day extension instead of giving away usage
            forever.
          </p>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "ALL", label: "All Tracked" },
            { key: "ENDING_SOON", label: "Ending Soon (30d)" },
            { key: "FOREVER", label: "Forever Rights (Watch Out)" },
            { key: "EXPIRED", label: "Expired" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              filter === tab.key
                ? "bg-[#111111] text-white shadow-xs"
                : "bg-white text-[#64646A] shadow-[0_8px_30px_rgba(15,23,42,0.04)] hover:text-[#111111]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="card-soft h-44 animate-pulse bg-white/80"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="card-soft p-8 text-center">
          <p className="text-sm font-bold text-[#111111]">
            Couldn&apos;t load Ad Rights tracking right now.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
          >
            Try again
          </button>
        </div>
      ) : filteredDeals.length === 0 ? (
        <div className="card-soft flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#F59E0B]">
            <Clock className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#111111]">
            {filter === "ALL"
              ? "No paid Ad Rights or exclusivity windows tracked yet"
              : "No deals match this filter"}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64646A]">
            {filter === "ALL"
              ? "When a brand asks to run your video as paid ads or requests category exclusivity, set the Ad Rights end date inside Your Brand Deals."
              : "Switch back to All Tracked to view every deal with paid ad licensing or exclusivity."}
          </p>
          <Link
            href="/deals"
            className="mt-6 inline-flex items-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Open Your Brand Deals
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredDeals.map((deal) => {
            const countdown = getCountdownBadge(deal);
            const stageMeta = DEAL_STAGE_META[deal.stage];
            const isCopied = copiedId === deal.id;
            const isForever = deal.adRightsType === "FOREVER";

            return (
              <div
                key={deal.id}
                className="card-soft flex flex-col justify-between gap-5 p-6"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] ${countdown.pillClass}`}
                    >
                      {isForever ? (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      <span>{countdown.label}</span>
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${stageMeta.pillClass}`}
                    >
                      {stageMeta.label}
                    </span>
                  </div>

                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#64646A]">
                      {deal.brand.name} ·{" "}
                      <span className="tabular-nums">
                        {formatMoney(deal.amountCents, deal.currency)}
                      </span>
                    </p>
                    <Link
                      href={`/deals?dealId=${deal.id}`}
                      className="mt-1 inline-flex items-center gap-1.5 text-lg font-bold tracking-[-0.02em] text-[#111111] hover:text-[#2563EB]"
                    >
                      <span>{deal.title}</span>
                      <ExternalLink className="h-4 w-4 shrink-0 text-[#64646A]" />
                    </Link>
                  </div>

                  <div className="space-y-1.5 rounded-2xl bg-[#F4F6FA]/80 p-3.5 text-xs text-[#64646A]">
                    <p>
                      <span className="font-semibold text-[#111111]">
                        Ad Rights:
                      </span>{" "}
                      {AD_RIGHTS_META[deal.adRightsType].label}
                      {deal.adRightsExpiryDate
                        ? ` · Ends ${formatShortDate(deal.adRightsExpiryDate)}`
                        : ""}
                    </p>
                    {deal.exclusivityNotes ? (
                      <p>
                        <span className="font-semibold text-[#111111]">
                          Exclusivity:
                        </span>{" "}
                        {deal.exclusivityNotes}
                        {deal.exclusivityExpiryDate
                          ? ` (until ${formatShortDate(deal.exclusivityExpiryDate)})`
                          : ""}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyPitch(deal, countdown.expiryDescription)
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#111111] px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#FDE047]" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#FDE047]" />
                        <span>Copy Extension Pitch Email</span>
                      </>
                    )}
                  </button>

                  <Link
                    href={`/deals?dealId=${deal.id}`}
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Edit rights →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
