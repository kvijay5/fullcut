"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { DealStage, TurnOwner } from "@/generated/prisma/client";
import { AiDmModal } from "@/components/deals/ai-dm-modal";
import { DealDrawer } from "@/components/deals/deal-drawer";
import { NewDealModal } from "@/components/deals/new-deal-modal";
import type { DealListItem, DealsListResponse } from "@/components/deals/types";
import type { ParsedDmDeal } from "@/lib/validators/ai";
import {
  AD_RIGHTS_META,
  BOARD_DEAL_STAGES,
  DEAL_STAGE_META,
  DEAL_STAGES,
  FREE_ACTIVE_DEAL_LIMIT,
  TURN_OWNER_META,
  formatMoney,
  formatShortDate,
} from "@/lib/format";

async function fetchDeals(params: {
  q: string;
  turnOwner: string;
}): Promise<DealsListResponse> {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.turnOwner && params.turnOwner !== "ALL") {
    search.set("turnOwner", params.turnOwner);
  }
  const qs = search.toString();
  const response = await fetch(`/api/deals${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Could not load Your Brand Deals.");
  }
  return (await response.json()) as DealsListResponse;
}

function DealBoardCardBody({
  deal,
  onStageSelect,
}: {
  deal: DealListItem;
  onStageSelect?: (dealId: string, nextStage: DealStage) => void;
}) {
  const turnMeta = TURN_OWNER_META[deal.turnOwner];
  const postedCount = deal.deliverables.filter(
    (item) => item.status === "POSTED" || item.status === "APPROVED"
  ).length;

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[#64646A]">
          {deal.brand.name}
        </span>
        <span className="font-mono text-sm font-bold tabular-nums text-[#111111]">
          {formatMoney(deal.amountCents, deal.currency)}
        </span>
      </div>

      <p className="line-clamp-2 text-sm font-bold leading-snug text-[#111111]">
        {deal.title}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${turnMeta.pillClass}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${turnMeta.dotClass}`} />
          <span>{turnMeta.label}</span>
        </span>

        {deal.deliverables.length > 0 ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.04em] text-[#64646A] tabular-nums">
            {postedCount}/{deal.deliverables.length} posted
          </span>
        ) : null}
      </div>

      {onStageSelect ? (
        <div
          className="pt-1 lg:hidden"
          onClick={(event) => event.stopPropagation()}
        >
          <select
            aria-label={`Move ${deal.title} stage`}
            value={deal.stage}
            onChange={(event) =>
              onStageSelect(deal.id, event.target.value as DealStage)
            }
            className="w-full rounded-lg border border-slate-200 bg-[#F4F6FA] px-2.5 py-1 text-xs font-medium text-[#111111]"
          >
            {DEAL_STAGES.map((stageKey) => (
              <option key={stageKey} value={stageKey}>
                Move to: {DEAL_STAGE_META[stageKey].label}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  );
}

function DraggableDealCard({
  deal,
  onSelect,
  onStageSelect,
}: {
  deal: DealListItem;
  onSelect: (id: string) => void;
  onStageSelect: (dealId: string, nextStage: DealStage) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: deal.id,
      data: { stage: deal.stage },
    });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onSelect(deal.id)}
      className={`cursor-pointer rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)] ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <DealBoardCardBody deal={deal} onStageSelect={onStageSelect} />
    </div>
  );
}

function DroppableStageColumn({
  stage,
  deals,
  onSelectDeal,
  onStageSelect,
}: {
  stage: DealStage;
  deals: DealListItem[];
  onSelectDeal: (id: string) => void;
  onStageSelect: (dealId: string, nextStage: DealStage) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: stage,
  });

  const stageMeta = DEAL_STAGE_META[stage];

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[380px] w-[272px] shrink-0 flex-col rounded-[20px] p-3.5 transition-colors ${
        isOver ? "bg-[#EFF6FF] ring-2 ring-[#3B82F6]/35" : "bg-white/65"
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${stageMeta.dotClass}`} />
          <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#111111]">
            {stageMeta.label}
          </h3>
        </div>
        <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#64646A]">
          {deals.length}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {deals.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-slate-200/80 p-4 text-center text-xs text-[#64646A]/75">
            Drop deal here
          </div>
        ) : (
          deals.map((deal) => (
            <DraggableDealCard
              key={deal.id}
              deal={deal}
              onSelect={onSelectDeal}
              onStageSelect={onStageSelect}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function DealsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const turnOwnerParam = searchParams.get("turnOwner");
  const turnFilter =
    turnOwnerParam === "CREATOR" || turnOwnerParam === "BRAND"
      ? turnOwnerParam
      : "ALL";
  const qParam = searchParams.get("q") || "";
  const newParam = searchParams.get("new") === "1";
  const pasteDmParam = searchParams.get("pasteDm") === "1";
  const dealIdParam = searchParams.get("dealId");

  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const [localNewModalOpen, setLocalNewModalOpen] = useState(false);
  const [localAiDmOpen, setLocalAiDmOpen] = useState(false);
  const [prefilledDeal, setPrefilledDeal] = useState<ParsedDmDeal | null>(null);
  const [localSelectedDealId, setLocalSelectedDealId] = useState<string | null>(
    null
  );
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [boardError, setBoardError] = useState<string | null>(null);

  const newModalOpen = localNewModalOpen || newParam;
  const aiDmOpen = !newModalOpen && (localAiDmOpen || pasteDmParam);
  const selectedDealId = localSelectedDealId ?? dealIdParam;

  function setTurnFilter(nextTurn: "ALL" | "CREATOR" | "BRAND") {
    const next = new URLSearchParams(searchParams.toString());
    if (nextTurn === "ALL") {
      next.delete("turnOwner");
    } else {
      next.set("turnOwner", nextTurn);
    }
    const qs = next.toString();
    router.replace(`/deals${qs ? `?${qs}` : ""}`);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor)
  );

  const queryKey = ["deals", qParam, turnFilter] as const;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => fetchDeals({ q: qParam, turnOwner: turnFilter }),
  });

  function openNewModal() {
    setPrefilledDeal(null);
    setLocalNewModalOpen(true);
  }

  function closeNewModal() {
    setLocalNewModalOpen(false);
    setPrefilledDeal(null);
    if (searchParams.get("new") === "1") {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("new");
      const qs = next.toString();
      router.replace(`/deals${qs ? `?${qs}` : ""}`);
    }
  }

  function closeAiDmModal() {
    setLocalAiDmOpen(false);
    if (searchParams.get("pasteDm") === "1") {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("pasteDm");
      const qs = next.toString();
      router.replace(`/deals${qs ? `?${qs}` : ""}`);
    }
  }

  function handleParsedDm(parsed: ParsedDmDeal) {
    closeAiDmModal();
    setPrefilledDeal(parsed);
    setLocalNewModalOpen(true);
  }

  function openDealDrawer(id: string) {
    setLocalSelectedDealId(id);
  }

  function closeDrawer() {
    setLocalSelectedDealId(null);
    if (searchParams.get("dealId")) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("dealId");
      const qs = next.toString();
      router.replace(`/deals${qs ? `?${qs}` : ""}`);
    }
  }

  function clearSearch() {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("q");
    const qs = next.toString();
    router.replace(`/deals${qs ? `?${qs}` : ""}`);
  }

  async function moveDealStage(dealId: string, nextStage: DealStage) {
    setBoardError(null);
    const previous = queryClient.getQueryData<DealsListResponse>(queryKey);
    const currentDeal = previous?.deals.find((item) => item.id === dealId);
    if (!currentDeal || currentDeal.stage === nextStage) return;

    queryClient.setQueryData<DealsListResponse>(queryKey, (old) => {
      if (!old) return old;
      return {
        ...old,
        deals: old.deals.map((item) =>
          item.id === dealId ? { ...item, stage: nextStage } : item
        ),
      };
    });

    try {
      const response = await fetch(`/api/deals/${dealId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: nextStage }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        if (previous) {
          queryClient.setQueryData(queryKey, previous);
        }
        setBoardError(payload.error ?? "Could not move deal to that column.");
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["deal", dealId] }),
      ]);
    } catch {
      if (previous) {
        queryClient.setQueryData(queryKey, previous);
      }
      setBoardError("Network error while moving deal. Please try again.");
    }
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveDragId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over) return;

    const dealId = String(active.id);
    const targetStage = String(over.id) as DealStage;
    if (!(BOARD_DEAL_STAGES as readonly string[]).includes(targetStage)) {
      return;
    }

    void moveDealStage(dealId, targetStage);
  }

  const deals = data?.deals ?? [];
  const activeDraggedDeal = activeDragId
    ? deals.find((item) => item.id === activeDragId) ?? null
    : null;

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
            Your Brand Deals
          </h1>
          {data?.planTier === "FREE" ? (
            <span className="rounded-full bg-white px-3 py-1 font-mono text-xs font-medium tabular-nums text-[#64646A] shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
              {data.activeDealsCount} / {FREE_ACTIVE_DEAL_LIMIT} active deals used on Free
            </span>
          ) : data ? (
            <span className="rounded-full bg-[#D1FAE5] px-3 py-1 font-mono text-xs font-medium text-[#047857]">
              {data.activeDealsCount} active deals · Unlimited
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Turn filters */}
          <div className="inline-flex rounded-xl bg-white p-1 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
            {(
              [
                { value: "ALL", label: "All" },
                { value: "CREATOR", label: "Your Turn" },
                { value: "BRAND", label: "Waiting on Brand" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.value}
                type="button"
                onClick={() => setTurnFilter(pill.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  turnFilter === pill.value
                    ? "bg-[#111111] text-white"
                    : "text-[#64646A] hover:text-[#111111]"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Board / List toggle */}
          <div className="inline-flex rounded-xl bg-white p-1 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "board"
                  ? "bg-[#EFF6FF] text-[#2563EB]"
                  : "text-[#64646A] hover:text-[#111111]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "list"
                  ? "bg-[#EFF6FF] text-[#2563EB]"
                  : "text-[#64646A] hover:text-[#111111]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLocalAiDmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#111111] shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition-colors hover:bg-[#F4F6FA]"
          >
            <Sparkles className="h-4 w-4 text-[#2563EB]" />
            <span>Paste a DM</span>
          </button>

          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.18)] hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            <span>New Deal</span>
          </button>
        </div>
      </div>

      {/* Active search chip */}
      {qParam ? (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111111] shadow-xs">
            <Search className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>Showing deals matching &ldquo;{qParam}&rdquo;</span>
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="rounded-full p-0.5 text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>
      ) : null}

      {boardError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
        >
          <span>{boardError}</span>
          <Link
            href="/settings?tab=billing"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FDE047]" />
            <span>Upgrade</span>
          </Link>
        </div>
      ) : null}

      {/* Content */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="card-soft h-64 animate-pulse bg-white/80"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="card-soft p-8 text-center">
          <p className="text-sm font-bold text-[#111111]">
            Couldn&apos;t load Your Brand Deals right now.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
          >
            Try again
          </button>
        </div>
      ) : deals.length === 0 ? (
        <div className="card-soft flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
            <Briefcase className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#111111]">
            {qParam || turnFilter !== "ALL"
              ? "No matching brand deals found"
              : "Add your first brand deal"}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64646A]">
            {qParam || turnFilter !== "ALL"
              ? "Try clearing your search or switching back to All deals."
              : "Track whose turn it is, keep DM promises in What We Agreed, and follow every deliverable to payout."}
          </p>
          <button
            type="button"
            onClick={openNewModal}
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            <span>Add your first deal</span>
          </button>
        </div>
      ) : viewMode === "board" ? (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4">
            {BOARD_DEAL_STAGES.map((stage) => (
              <DroppableStageColumn
                key={stage}
                stage={stage}
                deals={deals.filter((deal) => deal.stage === stage)}
                onSelectDeal={openDealDrawer}
                onStageSelect={(id, nextStage) =>
                  void moveDealStage(id, nextStage)
                }
              />
            ))}
          </div>

          {deals.some((deal) => deal.stage === "LOST") ? (
            <p className="text-xs text-[#64646A]">
              {deals.filter((deal) => deal.stage === "LOST").length} Passed /
              Lost deal(s) hidden on Board view—switch to{" "}
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="font-semibold text-[#2563EB] hover:underline"
              >
                List view
              </button>{" "}
              to inspect them.
            </p>
          ) : null}

          <DragOverlay>
            {activeDraggedDeal ? (
              <div className="w-[260px] rotate-1 rounded-2xl bg-white p-4 shadow-2xl ring-2 ring-[#2563EB]/30">
                <DealBoardCardBody deal={activeDraggedDeal} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                  <th className="px-5 py-3.5 font-medium">Brand &amp; Deal</th>
                  <th className="px-4 py-3.5 font-medium">Stage</th>
                  <th className="px-4 py-3.5 font-medium">Whose Turn</th>
                  <th className="px-4 py-3.5 font-medium">Money</th>
                  <th className="px-4 py-3.5 font-medium">Ad Rights</th>
                  <th className="px-5 py-3.5 font-medium">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deals.map((deal) => {
                  const stageMeta = DEAL_STAGE_META[deal.stage];
                  const turnMeta = TURN_OWNER_META[deal.turnOwner as TurnOwner];
                  const rightsMeta = AD_RIGHTS_META[deal.adRightsType];
                  return (
                    <tr
                      key={deal.id}
                      onClick={() => openDealDrawer(deal.id)}
                      className="cursor-pointer transition-colors hover:bg-[#F4F6FA]/60"
                    >
                      <td className="px-5 py-4">
                        <p className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#64646A]">
                          {deal.brand.name}
                        </p>
                        <p className="mt-0.5 font-semibold text-[#111111]">
                          {deal.title}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${stageMeta.pillClass}`}
                        >
                          {stageMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${turnMeta.pillClass}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${turnMeta.dotClass}`}
                          />
                          <span>{turnMeta.label}</span>
                        </span>
                      </td>
                      <td className="px-4 py-4 font-mono font-semibold tabular-nums text-[#111111]">
                        {formatMoney(deal.amountCents, deal.currency)}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${rightsMeta.pillClass}`}
                        >
                          {rightsMeta.shortLabel}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-[#64646A]">
                        {formatShortDate(deal.stageDueDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AiDmModal
        open={aiDmOpen}
        onClose={closeAiDmModal}
        onParsed={handleParsedDm}
      />

      <NewDealModal
        open={newModalOpen}
        onClose={closeNewModal}
        onCreated={openDealDrawer}
        initialValues={prefilledDeal}
      />

      <DealDrawer dealId={selectedDealId} onClose={closeDrawer} />
    </div>
  );
}
