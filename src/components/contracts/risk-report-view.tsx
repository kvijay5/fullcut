"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Info,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import type {
  ContractDealOption,
  ContractScanItem,
} from "@/components/contracts/types";
import { formatShortDate } from "@/lib/format";
import {
  contractExtractedTermsSchema,
  contractFlagSchema,
  type ContractExtractedTerms,
  type ContractFlag,
} from "@/lib/validators/ai";
import { z } from "zod";

interface RiskReportViewProps {
  scan: ContractScanItem;
  deals: ContractDealOption[];
  onDeleted: (deletedId: string) => void;
}

function getSafeTerms(raw: unknown): ContractExtractedTerms {
  const parsed = contractExtractedTermsSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  return {
    pay: "Not stated",
    paymentTiming: "Not stated",
    adRights: "Not stated",
    exclusivity: "Not stated",
    revisions: "Not stated",
    killFee: "Not stated",
  };
}

function getSafeFlags(raw: unknown): ContractFlag[] {
  const parsed = z.array(contractFlagSchema).safeParse(raw);
  return parsed.success ? parsed.data : [];
}

export function RiskReportView({
  scan,
  deals,
  onDeleted,
}: RiskReportViewProps) {
  const queryClient = useQueryClient();

  const [attaching, setAttaching] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedFlagIndex, setCopiedFlagIndex] = useState<number | null>(null);
  const [expandedEmailIndices, setExpandedEmailIndices] = useState<
    Record<number, boolean>
  >({});
  const [actionError, setActionError] = useState<string | null>(null);

  const terms = getSafeTerms(scan.extractedTerms);
  const flags = getSafeFlags(scan.flags);

  const verdict =
    scan.overallRisk === "SAFE"
      ? {
          title: "Looks Fair",
          bannerClass: "border-[#10B981]/30 bg-[#D1FAE5]/70 text-[#065F46]",
          pillClass: "bg-white text-[#047857]",
          icon: CheckCircle2,
        }
      : scan.overallRisk === "WATCH_OUT"
        ? {
            title: "Watch Out — A Few Things to Tweak",
            bannerClass: "border-[#F59E0B]/35 bg-[#FEF3C7]/80 text-[#78350F]",
            pillClass: "bg-white text-[#B45309]",
            icon: AlertTriangle,
          }
        : {
            title: "Risky — Push Back Before Signing",
            bannerClass: "border-[#EF4444]/30 bg-[#FEE2E2]/80 text-[#991B1B]",
            pillClass: "bg-white text-[#B91C1C]",
            icon: ShieldAlert,
          };

  const VerdictIcon = verdict.icon;

  async function handleAttachDeal(nextDealId: string) {
    setActionError(null);
    setAttaching(true);
    try {
      const response = await fetch(`/api/contracts/${scan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dealId: nextDealId || null }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setActionError(data.error ?? "Could not attach this contract check.");
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["contracts"] }),
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
        ...(nextDealId
          ? [queryClient.invalidateQueries({ queryKey: ["deal", nextDealId] })]
          : []),
      ]);
    } catch {
      setActionError("Network error while updating the linked deal.");
    } finally {
      setAttaching(false);
    }
  }

  async function handleDownloadPdf() {
    setActionError(null);
    setDownloading(true);
    try {
      const response = await fetch(`/api/contracts/${scan.id}/download`);
      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        setActionError(
          data.error ?? "Could not open a private download link right now."
        );
        return;
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch {
      setActionError("Network error while getting your download link.");
    } finally {
      setDownloading(false);
    }
  }

  async function handleDelete() {
    setActionError(null);
    setDeleting(true);
    try {
      const response = await fetch(`/api/contracts/${scan.id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setActionError(data.error ?? "Could not delete this contract check.");
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["contracts"] }),
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
      ]);
      onDeleted(scan.id);
    } catch {
      setActionError("Network error while deleting this check.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleCopyPushback(index: number, emailText: string) {
    try {
      await navigator.clipboard.writeText(emailText);
      setCopiedFlagIndex(index);
      window.setTimeout(() => {
        setCopiedFlagIndex((prev) => (prev === index ? null : prev));
      }, 2200);
    } catch {
      setCopiedFlagIndex(null);
    }
  }

  const keyTermCards = [
    { label: "PAY", value: terms.pay },
    { label: "PAYMENT TIMING", value: terms.paymentTiming },
    { label: "AD RIGHTS", value: terms.adRights },
    { label: "EXCLUSIVITY", value: terms.exclusivity },
    { label: "REVISIONS", value: terms.revisions },
    { label: "CANCEL / KILL FEE", value: terms.killFee },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Verdict Banner */}
      <div
        className={`rounded-[20px] border p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] ${verdict.bannerClass}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${verdict.pillClass}`}
            >
              <VerdictIcon className="h-5 w-5" strokeWidth={2} />
            </span>
            <div>
              <h2 className="text-lg font-extrabold tracking-[-0.02em]">
                {verdict.title}
              </h2>
              <p className="font-mono text-[11px] uppercase tracking-[0.05em] opacity-80">
                {scan.fileName} · {formatShortDate(scan.createdAt)}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] ${verdict.pillClass}`}
          >
            {flags.length} {flags.length === 1 ? "FLAG" : "FLAGS"} FOUND
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed">{scan.plainSummary}</p>
      </div>

      {/* Action Strip */}
      <div className="card-soft flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2.5">
          <label
            htmlFor="attach-deal-select"
            className="shrink-0 font-mono text-[11px] uppercase tracking-[0.05em] text-[#64646A]"
          >
            Linked deal
          </label>
          <select
            id="attach-deal-select"
            value={scan.dealId ?? ""}
            disabled={attaching}
            onChange={(event) => void handleAttachDeal(event.target.value)}
            className="w-full max-w-xs rounded-xl border border-slate-200 bg-[#F4F6FA] px-3 py-2 text-xs font-semibold text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="">Not attached to a deal</option>
            {deals.map((deal) => (
              <option key={deal.id} value={deal.id}>
                {deal.brandName} — {deal.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F4F6FA] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>
              {downloading ? "Opening..." : "Download Private PDF"}
            </span>
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="rounded-xl bg-[#EF4444] px-3 py-2 text-xs font-semibold text-white hover:bg-[#DC2626]"
              >
                {deleting ? "Deleting..." : "Confirm delete"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-xl px-2.5 py-2 text-xs font-medium text-[#64646A] hover:bg-[#F4F6FA]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete contract check"
              className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#64646A] hover:bg-[#FEE2E2] hover:text-[#EF4444]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-2xl bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
        >
          {actionError}
        </div>
      ) : null}

      {/* 6 Mono Key-Terms Mini-Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {keyTermCards.map((card) => (
          <div key={card.label} className="card-soft p-4">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#64646A]">
              {card.label}
            </p>
            <p className="mt-1.5 text-sm font-semibold leading-snug text-[#111111]">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Flagged Clauses Stack */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-[0.06em] text-[#111111]">
          What to Watch Out For ({flags.length})
        </h3>

        {flags.length === 0 ? (
          <div className="card-soft p-6 text-center">
            <p className="text-sm font-semibold text-[#111111]">
              No major traps spotted in this PDF
            </p>
            <p className="mt-1 text-xs text-[#64646A]">
              Still take a quick read of the 6 key terms above to make sure your
              fee, dates, and deliverables match what you agreed.
            </p>
          </div>
        ) : (
          flags.map((flag, index) => {
            const severityMeta =
              flag.severity === "HIGH"
                ? {
                    label: "HIGH",
                    pillClass: "bg-[#FEE2E2] text-[#B91C1C]",
                  }
                : flag.severity === "MEDIUM"
                  ? {
                      label: "MEDIUM",
                      pillClass: "bg-[#FEF3C7] text-[#B45309]",
                    }
                  : {
                      label: "LOW",
                      pillClass: "bg-[#EFF6FF] text-[#2563EB]",
                    };

            const isCopied = copiedFlagIndex === index;
            const isExpanded = Boolean(expandedEmailIndices[index]);

            return (
              <div key={`${flag.title}-${index}`} className="card-soft p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-base font-bold tracking-[-0.02em] text-[#111111]">
                    {flag.title}
                  </h4>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.05em] ${severityMeta.pillClass}`}
                  >
                    {severityMeta.label}
                  </span>
                </div>

                {flag.quoteFromContract ? (
                  <blockquote className="mt-3 rounded-xl border-l-2 border-slate-300 bg-[#F4F6FA]/80 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[#64646A]">
                    &ldquo;{flag.quoteFromContract}&rdquo;
                  </blockquote>
                ) : null}

                <div className="mt-3.5 space-y-1">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#64646A]">
                    WHAT THIS MEANS FOR YOU
                  </p>
                  <p className="text-sm leading-relaxed text-[#111111]">
                    {flag.whatThisMeansInPlainEnglish}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyPushback(index, flag.politePushbackEmail)
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#FDE047]" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#FDE047]" />
                        <span>Copy Polite Pushback Email</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedEmailIndices((prev) => ({
                        ...prev,
                        [index]: !prev[index],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#64646A] hover:text-[#111111]"
                  >
                    <span>{isExpanded ? "Hide reply" : "Preview reply"}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {isExpanded ? (
                  <pre className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-[#FAF9F6] p-4 font-sans text-xs leading-relaxed text-[#111111]">
                    {flag.politePushbackEmail}
                  </pre>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      {/* Calm Footer Disclaimer Card */}
      <div className="flex items-start gap-3 rounded-[20px] border border-slate-200/80 bg-white/80 p-5 text-xs leading-relaxed text-[#64646A]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <p>
          Fullcut highlights common creator contract traps using AI—it&apos;s
          helpful guidance, not formal legal advice. Beta note: feel free to
          black out brand or personal names before uploading if you prefer.
        </p>
      </div>
    </div>
  );
}
