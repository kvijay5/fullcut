"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  Check,
  CheckCircle2,
  Download,
  Mail,
  Plus,
  Receipt,
  Send,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import type {
  DealStage,
  InvoiceStatus,
  PlanTier,
} from "@/generated/prisma/client";
import { daysUntil, formatMoney, formatShortDate } from "@/lib/format";

interface InvoiceRow {
  id: string;
  dealId: string;
  invoiceNumber: string;
  amountCents: number;
  currency: string;
  issuedAt: string;
  dueAt: string;
  paidAt: string | null;
  status: InvoiceStatus;
  autoChaseEnabled: boolean;
  lastReminderSentAt: string | null;
  reminderCount: number;
  createdAt: string;
  deal: {
    id: string;
    title: string;
    stage: DealStage;
    paymentTermsDays: number;
    brand: {
      name: string;
      contactName: string | null;
      contactEmail: string | null;
    };
  };
}

interface InvoiceDealOption {
  id: string;
  title: string;
  brandName: string;
  brandEmail: string | null;
  amountCents: number;
  currency: string;
  paymentTermsDays: number;
}

interface InvoicesResponse {
  invoices: InvoiceRow[];
  deals: InvoiceDealOption[];
  summary: {
    waitingCents: number;
    lateCents: number;
    paidCents: number;
    draftCount: number;
    lateCount: number;
  };
  user: {
    planTier: PlanTier;
    hasPayoutDetails: boolean;
    defaultCurrency: string;
  };
}

type FilterTab = "ALL" | "WAITING" | "LATE" | "PAID" | "DRAFT";

async function fetchInvoices(): Promise<InvoicesResponse> {
  const response = await fetch("/api/invoices", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not load your invoices.");
  }
  return (await response.json()) as InvoicesResponse;
}

function getDueDatePlusDays(days: number): string {
  const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return target.toISOString().slice(0, 10);
}

function getInvoiceCountdownBadge(inv: InvoiceRow): {
  label: string;
  pillClass: string;
} {
  if (inv.status === "PAID") {
    return {
      label: inv.paidAt ? `PAID ${formatShortDate(inv.paidAt).toUpperCase()}` : "PAID",
      pillClass: "bg-[#D1FAE5] text-[#047857]",
    };
  }
  if (inv.status === "DRAFT") {
    return {
      label: "DRAFT",
      pillClass: "bg-slate-100 text-slate-700",
    };
  }

  const remaining = daysUntil(inv.dueAt);
  if (remaining === null) {
    return {
      label: inv.status,
      pillClass: "bg-[#EFF6FF] text-[#2563EB]",
    };
  }

  if (remaining < 0 || inv.status === "LATE") {
    const daysLate = Math.max(1, Math.abs(remaining));
    return {
      label: `${daysLate} ${daysLate === 1 ? "DAY" : "DAYS"} LATE`,
      pillClass: "bg-[#FEE2E2] text-[#B91C1C]",
    };
  }

  if (remaining === 0) {
    return {
      label: "DUE TODAY",
      pillClass: "bg-[#FEF3C7] text-[#B45309]",
    };
  }

  return {
    label: `DUE IN ${remaining}D`,
    pillClass: "bg-[#EFF6FF] text-[#2563EB]",
  };
}

