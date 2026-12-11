"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  FileWarning,
  Info,
  LayoutGrid,
  Link2,
  Menu,
  MessageSquareWarning,
  Moon,
  Receipt,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import type {
  DealStage,
  DeliverableStatus,
  InvoiceStatus,
  KitTheme,
  TurnOwner,
} from "@/generated/prisma/client";
import { PublicMediaKit } from "@/components/kit/public-media-kit";
import { CreatorMascot } from "@/components/overview/creator-mascot";
import {
  buildDemoWorkspaceData,
  daysBetweenUtc,
  type DemoDeal,
  type DemoInvoice,
  type DemoWorkspaceData,
} from "@/lib/demo-data";
import {
  AD_RIGHTS_META,
  BOARD_DEAL_STAGES,
  buildAdRightsRenewalPitch,
  DEAL_STAGE_META,
  DELIVERABLE_STATUS_META,
  formatMoney,
  formatShortDate,
  isDealStageActive,
  TURN_OWNER_META,
} from "@/lib/format";

type DemoTab =
  | "home"
  | "deals"
  | "contracts"
  | "invoices"
  | "ad-rights"
  | "media-kit"
  | "brand-link";

const NAV_ITEMS: ReadonlyArray<{
  id: DemoTab;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: "home", label: "Home", icon: LayoutGrid },
  { id: "deals", label: "Brand Deals", icon: Briefcase },
  { id: "contracts", label: "Check Contract", icon: ShieldCheck },
  { id: "invoices", label: "Invoices", icon: Receipt },
  { id: "ad-rights", label: "Ad Rights", icon: Clock },
  { id: "media-kit", label: "Media Kit", icon: Sparkles },
  { id: "brand-link", label: "Brand Link", icon: Link2 },
];

type DealFilter = "ALL" | "CREATOR" | "BRAND";
type InvoiceFilter = "ALL" | "WAITING" | "LATE" | "PAID" | "DRAFT";

function formatDemoTimestampNow(): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());
}

