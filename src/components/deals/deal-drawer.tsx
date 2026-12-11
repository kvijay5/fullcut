"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Plus,
  Receipt,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type {
  AdRightsType,
  DealStage,
  DeliverableStatus,
  TurnOwner,
} from "@/generated/prisma/client";
import type { DealDetailItem, DeliverableSummary } from "@/components/deals/types";
import {
  DEAL_STAGE_META,
  DEAL_STAGES,
  DELIVERABLE_STATUS_META,
  formatMoney,
  formatShortDate,
  toDateInputValue,
} from "@/lib/format";
import {
  CURRENCY_VALUES,
  DELIVERABLE_PLATFORM_VALUES,
  DELIVERABLE_STATUS_VALUES,
} from "@/lib/validators/deals";
import { toSafeHttpUrl } from "@/lib/safe-url";

interface DealDrawerProps {
  dealId: string | null;
  onClose: () => void;
}

async function fetchDealDetail(dealId: string): Promise<DealDetailItem> {
  const response = await fetch(`/api/deals/${dealId}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not load brand deal.");
  }
  const data = (await response.json()) as { deal: DealDetailItem };
  return data.deal;
}

function DeliverableRow({
  dealId,
  item,
  onChanged,
}: {
  dealId: string;
  item: DeliverableSummary;
  onChanged: () => Promise<void>;
}) {
  const [status, setStatus] = useState<DeliverableStatus>(item.status);
  const [draftUrl, setDraftUrl] = useState(item.draftUrl ?? "");
  const [liveUrl, setLiveUrl] = useState(item.liveUrl ?? "");
  const [saving, setSaving] = useState(false);

  async function patchDeliverable(payload: Record<string, unknown>) {
    setSaving(true);
    try {
      await fetch(`/api/deals/${dealId}/deliverables/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      await fetch(`/api/deals/${dealId}/deliverables/${item.id}`, {
        method: "DELETE",
      });
      await onChanged();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2.5 rounded-2xl border border-slate-100 bg-[#F4F6FA]/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.05em] text-[#64646A]">
            {item.platform}
          </span>
          <p className="truncate text-sm font-semibold text-[#111111]">
            {item.title}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            aria-label={`Status for ${item.title}`}
            value={status}
            disabled={saving}
            onChange={(event) => {
              const nextStatus = event.target.value as DeliverableStatus;
              setStatus(nextStatus);
              void patchDeliverable({ status: nextStatus });
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-[#111111] focus:border-[#2563EB] focus:outline-none"
          >
            {DELIVERABLE_STATUS_VALUES.map((st) => (
              <option key={st} value={st}>
                {DELIVERABLE_STATUS_META[st].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={saving}
            onClick={handleDelete}
            aria-label={`Remove ${item.title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#64646A] hover:bg-[#FEE2E2] hover:text-[#EF4444]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <input
          type="url"
          value={draftUrl}
          onChange={(event) => setDraftUrl(event.target.value)}
          placeholder="Draft link (https://...)"
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#111111] placeholder:text-[#64646A]/65 focus:border-[#2563EB] focus:outline-none"
        />
        <input
          type="url"
          value={liveUrl}
          onChange={(event) => setLiveUrl(event.target.value)}
          placeholder="Live link (https://...)"
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#111111] placeholder:text-[#64646A]/65 focus:border-[#2563EB] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.04em] text-[#64646A]">
            {item.dueDate ? `DUE ${formatShortDate(item.dueDate)}` : "NO DUE DATE"}
          </span>
          {(() => {
            const safeDraftUrl = toSafeHttpUrl(item.draftUrl);
            const safeLiveUrl = toSafeHttpUrl(item.liveUrl);
            return (
              <>
                {safeDraftUrl ? (
                  <a
                    href={safeDraftUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                  >
                    <span>Draft</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
                {safeLiveUrl ? (
                  <a
                    href={safeLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857] hover:underline"
                  >
                    <span>Live</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </>
            );
          })()}
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() =>
            patchDeliverable({
              draftUrl: draftUrl.trim() || "",
              liveUrl: liveUrl.trim() || "",
            })
          }
          className="text-xs font-semibold text-[#2563EB] hover:underline disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save links"}
        </button>
      </div>
    </div>
  );
}

function DealDrawerContent({
  deal,
  onClose,
}: {
  deal: DealDetailItem;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const [agreedSummary, setAgreedSummary] = useState(deal.agreedSummary ?? "");
  const [amountDollars, setAmountDollars] = useState(
    String(deal.amountCents / 100)
  );
  const [currency, setCurrency] = useState(deal.currency);
  const [paymentTermsDays, setPaymentTermsDays] = useState(
    String(deal.paymentTermsDays)
  );
  const [stageDueDate, setStageDueDate] = useState(
    toDateInputValue(deal.stageDueDate)
  );
  const [adRightsType, setAdRightsType] = useState<AdRightsType>(
    deal.adRightsType
  );
  const [adRightsExpiryDate, setAdRightsExpiryDate] = useState(
    toDateInputValue(deal.adRightsExpiryDate)
  );
  const [exclusivityNotes, setExclusivityNotes] = useState(
    deal.exclusivityNotes ?? ""
  );
  const [exclusivityExpiryDate, setExclusivityExpiryDate] = useState(
    toDateInputValue(deal.exclusivityExpiryDate)
  );

  const [newPlatform, setNewPlatform] = useState<string>("YouTube");
  const [newDeliverableTitle, setNewDeliverableTitle] = useState("");
  const [addingDeliverable, setAddingDeliverable] = useState(false);

  const [originUrl, setOriginUrl] = useState("");
  const [copiedPortal, setCopiedPortal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const timer = window.setTimeout(() => {
      setOriginUrl(origin);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function refreshAll() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["deal", deal.id] }),
      queryClient.invalidateQueries({ queryKey: ["deals"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["ad-rights"] }),
    ]);
  }

  async function patchDeal(payload: Record<string, unknown>, label: string) {
    setErrorMsg(null);
    setBusyAction(label);

    try {
      const response = await fetch(`/api/deals/${deal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMsg(data.error ?? "Could not save changes.");
        return;
      }

      await refreshAll();
    } catch {
      setErrorMsg("Network error while saving changes.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeleteDeal() {
    setBusyAction("delete");
    setErrorMsg(null);
    try {
      const response = await fetch(`/api/deals/${deal.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setErrorMsg("Could not delete this deal right now.");
        return;
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["ad-rights"] }),
      ]);
      onClose();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAddDeliverable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newDeliverableTitle.trim()) return;
    setAddingDeliverable(true);
    setErrorMsg(null);

    try {
      const response = await fetch(`/api/deals/${deal.id}/deliverables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: newPlatform,
          title: newDeliverableTitle.trim(),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMsg(data.error ?? "Could not add deliverable.");
        return;
      }
      setNewDeliverableTitle("");
      await refreshAll();
    } finally {
      setAddingDeliverable(false);
    }
  }

  const portalPath = `/portal/${deal.portalToken}`;
  const portalUrl = originUrl ? `${originUrl}${portalPath}` : portalPath;

  async function handleCopyPortal() {
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopiedPortal(true);
      window.setTimeout(() => setCopiedPortal(false), 2000);
    } catch {
      setCopiedPortal(false);
    }
  }

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Drawer Header */}
      <div className="border-b border-slate-100 px-6 py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#64646A]">
              {deal.brand.name}
            </span>
            <h2 className="text-xl font-extrabold tracking-[-0.02em] text-[#111111]">
              {deal.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyAction === "delete"}
                  onClick={handleDeleteDeal}
                  className="rounded-lg bg-[#EF4444] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#DC2626]"
                >
                  {busyAction === "delete" ? "Deleting..." : "Confirm delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg px-2 py-1.5 text-xs font-medium text-[#64646A] hover:bg-[#F4F6FA]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete deal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#64646A] hover:bg-[#FEE2E2] hover:text-[#EF4444]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close deal drawer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            aria-label="Deal stage"
            value={deal.stage}
            disabled={busyAction === "stage"}
            onChange={(event) =>
              void patchDeal(
                { stage: event.target.value as DealStage },
                "stage"
              )
            }
            className="rounded-xl border border-slate-200 bg-[#F4F6FA] px-3 py-1.5 text-xs font-semibold text-[#111111] focus:border-[#2563EB] focus:outline-none"
          >
            {DEAL_STAGES.map((stageKey) => (
              <option key={stageKey} value={stageKey}>
                {DEAL_STAGE_META[stageKey].label}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-full bg-[#F4F6FA] p-1">
            <button
              type="button"
              disabled={busyAction === "turn"}
              onClick={() =>
                void patchDeal({ turnOwner: "CREATOR" as TurnOwner }, "turn")
              }
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                deal.turnOwner === "CREATOR"
                  ? "bg-[#3B82F6] text-white"
                  : "text-[#64646A] hover:text-[#111111]"
              }`}
            >
              Your Turn
            </button>
            <button
              type="button"
              disabled={busyAction === "turn"}
              onClick={() =>
                void patchDeal({ turnOwner: "BRAND" as TurnOwner }, "turn")
              }
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                deal.turnOwner === "BRAND"
                  ? "bg-[#F59E0B] text-white"
                  : "text-[#64646A] hover:text-[#111111]"
              }`}
            >
              Waiting on Brand
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
        {errorMsg ? (
          <div
            role="alert"
            className="rounded-xl bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
          >
            {errorMsg}
          </div>
        ) : null}

        {/* What We Agreed Box */}
        <section className="rounded-2xl bg-[#FAF9F6] p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#111111]">
              What We Agreed
            </h3>
            <button
              type="button"
              disabled={busyAction === "agreed"}
              onClick={() =>
                void patchDeal(
                  { agreedSummary: agreedSummary.trim() || "" },
                  "agreed"
                )
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#111111] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              <Save className="h-3 w-3" />
              <span>{busyAction === "agreed" ? "Saving..." : "Save"}</span>
            </button>
          </div>
          <textarea
            rows={2}
            value={agreedSummary}
            onChange={(event) => setAgreedSummary(event.target.value)}
            placeholder="Write down promises from DMs or emails so nothing gets forgotten..."
            className="mt-2.5 w-full rounded-xl border border-[#111111]/10 bg-white px-3 py-2 text-sm text-[#111111] placeholder:text-[#64646A]/65 focus:border-[#111111] focus:outline-none"
          />
        </section>

        {/* Money & Terms Strip */}
        <section className="space-y-3 rounded-2xl border border-slate-100 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#111111]">
              Money &amp; Terms
            </h3>
            <Link
              href="/invoices"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              <span>Go to Invoices</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-[11px] font-semibold text-[#64646A]">
                Fee
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={amountDollars}
                onChange={(event) => setAmountDollars(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3 py-2 font-mono text-sm tabular-nums text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#64646A]">
                Currency
              </label>
              <select
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-2.5 py-2 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                {CURRENCY_VALUES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#64646A]">
                NET Days
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={paymentTermsDays}
                onChange={(event) => setPaymentTermsDays(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3 py-2 font-mono text-sm tabular-nums text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#64646A]">
                Due Date
              </label>
              <input
                type="date"
                value={stageDueDate}
                onChange={(event) => setStageDueDate(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-2.5 py-2 font-mono text-xs text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={busyAction === "money"}
              onClick={() => {
                const parsedFee = Number(amountDollars);
                const parsedDays = Number(paymentTermsDays);
                void patchDeal(
                  {
                    amountDollars: Number.isFinite(parsedFee) ? parsedFee : 0,
                    currency,
                    paymentTermsDays: Number.isFinite(parsedDays)
                      ? parsedDays
                      : 30,
                    stageDueDate: stageDueDate || null,
                  },
                  "money"
                );
              }}
              className="rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {busyAction === "money" ? "Saving..." : "Save money & due date"}
            </button>
          </div>
        </section>

        {/* What You Promised to Post (Deliverables) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#111111]">
              What You Promised to Post ({deal.deliverables.length})
            </h3>
          </div>

          {deal.deliverables.length === 0 ? (
            <p className="rounded-2xl bg-[#F4F6FA]/70 p-4 text-xs text-[#64646A]">
              No deliverables listed yet—add what you promised to post below.
            </p>
          ) : (
            <div className="space-y-2.5">
              {deal.deliverables.map((item) => (
                <DeliverableRow
                  key={`${item.id}-${item.updatedAt}`}
                  dealId={deal.id}
                  item={item}
                  onChanged={refreshAll}
                />
              ))}
            </div>
          )}

          <form
            onSubmit={handleAddDeliverable}
            className="flex flex-col gap-2 rounded-2xl border border-dashed border-slate-200 p-3 sm:flex-row"
          >
            <select
              aria-label="New deliverable platform"
              value={newPlatform}
              onChange={(event) => setNewPlatform(event.target.value)}
              className="rounded-xl border border-slate-200 bg-[#F4F6FA] px-2.5 py-2 text-xs font-semibold text-[#111111] focus:border-[#2563EB] focus:outline-none"
            >
              {DELIVERABLE_PLATFORM_VALUES.map((platform) => (
                <option key={platform} value={platform}>
                  {platform}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newDeliverableTitle}
              onChange={(event) => setNewDeliverableTitle(event.target.value)}
              placeholder="Add deliverable (e.g., 2 IG Stories)"
              className="flex-1 rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3 py-2 text-xs text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={addingDeliverable || newDeliverableTitle.trim().length < 2}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{addingDeliverable ? "Adding..." : "Add"}</span>
            </button>
          </form>
        </section>

        {/* Ad Rights & Exclusivity */}
        <section className="space-y-3 rounded-2xl border border-slate-100 p-4">
          <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#111111]">
            Ad Rights &amp; Exclusivity
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#64646A]">
                Ad Rights
              </label>
              <select
                value={adRightsType}
                onChange={(event) =>
                  setAdRightsType(event.target.value as AdRightsType)
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3 py-2 text-xs font-semibold text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                <option value="ORGANIC_ONLY">Organic Only</option>
                <option value="PAID_ADS">Paid Ads</option>
                <option value="FOREVER">Forever Rights (Watch Out)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#64646A]">
                Ad Rights End Date
              </label>
              <input
                type="date"
                value={adRightsExpiryDate}
                onChange={(event) => setAdRightsExpiryDate(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3 py-2 font-mono text-xs text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#64646A]">
                Exclusivity notes (optional)
              </label>
              <input
                type="text"
                value={exclusivityNotes}
                onChange={(event) => setExclusivityNotes(event.target.value)}
                placeholder="e.g., No competing audio brands"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3 py-2 text-xs text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#64646A]">
                Exclusivity End Date
              </label>
              <input
                type="date"
                value={exclusivityExpiryDate}
                onChange={(event) =>
                  setExclusivityExpiryDate(event.target.value)
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3 py-2 font-mono text-xs text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={busyAction === "rights"}
              onClick={() =>
                void patchDeal(
                  {
                    adRightsType,
                    adRightsExpiryDate: adRightsExpiryDate || null,
                    exclusivityNotes: exclusivityNotes.trim() || null,
                    exclusivityExpiryDate: exclusivityExpiryDate || null,
                  },
                  "rights"
                )
              }
              className="rounded-xl bg-[#111111] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {busyAction === "rights" ? "Saving..." : "Save ad rights"}
            </button>
          </div>
        </section>

        {/* Brand Approval Link Preview Box */}
        <section className="rounded-2xl bg-[#EFF6FF] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#2563EB]">
                Brand Approval Link
              </h3>
              <p className="mt-0.5 text-xs text-[#64646A]">
                Share this private link with the brand to review drafts without
                needing an account.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyPortal}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#111111] shadow-xs hover:bg-slate-50"
            >
              {copiedPortal ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <p className="mt-2.5 truncate rounded-xl bg-white/80 px-3 py-2 font-mono text-[11px] text-[#111111]">
            {portalUrl}
          </p>
        </section>

        {/* Contract Checks */}
        <section className="space-y-3 rounded-2xl border border-slate-100 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#111111]" />
              <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#111111]">
                Contract Checks ({deal.contractScans.length})
              </h3>
            </div>
            <Link
              href={`/contracts?dealId=${deal.id}`}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Check a contract PDF →
            </Link>
          </div>

          {deal.contractScans.length === 0 ? (
            <p className="text-xs text-[#64646A]">
              No contract checked for this deal yet. Upload the brand PDF to
              spot hidden traps before signing.
            </p>
          ) : (
            <div className="space-y-2">
              {deal.contractScans.map((scan) => {
                const badge =
                  scan.overallRisk === "SAFE"
                    ? {
                        label: "Looks Fair",
                        className: "bg-[#D1FAE5] text-[#047857]",
                      }
                    : scan.overallRisk === "WATCH_OUT"
                      ? {
                          label: "Watch Out",
                          className: "bg-[#FEF3C7] text-[#B45309]",
                        }
                      : {
                          label: "Risky",
                          className: "bg-[#FEE2E2] text-[#B91C1C]",
                        };
                return (
                  <Link
                    key={scan.id}
                    href={`/contracts?scanId=${scan.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#F4F6FA]/70 px-3.5 py-2.5 transition-colors hover:bg-[#EFF6FF]/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#111111]">
                        {scan.fileName}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.04em] text-[#64646A]">
                        {formatShortDate(scan.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Invoices */}
        <section className="space-y-3 rounded-2xl border border-slate-100 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[#111111]" />
              <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#111111]">
                Invoices ({deal.invoices.length})
              </h3>
            </div>
            <Link
              href={`/invoices?dealId=${deal.id}`}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Create Invoice →
            </Link>
          </div>

          {deal.invoices.length === 0 ? (
            <p className="text-xs text-[#64646A]">
              No invoice created for this deal yet. Generate a 0%-commission
              PDF invoice when you&apos;re ready to get paid.
            </p>
          ) : (
            <div className="space-y-2">
              {deal.invoices.map((inv) => {
                const badgeClass =
                  inv.status === "PAID"
                    ? "bg-[#D1FAE5] text-[#047857]"
                    : inv.status === "LATE"
                      ? "bg-[#FEE2E2] text-[#B91C1C]"
                      : inv.status === "SENT"
                        ? "bg-[#EFF6FF] text-[#2563EB]"
                        : "bg-slate-100 text-slate-700";

                return (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#F4F6FA]/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#111111]">
                          {inv.invoiceNumber}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${badgeClass}`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.04em] text-[#64646A]">
                        Due {formatShortDate(inv.dueAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-mono text-xs font-bold tabular-nums text-[#111111]">
                        {formatMoney(inv.amountCents, inv.currency)}
                      </span>
                      <a
                        href={`/api/invoices/${inv.id}/pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Download ${inv.invoiceNumber} PDF`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#2563EB] shadow-xs hover:bg-[#EFF6FF]"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Timeline (ActivityLog) */}
        <section className="space-y-2.5 pb-4">
          <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#111111]">
            Deal Timeline
          </h3>

          {deal.activityLogs.length === 0 ? (
            <p className="text-xs text-[#64646A]">No updates logged yet.</p>
          ) : (
            <ul className="space-y-2 border-l-2 border-slate-100 pl-3.5">
              {deal.activityLogs.map((log) => (
                <li key={log.id} className="space-y-0.5">
                  <p className="text-xs font-medium text-[#111111]">
                    {log.message}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#64646A]">
                    {log.actorType} · {formatShortDate(log.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function DealDrawer({ dealId, onClose }: DealDrawerProps) {
  const { data: deal, isLoading, isError } = useQuery({
    queryKey: ["deal", dealId],
    queryFn: () => fetchDealDetail(dealId as string),
    enabled: Boolean(dealId),
  });

  useEffect(() => {
    if (!dealId) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dealId, onClose]);

  if (!dealId) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Deal details"
      className="fixed inset-0 z-50 flex justify-end bg-[#111111]/35 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="h-full w-full max-w-xl bg-white shadow-2xl">
        {isLoading ? (
          <div className="flex h-full items-center justify-center p-8 text-sm text-[#64646A]">
            Loading deal details...
          </div>
        ) : isError || !deal ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-sm font-semibold text-[#111111]">
              Couldn&apos;t load that brand deal.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white"
            >
              Close
            </button>
          </div>
        ) : (
          <DealDrawerContent
            key={`${deal.id}-${deal.updatedAt}`}
            deal={deal}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  );
}
