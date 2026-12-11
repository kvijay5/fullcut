"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Wallet,
} from "lucide-react";
import { toSafeHttpUrl } from "@/lib/safe-url";

export interface PayoutInstructionsData {
  paypalLink?: string;
  stripeLink?: string;
  bankDetails?: string;
  upiId?: string;
  notes?: string;
}

export interface SettingsInitialUser {
  id: string;
  name: string | null;
  email: string;
  handle: string;
  planTier: "FREE" | "FOUNDING" | "PRO";
  subscriptionStatus: string | null;
  hasBillingCustomer: boolean;
  aiCreditsUsedMonth: number;
  defaultCurrency: string;
  defaultPaymentDays: number;
  payoutInstructions: PayoutInstructionsData;
}

type SettingsTab = "profile" | "payouts" | "billing";

const CURRENCIES = ["USD", "INR", "EUR", "GBP", "CAD", "AUD"] as const;

const PLAN_DETAILS: Record<
  SettingsInitialUser["planTier"],
  {
    label: string;
    badgeClass: string;
    creditLimit: number;
    summary: string;
  }
> = {
  FREE: {
    label: "Free Plan",
    badgeClass: "bg-[#EFF6FF] text-[#2563EB]",
    creditLimit: 2,
    summary: "Includes up to 3 active brand deals and 2 contract checks each month.",
  },
  FOUNDING: {
    label: "Founding Creator ($9/mo)",
    badgeClass: "bg-[#FEF3C7] text-[#B45309]",
    creditLimit: 50,
    summary: "Locked-for-life creator pricing with unlimited deals and automatic invoice nudges.",
  },
  PRO: {
    label: "Creator Pro ($19/mo)",
    badgeClass: "bg-[#D1FAE5] text-[#047857]",
    creditLimit: 50,
    summary: "Full studio access with unlimited brand deals, contract checks, and invoice reminders.",
  },
};