export function DemoSandboxClient() {
  const [workspace, setWorkspace] = useState<DemoWorkspaceData>(() =>
    buildDemoWorkspaceData()
  );
  const [activeTab, setActiveTab] = useState<DemoTab>("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Deals state
  const [dealFilter, setDealFilter] = useState<DealFilter>("ALL");
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [summaryDraft, setSummaryDraft] = useState<string>("");
  const [editingDealSummaryId, setEditingDealSummaryId] = useState<
    string | null
  >(null);

  // Contracts state
  const [selectedScanId, setSelectedScanId] = useState<string>(
    () => buildDemoWorkspaceData().contractScans[0]?.id ?? ""
  );
  const [copiedFlagKey, setCopiedFlagKey] = useState<string | null>(null);

  // Invoices state
  const [invoiceFilter, setInvoiceFilter] = useState<InvoiceFilter>("ALL");
  const [sandboxToast, setSandboxToast] = useState<string | null>(null);

  // Ad Rights state
  const [copiedPitchDealId, setCopiedPitchDealId] = useState<string | null>(
    null
  );

  // Brand Link sandbox state
  const [reviewingDeliverableId, setReviewingDeliverableId] = useState<
    string | null
  >(null);
  const [changeRequestNote, setChangeRequestNote] = useState("");
  const [brandNoteDraft, setBrandNoteDraft] = useState("");

  const anchorIso = workspace.anchorIso;

  function showToast(message: string) {
    setSandboxToast(message);
  }

  function resetSandbox() {
    const fresh = buildDemoWorkspaceData();
    setWorkspace(fresh);
    setSelectedDealId(null);
    setEditingDealSummaryId(null);
    setSelectedScanId(fresh.contractScans[0]?.id ?? "");
    setReviewingDeliverableId(null);
    setChangeRequestNote("");
    setBrandNoteDraft("");
    setCopiedFlagKey(null);
    setCopiedPitchDealId(null);
    showToast("Sandbox reset to Maya's starting workspace.");
  }

  async function copyText(text: string, onDone: () => void) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be blocked in restricted contexts; still confirm UX
    }
    onDone();
  }

  // Derived metrics synced across all 7 tabs
  const lateInvoices = workspace.invoices.filter(
    (inv) => inv.status === "LATE"
  );
  const lateAmountCents = lateInvoices.reduce(
    (sum, inv) => sum + inv.amountCents,
    0
  );
  const unpaidSentOrLateInvoices = workspace.invoices.filter(
    (inv) => inv.status === "SENT" || inv.status === "LATE"
  );
  const waitingDealsWithoutActiveInvoice = workspace.deals.filter(
    (deal) =>
      (deal.stage === "SENT" || deal.stage === "INVOICED") &&
      !workspace.invoices.some(
        (inv) =>
          inv.dealId === deal.id &&
          (inv.status === "SENT" ||
            inv.status === "LATE" ||
            inv.status === "PAID")
      )
  );
  const moneyWaitingCents =
    unpaidSentOrLateInvoices.reduce((sum, inv) => sum + inv.amountCents, 0) +
    waitingDealsWithoutActiveInvoice.reduce(
      (sum, deal) => sum + deal.amountCents,
      0
    );

  const earnedThisMonthCents = workspace.deals
    .filter((deal) => deal.stage === "PAID")
    .reduce((sum, deal) => sum + deal.amountCents, 0);

  const paidAdsEndingSoonDeals = workspace.deals.filter((deal) => {
    if (deal.stage === "LOST" || deal.adRightsType !== "PAID_ADS") return false;
    const days = daysBetweenUtc(deal.adRightsExpiryDate, anchorIso);
    return days !== null && days >= 0 && days <= 30;
  });

  const foreverRiskDeals = workspace.deals.filter(
    (deal) => deal.stage !== "LOST" && deal.adRightsType === "FOREVER"
  );

  const activeDeals = workspace.deals.filter((deal) =>
    isDealStageActive(deal.stage)
  );
  const yourTurnDeals = activeDeals.filter(
    (deal) => deal.turnOwner === "CREATOR"
  );
  const waitingOnBrandDeals = activeDeals.filter(
    (deal) => deal.turnOwner === "BRAND"
  );

  // Needs attention items derived dynamically from current sandbox state
  const attentionItems: Array<{
    id: string;
    tone: "red" | "amber" | "blue" | "emerald";
    title: string;
    subtitle: string;
    onClick: () => void;
  }> = [];

  for (const inv of lateInvoices) {
    const overdueDays = Math.abs(
      daysBetweenUtc(inv.dueAt, anchorIso) ?? 4
    );
    attentionItems.push({
      id: `att-${inv.id}`,
      tone: "red",
      title: `${inv.brandName} invoice ${inv.invoiceNumber} is ${overdueDays}d late`,
      subtitle: `${formatMoney(inv.amountCents, inv.currency)} waiting • send follow-up or mark paid`,
      onClick: () => setActiveTab("invoices"),
    });
  }

  for (const deal of paidAdsEndingSoonDeals) {
    const days = daysBetweenUtc(deal.adRightsExpiryDate, anchorIso) ?? 11;
    attentionItems.push({
      id: `att-rights-${deal.id}`,
      tone: "amber",
      title: `${deal.brandName} paid-ad rights end in ${days}d`,
      subtitle: "Copy 90-day renewal pitch email to sell an extension",
      onClick: () => setActiveTab("ad-rights"),
    });
  }

  for (const scan of workspace.contractScans.filter(
    (s) => s.overallRisk === "RISKY"
  )) {
    attentionItems.push({
      id: `att-scan-${scan.id}`,
      tone: "amber",
      title: `${scan.brandName ?? "Brand"} contract has ${scan.flags.length} red flags`,
      subtitle: "Forever paid ads + Net-60 detected — push back before signing",
      onClick: () => {
        setSelectedScanId(scan.id);
        setActiveTab("contracts");
      },
    });
  }

  const deskCraftDeal =
    workspace.deals.find((d) => d.id === "demo-deal-deskcraft") ??
    workspace.deals[0];
  const pendingReviewDeliverable = deskCraftDeal.deliverables.find(
    (d) => d.status === "SENT_FOR_REVIEW"
  );
  if (pendingReviewDeliverable) {
    attentionItems.push({
      id: "att-portal-deskcraft",
      tone: "blue",
      title: `${deskCraftDeal.brandName} is reviewing 1 draft`,
      subtitle: "Test their zero-login Brand Approval Link",
      onClick: () => setActiveTab("brand-link"),
    });
  }

  const selectedDeal: DemoDeal | null =
    workspace.deals.find((deal) => deal.id === selectedDealId) ?? null;

  const selectedScan =
    workspace.contractScans.find((scan) => scan.id === selectedScanId) ??
    workspace.contractScans[0];

  // Deal mutations inside sandbox state
  function openDealDrawer(deal: DemoDeal) {
    setSelectedDealId(deal.id);
    setSummaryDraft(deal.agreedSummary);
    setEditingDealSummaryId(null);
  }

  function updateDeal(
    dealId: string,
    updater: (deal: DemoDeal) => DemoDeal,
    logMessage?: string,
    actorType: "CREATOR" | "BRAND" | "SYSTEM" = "CREATOR"
  ) {
    setWorkspace((prev) => ({
      ...prev,
      deals: prev.deals.map((deal) => {
        if (deal.id !== dealId) return deal;
        const updated = updater(deal);
        if (!logMessage) return updated;
        return {
          ...updated,
          activityLogs: [
            {
              id: `demo-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              actorType,
              message: logMessage,
              createdAt: new Date().toISOString(),
            },
            ...updated.activityLogs,
          ],
        };
      }),
    }));
  }

  function handleDealStageChange(deal: DemoDeal, nextStage: DealStage) {
    if (deal.stage === nextStage) return;
    const prevLabel = DEAL_STAGE_META[deal.stage].label;
    const nextLabel = DEAL_STAGE_META[nextStage].label;
    updateDeal(
      deal.id,
      (current) => ({ ...current, stage: nextStage }),
      `Moved deal from ${prevLabel} to ${nextLabel}`
    );
    showToast(`Moved ${deal.brandName} to ${nextLabel}.`);
  }

  function handleDealTurnToggle(deal: DemoDeal, nextTurn: TurnOwner) {
    if (deal.turnOwner === nextTurn) return;
    updateDeal(
      deal.id,
      (current) => ({ ...current, turnOwner: nextTurn }),
      `Switched turn to ${TURN_OWNER_META[nextTurn].label}`
    );
  }

  function handleDeliverableStatusChange(
    deal: DemoDeal,
    deliverableId: string,
    nextStatus: DeliverableStatus
  ) {
    const target = deal.deliverables.find((d) => d.id === deliverableId);
    if (!target || target.status === nextStatus) return;
    const label = DELIVERABLE_STATUS_META[nextStatus].label;
    updateDeal(
      deal.id,
      (current) => ({
        ...current,
        deliverables: current.deliverables.map((item) =>
          item.id === deliverableId
            ? {
                ...item,
                status: nextStatus,
                approvedAt:
                  nextStatus === "APPROVED"
                    ? item.approvedAt ?? new Date().toISOString()
                    : item.approvedAt,
              }
            : item
        ),
      }),
      `Marked '${target.title}' as ${label}`
    );
    showToast(`Updated "${target.title}" to ${label}.`);
  }

  // Invoice mutations inside sandbox state
  function handleToggleAutoRemind(invoice: DemoInvoice) {
    const next = !invoice.autoChaseEnabled;
    setWorkspace((prev) => ({
      ...prev,
      invoices: prev.invoices.map((item) =>
        item.id === invoice.id ? { ...item, autoChaseEnabled: next } : item
      ),
    }));
    showToast(
      next
        ? `Auto-Remind enabled for ${invoice.invoiceNumber}.`
        : `Auto-Remind paused for ${invoice.invoiceNumber}.`
    );
  }

  function handleSendDraftInvoice(invoice: DemoInvoice) {
    setWorkspace((prev) => ({
      ...prev,
      invoices: prev.invoices.map((item) =>
        item.id === invoice.id
          ? { ...item, status: "SENT", issuedAt: new Date().toISOString() }
          : item
      ),
      deals: prev.deals.map((deal) =>
        deal.id === invoice.dealId
          ? { ...deal, stage: "INVOICED", turnOwner: "BRAND" }
          : deal
      ),
    }));
    showToast(
      `Sent PDF invoice ${invoice.invoiceNumber} to ${invoice.contactEmail} (sandbox preview).`
    );
  }

  function handleSendReminder(invoice: DemoInvoice) {
    setWorkspace((prev) => ({
      ...prev,
      invoices: prev.invoices.map((item) =>
        item.id === invoice.id
          ? {
              ...item,
              reminderCount: item.reminderCount + 1,
              lastReminderSentAt: new Date().toISOString(),
            }
          : item
      ),
    }));
    showToast(
      `Sent polite reminder #${invoice.reminderCount + 1} for ${invoice.invoiceNumber} (sandbox preview).`
    );
  }

  function handleMarkInvoicePaid(invoice: DemoInvoice) {
    const nowIso = new Date().toISOString();
    setWorkspace((prev) => ({
      ...prev,
      invoices: prev.invoices.map((item) =>
        item.id === invoice.id
          ? {
              ...item,
              status: "PAID",
              paidAt: nowIso,
              autoChaseEnabled: false,
            }
          : item
      ),
      deals: prev.deals.map((deal) =>
        deal.id === invoice.dealId
          ? {
              ...deal,
              stage: "PAID",
              turnOwner: "CREATOR",
              activityLogs: [
                {
                  id: `demo-paid-${Date.now()}`,
                  actorType: "CREATOR",
                  message: `Marked invoice ${invoice.invoiceNumber} as Paid`,
                  createdAt: nowIso,
                },
                ...deal.activityLogs,
              ],
            }
          : deal
      ),
    }));
    showToast(
      `${invoice.invoiceNumber} marked Paid! Home earnings updated live.`
    );
  }

  // Media Kit theme switcher
  function handleMediaKitThemeChange(theme: KitTheme) {
    setWorkspace((prev) => ({
      ...prev,
      mediaKit: { ...prev.mediaKit, theme },
    }));
  }

  // Brand Approval Link interactive actions on DeskCraft
  function handleBrandPortalApprove(deliverableId: string) {
    const nowIso = new Date().toISOString();
    const target = deskCraftDeal.deliverables.find(
      (d) => d.id === deliverableId
    );
    if (!target) return;
    const cleanNote = brandNoteDraft.trim() || "Approved—looks crisp and ready!";

    updateDeal(
      deskCraftDeal.id,
      (current) => ({
        ...current,
        deliverables: current.deliverables.map((item) =>
          item.id === deliverableId
            ? {
                ...item,
                status: "APPROVED",
                approvedAt: nowIso,
                approvedByEmail: deskCraftDeal.contactEmail,
                brandFeedback: cleanNote,
              }
            : item
        ),
      }),
      `Approved '${target.title}' via Brand Approval Link`,
      "BRAND"
    );
    setBrandNoteDraft("");
    setReviewingDeliverableId(null);
    showToast(`Approved "${target.title}" at ${formatDemoTimestampNow()}.`);
  }

  function handleBrandPortalRequestChanges(deliverableId: string) {
    const feedback =
      changeRequestNote.trim() ||
      "Could we trim 2 seconds off the intro shot so the desk shows sooner?";
    const target = deskCraftDeal.deliverables.find(
      (d) => d.id === deliverableId
    );
    if (!target) return;

    updateDeal(
      deskCraftDeal.id,
      (current) => ({
        ...current,
        turnOwner: "CREATOR",
        deliverables: current.deliverables.map((item) =>
          item.id === deliverableId
            ? {
                ...item,
                status: "CHANGES_ASKED",
                approvedAt: null,
                brandFeedback: feedback,
              }
            : item
        ),
      }),
      `Asked for changes on '${target.title}': ${feedback}`,
      "BRAND"
    );
    setReviewingDeliverableId(null);
    setChangeRequestNote("");
    showToast(
      `Sent revision note on "${target.title}" — DeskCraft moved back to Your Turn.`
    );
  }

  const filteredDeals = workspace.deals.filter((deal) => {
    if (dealFilter === "ALL") return true;
    return isDealStageActive(deal.stage) && deal.turnOwner === dealFilter;
  });

  const filteredInvoices = workspace.invoices.filter((inv) => {
    if (invoiceFilter === "ALL") return true;
    if (invoiceFilter === "WAITING") {
      return inv.status === "SENT" || inv.status === "LATE";
    }
    return inv.status === invoiceFilter;
  });

  const adRightsDeals = workspace.deals.filter(
    (deal) =>
      deal.adRightsType !== "ORGANIC_ONLY" ||
      deal.adRightsExpiryDate !== null ||
      deal.exclusivityNotes !== null
  );

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#111111]">
      {/* Sticky Top Sandbox Banner */}
      <div className="sticky top-0 z-40 border-b border-white/10 bg-[#111111] px-4 py-2.5 text-white sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-[#FDE047] px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#111111]">
              LIVE SANDBOX
            </span>
            <p className="text-xs text-white/90 sm:text-sm">
              You&apos;re exploring{" "}
              <span className="font-semibold text-white">Maya&apos;s</span>{" "}
              creator workspace. Click around freely—nothing is saved.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetSandbox}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-xs font-medium text-white/85 transition-colors hover:border-white/40 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset demo</span>
            </button>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#111111] transition-opacity hover:opacity-90"
            >
              <span>Start your own free workspace</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Dashboard Workspace Layout */}
      <div className="flex min-h-[calc(100vh-48px)]">
        {/* Desktop White Left Sidebar */}
        <aside className="hidden w-[232px] shrink-0 flex-col justify-between bg-white px-4 py-6 shadow-[4px_0_24px_rgba(15,23,42,0.03)] lg:flex">
          <div className="space-y-6">
            <Link href="/" className="flex items-center gap-2.5 px-2">
              <span className="grid h-7 w-7 grid-cols-2 gap-0.5 rounded-lg bg-[#111111] p-1.5">
                <span className="rounded-[2px] bg-[#FDE047]" />
                <span className="rounded-[2px] bg-white" />
                <span className="rounded-[2px] bg-white" />
                <span className="rounded-[2px] bg-[#2DD4BF]" />
              </span>
              <span className="text-base font-extrabold tracking-[-0.03em]">
                Fullcut
              </span>
            </Link>

            <nav className="space-y-1" aria-label="Demo Workspace Sections">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                      isActive
                        ? "bg-[#EFF6FF] font-semibold text-[#2563EB]"
                        : "font-medium text-[#64646A] hover:bg-slate-50 hover:text-[#111111]"
                    }`}
                  >
                    <Icon
                      className="h-[18px] w-[18px] shrink-0"
                      strokeWidth={1.8}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="rounded-2xl bg-[#FAF9F6] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#111111]">
                  Maya Creates
                </span>
                <span className="rounded-full bg-[#111111] px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-white">
                  PRO DEMO
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#64646A]">
                @mayacreates • 64.2K subs
              </p>
            </div>
            <Link
              href="/pricing"
              className="block rounded-xl px-3 py-2 text-xs font-semibold text-[#64646A] transition-colors hover:bg-slate-50 hover:text-[#111111]"
            >
              See pricing →
            </Link>
          </div>
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 flex w-64 flex-col justify-between bg-white p-5 shadow-2xl">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold tracking-[-0.03em]">
                    Fullcut Demo
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="rounded-lg p-1.5 text-[#64646A] hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm ${
                          isActive
                            ? "bg-[#EFF6FF] font-semibold text-[#2563EB]"
                            : "font-medium text-[#64646A]"
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
              <Link
                href="/login"
                className="rounded-xl bg-[#111111] px-4 py-2.5 text-center text-xs font-semibold text-white"
              >
                Start free workspace
              </Link>
            </div>
          </div>
        ) : null}

        {/* Right Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-sm sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#111111] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                  11 Dec, 2026 • Interactive Demo Workspace
                </p>
              </div>
            </div>

            {/* Mobile horizontal quick tab pills */}
            <nav
              aria-label="Demo workspace tabs"
              className="flex w-full min-w-0 items-center gap-1.5 overflow-x-auto pb-1 lg:hidden"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-[#2563EB] text-white"
                        : "bg-white text-[#64646A] ring-1 ring-slate-200"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="hidden items-center gap-3 lg:flex">
              <span className="rounded-full bg-[#D1FAE5] px-3 py-1 font-mono text-[11px] font-medium text-[#047857]">
                0% COMMISSION • ALL INTERACTIONS LIVE
              </span>
            </div>
          </header>

          {/* Optional Toast Feedback */}
          {sandboxToast ? (
            <div className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#10B981]/25 bg-[#D1FAE5]/85 px-4 py-2.5 text-xs font-semibold text-[#065F46] sm:mx-8">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                {sandboxToast}
              </span>
              <button
                type="button"
                onClick={() => setSandboxToast(null)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 hover:bg-white/50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          {/* Tab Content Body */}
          <main className="mx-auto w-full max-w-[1220px] flex-1 p-4 sm:p-8">
            {/* TAB 1: HOME */}
            {activeTab === "home" ? (
              <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Hero Card (8 cols) */}
                  <section className="card-soft flex flex-col justify-between gap-6 bg-white p-7 sm:flex-row sm:items-center sm:p-8 lg:col-span-8">
                    <div className="space-y-5">
                      <div>
                        <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111111]">
                          Hi, {workspace.creator.firstName}!
                        </h1>
                        <p className="mt-1 text-sm text-[#64646A]">
                          What are we tackling today?
                        </p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedScanId("demo-scan-glowskin");
                            setActiveTab("contracts");
                          }}
                          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-[#FAF9F6] px-4 py-3 text-left transition-colors hover:border-slate-200"
                        >
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#EF4444]">
                            <ShieldAlert className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-xs font-semibold text-[#111111]">
                            Review GlowSkin red flags
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveTab("invoices")}
                          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-[#FAF9F6] px-4 py-3 text-left transition-colors hover:border-slate-200"
                        >
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
                            <Receipt className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-xs font-semibold text-[#111111]">
                            Chase $1,800 late invoice
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveTab("media-kit")}
                          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-[#FAF9F6] px-4 py-3 text-left transition-colors hover:border-slate-200"
                        >
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
                            <Sparkles className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-xs font-semibold text-[#111111]">
                            Try Live Media Kit themes
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveTab("brand-link")}
                          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-[#FAF9F6] px-4 py-3 text-left transition-colors hover:border-slate-200"
                        >
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#D1FAE5] text-[#10B981]">
                            <Link2 className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-xs font-semibold text-[#111111]">
                            Test Brand Approval Link
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="flex shrink-0 justify-center sm:justify-end">
                      <CreatorMascot />
                    </div>
                  </section>

                  {/* Needs Attention Card Stack (4 cols) */}
                  <section className="card-soft flex flex-col justify-between bg-white p-6 lg:col-span-4">
                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-sm font-bold tracking-[-0.01em] text-[#111111]">
                          Needs attention
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab("deals")}
                          className="text-xs font-semibold text-[#2563EB] hover:underline"
                        >
                          View all
                        </button>
                      </div>

                      {attentionItems.length === 0 ? (
                        <div className="rounded-2xl bg-[#D1FAE5]/50 p-4 text-xs text-[#047857]">
                          All quiet—no late invoices or urgent deadlines today.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {attentionItems.slice(0, 3).map((item) => {
                            const badgeClass =
                              item.tone === "red"
                                ? "bg-[#FEE2E2] text-[#EF4444]"
                                : item.tone === "amber"
                                  ? "bg-[#FEF3C7] text-[#F59E0B]"
                                  : item.tone === "blue"
                                    ? "bg-[#EFF6FF] text-[#3B82F6]"
                                    : "bg-[#D1FAE5] text-[#10B981]";
                            const IconComp =
                              item.tone === "red"
                                ? AlertTriangle
                                : item.tone === "amber"
                                  ? Clock
                                  : Info;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={item.onClick}
                                className="flex w-full items-center gap-3 rounded-2xl border border-slate-100 bg-[#FAF9F6]/70 p-3 text-left transition-colors hover:border-slate-200 hover:bg-white"
                              >
                                <span
                                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${badgeClass}`}
                                >
                                  <IconComp className="h-4 w-4" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-xs font-bold text-[#111111]">
                                    {item.title}
                                  </span>
                                  <span className="mt-0.5 block truncate text-[11px] text-[#64646A]">
                                    {item.subtitle}
                                  </span>
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 text-[#64646A]" />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                {/* Middle Row: 4 Floating Metric Cards */}
                <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="card-soft bg-white p-6">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#EF4444]">
                      <Wallet className="h-5 w-5" />
                    </span>
                    <p className="mt-4 text-xs font-semibold text-[#64646A]">
                      Waiting to Get Paid
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                      {formatMoney(moneyWaitingCents)}
                    </p>
                  </div>

                  <div className="card-soft bg-white p-6">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#3B82F6]">
                      <Receipt className="h-5 w-5" />
                    </span>
                    <p className="mt-4 text-xs font-semibold text-[#64646A]">
                      Late Payments
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                      {lateInvoices.length > 0
                        ? formatMoney(lateAmountCents)
                        : "$0"}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] uppercase text-[#64646A]">
                      {lateInvoices.length === 0
                        ? "ALL ON TIME"
                        : `${lateInvoices.length} OVERDUE`}
                    </p>
                  </div>

                  <div className="card-soft bg-white p-6">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#10B981]">
                      <TrendingUp className="h-5 w-5" />
                    </span>
                    <p className="mt-4 text-xs font-semibold text-[#64646A]">
                      Earned This Month
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                      {formatMoney(earnedThisMonthCents)}
                    </p>
                  </div>

                  <div className="card-soft bg-white p-6">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#F59E0B]">
                      <Clock className="h-5 w-5" />
                    </span>
                    <p className="mt-4 text-xs font-semibold text-[#64646A]">
                      Ad Rights Ending Soon
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                      {paidAdsEndingSoonDeals.length}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] uppercase text-[#64646A]">
                      {foreverRiskDeals.length > 0
                        ? `+ ${foreverRiskDeals.length} FOREVER RISK`
                        : "WITHIN 30 DAYS"}
                    </p>
                  </div>
                </section>

                {/* Bottom Split Row: Your Turn vs Waiting on Brands */}
                <section className="grid gap-6 lg:grid-cols-2">
                  {/* Your Turn */}
                  <div className="card-soft bg-white p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-base font-bold tracking-[-0.02em]">
                          Your Turn
                        </h2>
                        <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#2563EB]">
                          {yourTurnDeals.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("deals")}
                        className="text-xs font-semibold text-[#64646A] hover:text-[#111111]"
                      >
                        Open board →
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {yourTurnDeals.map((deal) => {
                        const dueDays = daysBetweenUtc(
                          deal.stageDueDate,
                          anchorIso
                        );
                        return (
                          <button
                            key={deal.id}
                            type="button"
                            onClick={() => openDealDrawer(deal)}
                            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-[#FAF9F6]/70 px-4 py-3 text-left transition-colors hover:border-slate-200 hover:bg-white"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[11px] font-medium uppercase text-[#64646A]">
                                  {deal.brandName}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${DEAL_STAGE_META[deal.stage].pillClass}`}
                                >
                                  {DEAL_STAGE_META[deal.stage].label}
                                </span>
                              </div>
                              <p className="mt-1 truncate text-sm font-semibold text-[#111111]">
                                {deal.title}
                              </p>
                            </div>

                            <div className="shrink-0 text-right">
                              <p className="font-mono text-sm font-bold tabular-nums text-[#111111]">
                                {formatMoney(deal.amountCents, deal.currency)}
                              </p>
                              {dueDays !== null ? (
                                <p className="mt-0.5 font-mono text-[10px] uppercase text-[#2563EB]">
                                  {dueDays >= 0
                                    ? `DUE IN ${dueDays}D`
                                    : `${Math.abs(dueDays)}D LATE`}
                                </p>
                              ) : null}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Waiting on Brands */}
                  <div className="card-soft bg-white p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-base font-bold tracking-[-0.02em]">
                          Waiting on Brands
                        </h2>
                        <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#B45309]">
                          {waitingOnBrandDeals.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("deals")}
                        className="text-xs font-semibold text-[#64646A] hover:text-[#111111]"
                      >
                        Open board →
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {waitingOnBrandDeals.map((deal) => {
                        const waitDays = Math.abs(
                          daysBetweenUtc(deal.updatedAt, anchorIso) ?? 3
                        );
                        return (
                          <button
                            key={deal.id}
                            type="button"
                            onClick={() => openDealDrawer(deal)}
                            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-[#FAF9F6]/70 px-4 py-3 text-left transition-colors hover:border-slate-200 hover:bg-white"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[11px] font-medium uppercase text-[#64646A]">
                                  {deal.brandName}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${DEAL_STAGE_META[deal.stage].pillClass}`}
                                >
                                  {DEAL_STAGE_META[deal.stage].label}
                                </span>
                              </div>
                              <p className="mt-1 truncate text-sm font-semibold text-[#111111]">
                                {deal.title}
                              </p>
                            </div>

                            <div className="shrink-0 text-right">
                              <p className="font-mono text-sm font-bold tabular-nums text-[#111111]">
                                {formatMoney(deal.amountCents, deal.currency)}
                              </p>
                              <p className="mt-0.5 font-mono text-[10px] uppercase text-[#B45309]">
                                WAITING {waitDays}D
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </div>
            ) : null}

            {/* TAB 2: YOUR BRAND DEALS */}
            {activeTab === "deals" ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-extrabold tracking-[-0.03em]">
                      Your Brand Deals
                    </h1>
                    <p className="mt-1 text-sm text-[#64646A]">
                      Move deals across stages or click any deal to flip turns
                      and update what you promised to post.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: "ALL", label: "All Deals" },
                        { id: "CREATOR", label: "Your Turn" },
                        { id: "BRAND", label: "Waiting on Brand" },
                      ] as const
                    ).map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setDealFilter(chip.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          dealFilter === chip.id
                            ? "bg-[#111111] text-white"
                            : "bg-white text-[#64646A] shadow-xs hover:text-[#111111]"
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredDeals.map((deal) => {
                    const stageMeta = DEAL_STAGE_META[deal.stage];
                    const turnMeta = TURN_OWNER_META[deal.turnOwner];
                    return (
                      <div
                        key={deal.id}
                        className="card-soft flex flex-col justify-between bg-white p-5 transition-shadow hover:shadow-md"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#64646A]">
                              {deal.brandName}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${turnMeta.pillClass}`}
                            >
                              {turnMeta.label}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => openDealDrawer(deal)}
                            className="block w-full text-left"
                          >
                            <h3 className="text-base font-bold tracking-[-0.02em] text-[#111111] hover:text-[#2563EB]">
                              {deal.title}
                            </h3>
                          </button>

                          <p className="line-clamp-2 text-xs leading-relaxed text-[#64646A]">
                            {deal.agreedSummary}
                          </p>
                        </div>

                        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-lg font-bold tabular-nums">
                              {formatMoney(deal.amountCents, deal.currency)}
                            </span>
                            <select
                              aria-label={`Stage for ${deal.title}`}
                              value={deal.stage}
                              onChange={(event) =>
                                handleDealStageChange(
                                  deal,
                                  event.target.value as DealStage
                                )
                              }
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold focus:outline-none ${stageMeta.pillClass}`}
                            >
                              {BOARD_DEAL_STAGES.map((stageOption) => (
                                <option key={stageOption} value={stageOption}>
                                  {DEAL_STAGE_META[stageOption].label}
                                </option>
                              ))}
                              <option value="LOST">Passed / Lost</option>
                            </select>
                          </div>

                          <div className="flex items-center justify-between text-xs text-[#64646A]">
                            <span>
                              {deal.deliverables.length}{" "}
                              {deal.deliverables.length === 1
                                ? "deliverable"
                                : "deliverables"}
                            </span>
                            <button
                              type="button"
                              onClick={() => openDealDrawer(deal)}
                              className="font-semibold text-[#2563EB] hover:underline"
                            >
                              Open details →
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* TAB 3: CHECK MY CONTRACT */}
            {activeTab === "contracts" ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-extrabold tracking-[-0.03em]">
                      Check My Contract
                    </h1>
                    <p className="mt-1 text-sm text-[#64646A]">
                      Drop any brand PDF. We spot hidden traps and write a
                      polite pushback email for you.
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#64646A] shadow-xs">
                    PRO • 2 / 50 SCANS THIS MONTH
                  </span>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Left: Saved Scans List */}
                  <div className="space-y-3 lg:col-span-4">
                    <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                      Recent Scans ({workspace.contractScans.length})
                    </p>
                    {workspace.contractScans.map((scan) => {
                      const active = selectedScan.id === scan.id;
                      const badge =
                        scan.overallRisk === "RISKY"
                          ? "bg-[#FEE2E2] text-[#B91C1C]"
                          : scan.overallRisk === "WATCH_OUT"
                            ? "bg-[#FEF3C7] text-[#B45309]"
                            : "bg-[#D1FAE5] text-[#047857]";
                      const badgeLabel =
                        scan.overallRisk === "RISKY"
                          ? "Risky"
                          : scan.overallRisk === "WATCH_OUT"
                            ? "Watch Out"
                            : "Looks Fair";
                      return (
                        <button
                          key={scan.id}
                          type="button"
                          onClick={() => setSelectedScanId(scan.id)}
                          className={`card-soft block w-full bg-white p-4 text-left transition-all ${
                            active
                              ? "ring-2 ring-[#2563EB]"
                              : "hover:ring-1 hover:ring-slate-300"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="truncate text-sm font-bold text-[#111111]">
                              {scan.fileName}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge}`}
                            >
                              {badgeLabel}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-[#64646A]">
                            {scan.brandName} • {scan.flags.length}{" "}
                            {scan.flags.length === 1 ? "note" : "red flags"}
                          </p>
                        </button>
                      );
                    })}

                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-4 text-xs text-[#64646A]">
                      Want to scan your own PDF contract right now?{" "}
                      <Link
                        href="/login"
                        className="font-semibold text-[#2563EB] hover:underline"
                      >
                        Start your free account →
                      </Link>
                    </div>
                  </div>

                  {/* Right: Contract Report */}
                  <div className="card-soft space-y-6 bg-white p-6 sm:p-7 lg:col-span-8">
                    <div
                      className={`flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-5 ${
                        selectedScan.overallRisk === "SAFE"
                          ? "border-[#10B981]/30 bg-[#D1FAE5]/60 text-[#065F46]"
                          : "border-[#EF4444]/25 bg-[#FEE2E2]/70 text-[#991B1B]"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {selectedScan.overallRisk === "SAFE" ? (
                            <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                          ) : (
                            <ShieldAlert className="h-5 w-5 text-[#EF4444]" />
                          )}
                          <h2 className="text-lg font-extrabold tracking-[-0.02em]">
                            {selectedScan.overallRisk === "SAFE"
                              ? "Looks Fair"
                              : "Risky — Push Back Before Signing"}
                          </h2>
                        </div>
                        <p className="text-sm leading-relaxed opacity-90">
                          {selectedScan.plainSummary}
                        </p>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-semibold uppercase text-[#111111]">
                        {selectedScan.brandName}
                      </span>
                    </div>

                    {/* Extracted Terms Grid */}
                    <div>
                      <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                        Key Terms in Plain English
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {(
                          [
                            ["Pay", selectedScan.extractedTerms.pay],
                            [
                              "When You Get Paid",
                              selectedScan.extractedTerms.paymentTiming,
                            ],
                            ["Ad Rights", selectedScan.extractedTerms.adRights],
                            [
                              "Exclusivity",
                              selectedScan.extractedTerms.exclusivity,
                            ],
                            [
                              "Revisions",
                              selectedScan.extractedTerms.revisions,
                            ],
                            ["Kill Fee", selectedScan.extractedTerms.killFee],
                          ] as const
                        ).map(([label, value]) => (
                          <div
                            key={label}
                            className="rounded-2xl bg-[#FAF9F6] p-3.5"
                          >
                            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                              {label}
                            </p>
                            <p className="mt-1 text-xs font-semibold text-[#111111]">
                              {value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Flags + 1-Click Copy Polite Pushback */}
                    <div className="space-y-4">
                      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                        What We Found ({selectedScan.flags.length})
                      </p>

                      {selectedScan.flags.map((flag, idx) => {
                        const flagKey = `${selectedScan.id}-${idx}`;
                        const isCopied = copiedFlagKey === flagKey;
                        const severityBadge =
                          flag.severity === "HIGH"
                            ? "bg-[#FEE2E2] text-[#B91C1C]"
                            : flag.severity === "MEDIUM"
                              ? "bg-[#FEF3C7] text-[#B45309]"
                              : "bg-slate-100 text-slate-700";

                        return (
                          <div
                            key={flagKey}
                            className="rounded-2xl border border-slate-200/80 p-5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="text-base font-bold text-[#111111]">
                                {flag.title}
                              </h3>
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${severityBadge}`}
                              >
                                {flag.severity} RISK
                              </span>
                            </div>

                            <blockquote className="mt-3 rounded-xl border-l-2 border-slate-300 bg-[#FAF9F6] px-3.5 py-2.5 text-xs italic text-[#64646A]">
                              &ldquo;{flag.quoteFromContract}&rdquo;
                            </blockquote>

                            <p className="mt-3 text-sm leading-relaxed text-[#111111]">
                              {flag.whatThisMeansInPlainEnglish}
                            </p>

                            <div className="mt-4 rounded-2xl bg-[#F4F6FA] p-4">
                              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[#2563EB]">
                                  Polite Pushback Email
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(flag.politePushbackEmail, () => {
                                      setCopiedFlagKey(flagKey);
                                      showToast(
                                        `Copied pushback email for "${flag.title}".`
                                      );
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-[#10B981]" />
                                      <span>Copied!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      <span>Copy Polite Pushback Email</span>
                                    </>
                                  )}
                                </button>
                              </div>
                              <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-[#64646A]">
                                {flag.politePushbackEmail}
                              </pre>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-[11px] text-[#64646A]">
                      Friendly note: Fullcut summarizes plain-English business
                      risks to help you negotiate—it is not formal legal advice.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* TAB 4: INVOICES */}
            {activeTab === "invoices" ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-extrabold tracking-[-0.03em]">
                      Invoices — Waiting to Get Paid
                    </h1>
                    <p className="mt-1 text-sm text-[#64646A]">
                      Direct 0%-cut invoices. Try marking NordAudio as Paid and
                      check the Home metrics update live.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: "ALL", label: "All" },
                        { id: "WAITING", label: "Waiting" },
                        { id: "LATE", label: "Late" },
                        { id: "PAID", label: "Paid" },
                        { id: "DRAFT", label: "Drafts" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setInvoiceFilter(tab.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                          invoiceFilter === tab.id
                            ? "bg-[#111111] text-white"
                            : "bg-white text-[#64646A] shadow-xs hover:text-[#111111]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Top 3 Stat Cards */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="card-soft bg-white p-5">
                    <p className="text-xs font-semibold text-[#64646A]">
                      Waiting to Get Paid
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#2563EB]">
                      {formatMoney(moneyWaitingCents)}
                    </p>
                  </div>
                  <div className="card-soft bg-white p-5">
                    <p className="text-xs font-semibold text-[#64646A]">
                      Late Invoices
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#EF4444]">
                      {formatMoney(lateAmountCents)}
                    </p>
                  </div>
                  <div className="card-soft bg-white p-5">
                    <p className="text-xs font-semibold text-[#64646A]">
                      Paid This Month
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#10B981]">
                      {formatMoney(earnedThisMonthCents)}
                    </p>
                  </div>
                </div>

                {/* Invoice Cards */}
                <div className="space-y-3">
                  {filteredInvoices.map((inv) => {
                    const dueDiff = daysBetweenUtc(inv.dueAt, anchorIso);
                    const statusBadge: Record<
                      InvoiceStatus,
                      { label: string; cls: string }
                    > = {
                      DRAFT: {
                        label: "Draft",
                        cls: "bg-slate-100 text-slate-700",
                      },
                      SENT: {
                        label: "Sent",
                        cls: "bg-[#EFF6FF] text-[#2563EB]",
                      },
                      LATE: {
                        label: "Late",
                        cls: "bg-[#FEE2E2] text-[#B91C1C]",
                      },
                      PAID: {
                        label: "Paid",
                        cls: "bg-[#D1FAE5] text-[#047857]",
                      },
                    };
                    return (
                      <div
                        key={inv.id}
                        className="card-soft flex flex-col justify-between gap-4 bg-white p-5 lg:flex-row lg:items-center"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-lg bg-[#FAF9F6] px-2.5 py-0.5 font-mono text-xs font-bold text-[#111111]">
                              {inv.invoiceNumber}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge[inv.status].cls}`}
                            >
                              {statusBadge[inv.status].label}
                            </span>
                            {inv.status === "LATE" && dueDiff !== null ? (
                              <span className="font-mono text-[11px] font-semibold uppercase text-[#EF4444]">
                                {Math.abs(dueDiff)} DAYS LATE
                              </span>
                            ) : inv.status === "SENT" && dueDiff !== null ? (
                              <span className="font-mono text-[11px] uppercase text-[#2563EB]">
                                DUE IN {Math.max(0, dueDiff)}D
                              </span>
                            ) : inv.status === "PAID" ? (
                              <span className="font-mono text-[11px] uppercase text-[#047857]">
                                0% CUT DIRECT PAYOUT
                              </span>
                            ) : (
                              <span className="font-mono text-[11px] uppercase text-[#64646A]">
                                READY TO SEND
                              </span>
                            )}
                          </div>
                          <p className="text-base font-bold text-[#111111]">
                            {inv.brandName} — {inv.dealTitle}
                          </p>
                          <p className="text-xs text-[#64646A]">
                            To {inv.contactEmail} • Due{" "}
                            {formatShortDate(inv.dueAt)}
                            {inv.reminderCount > 0
                              ? ` • ${inv.reminderCount} ${inv.reminderCount === 1 ? "reminder" : "reminders"} sent`
                              : ""}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="mr-2 font-mono text-xl font-bold tabular-nums text-[#111111]">
                            {formatMoney(inv.amountCents, inv.currency)}
                          </span>

                          {inv.status !== "PAID" ? (
                            <button
                              type="button"
                              onClick={() => handleToggleAutoRemind(inv)}
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                                inv.autoChaseEnabled
                                  ? "border-[#2563EB]/30 bg-[#EFF6FF] text-[#2563EB]"
                                  : "border-slate-200 bg-white text-[#64646A]"
                              }`}
                            >
                              <BellRing className="h-3.5 w-3.5" />
                              <span>
                                Auto-Remind:{" "}
                                {inv.autoChaseEnabled ? "On" : "Off"}
                              </span>
                            </button>
                          ) : null}

                          {inv.status === "DRAFT" ? (
                            <button
                              type="button"
                              onClick={() => handleSendDraftInvoice(inv)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span>Send Invoice</span>
                            </button>
                          ) : null}

                          {inv.status === "SENT" || inv.status === "LATE" ? (
                            <button
                              type="button"
                              onClick={() => handleSendReminder(inv)}
                              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#111111] hover:bg-slate-50"
                            >
                              Send Reminder
                            </button>
                          ) : null}

                          {inv.status !== "PAID" ? (
                            <button
                              type="button"
                              onClick={() => handleMarkInvoicePaid(inv)}
                              className="rounded-xl bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#059669]"
                            >
                              Mark as Paid
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* TAB 5: AD RIGHTS */}
            {activeTab === "ad-rights" ? (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-[-0.03em]">
                    When Brands Must Stop Running Your Ad
                  </h1>
                  <p className="mt-1 text-sm text-[#64646A]">
                    Keep track of paid-ad cutoffs, spot risky forever clauses,
                    and pitch paid extensions with 1 click.
                  </p>
                </div>

                <div className="space-y-4">
                  {adRightsDeals.map((deal) => {
                    const daysLeft = daysBetweenUtc(
                      deal.adRightsExpiryDate,
                      anchorIso
                    );
                    const meta = AD_RIGHTS_META[deal.adRightsType];
                    const expiryLabel =
                      deal.adRightsType === "FOREVER"
                        ? "forever rights"
                        : daysLeft !== null
                          ? `ends in ${daysLeft} days (${formatShortDate(deal.adRightsExpiryDate)})`
                          : "timed license";
                    const pitchEmail = buildAdRightsRenewalPitch(
                      deal.brandName,
                      deal.title,
                      expiryLabel
                    );
                    const isCopied = copiedPitchDealId === deal.id;

                    return (
                      <div
                        key={deal.id}
                        className="card-soft bg-white p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold uppercase text-[#64646A]">
                                {deal.brandName}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.pillClass}`}
                              >
                                {meta.label}
                              </span>
                              {deal.adRightsType === "PAID_ADS" &&
                              daysLeft !== null ? (
                                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#B45309]">
                                  ENDS IN {daysLeft} DAYS
                                </span>
                              ) : null}
                              {deal.adRightsType === "FOREVER" ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#B91C1C]">
                                  <FileWarning className="h-3 w-3" />
                                  FOREVER RISK
                                </span>
                              ) : null}
                            </div>

                            <h3 className="text-lg font-bold text-[#111111]">
                              {deal.title}
                            </h3>

                            {deal.exclusivityNotes ? (
                              <p className="text-xs text-[#64646A]">
                                Exclusivity: {deal.exclusivityNotes}
                              </p>
                            ) : null}
                          </div>

                          <div className="text-right">
                            <p className="font-mono text-lg font-bold tabular-nums">
                              {formatMoney(deal.amountCents, deal.currency)}
                            </p>
                            <button
                              type="button"
                              onClick={() => openDealDrawer(deal)}
                              className="mt-1 text-xs font-semibold text-[#2563EB] hover:underline"
                            >
                              Open deal →
                            </button>
                          </div>
                        </div>

                        {deal.adRightsType === "PAID_ADS" ? (
                          <div className="mt-4 rounded-2xl bg-[#FAF9F6] p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <p className="text-xs font-semibold text-[#111111]">
                                Ready-to-send 90-day renewal pitch email
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(pitchEmail, () => {
                                    setCopiedPitchDealId(deal.id);
                                    showToast(
                                      `Copied ${deal.brandName} ad-rights renewal pitch.`
                                    );
                                  })
                                }
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                                    <span>Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    <span>Copy Extension Pitch Email</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-[#64646A]">
                              {pitchEmail}
                            </pre>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* TAB 6: LIVE MEDIA KIT */}
            {activeTab === "media-kit" ? (
              <div className="space-y-5">
                <div className="card-soft flex flex-wrap items-center justify-between gap-4 bg-white p-5">
                  <div>
                    <h1 className="text-xl font-extrabold tracking-[-0.03em]">
                      Your Live Media Kit
                    </h1>
                    <p className="mt-0.5 text-xs text-[#64646A]">
                      Switch between Studio Light and Editorial Dark to preview
                      Maya&apos;s live page. Try clicking &ldquo;Work With
                      Me&rdquo; too!
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleMediaKitThemeChange("STUDIO_LIGHT")}
                      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        workspace.mediaKit.theme === "STUDIO_LIGHT"
                          ? "bg-[#111111] text-white"
                          : "border border-slate-200 bg-white text-[#64646A] hover:text-[#111111]"
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" />
                      <span>Studio Light</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleMediaKitThemeChange("EDITORIAL_DARK")
                      }
                      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        workspace.mediaKit.theme === "EDITORIAL_DARK"
                          ? "bg-[#111111] text-white"
                          : "border border-slate-200 bg-white text-[#64646A] hover:text-[#111111]"
                      }`}
                    >
                      <Moon className="h-3.5 w-3.5" />
                      <span>Editorial Dark</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-[22px] border border-slate-200 shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-[#FAF9F6] px-4 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <span className="max-w-[190px] truncate rounded-full bg-white px-3 py-0.5 font-mono text-[11px] text-[#64646A] sm:max-w-none">
                      fullcut.app/kit/{workspace.creator.handle}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[#64646A]">
                      LIVE PREVIEW
                    </span>
                  </div>
                  <PublicMediaKit
                    creator={{
                      name: workspace.creator.name,
                      handle: workspace.creator.handle,
                      avatarUrl: workspace.creator.avatarUrl,
                      planTier: workspace.creator.planTier,
                    }}
                    mediaKit={workspace.mediaKit}
                    demoMode
                  />
                </div>
              </div>
            ) : null}

            {/* TAB 7: BRAND APPROVAL LINK */}
            {activeTab === "brand-link" ? (
              <div className="space-y-5">
                <div className="card-soft flex flex-wrap items-center justify-between gap-4 bg-white p-5">
                  <div>
                    <h1 className="text-xl font-extrabold tracking-[-0.03em]">
                      Zero-Login Brand Approval Link
                    </h1>
                    <p className="mt-0.5 text-xs text-[#64646A]">
                      This is what DeskCraft sees when Maya shares her private
                      portal link. Try clicking Approve Draft or Ask for
                      Changes!
                    </p>
                  </div>
                  <span className="max-w-full truncate rounded-full bg-[#FAF9F6] px-3 py-1 font-mono text-[11px] text-[#64646A]">
                    /portal/{deskCraftDeal.portalToken}
                  </span>
                </div>

                <div className="rounded-[24px] border border-slate-200 bg-[#FAF9F6] p-4 sm:p-8">
                  <div className="mx-auto max-w-3xl space-y-6">
                    {/* Portal Header Card */}
                    <div className="rounded-[24px] border border-[#111111]/10 bg-white p-6 shadow-xs">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#64646A]">
                            BRAND APPROVAL LINK • PREPARED BY{" "}
                            {workspace.creator.name.toUpperCase()} FOR{" "}
                            {deskCraftDeal.brandName.toUpperCase()}
                          </p>
                          <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em]">
                            {deskCraftDeal.title}
                          </h2>
                          <p className="mt-2 text-sm text-[#64646A]">
                            {deskCraftDeal.agreedSummary}
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="font-mono text-xl font-bold tabular-nums">
                            {formatMoney(
                              deskCraftDeal.amountCents,
                              deskCraftDeal.currency
                            )}
                          </span>
                          <p className="mt-1 font-mono text-[11px] uppercase text-[#64646A]">
                            NET-{deskCraftDeal.paymentTermsDays}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Deliverables List */}
                    <div className="space-y-4">
                      {deskCraftDeal.deliverables.map((item) => {
                        const isApproved = item.status === "APPROVED";
                        const isChangesAsked = item.status === "CHANGES_ASKED";
                        const isReviewingThis =
                          reviewingDeliverableId === item.id;
                        const statusPill = isApproved
                          ? "bg-[#D1FAE5] text-[#047857]"
                          : isChangesAsked
                            ? "bg-[#FEE2E2] text-[#B91C1C]"
                            : "bg-[#FEF3C7] text-[#B45309]";
                        const statusLabel = isApproved
                          ? "Approved"
                          : isChangesAsked
                            ? "Changes Requested"
                            : "Waiting for Review";

                        return (
                          <div
                            key={item.id}
                            className="rounded-[22px] border border-[#111111]/10 bg-white p-6 shadow-xs"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded-full border border-[#111111]/15 px-2.5 py-0.5 font-mono text-[10px] uppercase">
                                    {item.platform}
                                  </span>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusPill}`}
                                  >
                                    {statusLabel}
                                  </span>
                                </div>
                                <h3 className="mt-2 text-lg font-bold">
                                  {item.title}
                                </h3>
                                {item.draftUrl ? (
                                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    {item.draftUrl}
                                  </span>
                                ) : null}
                              </div>

                              {item.approvedAt ? (
                                <div className="rounded-xl bg-[#D1FAE5]/60 px-3 py-2 text-right">
                                  <p className="font-mono text-[10px] font-semibold uppercase text-[#047857]">
                                    TIMESTAMPED SIGN-OFF
                                  </p>
                                  <p className="font-mono text-xs text-[#065F46]">
                                    {formatShortDate(item.approvedAt)}
                                  </p>
                                </div>
                              ) : null}
                            </div>

                            {item.brandFeedback ? (
                              <div className="mt-3 rounded-xl bg-[#FAF9F6] p-3 text-xs text-[#64646A]">
                                <span className="font-semibold text-[#111111]">
                                  Brand note:{" "}
                                </span>
                                {item.brandFeedback}
                              </div>
                            ) : null}

                            {!isApproved ? (
                              <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                                <input
                                  type="text"
                                  value={brandNoteDraft}
                                  onChange={(event) =>
                                    setBrandNoteDraft(event.target.value)
                                  }
                                  placeholder="Optional approval note (e.g., Looks crisp!)"
                                  className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3.5 py-2 text-xs focus:border-[#111111] focus:outline-none"
                                />
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleBrandPortalApprove(item.id)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-xs font-semibold text-white hover:bg-[#059669]"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>Approve Draft</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewingDeliverableId(
                                        isReviewingThis ? null : item.id
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#111111] hover:bg-slate-50"
                                  >
                                    <MessageSquareWarning className="h-3.5 w-3.5 text-[#EF4444]" />
                                    <span>Ask for Changes</span>
                                  </button>
                                </div>

                                {isReviewingThis ? (
                                  <div className="space-y-2 rounded-2xl bg-[#FAF9F6] p-4">
                                    <textarea
                                      rows={2}
                                      value={changeRequestNote}
                                      onChange={(event) =>
                                        setChangeRequestNote(event.target.value)
                                      }
                                      placeholder="E.g. Could we tighten the opening 2 seconds so the desk top appears sooner?"
                                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs focus:border-[#111111] focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleBrandPortalRequestChanges(item.id)
                                      }
                                      className="rounded-full bg-[#111111] px-4 py-1.5 text-xs font-semibold text-white"
                                    >
                                      Send revision note
                                    </button>
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>

                    {/* Recent Activity Stamp */}
                    <div className="rounded-[20px] border border-[#111111]/10 bg-white p-5">
                      <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                        Approval Trail
                      </p>
                      <div className="space-y-2">
                        {deskCraftDeal.activityLogs.slice(0, 4).map((log) => (
                          <div
                            key={log.id}
                            className="flex items-start justify-between gap-3 text-xs"
                          >
                            <span className="text-[#111111]">
                              {log.message}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] text-[#64646A]">
                              {formatShortDate(log.createdAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </main>
        </div>
      </div>

      {/* Interactive Slide-Over Deal Drawer */}
      {selectedDeal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Deal details for ${selectedDeal.title}`}
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedDealId(null);
            }
          }}
        >
          <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#64646A]">
                  {selectedDeal.brandName} • {selectedDeal.contactName}
                </span>
                <h2 className="mt-1 text-xl font-extrabold tracking-[-0.02em]">
                  {selectedDeal.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDealId(null)}
                aria-label="Close deal drawer"
                className="rounded-xl p-2 text-[#64646A] hover:bg-slate-100 hover:text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* Big Pill Turn Switcher */}
              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                  Whose Turn Is It?
                </p>
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F4F6FA] p-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleDealTurnToggle(selectedDeal, "CREATOR")
                    }
                    className={`rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                      selectedDeal.turnOwner === "CREATOR"
                        ? "bg-[#2563EB] text-white shadow-xs"
                        : "text-[#64646A] hover:text-[#111111]"
                    }`}
                  >
                    Your Turn
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDealTurnToggle(selectedDeal, "BRAND")}
                    className={`rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                      selectedDeal.turnOwner === "BRAND"
                        ? "bg-[#F59E0B] text-white shadow-xs"
                        : "text-[#64646A] hover:text-[#111111]"
                    }`}
                  >
                    Waiting on Brand
                  </button>
                </div>
              </div>

              {/* Fee & Stage */}
              <div className="grid grid-cols-2 gap-4 rounded-2xl bg-[#FAF9F6] p-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                    Deal Value
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                    {formatMoney(
                      selectedDeal.amountCents,
                      selectedDeal.currency
                    )}
                  </p>
                  <p className="font-mono text-[11px] text-[#64646A]">
                    NET-{selectedDeal.paymentTermsDays}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                    Current Stage
                  </p>
                  <select
                    aria-label="Deal Stage"
                    value={selectedDeal.stage}
                    onChange={(event) =>
                      handleDealStageChange(
                        selectedDeal,
                        event.target.value as DealStage
                      )
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-[#2563EB] focus:outline-none"
                  >
                    {BOARD_DEAL_STAGES.map((stageOption) => (
                      <option key={stageOption} value={stageOption}>
                        {DEAL_STAGE_META[stageOption].label}
                      </option>
                    ))}
                    <option value="LOST">Passed / Lost</option>
                  </select>
                </div>
              </div>

              {/* What We Agreed */}
              <div className="rounded-2xl bg-[#FAF9F6] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                    What We Agreed
                  </p>
                  {editingDealSummaryId !== selectedDeal.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSummaryDraft(selectedDeal.agreedSummary);
                        setEditingDealSummaryId(selectedDeal.id);
                      }}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      Edit
                    </button>
                  ) : null}
                </div>

                {editingDealSummaryId === selectedDeal.id ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={summaryDraft}
                      onChange={(event) => setSummaryDraft(event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs leading-relaxed focus:border-[#2563EB] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingDealSummaryId(null)}
                        className="rounded-lg px-3 py-1 text-xs font-semibold text-[#64646A]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateDeal(
                            selectedDeal.id,
                            (curr) => ({
                              ...curr,
                              agreedSummary: summaryDraft.trim(),
                            }),
                            "Updated 'What We Agreed' summary"
                          );
                          setEditingDealSummaryId(null);
                          showToast("Saved What We Agreed note.");
                        }}
                        className="rounded-lg bg-[#111111] px-3 py-1 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-[#111111]">
                    {selectedDeal.agreedSummary}
                  </p>
                )}
              </div>

              {/* What You Promised to Post */}
              <div className="space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                  What You Promised to Post
                </p>
                <div className="space-y-2.5">
                  {selectedDeal.deliverables.map((deliverable) => (
                    <div
                      key={deliverable.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 p-3.5"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] uppercase text-[#64646A]">
                          {deliverable.platform}
                        </span>
                        <p className="text-sm font-semibold text-[#111111]">
                          {deliverable.title}
                        </p>
                      </div>

                      <select
                        aria-label={`Status for ${deliverable.title}`}
                        value={deliverable.status}
                        onChange={(event) =>
                          handleDeliverableStatusChange(
                            selectedDeal,
                            deliverable.id,
                            event.target.value as DeliverableStatus
                          )
                        }
                        className={`rounded-full px-3 py-1 text-xs font-semibold focus:outline-none ${DELIVERABLE_STATUS_META[deliverable.status].pillClass}`}
                      >
                        {(
                          Object.keys(
                            DELIVERABLE_STATUS_META
                          ) as DeliverableStatus[]
                        ).map((st) => (
                          <option key={st} value={st}>
                            {DELIVERABLE_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Activity Timeline */}
              <div className="space-y-2.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                  Recent Updates
                </p>
                <div className="space-y-2 rounded-2xl bg-[#F4F6FA] p-4">
                  {selectedDeal.activityLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start justify-between gap-3 text-xs"
                    >
                      <span className="text-[#111111]">{log.message}</span>
                      <span className="shrink-0 font-mono text-[10px] text-[#64646A]">
                        {formatShortDate(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
