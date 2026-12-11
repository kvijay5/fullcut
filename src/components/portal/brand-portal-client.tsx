"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MessageSquareWarning,
  Receipt,
  Send,
} from "lucide-react";
import type {
  DealStage,
  DeliverableStatus,
  PlanTier,
} from "@/generated/prisma/client";
import {
  DEAL_STAGE_META,
  formatMoney,
  formatShortDate,
} from "@/lib/format";
import { toSafeHttpUrl } from "@/lib/safe-url";

interface PortalDeliverable {
  id: string;
  platform: string;
  title: string;
  dueDate: string | null;
  draftUrl: string | null;
  liveUrl: string | null;
  status: DeliverableStatus;
  approvedAt: string | null;
  brandFeedback: string | null;
}

interface PortalResponse {
  creatorName: string;
  creatorHandle: string;
  creatorPlanTier: PlanTier;
  brandName: string;
  brandContactEmail: string | null;
  dealTitle: string;
  stage: DealStage;
  agreedSummary: string | null;
  amountCents: number;
  currency: string;
  paymentTermsDays: number;
  deliverables: PortalDeliverable[];
  latestInvoice: {
    invoiceNumber: string;
    status: string;
    dueAt: string;
  } | null;
  recentApprovals: Array<{
    id: string;
    message: string;
    createdAt: string;
  }>;
}

function getPortalStatusMeta(status: DeliverableStatus): {
  label: string;
  pillClass: string;
} {
  if (status === "APPROVED") {
    return {
      label: "Approved",
      pillClass: "bg-[#D1FAE5] text-[#047857]",
    };
  }
  if (status === "CHANGES_ASKED") {
    return {
      label: "Changes Requested",
      pillClass: "bg-[#FEE2E2] text-[#B91C1C]",
    };
  }
  if (status === "POSTED") {
    return {
      label: "Posted",
      pillClass: "bg-[#EFF6FF] text-[#2563EB]",
    };
  }
  if (status === "SENT_FOR_REVIEW") {
    return {
      label: "Waiting for Review",
      pillClass: "bg-[#FEF3C7] text-[#B45309]",
    };
  }
  return {
    label: "In Progress",
    pillClass: "bg-slate-100 text-slate-700",
  };
}

