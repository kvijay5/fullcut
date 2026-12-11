"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Plus, Sparkles, Trash2, X } from "lucide-react";
import type {
  AdRightsType,
  DealStage,
  TurnOwner,
} from "@/generated/prisma/client";
import { DEAL_STAGE_META, DEAL_STAGES } from "@/lib/format";
import type { ParsedDmDeal } from "@/lib/validators/ai";
import {
  CURRENCY_VALUES,
  DELIVERABLE_PLATFORM_VALUES,
} from "@/lib/validators/deals";

interface NewDealModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (dealId: string) => void;
  initialValues?: ParsedDmDeal | null;
}

interface DraftDeliverable {
  platform: string;
  title: string;
  dueDate: string;
}

function normalizePlatform(raw: string): string {
  const match = DELIVERABLE_PLATFORM_VALUES.find(
    (item) => item.toLowerCase() === raw.trim().toLowerCase()
  );
  return match ?? "Other";
}

function NewDealModalForm({
  onClose,
  onCreated,
  initialValues,
}: Omit<NewDealModalProps, "open">) {
  const queryClient = useQueryClient();

  const [brandName, setBrandName] = useState(initialValues?.brandName ?? "");
  const [contactName, setContactName] = useState(
    initialValues?.contactName ?? ""
  );
  const [contactEmail, setContactEmail] = useState(
    initialValues?.contactEmail ?? ""
  );
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [amountDollars, setAmountDollars] = useState(
    initialValues ? String(initialValues.amountDollars) : "1500"
  );
  const [currency, setCurrency] = useState<string>(
    initialValues?.currency ?? "USD"
  );
  const [paymentTermsDays, setPaymentTermsDays] = useState(
    initialValues ? String(initialValues.paymentTermsDays) : "30"
  );
  const [stage, setStage] = useState<DealStage>("INQUIRY");
  const [turnOwner, setTurnOwner] = useState<TurnOwner>("CREATOR");
  const [stageDueDate, setStageDueDate] = useState("");
  const [agreedSummary, setAgreedSummary] = useState(
    initialValues?.agreedSummary ?? ""
  );
  const [adRightsType, setAdRightsType] = useState<AdRightsType>(
    initialValues?.adRightsType ?? "ORGANIC_ONLY"
  );
  const [adRightsExpiryDate, setAdRightsExpiryDate] = useState("");
  const [exclusivityNotes, setExclusivityNotes] = useState(
    initialValues?.exclusivityNotes ?? ""
  );

  const [deliverables, setDeliverables] = useState<DraftDeliverable[]>(() => {
    if (initialValues?.deliverables && initialValues.deliverables.length > 0) {
      return initialValues.deliverables.map((item) => ({
        platform: normalizePlatform(item.platform),
        title: item.title,
        dueDate: item.dueDate ?? "",
      }));
    }
    return [{ platform: "YouTube", title: "", dueDate: "" }];
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setLimitReached(false);
    setSubmitting(true);

    const parsedAmount = Number(amountDollars);
    const parsedDays = Number(paymentTermsDays);
    const cleanDeliverables = deliverables
      .filter((item) => item.title.trim().length >= 2)
      .map((item) => ({
        platform: item.platform,
        title: item.title.trim(),
        dueDate: item.dueDate || stageDueDate || null,
      }));

    try {
      const response = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: brandName.trim(),
          contactName: contactName.trim() || null,
          contactEmail: contactEmail.trim() || null,
          title: title.trim(),
          amountDollars: Number.isFinite(parsedAmount) ? parsedAmount : 0,
          currency,
          paymentTermsDays: Number.isFinite(parsedDays) ? parsedDays : 30,
          stage,
          turnOwner,
          stageDueDate: stageDueDate || null,
          agreedSummary: agreedSummary.trim() || null,
          adRightsType,
          adRightsExpiryDate:
            adRightsType === "PAID_ADS" && adRightsExpiryDate
              ? adRightsExpiryDate
              : null,
          exclusivityNotes: exclusivityNotes.trim() || null,
          deliverables:
            cleanDeliverables.length > 0 ? cleanDeliverables : undefined,
        }),
      });

      const data = (await response.json()) as {
        deal?: { id: string };
        code?: string;
        error?: string;
      };

      if (!response.ok) {
        if (response.status === 403 && data.code === "DEAL_LIMIT_REACHED") {
          setLimitReached(true);
        }
        setErrorMsg(
          data.error ?? "Could not save this brand deal. Please check your inputs."
        );
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["ad-rights"] }),
      ]);

      const createdId = data.deal?.id;
      onClose();
      if (createdId && onCreated) {
        onCreated(createdId);
      }
    } catch {
      setErrorMsg("Network error while saving your deal. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-deal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/40 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.18)] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="new-deal-title"
              className="text-xl font-extrabold tracking-[-0.02em] text-[#111111]"
            >
              {initialValues ? "Review Deal from Message" : "Add a Brand Deal"}
            </h2>
            <p className="mt-1 text-sm text-[#64646A]">
              Keep every promised post, fee, and deadline in one calm card.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new deal modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {initialValues ? (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#EFF6FF] px-4 py-2.5 text-xs font-semibold text-[#2563EB]">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              Filled from your pasted message—double-check the fee and terms
              before saving.
            </span>
          </div>
        ) : null}

        {limitReached ? (
          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#F59E0B]/35 bg-[#FEF3C7] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#78350F]">
                Free plan limit reached (3 active deals)
              </p>
              <p className="text-xs leading-relaxed text-[#92400E]">
                {errorMsg}
              </p>
            </div>
            <Link
              href="/settings?tab=billing"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FDE047]" />
              <span>Upgrade plan</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : errorMsg ? (
          <div
            role="alert"
            className="mt-5 rounded-2xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            {errorMsg}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="deal-brand-name"
                className="block text-xs font-semibold text-[#111111]"
              >
                Brand name
              </label>
              <input
                id="deal-brand-name"
                type="text"
                required
                maxLength={80}
                value={brandName}
                onChange={(event) => setBrandName(event.target.value)}
                placeholder="Luma Audio"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="deal-title"
                className="block text-xs font-semibold text-[#111111]"
              >
                Deal title
              </label>
              <input
                id="deal-title"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="60s YouTube Integration"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="deal-contact-name"
                className="block text-xs font-semibold text-[#111111]"
              >
                Brand contact name (optional)
              </label>
              <input
                id="deal-contact-name"
                type="text"
                maxLength={80}
                value={contactName}
                onChange={(event) => setContactName(event.target.value)}
                placeholder="Alex Rivera"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="deal-contact-email"
                className="block text-xs font-semibold text-[#111111]"
              >
                Brand contact email (optional)
              </label>
              <input
                id="deal-contact-email"
                type="email"
                maxLength={200}
                value={contactEmail}
                onChange={(event) => setContactEmail(event.target.value)}
                placeholder="alex@lumaaudio.com"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="deal-amount"
                className="block text-xs font-semibold text-[#111111]"
              >
                Fee
              </label>
              <input
                id="deal-amount"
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
                htmlFor="deal-currency"
                className="block text-xs font-semibold text-[#111111]"
              >
                Currency
              </label>
              <select
                id="deal-currency"
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                {CURRENCY_VALUES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="deal-payment-days"
                className="block text-xs font-semibold text-[#111111]"
              >
                Payment days (NET)
              </label>
              <input
                id="deal-payment-days"
                type="number"
                min={1}
                max={120}
                required
                value={paymentTermsDays}
                onChange={(event) => setPaymentTermsDays(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="deal-stage"
                className="block text-xs font-semibold text-[#111111]"
              >
                Stage
              </label>
              <select
                id="deal-stage"
                value={stage}
                onChange={(event) => setStage(event.target.value as DealStage)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                {DEAL_STAGES.map((stageKey) => (
                  <option key={stageKey} value={stageKey}>
                    {DEAL_STAGE_META[stageKey].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#111111]">
                Whose turn is it?
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F4F6FA] p-1">
                <button
                  type="button"
                  onClick={() => setTurnOwner("CREATOR")}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    turnOwner === "CREATOR"
                      ? "bg-[#3B82F6] text-white"
                      : "text-[#64646A] hover:text-[#111111]"
                  }`}
                >
                  Your Turn
                </button>
                <button
                  type="button"
                  onClick={() => setTurnOwner("BRAND")}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    turnOwner === "BRAND"
                      ? "bg-[#F59E0B] text-white"
                      : "text-[#64646A] hover:text-[#111111]"
                  }`}
                >
                  Waiting on Brand
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="deal-due-date"
                className="block text-xs font-semibold text-[#111111]"
              >
                Due date (optional)
              </label>
              <input
                id="deal-due-date"
                type="date"
                value={stageDueDate}
                onChange={(event) => setStageDueDate(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="deal-agreed-summary"
              className="block text-xs font-semibold text-[#111111]"
            >
              What We Agreed (1-line summary)
            </label>
            <input
              id="deal-agreed-summary"
              type="text"
              maxLength={1000}
              value={agreedSummary}
              onChange={(event) => setAgreedSummary(event.target.value)}
              placeholder="60s mid-roll + pinned comment, 50% on signing / 50% NET-30"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="deal-ad-rights"
                className="block text-xs font-semibold text-[#111111]"
              >
                Ad Rights
              </label>
              <select
                id="deal-ad-rights"
                value={adRightsType}
                onChange={(event) =>
                  setAdRightsType(event.target.value as AdRightsType)
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                <option value="ORGANIC_ONLY">Organic Only</option>
                <option value="PAID_ADS">Paid Ads (with expiry date)</option>
                <option value="FOREVER">Forever Rights (Watch Out)</option>
              </select>
            </div>

            {adRightsType === "PAID_ADS" ? (
              <div>
                <label
                  htmlFor="deal-ad-rights-expiry"
                  className="block text-xs font-semibold text-[#111111]"
                >
                  When brands must stop running ads
                </label>
                <input
                  id="deal-ad-rights-expiry"
                  type="date"
                  value={adRightsExpiryDate}
                  onChange={(event) =>
                    setAdRightsExpiryDate(event.target.value)
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="deal-exclusivity-notes"
                  className="block text-xs font-semibold text-[#111111]"
                >
                  Exclusivity notes (optional)
                </label>
                <input
                  id="deal-exclusivity-notes"
                  type="text"
                  maxLength={400}
                  value={exclusivityNotes}
                  onChange={(event) => setExclusivityNotes(event.target.value)}
                  placeholder="e.g., No competing audio mics for 14 days"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-2xl bg-[#F4F6FA]/75 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#111111]">
                What You Promised to Post
              </p>
              <button
                type="button"
                onClick={() =>
                  setDeliverables((prev) => [
                    ...prev,
                    { platform: "YouTube", title: "", dueDate: "" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add item</span>
              </button>
            </div>

            <div className="space-y-2">
              {deliverables.map((item, idx) => (
                <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                  <select
                    aria-label={`Deliverable ${idx + 1} platform`}
                    value={item.platform}
                    onChange={(event) =>
                      setDeliverables((prev) =>
                        prev.map((row, rowIdx) =>
                          rowIdx === idx
                            ? { ...row, platform: event.target.value }
                            : row
                        )
                      )
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  >
                    {DELIVERABLE_PLATFORM_VALUES.map((platform) => (
                      <option key={platform} value={platform}>
                        {platform}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={140}
                    value={item.title}
                    onChange={(event) =>
                      setDeliverables((prev) =>
                        prev.map((row, rowIdx) =>
                          rowIdx === idx
                            ? { ...row, title: event.target.value }
                            : row
                        )
                      )
                    }
                    placeholder="e.g., 60s YouTube Shoutout"
                    aria-label={`Deliverable ${idx + 1} title`}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  />
                  {deliverables.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setDeliverables((prev) =>
                          prev.filter((_, rowIdx) => rowIdx !== idx)
                        )
                      }
                      aria-label={`Remove deliverable ${idx + 1}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#64646A] hover:bg-[#FEE2E2] hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.18)] hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{submitting ? "Saving..." : "Save brand deal"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NewDealModal({
  open,
  onClose,
  onCreated,
  initialValues,
}: NewDealModalProps) {
  if (!open) return null;

  const formKey = initialValues
    ? `prefill-${initialValues.brandName}-${initialValues.title}-${initialValues.amountDollars}`
    : "blank-deal-form";

  return (
    <NewDealModalForm
      key={formKey}
      onClose={onClose}
      onCreated={onCreated}
      initialValues={initialValues}
    />
  );
}
