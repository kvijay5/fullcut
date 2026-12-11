"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  FileSearch,
  FileText,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { RiskReportView } from "@/components/contracts/risk-report-view";
import type {
  ContractScanItem,
  ContractsResponse,
} from "@/components/contracts/types";
import { formatShortDate } from "@/lib/format";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

type UploadStage = "idle" | "uploading" | "analyzing";

async function fetchContracts(): Promise<ContractsResponse> {
  const response = await fetch("/api/contracts", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not load Check My Contract.");
  }
  return (await response.json()) as ContractsResponse;
}

function getVerdictDot(risk: ContractScanItem["overallRisk"]) {
  if (risk === "SAFE") {
    return { dot: "bg-[#10B981]", label: "Looks Fair" };
  }
  if (risk === "WATCH_OUT") {
    return { dot: "bg-[#F59E0B]", label: "Watch Out" };
  }
  return { dot: "bg-[#EF4444]", label: "Risky" };
}

export function ContractsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const scanIdParam = searchParams.get("scanId");
  const dealIdParam = searchParams.get("dealId");

  const [localSelectedScanId, setLocalSelectedScanId] = useState<string | null>(
    null
  );
  const [localAttachDealId, setLocalAttachDealId] = useState<string | null>(
    null
  );
  const [draggingOver, setDraggingOver] = useState(false);
  const [uploadStage, setUploadStage] = useState<UploadStage>("idle");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["contracts"],
    queryFn: fetchContracts,
  });

  const scans = data?.scans ?? [];
  const deals = data?.deals ?? [];
  const quota = data?.quota;

  const selectedDealForUpload = localAttachDealId ?? dealIdParam ?? "";
  const activeScanId = localSelectedScanId ?? scanIdParam ?? scans[0]?.id ?? null;
  const activeScan = scans.find((item) => item.id === activeScanId) ?? scans[0] ?? null;

  async function processPdfFile(file: File) {
    setUploadError(null);
    setLimitReached(false);

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setUploadError("Please select a PDF file (.pdf).");
      return;
    }

    if (file.size <= 0) {
      setUploadError("That PDF file looks empty.");
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setUploadError("PDF must be 10 MB or smaller.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setUploadError(
        "Supabase Storage isn't configured yet. Add your Supabase env keys to upload contract PDFs."
      );
      return;
    }

    setUploadStage("uploading");

    try {
      const uploadUrlRes = await fetch("/api/contracts/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size,
          mimeType: "application/pdf",
        }),
      });

      const uploadUrlData = (await uploadUrlRes.json()) as {
        fileKey?: string;
        token?: string;
        code?: string;
        error?: string;
      };

      if (!uploadUrlRes.ok || !uploadUrlData.fileKey || !uploadUrlData.token) {
        if (
          uploadUrlRes.status === 403 &&
          uploadUrlData.code === "AI_LIMIT_REACHED"
        ) {
          setLimitReached(true);
        }
        setUploadError(
          uploadUrlData.error ?? "Could not start your private PDF upload."
        );
        return;
      }

      const supabase = createClient();
      const { error: storageError } = await supabase.storage
        .from("contracts-private")
        .uploadToSignedUrl(uploadUrlData.fileKey, uploadUrlData.token, file);

      if (storageError) {
        setUploadError(
          storageError.message || "Could not upload the PDF to private storage."
        );
        return;
      }

      setUploadStage("analyzing");

      const analyzeRes = await fetch("/api/contracts/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileKey: uploadUrlData.fileKey,
          fileName: file.name,
          dealId: selectedDealForUpload || null,
        }),
      });

      const analyzeData = (await analyzeRes.json()) as {
        scan?: ContractScanItem;
        code?: string;
        error?: string;
      };

      if (!analyzeRes.ok || !analyzeData.scan) {
        if (
          analyzeRes.status === 403 &&
          analyzeData.code === "AI_LIMIT_REACHED"
        ) {
          setLimitReached(true);
        }
        setUploadError(
          analyzeData.error ?? "Could not finish checking that contract PDF."
        );
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["contracts"] }),
        queryClient.invalidateQueries({ queryKey: ["deals"] }),
        ...(selectedDealForUpload
          ? [
              queryClient.invalidateQueries({
                queryKey: ["deal", selectedDealForUpload],
              }),
            ]
          : []),
      ]);

      setLocalSelectedScanId(analyzeData.scan.id);
    } catch {
      setUploadError(
        "Something went wrong while checking that contract. Please try again."
      );
    } finally {
      setUploadStage("idle");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void processPdfFile(file);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDraggingOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processPdfFile(file);
    }
  }

  function handleSelectScan(id: string) {
    setLocalSelectedScanId(id);
    if (scanIdParam) {
      const next = new URLSearchParams(searchParams.toString());
      next.set("scanId", id);
      router.replace(`/contracts?${next.toString()}`);
    }
  }

  function handleDeletedScan(deletedId: string) {
    if (localSelectedScanId === deletedId) {
      setLocalSelectedScanId(null);
    }
    if (scanIdParam === deletedId) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("scanId");
      const qs = next.toString();
      router.replace(`/contracts${qs ? `?${qs}` : ""}`);
    }
  }

  const quotaPillText = quota
    ? quota.limit <= 2
      ? `${quota.used} / ${quota.limit} CHECKS USED THIS MONTH`
      : `PRO • ${quota.used} / ${quota.limit} THIS MONTH`
    : "CONTRACT GUARD";

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
            Check My Contract
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#64646A]">
            Drop any brand contract PDF. We spot hidden traps and write a
            polite pushback email for you.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-full bg-white px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] tabular-nums text-[#111111] shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
            {quotaPillText}
          </span>
        </div>
      </div>

      {/* Upload Dropzone Card */}
      <div className="card-soft p-6 sm:p-7">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDraggingOver(true);
            }}
            onDragLeave={() => setDraggingOver(false)}
            onDrop={handleDrop}
            onClick={() => {
              if (uploadStage === "idle") {
                fileInputRef.current?.click();
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (
                (event.key === "Enter" || event.key === " ") &&
                uploadStage === "idle"
              ) {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors lg:col-span-8 ${
              draggingOver
                ? "border-[#2563EB] bg-[#EFF6FF]"
                : "border-slate-200 bg-[#F4F6FA]/60 hover:border-[#2563EB]/50 hover:bg-[#EFF6FF]/40"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileInputChange}
              className="hidden"
            />

            {uploadStage !== "idle" ? (
              <div className="space-y-2.5">
                <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </span>
                <p className="text-sm font-bold text-[#111111]">
                  {uploadStage === "uploading"
                    ? "Uploading privately..."
                    : "Reading contract for traps..."}
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#64646A]">
                  {uploadStage === "uploading"
                    ? "ENCRYPTED PRIVATE BUCKET"
                    : "CHECKING AD RIGHTS, EXCLUSIVITY & PAYMENT TERMS"}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#2563EB] shadow-xs">
                  <Upload className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <p className="text-sm font-bold text-[#111111]">
                  Drop your contract PDF here, or click to browse
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#64646A]">
                  PDF ONLY · MAX 10 MB · STORED PRIVATELY FOR YOUR EYES ONLY
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3 lg:col-span-4">
            <label
              htmlFor="upload-attach-deal"
              className="block text-xs font-bold uppercase tracking-[0.05em] text-[#111111]"
            >
              Attach to a Brand Deal (optional)
            </label>
            <select
              id="upload-attach-deal"
              value={selectedDealForUpload}
              disabled={uploadStage !== "idle"}
              onChange={(event) => setLocalAttachDealId(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/70 px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              <option value="">No deal selected yet</option>
              {deals.map((deal) => (
                <option key={deal.id} value={deal.id}>
                  {deal.brandName} — {deal.title}
                </option>
              ))}
            </select>
            <p className="text-xs leading-relaxed text-[#64646A]">
              Checks run natively on PDFs (even scanned pages) and link right
              onto the deal drawer.
            </p>
          </div>
        </div>

        {limitReached ? (
          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#F59E0B]/35 bg-[#FEF3C7] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#78350F]">
                Monthly contract check limit reached
              </p>
              <p className="text-xs leading-relaxed text-[#92400E]">
                {uploadError}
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
        ) : uploadError ? (
          <div
            role="alert"
            className="mt-5 rounded-2xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            {uploadError}
          </div>
        ) : null}
      </div>

      {/* Two-Column Workspace */}
      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card-soft h-64 animate-pulse bg-white/80 lg:col-span-4" />
          <div className="card-soft h-96 animate-pulse bg-white/80 lg:col-span-8" />
        </div>
      ) : isError ? (
        <div className="card-soft p-8 text-center">
          <p className="text-sm font-bold text-[#111111]">
            Couldn&apos;t load your saved contract checks right now.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
          >
            Try again
          </button>
        </div>
      ) : scans.length === 0 ? (
        <div className="card-soft flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#EF4444]">
            <ShieldCheck className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#111111]">
            No contract checks yet
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64646A]">
            Upload your first brand sponsorship or UGC contract above. We&apos;ll
            spot perpetual Ad Rights, missing kill fees, and slow payout terms
            in seconds.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Saved Checks List */}
          <aside className="space-y-2.5 lg:col-span-4">
            <h2 className="px-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#64646A]">
              Saved Checks ({scans.length})
            </h2>

            <div className="space-y-2.5">
              {scans.map((scan) => {
                const selected = activeScan?.id === scan.id;
                const verdict = getVerdictDot(scan.overallRisk);
                return (
                  <button
                    key={scan.id}
                    type="button"
                    onClick={() => handleSelectScan(scan.id)}
                    className={`w-full rounded-[18px] p-4 text-left transition-all ${
                      selected
                        ? "bg-white ring-2 ring-[#2563EB]/30 shadow-[0_8px_30px_rgba(15,23,42,0.08)]"
                        : "bg-white/75 shadow-[0_8px_30px_rgba(15,23,42,0.04)] hover:bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-[#64646A]" />
                        <p className="truncate text-sm font-bold text-[#111111]">
                          {scan.fileName}
                        </p>
                      </div>
                      <span
                        title={verdict.label}
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${verdict.dot}`}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.05em] text-[#64646A]">
                      <span>{formatShortDate(scan.createdAt)}</span>
                      <span className="truncate">
                        {scan.deal ? scan.deal.brand.name : verdict.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Column: RiskReportView */}
          <div className="lg:col-span-8">
            {activeScan ? (
              <RiskReportView
                key={activeScan.id}
                scan={activeScan}
                deals={deals}
                onDeleted={handleDeletedScan}
              />
            ) : (
              <div className="card-soft flex flex-col items-center justify-center p-12 text-center">
                <FileSearch className="h-8 w-8 text-[#64646A]" />
                <p className="mt-3 text-sm font-semibold text-[#111111]">
                  Pick a saved check on the left to view its report.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