function PortalDeliverableCard({
  item,
  token,
  creatorName,
  reviewerEmail,
  onUpdated,
}: {
  item: PortalDeliverable;
  token: string;
  creatorName: string;
  reviewerEmail: string;
  onUpdated: () => Promise<void>;
}) {
  const [changesOpen, setChangesOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState<"APPROVE" | "REQUEST_CHANGES" | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const statusMeta = getPortalStatusMeta(item.status);
  const canReview = item.status !== "POSTED" && item.status !== "APPROVED";

  async function submitReview(action: "APPROVE" | "REQUEST_CHANGES") {
    setErrorMsg(null);
    setSubmitting(action);

    try {
      const response = await fetch(
        `/api/public/portal/${encodeURIComponent(token)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deliverableId: item.id,
            action,
            reviewerEmail: reviewerEmail.trim(),
            feedback: action === "REQUEST_CHANGES" ? feedback.trim() : undefined,
          }),
        }
      );

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        setErrorMsg(
          data.error ?? "Could not save your review. Please check your input."
        );
        return;
      }

      setChangesOpen(false);
      setFeedback("");
      await onUpdated();
    } catch {
      setErrorMsg("Network error while sending your review. Please try again.");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="rounded-[24px] border border-[#111111]/10 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mono-pill bg-[#FAF9F6]">{item.platform}</span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.pillClass}`}
            >
              {statusMeta.label}
            </span>
          </div>
          <h3 className="pt-1 text-lg font-bold tracking-[-0.02em] text-[#111111]">
            {item.title}
          </h3>
        </div>

        <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#64646A]">
          {item.dueDate ? `DUE ${formatShortDate(item.dueDate)}` : "NO DUE DATE"}
        </span>
      </div>

      {/* Draft & Live links */}
      {(() => {
        const safeDraftUrl = toSafeHttpUrl(item.draftUrl);
        const safeLiveUrl = toSafeHttpUrl(item.liveUrl);

        if (!safeDraftUrl && !safeLiveUrl) {
          return (
            <p className="mt-3 text-xs text-[#64646A]">
              {creatorName} hasn&apos;t attached a draft link yet.
            </p>
          );
        }

        return (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {safeDraftUrl ? (
              <a
                href={safeDraftUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#111111] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#FDE047]/40"
              >
                <span>Open Draft Link</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}

            {safeLiveUrl ? (
              <a
                href={safeLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#111111]/20 bg-white px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#111111]"
              >
                <span>View Live Post</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
        );
      })()}

      {/* Approval receipt or previous feedback */}
      {item.status === "APPROVED" && item.approvedAt ? (
        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#D1FAE5]/70 px-4 py-3 text-xs font-semibold text-[#065F46]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
          <span>
            Approved on {formatShortDate(item.approvedAt)} — {creatorName} has
            been notified.
          </span>
        </div>
      ) : item.brandFeedback ? (
        <div className="mt-4 rounded-2xl bg-[#FEF3C7]/70 px-4 py-3 text-xs text-[#78350F]">
          <span className="font-semibold">Previous note:</span>{" "}
          {item.brandFeedback}
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="mt-4 rounded-2xl bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
        >
          {errorMsg}
        </div>
      ) : null}

      {/* Review Actions */}
      {canReview ? (
        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => void submitReview("APPROVE")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-5 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {submitting === "APPROVE" ? "Approving..." : "Approve Draft"}
              </span>
            </button>

            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => setChangesOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#111111]/20 bg-white px-4 py-2.5 text-xs font-semibold text-[#111111] hover:border-[#111111] disabled:opacity-60"
            >
              <MessageSquareWarning className="h-4 w-4 text-[#F59E0B]" />
              <span>Ask for Changes</span>
            </button>
          </div>

          {changesOpen ? (
            <div className="space-y-3 rounded-2xl bg-[#FAF9F6] p-4">
              <label className="block text-xs font-semibold text-[#111111]">
                What should {creatorName} tweak?
              </label>
              <textarea
                rows={3}
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                placeholder="Share timestamps or clear copy tweaks so we can turn it around fast..."
                className="w-full rounded-xl border border-[#111111]/15 bg-white px-3.5 py-2 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setChangesOpen(false);
                    setFeedback("");
                  }}
                  className="rounded-full px-4 py-2 text-xs font-medium text-[#64646A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={() => void submitReview("REQUEST_CHANGES")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {submitting === "REQUEST_CHANGES"
                      ? "Sending..."
                      : "Send Change Request"}
                  </span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function BrandPortalContent({
  token,
  data,
}: {
  token: string;
  data: PortalResponse;
}) {
  const queryClient = useQueryClient();
  const [reviewerEmail, setReviewerEmail] = useState(
    data.brandContactEmail ?? ""
  );

  const stageMeta = DEAL_STAGE_META[data.stage];

  async function refreshPortal() {
    await queryClient.invalidateQueries({ queryKey: ["portal", token] });
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] px-4 py-10 text-[#111111] sm:px-6 lg:py-14">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Header Card */}
        <section className="rounded-[24px] border border-[#111111]/10 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="mono-pill bg-[#FAF9F6]">BRAND APPROVAL LINK</span>
            <div className="flex items-center gap-2">
              <span className="mono-pill bg-white">
                NET-{data.paymentTermsDays}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${stageMeta.pillClass}`}
              >
                {stageMeta.label}
              </span>
            </div>
          </div>

          <div className="mt-5">
            <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#64646A]">
              {data.creatorName} × {data.brandName}
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
              {data.dealTitle}
            </h1>
          </div>

          {data.agreedSummary ? (
            <div className="mt-5 rounded-2xl border border-[#111111]/10 bg-[#FAF9F6] p-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#64646A]">
                WHAT WE AGREED
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#111111]">
                {data.agreedSummary}
              </p>
            </div>
          ) : null}

          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <label
                htmlFor="portal-reviewer-email"
                className="block font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#64646A]"
              >
                Your review email (optional, included in approval receipt)
              </label>
              <input
                id="portal-reviewer-email"
                type="email"
                value={reviewerEmail}
                onChange={(event) => setReviewerEmail(event.target.value)}
                placeholder="name@brand.com"
                className="mt-1.5 w-full max-w-sm rounded-xl border border-slate-200 bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>

            {data.amountCents > 0 ? (
              <div className="text-left sm:text-right">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                  AGREED FEE
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#111111]">
                  {formatMoney(data.amountCents, data.currency)}
                </p>
              </div>
            ) : null}
          </div>
        </section>

        {/* Deliverables Review Stack */}
        <section className="space-y-4">
          <h2 className="px-1 font-mono text-xs font-medium uppercase tracking-[0.08em] text-[#64646A]">
            What&apos;s Ready for Your Review ({data.deliverables.length})
          </h2>

          {data.deliverables.length === 0 ? (
            <div className="rounded-[24px] border border-[#111111]/10 bg-white p-8 text-center text-sm text-[#64646A]">
              {data.creatorName} is getting your deliverables ready—check back
              here once drafts are uploaded.
            </div>
          ) : (
            data.deliverables.map((item) => (
              <PortalDeliverableCard
                key={item.id}
                item={item}
                token={token}
                creatorName={data.creatorName}
                reviewerEmail={reviewerEmail}
                onUpdated={refreshPortal}
              />
            ))
          )}
        </section>

        {/* Invoice Status Strip */}
        {data.latestInvoice ? (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#111111]/10 bg-white px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF9F6] text-[#111111]">
                <Receipt className="h-4 w-4" />
              </span>
              <div>
                <p className="font-mono text-xs font-semibold text-[#111111]">
                  Invoice #{data.latestInvoice.invoiceNumber}
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-[#64646A]">
                  DUE {formatShortDate(data.latestInvoice.dueAt)}
                </p>
              </div>
            </div>

            <span className="mono-pill bg-[#FAF9F6]">
              {data.latestInvoice.status}
            </span>
          </section>
        ) : null}

        {/* Free-tier badge */}
        {data.creatorPlanTier === "FREE" ? (
          <div className="pt-2 text-center">
            <Link
              href="/"
              className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A] underline-offset-4 hover:text-[#111111] hover:underline"
            >
              Powered by Fullcut
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function BrandPortalClient({ token }: { token: string }) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["portal", token],
    queryFn: async (): Promise<PortalResponse> => {
      const response = await fetch(
        `/api/public/portal/${encodeURIComponent(token)}`,
        { cache: "no-store" }
      );
      if (response.status === 404) {
        throw new Error("NOT_FOUND");
      }
      if (!response.ok) {
        throw new Error("LOAD_FAILED");
      }
      return (await response.json()) as PortalResponse;
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4 text-sm text-[#64646A]">
        Loading Brand Approval Link...
      </div>
    );
  }

  if (isError || !data) {
    const isNotFound = error instanceof Error && error.message === "NOT_FOUND";
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4">
        <div className="w-full max-w-md rounded-[24px] border border-[#111111]/10 bg-white p-8 text-center shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#EF4444]">
            <AlertCircle className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold tracking-[-0.02em] text-[#111111]">
            {isNotFound
              ? "We couldn't find this Brand Approval Link"
              : "Couldn't load this page right now"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#64646A]">
            {isNotFound
              ? "Double-check the link from the creator's email, or ask them to copy a fresh Brand Approval Link."
              : "Please refresh in a moment to try again."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <BrandPortalContent
      key={`${token}-${data.brandContactEmail ?? ""}`}
      token={token}
      data={data}
    />
  );
}
