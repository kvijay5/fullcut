import type {
  AdRightsType,
  DealStage,
  DeliverableStatus,
  TurnOwner,
} from "@/generated/prisma/client";

export const FREE_ACTIVE_DEAL_LIMIT = 3;

export const DEAL_STAGES: readonly DealStage[] = [
  "INQUIRY",
  "TALKING",
  "SIGNED",
  "MAKING",
  "SENT",
  "INVOICED",
  "PAID",
  "LOST",
] as const;

export const BOARD_DEAL_STAGES: readonly DealStage[] = [
  "INQUIRY",
  "TALKING",
  "SIGNED",
  "MAKING",
  "SENT",
  "INVOICED",
  "PAID",
] as const;

export const ACTIVE_DEAL_STAGES: readonly DealStage[] = [
  "INQUIRY",
  "TALKING",
  "SIGNED",
  "MAKING",
  "SENT",
  "INVOICED",
] as const;

export interface StageMeta {
  label: string;
  color: string;
  pillClass: string;
  dotClass: string;
}

export const DEAL_STAGE_META: Record<DealStage, StageMeta> = {
  INQUIRY: {
    label: "Inquiry",
    color: "slate",
    pillClass: "bg-slate-100 text-slate-700",
    dotClass: "bg-slate-400",
  },
  TALKING: {
    label: "Talking",
    color: "blue",
    pillClass: "bg-[#EFF6FF] text-[#2563EB]",
    dotClass: "bg-[#3B82F6]",
  },
  SIGNED: {
    label: "Signed",
    color: "indigo",
    pillClass: "bg-indigo-50 text-indigo-700",
    dotClass: "bg-indigo-500",
  },
  MAKING: {
    label: "Making",
    color: "amber",
    pillClass: "bg-[#FEF3C7] text-[#B45309]",
    dotClass: "bg-[#F59E0B]",
  },
  SENT: {
    label: "Sent",
    color: "purple",
    pillClass: "bg-purple-50 text-purple-700",
    dotClass: "bg-purple-500",
  },
  INVOICED: {
    label: "Invoiced",
    color: "orange",
    pillClass: "bg-orange-50 text-orange-700",
    dotClass: "bg-orange-500",
  },
  PAID: {
    label: "Paid",
    color: "emerald",
    pillClass: "bg-[#D1FAE5] text-[#047857]",
    dotClass: "bg-[#10B981]",
  },
  LOST: {
    label: "Passed / Lost",
    color: "gray",
    pillClass: "bg-zinc-100 text-zinc-600",
    dotClass: "bg-zinc-400",
  },
};

export const TURN_OWNER_META: Record<
  TurnOwner,
  { label: string; pillClass: string; dotClass: string }
> = {
  CREATOR: {
    label: "Your Turn",
    pillClass: "bg-[#EFF6FF] text-[#2563EB]",
    dotClass: "bg-[#3B82F6]",
  },
  BRAND: {
    label: "Waiting on Brand",
    pillClass: "bg-[#FEF3C7] text-[#B45309]",
    dotClass: "bg-[#F59E0B]",
  },
};

export const DELIVERABLE_STATUS_META: Record<
  DeliverableStatus,
  { label: string; pillClass: string }
> = {
  TODO: {
    label: "To Do",
    pillClass: "bg-slate-100 text-slate-700",
  },
  SENT_FOR_REVIEW: {
    label: "Sent for Review",
    pillClass: "bg-[#FEF3C7] text-[#B45309]",
  },
  CHANGES_ASKED: {
    label: "Changes Asked",
    pillClass: "bg-[#FEE2E2] text-[#B91C1C]",
  },
  APPROVED: {
    label: "Approved",
    pillClass: "bg-[#D1FAE5] text-[#047857]",
  },
  POSTED: {
    label: "Posted",
    pillClass: "bg-[#EFF6FF] text-[#2563EB]",
  },
};

export const AD_RIGHTS_META: Record<
  AdRightsType,
  { label: string; shortLabel: string; pillClass: string }
> = {
  ORGANIC_ONLY: {
    label: "Organic Only (No Paid Ads)",
    shortLabel: "Organic Only",
    pillClass: "bg-[#D1FAE5] text-[#047857]",
  },
  PAID_ADS: {
    label: "Paid Ads (Timed License)",
    shortLabel: "Paid Ads",
    pillClass: "bg-[#FEF3C7] text-[#B45309]",
  },
  FOREVER: {
    label: "Forever Rights (Watch Out)",
    shortLabel: "Forever Rights",
    pillClass: "bg-[#FEE2E2] text-[#B91C1C]",
  },
};

export function isDealStageActive(stage: DealStage): boolean {
  return stage !== "PAID" && stage !== "LOST";
}

export function formatMoney(amountCents: number, currency = "USD"): string {
  const safeCurrency = currency.trim().toUpperCase() || "USD";
  const amount = amountCents / 100;
  const hasFractional = Math.abs(amountCents % 100) !== 0;
  const locale = safeCurrency === "INR" ? "en-IN" : "en-US";

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: safeCurrency,
      minimumFractionDigits: hasFractional ? 2 : 0,
      maximumFractionDigits: hasFractional ? 2 : 0,
    }).format(amount);
  } catch {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: hasFractional ? 2 : 0,
      maximumFractionDigits: hasFractional ? 2 : 0,
    }).format(amount);
  }
}

export function daysUntil(dateInput: string | Date | null): number | null {
  if (!dateInput) return null;
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;

  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const targetUtc = Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate()
  );

  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function formatShortDate(dateInput: string | Date | null): string {
  if (!dateInput) return "No date";
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return "No date";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function toDateInputValue(dateInput: string | Date | null): string {
  if (!dateInput) return "";
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

export function buildAdRightsRenewalPitch(
  brandName: string,
  dealTitle: string,
  expiryLabel: string
): string {
  const safeBrand = brandName.trim() || "there";
  const safeTitle = dealTitle.trim() || "our campaign";

  return [
    `Subject: Extending paid ad rights for ${safeTitle}`,
    "",
    `Hi ${safeBrand} team,`,
    "",
    `Hope things are going smoothly! Quick heads-up that the paid ad usage window for "${safeTitle}" (${expiryLabel}) is coming up.`,
    "",
    "If you'd like to keep running the creative in paid ads or whitelisting, I'd love to extend the paid ad rights for another 90 days. Usually I price a 90-day extension at 25%–30% of the original project fee.",
    "",
    "Let me know if you'd like me to send over a quick renewal invoice, or if you'll be pausing the ads on that date.",
    "",
    "Best,",
  ].join("\n");
}