function CreateInvoiceModal({
  deals,
  planTier,
  initialDealId,
  onClose,
}: {
  deals: InvoiceDealOption[];
  planTier: PlanTier;
  initialDealId: string | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const startingDeal =
    (initialDealId ? deals.find((d) => d.id === initialDealId) : null) ??
    deals[0] ??
    null;

  const [dealId, setDealId] = useState(startingDeal?.id ?? "");
  const [amountDollars, setAmountDollars] = useState(
    startingDeal ? String(startingDeal.amountCents / 100) : ""
  );
  const [dueDate, setDueDate] = useState(() =>
    startingDeal ? getDueDatePlusDays(startingDeal.paymentTermsDays) : ""
  );
  const [autoChaseEnabled, setAutoChaseEnabled] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [proRequired, setProRequired] = useState(false);

  const selectedDeal = deals.find((d) => d.id === dealId) ?? null;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function handleDealChange(nextId: string) {
    setDealId(nextId);
    const nextDeal = deals.find((d) => d.id === nextId);
    if (nextDeal) {
      setAmountDollars(String(nextDeal.amountCents / 100));
      setDueDate(getDueDatePlusDays(nextDeal.paymentTermsDays));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dealId) return;

    setErrorMsg(null);
    setProRequired(false);
    setSubmitting(true);

    const parsedAmount =
      amountDollars.trim() !== "" ? Number(amountDollars) : undefined;

    try {
      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId,
          amountDollars:
            parsedAmount !== undefined && Number.isFinite(parsedAmount)
              ? parsedAmount
              : undefined,
          dueDate: dueDate || null,
          autoChaseEnabled,
        }),
      });

      const data = (await response.json()) as {
        code?: string;
        error?: string;
      };

      if (!response.ok) {
        if (response.status === 403 && data.code === "PRO_REQUIRED") {
          setProRequired(true);
        }
        setErrorMsg(data.error ?? "Could not create that invoice.");
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["invoices"] }),
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["deal", dealId] }),
      ]);

      onClose();
    } catch {
      setErrorMsg("Network error while creating invoice. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-invoice-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/40 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-[24px] bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.18)] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="create-invoice-title"
              className="text-xl font-extrabold tracking-[-0.02em] text-[#111111]"
            >
              Create Direct Invoice
            </h2>
            <p className="mt-1 text-xs text-[#64646A]">
              Prints your saved payout details right on the PDF—0% platform cut.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create invoice modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {deals.length === 0 ? (
          <div className="mt-6 space-y-4 rounded-2xl bg-[#F4F6FA] p-6 text-center">
            <p className="text-sm font-semibold text-[#111111]">
              Add a brand deal first
            </p>
            <p className="text-xs text-[#64646A]">
              Invoices attach to a brand deal so deliverables and NET terms fill
              in automatically.
            </p>
            <Link
              href="/deals?new=1"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Brand Deal</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {proRequired ? (
              <div className="flex flex-col gap-2.5 rounded-2xl border border-[#F59E0B]/35 bg-[#FEF3C7] p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-medium text-[#78350F]">{errorMsg}</p>
                <Link
                  href="/settings?tab=billing"
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <span>Upgrade</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            ) : errorMsg ? (
              <div
                role="alert"
                className="rounded-xl bg-[#FEE2E2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]"
              >
                {errorMsg}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="invoice-deal-select"
                className="block text-xs font-semibold text-[#111111]"
              >
                Brand Deal
              </label>
              <select
                id="invoice-deal-select"
                value={dealId}
                required
                onChange={(event) => handleDealChange(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                {deals.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    {deal.brandName} — {deal.title} (
                    {formatMoney(deal.amountCents, deal.currency)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="invoice-amount"
                  className="block text-xs font-semibold text-[#111111]"
                >
                  Amount ({selectedDeal?.currency || "USD"})
                </label>
                <input
                  id="invoice-amount"
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={amountDollars}
                  onChange={(event) => setAmountDollars(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="invoice-due-date"
                  className="block text-xs font-semibold text-[#111111]"
                >
                  Due Date (NET-{selectedDeal?.paymentTermsDays ?? 30})
                </label>
                <input
                  id="invoice-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-[#F4F6FA]/70 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#111111]">
                      Auto-Remind if Late
                    </span>
                    <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-[#B45309]">
                      PRO
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#64646A]">
                    Automatically sends polite follow-ups on Day +1, Day +7, and
                    Day +14 if the brand hasn&apos;t paid yet.
                  </p>
                  {planTier === "FREE" ? (
                    <Link
                      href="/settings?tab=billing"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      <span>Included on Founding Creator ($9/mo) &amp; Pro</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  ) : null}
                </div>

                <input
                  type="checkbox"
                  aria-label="Enable Auto-Remind if Late"
                  checked={autoChaseEnabled}
                  onChange={(event) =>
                    setAutoChaseEnabled(event.target.checked)
                  }
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#2563EB] accent-[#2563EB]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#64646A] hover:bg-[#F4F6FA]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.18)] hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{submitting ? "Creating..." : "Create draft invoice"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function EmailInvoiceModal({
  invoice,
  onClose,
  onSent,
}: {
  invoice: InvoiceRow;
  onClose: () => void;
  onSent: (sentTo: string) => void;
}) {
  const queryClient = useQueryClient();

  const [recipientEmail, setRecipientEmail] = useState(
    invoice.deal.brand.contactEmail ?? ""
  );
  const [personalNote, setPersonalNote] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSending(true);

    try {
      const response = await fetch(`/api/invoices/${invoice.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientEmail: recipientEmail.trim(),
          personalNote: personalNote.trim() || undefined,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        sentTo?: string;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        setErrorMsg(
          data.error ?? "Could not email this invoice right now."
        );
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["invoices"] }),
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["deal", invoice.dealId] }),
      ]);

      onSent(data.sentTo || recipientEmail.trim());
    } catch {
      setErrorMsg("Network error while sending invoice. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-invoice-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/40 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.18)] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="send-invoice-title"
              className="text-lg font-extrabold tracking-[-0.02em] text-[#111111]"
            >
              Email Invoice {invoice.invoiceNumber}
            </h2>
            <p className="mt-1 text-xs text-[#64646A]">
              We&apos;ll attach your PDF invoice and set replies to go straight
              to your inbox.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close email invoice modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#64646A] hover:bg-[#F4F6FA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSend} className="mt-5 space-y-4">
          {errorMsg ? (
            <div
              role="alert"
              className="rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="send-invoice-email"
              className="block text-xs font-semibold text-[#111111]"
            >
              Brand email address
            </label>
            <input
              id="send-invoice-email"
              type="email"
              required
              value={recipientEmail}
              onChange={(event) => setRecipientEmail(event.target.value)}
              placeholder="accounts@brand.com"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="send-invoice-note"
              className="block text-xs font-semibold text-[#111111]"
            >
              Short personal note (optional)
            </label>
            <textarea
              id="send-invoice-note"
              rows={3}
              maxLength={600}
              value={personalNote}
              onChange={(event) => setPersonalNote(event.target.value)}
              placeholder="Thanks again for the great campaign—attached is my invoice!"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-medium text-[#64646A] hover:bg-[#F4F6FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sending ? "Sending PDF..." : "Send invoice PDF"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function InvoicesClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const dealIdParam = searchParams.get("dealId");

  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [localCreateOpen, setLocalCreateOpen] = useState(false);
  const [sendModalInvoice, setSendModalInvoice] = useState<InvoiceRow | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyInvoiceId, setBusyInvoiceId] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{
    tone: "success" | "error" | "pro";
    text: string;
  } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["invoices"],
    queryFn: fetchInvoices,
  });

  const createModalOpen = localCreateOpen || Boolean(dealIdParam);

  function closeCreateModal() {
    setLocalCreateOpen(false);
    if (dealIdParam) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("dealId");
      const qs = next.toString();
      router.replace(`/invoices${qs ? `?${qs}` : ""}`);
    }
  }

  async function refreshAll(dealId?: string) {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["invoices"] }),
      queryClient.invalidateQueries({ queryKey: ["deals"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ...(dealId
        ? [queryClient.invalidateQueries({ queryKey: ["deal", dealId] })]
        : []),
    ]);
  }

  async function handleToggleAutoChase(inv: InvoiceRow) {
    setBannerMessage(null);
    setBusyInvoiceId(inv.id);
    try {
      const response = await fetch(`/api/invoices/${inv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoChaseEnabled: !inv.autoChaseEnabled }),
      });

      const payload = (await response.json()) as {
        code?: string;
        error?: string;
      };

      if (!response.ok) {
        setBannerMessage({
          tone:
            response.status === 403 && payload.code === "PRO_REQUIRED"
              ? "pro"
              : "error",
          text:
            payload.error ?? "Could not update automatic reminders right now.",
        });
        return;
      }

      await refreshAll(inv.dealId);
    } finally {
      setBusyInvoiceId(null);
    }
  }

  async function handleMarkPaid(inv: InvoiceRow) {
    setBannerMessage(null);
    setBusyInvoiceId(inv.id);
    try {
      const response = await fetch(`/api/invoices/${inv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PAID" }),
      });

      if (!response.ok) {
        setBannerMessage({
          tone: "error",
          text: "Could not mark this invoice as Paid right now.",
        });
        return;
      }

      setBannerMessage({
        tone: "success",
        text: `Nice! Marked ${inv.invoiceNumber} as Paid and updated the deal.`,
      });
      await refreshAll(inv.dealId);
    } finally {
      setBusyInvoiceId(null);
    }
  }

  async function handleChaseNow(inv: InvoiceRow) {
    setBannerMessage(null);
    setBusyInvoiceId(inv.id);
    try {
      const response = await fetch(`/api/invoices/${inv.id}/chase`, {
        method: "POST",
      });

      const payload = (await response.json()) as {
        sentTo?: string;
        error?: string;
      };

      if (!response.ok) {
        setBannerMessage({
          tone: "error",
          text: payload.error ?? "Could not send reminder right now.",
        });
        return;
      }

      setBannerMessage({
        tone: "success",
        text: `Sent a polite reminder for ${inv.invoiceNumber} to ${payload.sentTo}.`,
      });
      await refreshAll(inv.dealId);
    } finally {
      setBusyInvoiceId(null);
    }
  }

  async function handleDeleteInvoice(inv: InvoiceRow) {
    setBannerMessage(null);
    setBusyInvoiceId(inv.id);
    try {
      const response = await fetch(`/api/invoices/${inv.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setBannerMessage({
          tone: "error",
          text: "Could not delete that invoice right now.",
        });
        return;
      }
      setConfirmDeleteId(null);
      await refreshAll(inv.dealId);
    } finally {
      setBusyInvoiceId(null);
    }
  }

  const invoices = data?.invoices ?? [];
  const deals = data?.deals ?? [];
  const summary = data?.summary;
  const userMeta = data?.user;
  const currency = userMeta?.defaultCurrency || "USD";

  const filteredInvoices = invoices.filter((inv) => {
    if (filter === "WAITING") {
      return inv.status === "SENT" || inv.status === "LATE";
    }
    if (filter === "LATE") return inv.status === "LATE";
    if (filter === "PAID") return inv.status === "PAID";
    if (filter === "DRAFT") return inv.status === "DRAFT";
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
            Waiting to Get Paid
          </h1>
          <p className="mt-1 text-sm text-[#64646A]">
            Send crisp PDF invoices with your own payout link and polite
            overdue nudges—0% commission always.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLocalCreateOpen(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.18)] hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Invoice</span>
        </button>
      </div>

      {/* Payout Setup Banner */}
      {userMeta && !userMeta.hasPayoutDetails ? (
        <div className="flex flex-col justify-between gap-3 rounded-[20px] border border-[#F59E0B]/35 bg-[#FEF3C7] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
            <p className="text-sm font-medium text-[#78350F]">
              Add your PayPal, Stripe, bank, or UPI link in Settings so brands
              see how to pay you on every PDF.
            </p>
          </div>
          <Link
            href="/settings"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white"
          >
            <span>Add payout link</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      {/* Top 3 Floating Stat Cards */}
      {summary ? (
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="card-soft p-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#3B82F6]">
                <Wallet className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                0% CUT
              </span>
            </div>
            <p className="mt-4 text-xs font-medium text-[#64646A]">
              Waiting to Get Paid
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
              {formatMoney(summary.waitingCents, currency)}
            </p>
          </div>

          <div className="card-soft p-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#EF4444]">
                <AlertTriangle className="h-5 w-5" strokeWidth={1.8} />
              </span>
              {summary.lateCents > 0 ? (
                <span className="font-mono text-xs font-semibold tabular-nums text-[#EF4444]">
                  {formatMoney(summary.lateCents, currency)}
                </span>
              ) : null}
            </div>
            <p className="mt-4 text-xs font-medium text-[#64646A]">
              Late Invoices
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
              {summary.lateCount}
            </p>
          </div>

          <div className="card-soft p-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#10B981]">
                <CheckCircle2 className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                ALL TIME
              </span>
            </div>
            <p className="mt-4 text-xs font-medium text-[#64646A]">
              Paid Total
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
              {formatMoney(summary.paidCents, currency)}
            </p>
          </div>
        </div>
      ) : null}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "ALL", label: "All" },
              { key: "WAITING", label: "Waiting" },
              { key: "LATE", label: "Late" },
              { key: "PAID", label: "Paid" },
              { key: "DRAFT", label: "Drafts" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                filter === tab.key
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#64646A] shadow-[0_8px_30px_rgba(15,23,42,0.04)] hover:text-[#111111]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {bannerMessage ? (
        <div
          role={bannerMessage.tone === "error" ? "alert" : "status"}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-medium ${
            bannerMessage.tone === "success"
              ? "bg-[#D1FAE5] text-[#065F46]"
              : bannerMessage.tone === "pro"
                ? "border border-[#F59E0B]/35 bg-[#FEF3C7] text-[#78350F]"
                : "bg-[#FEE2E2] text-[#B91C1C]"
          }`}
        >
          <span>{bannerMessage.text}</span>
          {bannerMessage.tone === "pro" ? (
            <Link
              href="/settings?tab=billing"
              className="inline-flex items-center gap-1 rounded-xl bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FDE047]" />
              <span>Upgrade plan</span>
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* Ledger List */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="card-soft h-32 animate-pulse bg-white/80"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="card-soft p-8 text-center">
          <p className="text-sm font-bold text-[#111111]">
            Couldn&apos;t load your invoices right now.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
          >
            Try again
          </button>
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="card-soft flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#F59E0B]">
            <Receipt className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#111111]">
            {filter === "ALL"
              ? "No invoices created yet"
              : "No invoices match this filter"}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64646A]">
            {filter === "ALL"
              ? "Create your first 0%-commission PDF invoice from any brand deal—with your direct PayPal, Stripe, bank, or UPI link printed right on it."
              : "Try switching back to All to see every invoice."}
          </p>
          {filter === "ALL" ? (
            <button
              type="button"
              onClick={() => setLocalCreateOpen(true)}
              className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" />
              <span>Create your first invoice</span>
            </button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredInvoices.map((inv) => {
            const countdown = getInvoiceCountdownBadge(inv);
            const busy = busyInvoiceId === inv.id;

            return (
              <div
                key={inv.id}
                className="card-soft flex flex-col justify-between gap-5 p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#F4F6FA] px-2.5 py-1 font-mono text-xs font-semibold text-[#111111]">
                        {inv.invoiceNumber}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.04em] ${countdown.pillClass}`}
                      >
                        {countdown.label}
                      </span>
                      {inv.reminderCount > 0 ? (
                        <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-[#64646A]">
                          · {inv.reminderCount}{" "}
                          {inv.reminderCount === 1 ? "reminder" : "reminders"}{" "}
                          sent
                        </span>
                      ) : null}
                    </div>

                    <p className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#64646A]">
                      {inv.deal.brand.name}
                    </p>
                    <Link
                      href={`/deals?dealId=${inv.dealId}`}
                      className="inline-block text-base font-bold tracking-[-0.02em] text-[#111111] hover:text-[#2563EB]"
                    >
                      {inv.deal.title}
                    </Link>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-mono text-2xl font-bold tabular-nums text-[#111111]">
                      {formatMoney(inv.amountCents, inv.currency)}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.04em] text-[#64646A]">
                      DUE {formatShortDate(inv.dueAt)} · NET-
                      {inv.deal.paymentTermsDays}
                    </p>
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/api/invoices/${inv.id}/pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F4F6FA]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#2563EB]" />
                      <span>Download PDF</span>
                    </a>

                    {inv.status !== "PAID" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setSendModalInvoice(inv)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#FDE047]" />
                        <span>Email to Brand</span>
                      </button>
                    ) : null}

                    {inv.status === "SENT" || inv.status === "LATE" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleChaseNow(inv)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#FEF3C7]/70 px-3.5 py-2 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7] disabled:opacity-60"
                      >
                        <BellRing className="h-3.5 w-3.5" />
                        <span>Send Reminder</span>
                      </button>
                    ) : null}

                    {inv.status !== "PAID" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleMarkPaid(inv)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Mark as Paid</span>
                      </button>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-3">
                    {inv.status !== "PAID" ? (
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#64646A]">
                        <input
                          type="checkbox"
                          disabled={busy}
                          checked={inv.autoChaseEnabled}
                          onChange={() => void handleToggleAutoChase(inv)}
                          className="h-4 w-4 rounded border-slate-300 accent-[#2563EB]"
                        />
                        <span>Auto-Remind</span>
                      </label>
                    ) : null}

                    {inv.status !== "PAID" ? (
                      confirmDeleteId === inv.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteInvoice(inv)}
                            className="rounded-lg bg-[#EF4444] px-2.5 py-1.5 text-xs font-semibold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg px-2 py-1.5 text-xs text-[#64646A]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(inv.id)}
                          aria-label={`Delete invoice ${inv.invoiceNumber}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#64646A] hover:bg-[#FEE2E2] hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {createModalOpen ? (
        <CreateInvoiceModal
          key={dealIdParam || "create-invoice"}
          deals={deals}
          planTier={userMeta?.planTier ?? "FREE"}
          initialDealId={dealIdParam}
          onClose={closeCreateModal}
        />
      ) : null}

      {sendModalInvoice ? (
        <EmailInvoiceModal
          key={sendModalInvoice.id}
          invoice={sendModalInvoice}
          onClose={() => setSendModalInvoice(null)}
          onSent={(sentTo) => {
            const num = sendModalInvoice.invoiceNumber;
            setSendModalInvoice(null);
            setBannerMessage({
              tone: "success",
              text: `Emailed ${num} PDF to ${sentTo}!`,
            });
          }}
        />
      ) : null}
    </div>
  );
}