function SettingsClientInner({
  initialUser,
}: {
  initialUser: SettingsInitialUser;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab");
  const billingSuccess = searchParams.get("billing") === "success";
  const urlTab: SettingsTab =
    tabParam === "billing"
      ? "billing"
      : tabParam === "payouts"
        ? "payouts"
        : "profile";

  const [tabOverride, setTabOverride] = useState<SettingsTab | null>(null);
  const activeTab = tabOverride ?? urlTab;

  function setActiveTab(nextTab: SettingsTab) {
    setTabOverride(nextTab);
    const next = new URLSearchParams(searchParams.toString());
    if (nextTab === "profile") {
      next.delete("tab");
    } else {
      next.set("tab", nextTab);
    }
    const qs = next.toString();
    router.replace(`/settings${qs ? `?${qs}` : ""}`);
  }

  const [billingBusy, setBillingBusy] = useState<
    "FOUNDING" | "PRO" | "PORTAL" | null
  >(null);
  const [billingError, setBillingError] = useState<string | null>(null);

  async function handleStartCheckout(plan: "FOUNDING" | "PRO") {
    setBillingError(null);
    setBillingBusy(plan);
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });

      const data = (await response.json()) as {
        checkoutUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.checkoutUrl) {
        setBillingError(
          data.error ?? "Could not start checkout right now. Please try again."
        );
        return;
      }

      const safeCheckoutUrl = toSafeHttpUrl(data.checkoutUrl);
      if (!safeCheckoutUrl) {
        setBillingError(
          "Received an unexpected checkout link. Please contact support."
        );
        return;
      }

      window.location.assign(safeCheckoutUrl);
    } catch {
      setBillingError(
        "Network error while opening checkout. Please try again."
      );
    } finally {
      setBillingBusy(null);
    }
  }

  async function handleOpenPortal() {
    setBillingError(null);
    setBillingBusy("PORTAL");
    try {
      const response = await fetch("/api/billing/portal", {
        method: "POST",
      });

      const data = (await response.json()) as {
        portalUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.portalUrl) {
        setBillingError(
          data.error ?? "Could not open your billing portal right now."
        );
        return;
      }

      const safePortalUrl = toSafeHttpUrl(data.portalUrl);
      if (!safePortalUrl) {
        setBillingError(
          "Received an unexpected portal link. Please contact support."
        );
        return;
      }

      window.location.assign(safePortalUrl);
    } catch {
      setBillingError(
        "Network error while opening the billing portal. Please try again."
      );
    } finally {
      setBillingBusy(null);
    }
  }

  const [name, setName] = useState(initialUser.name ?? "");
  const [handle, setHandle] = useState(initialUser.handle);
  const [defaultCurrency, setDefaultCurrency] = useState(
    initialUser.defaultCurrency || "USD"
  );
  const [defaultPaymentDays, setDefaultPaymentDays] = useState(
    String(initialUser.defaultPaymentDays || 30)
  );
  const [paypalLink, setPaypalLink] = useState(
    initialUser.payoutInstructions.paypalLink ?? ""
  );
  const [stripeLink, setStripeLink] = useState(
    initialUser.payoutInstructions.stripeLink ?? ""
  );
  const [upiId, setUpiId] = useState(initialUser.payoutInstructions.upiId ?? "");
  const [bankDetails, setBankDetails] = useState(
    initialUser.payoutInstructions.bankDetails ?? ""
  );
  const [notes, setNotes] = useState(initialUser.payoutInstructions.notes ?? "");

  const [originUrl, setOriginUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const timer = window.setTimeout(() => {
      setOriginUrl(origin);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const cleanHandle = handle.trim().toLowerCase();
  const previewPath = `/kit/${cleanHandle || "yourname"}`;
  const previewFullUrl = originUrl ? `${originUrl}${previewPath}` : previewPath;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(previewFullUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSavedBanner(false);
    setSaving(true);

    const parsedDays = Number(defaultPaymentDays);

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          handle: cleanHandle,
          defaultCurrency,
          defaultPaymentDays: Number.isFinite(parsedDays) ? parsedDays : 30,
          payoutInstructions: {
            paypalLink: paypalLink.trim(),
            stripeLink: stripeLink.trim(),
            upiId: upiId.trim(),
            bankDetails: bankDetails.trim(),
            notes: notes.trim(),
          },
        }),
      });

      const data = (await response.json()) as {
        user?: SettingsInitialUser;
        error?: string;
      };

      if (!response.ok || !data.user) {
        setErrorMsg(
          data.error ?? "Could not save your settings. Please check your inputs."
        );
        return;
      }

      setName(data.user.name ?? "");
      setHandle(data.user.handle);
      setSavedBanner(true);
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving settings. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const plan = PLAN_DETAILS[initialUser.planTier];
  const creditsUsed = initialUser.aiCreditsUsedMonth;
  const creditPercent = Math.min(
    100,
    Math.round((creditsUsed / plan.creditLimit) * 100)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
            Settings &amp; Payouts
          </h1>
          <p className="mt-1 text-sm text-[#64646A]">
            Set your public media kit link, add how brands pay you directly, and
            check your plan.
          </p>
        </div>
      </div>

      {/* Tab selector */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeTab === "profile"
              ? "bg-white text-[#2563EB] shadow-[0_8px_30px_rgba(15,23,42,0.06)]"
              : "text-[#64646A] hover:bg-white/60 hover:text-[#111111]"
          }`}
        >
          <UserIcon className="h-4 w-4" strokeWidth={1.8} />
          <span>Profile &amp; Media Kit Link</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("payouts")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeTab === "payouts"
              ? "bg-white text-[#2563EB] shadow-[0_8px_30px_rgba(15,23,42,0.06)]"
              : "text-[#64646A] hover:bg-white/60 hover:text-[#111111]"
          }`}
        >
          <Wallet className="h-4 w-4" strokeWidth={1.8} />
          <span>How Brands Pay You</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("billing")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeTab === "billing"
              ? "bg-white text-[#2563EB] shadow-[0_8px_30px_rgba(15,23,42,0.06)]"
              : "text-[#64646A] hover:bg-white/60 hover:text-[#111111]"
          }`}
        >
          <CreditCard className="h-4 w-4" strokeWidth={1.8} />
          <span>Plan &amp; Billing</span>
        </button>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-2xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
        >
          {errorMsg}
        </div>
      ) : null}

      {savedBanner ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl bg-[#D1FAE5] px-4 py-3 text-sm font-medium text-[#065F46]"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>Saved! Your workspace and invoice defaults are updated.</span>
        </div>
      ) : null}

      {activeTab !== "billing" ? (
        <form onSubmit={handleSave} className="space-y-6">
          {activeTab === "profile" ? (
            <div className="card-soft space-y-6 p-6 sm:p-8">
              <div>
                <h2 className="text-lg font-bold tracking-[-0.02em] text-[#111111]">
                  Creator Profile &amp; Public Link
                </h2>
                <p className="mt-1 text-sm text-[#64646A]">
                  This name appears on your invoices and your live media kit.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="settings-name"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Display name
                  </label>
                  <input
                    id="settings-name"
                    type="text"
                    required
                    maxLength={80}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Maya Lin"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-email"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Account email
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    disabled
                    value={initialUser.email}
                    className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-[#64646A]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-handle"
                  className="block text-sm font-semibold text-[#111111]"
                >
                  Your media kit link name
                </label>
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center overflow-hidden rounded-xl border border-slate-200 bg-[#F4F6FA]/60 focus-within:border-[#2563EB] focus-within:bg-white">
                    <span className="border-r border-slate-200 bg-slate-100/80 px-3.5 py-2.5 font-mono text-xs text-[#64646A]">
                      /kit/
                    </span>
                    <input
                      id="settings-handle"
                      type="text"
                      required
                      value={handle}
                      onChange={(event) =>
                        setHandle(
                          event.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, "")
                        )
                      }
                      placeholder="mayalin"
                      className="w-full bg-transparent px-3.5 py-2.5 font-mono text-sm text-[#111111] focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#F4F6FA]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-[#10B981]" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-[#64646A]" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-2 font-mono text-xs text-[#64646A]">
                  Live preview URL:{" "}
                  <span className="font-medium text-[#111111]">
                    {previewFullUrl}
                  </span>
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-start gap-3.5 rounded-[20px] border border-[#10B981]/25 bg-[#D1FAE5]/65 p-5 text-[#065F46]">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#10B981]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-bold">0% commission always</p>
                  <p className="text-sm leading-relaxed">
                    Fullcut takes 0%. Brands pay you directly using the details
                    below, printed cleanly on your PDF invoices.
                  </p>
                </div>
              </div>

              <div className="card-soft space-y-5 p-6 sm:p-8">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="settings-currency"
                      className="block text-sm font-semibold text-[#111111]"
                    >
                      Default currency
                    </label>
                    <select
                      id="settings-currency"
                      value={defaultCurrency}
                      onChange={(event) => setDefaultCurrency(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 font-mono text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                    >
                      {CURRENCIES.map((code) => (
                        <option key={code} value={code}>
                          {code}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="settings-payment-days"
                      className="block text-sm font-semibold text-[#111111]"
                    >
                      Default payment days (e.g. NET-30)
                    </label>
                    <input
                      id="settings-payment-days"
                      type="number"
                      min={1}
                      max={120}
                      required
                      value={defaultPaymentDays}
                      onChange={(event) =>
                        setDefaultPaymentDays(event.target.value)
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 font-mono text-sm tabular-nums text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="settings-paypal"
                      className="block text-sm font-semibold text-[#111111]"
                    >
                      PayPal.me link
                    </label>
                    <input
                      id="settings-paypal"
                      type="text"
                      value={paypalLink}
                      onChange={(event) => setPaypalLink(event.target.value)}
                      placeholder="https://paypal.me/yourname"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#64646A]/60 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="settings-stripe"
                      className="block text-sm font-semibold text-[#111111]"
                    >
                      Stripe Payment Link
                    </label>
                    <input
                      id="settings-stripe"
                      type="text"
                      value={stripeLink}
                      onChange={(event) => setStripeLink(event.target.value)}
                      placeholder="https://buy.stripe.com/..."
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#64646A]/60 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="settings-upi"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    UPI ID (optional)
                  </label>
                  <input
                    id="settings-upi"
                    type="text"
                    value={upiId}
                    onChange={(event) => setUpiId(event.target.value)}
                    placeholder="creator@okaxis"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 font-mono text-sm text-[#111111] placeholder:text-[#64646A]/60 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-bank"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Bank wire / ACH / transfer details
                  </label>
                  <textarea
                    id="settings-bank"
                    rows={3}
                    value={bankDetails}
                    onChange={(event) => setBankDetails(event.target.value)}
                    placeholder="Account holder, bank name, routing/IFSC/IBAN, and account number..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#64646A]/60 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-notes"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Invoice payout note (optional)
                  </label>
                  <input
                    id="settings-notes"
                    type="text"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Please include the invoice number in your payment memo."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#64646A]/60 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.18)] transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? "Saving..." : "Save changes"}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          {billingSuccess ? (
            <div className="flex items-start gap-3 rounded-[20px] border border-[#10B981]/30 bg-[#D1FAE5]/70 p-5 text-[#065F46]">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
              <div className="space-y-1">
                <p className="text-sm font-bold">
                  Thanks for upgrading!
                </p>
                <p className="text-sm leading-relaxed">
                  Your plan activates automatically within a few seconds once
                  payment confirms.
                </p>
              </div>
            </div>
          ) : null}

          {billingError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
            >
              <span>{billingError}</span>
              <Link
                href="/contact"
                className="inline-flex shrink-0 items-center rounded-xl bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Contact us
              </Link>
            </div>
          ) : null}

          <div className="card-soft space-y-6 p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full px-3 py-1 font-mono text-xs font-medium uppercase tracking-[0.05em] ${plan.badgeClass}`}
                  >
                    {plan.label}
                  </span>
                  {initialUser.planTier !== "FREE" &&
                  initialUser.subscriptionStatus ? (
                    <span className="rounded-full bg-[#F4F6FA] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.05em] text-[#64646A]">
                      {initialUser.subscriptionStatus}
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-[#64646A]">{plan.summary}</p>
              </div>

              {initialUser.planTier !== "FREE" ? (
                <button
                  type="button"
                  disabled={billingBusy !== null || !initialUser.hasBillingCustomer}
                  onClick={() => void handleOpenPortal()}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#111111] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {billingBusy === "PORTAL" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  <span>
                    {billingBusy === "PORTAL"
                      ? "Opening portal..."
                      : "Manage Subscription & Invoices →"}
                  </span>
                </button>
              ) : null}
            </div>

            {initialUser.planTier === "FREE" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-2xl border-2 border-[#111111] bg-[#111111] p-5 text-[#FAF9F6]">
                  <div>
                    <span className="inline-flex rounded-full bg-[#FDE047] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#111111]">
                      FIRST 100 CREATORS · LOCKED FOR LIFE
                    </span>
                    <h3 className="mt-3 text-lg font-bold">
                      Founding Creator — $9/mo
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#FAF9F6]/75">
                      Unlimited brand deals, 50 contract scans/mo, and automatic
                      late-invoice reminders.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={billingBusy !== null}
                    onClick={() => void handleStartCheckout("FOUNDING")}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FDE047] px-4 py-2.5 text-sm font-bold text-[#111111] transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {billingBusy === "FOUNDING" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>
                      {billingBusy === "FOUNDING"
                        ? "Opening checkout..."
                        : "Claim Founding Creator ($9/mo)"}
                    </span>
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#FAF9F6] p-5 text-[#111111]">
                  <div>
                    <span className="inline-flex rounded-full border border-[#111111]/20 bg-white px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.05em] text-[#111111]">
                      FULL STUDIO
                    </span>
                    <h3 className="mt-3 text-lg font-bold">
                      Creator Pro — $19/mo
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#64646A]">
                      Unlimited deals, 50 contract scans/mo, automated reminders,
                      and 0% cut on all sponsorships.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={billingBusy !== null}
                    onClick={() => void handleStartCheckout("PRO")}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {billingBusy === "PRO" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                    <span>
                      {billingBusy === "PRO"
                        ? "Opening checkout..."
                        : "Upgrade to Creator Pro ($19/mo)"}
                    </span>
                  </button>
                </div>
              </div>
            ) : null}

            <div className="rounded-2xl bg-[#F4F6FA] p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-[#111111]">
                  Monthly Check My Contract scans
                </p>
                <p className="font-mono text-sm font-medium tabular-nums text-[#111111]">
                  {creditsUsed} / {plan.creditLimit} used this month
                </p>
              </div>

              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-[#2563EB] transition-all"
                  style={{ width: `${creditPercent}%` }}
                />
              </div>

              <p className="mt-2.5 text-xs text-[#64646A]">
                {initialUser.planTier === "FREE"
                  ? "Free includes 2 Check My Contract scans each month. Founding Creator ($9/mo) and Creator Pro ($19/mo) unlock 50 scans/mo."
                  : "Your monthly contract scan allowance resets automatically at the start of each month."}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SettingsClient({
  initialUser,
}: {
  initialUser: SettingsInitialUser;
}) {
  return (
    <Suspense
      fallback={
        <div className="card-soft p-8 text-sm text-[#64646A]">
          Loading your settings...
        </div>
      }
    >
      <SettingsClientInner initialUser={initialUser} />
    </Suspense>
  );
}
