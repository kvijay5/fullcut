"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Send, X } from "lucide-react";
import type { KitTheme } from "@/generated/prisma/client";

interface InquiryModalProps {
  open: boolean;
  onClose: () => void;
  handle: string;
  creatorName: string;
  theme: KitTheme;
  demoMode?: boolean;
}

export function InquiryModal({
  open,
  onClose,
  handle,
  creatorName,
  theme,
  demoMode = false,
}: InquiryModalProps) {
  const [brandName, setBrandName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [budgetDollars, setBudgetDollars] = useState("");
  const [projectIdea, setProjectIdea] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isDark = theme === "EDITORIAL_DARK";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const parsedBudget =
      budgetDollars.trim() !== "" ? Number(budgetDollars) : undefined;

    if (demoMode) {
      setSent(true);
      setBrandName("");
      setContactName("");
      setContactEmail("");
      setBudgetDollars("");
      setProjectIdea("");
      setSubmitting(false);
      return;
    }

    try {
      const response = await fetch(
        `/api/public/kit/${encodeURIComponent(handle)}/inquire`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            brandName: brandName.trim(),
            contactName: contactName.trim(),
            contactEmail: contactEmail.trim(),
            budgetDollars:
              parsedBudget !== undefined && Number.isFinite(parsedBudget)
                ? parsedBudget
                : null,
            projectIdea: projectIdea.trim(),
          }),
        }
      );

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        setErrorMsg(
          data.error ?? "Could not send your inquiry. Please check your details."
        );
        return;
      }

      setSent(true);
      setBrandName("");
      setContactName("");
      setContactEmail("");
      setBudgetDollars("");
      setProjectIdea("");
    } catch {
      setErrorMsg("Network error while sending your note. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setSent(false);
    setErrorMsg(null);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kit-inquiry-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        className={`w-full max-w-lg rounded-[24px] p-6 shadow-2xl sm:p-8 ${
          isDark
            ? "border border-white/15 bg-[#2A2A2A] text-[#F5F5F4]"
            : "border border-[#111111]/12 bg-white text-[#111111]"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="kit-inquiry-title"
              className="text-xl font-bold tracking-[-0.02em]"
            >
              Work With {creatorName}
            </h2>
            <p
              className={`mt-1 text-xs ${
                isDark ? "text-[#F5F5F4]/70" : "text-[#64646A]"
              }`}
            >
              Send a quick campaign note straight to {creatorName}&apos;s inbox.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close inquiry modal"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
              isDark
                ? "text-white/70 hover:bg-white/10 hover:text-white"
                : "text-[#64646A] hover:bg-black/5 hover:text-[#111111]"
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {sent ? (
          <div className="mt-6 space-y-4 py-6 text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D1FAE5] text-[#10B981]">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <p className="text-lg font-bold">
              Sent! {creatorName} got your note and will reply to your email
              soon.
            </p>
            {demoMode ? (
              <p
                className={`font-mono text-[11px] uppercase tracking-[0.06em] ${
                  isDark ? "text-white/60" : "text-[#64646A]"
                }`}
              >
                Sandbox preview — no real email was sent
              </p>
            ) : null}
            <button
              type="button"
              onClick={handleClose}
              className={`rounded-full px-6 py-2.5 text-xs font-semibold ${
                isDark
                  ? "bg-[#F5F5F4] text-[#111111]"
                  : "bg-[#111111] text-white"
              }`}
            >
              Back to Media Kit
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold">
                  Brand Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={brandName}
                  onChange={(event) => setBrandName(event.target.value)}
                  placeholder="Luma Audio"
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none ${
                    isDark
                      ? "border-white/15 bg-[#222222] text-white placeholder:text-white/40 focus:border-white/40"
                      : "border-slate-200 bg-[#FAF9F6] text-[#111111] focus:border-[#111111]"
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Your Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={contactName}
                  onChange={(event) => setContactName(event.target.value)}
                  placeholder="Alex Rivera"
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none ${
                    isDark
                      ? "border-white/15 bg-[#222222] text-white placeholder:text-white/40 focus:border-white/40"
                      : "border-slate-200 bg-[#FAF9F6] text-[#111111] focus:border-[#111111]"
                  }`}
                />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  maxLength={200}
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  placeholder="alex@brand.com"
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none ${
                    isDark
                      ? "border-white/15 bg-[#222222] text-white placeholder:text-white/40 focus:border-white/40"
                      : "border-slate-200 bg-[#FAF9F6] text-[#111111] focus:border-[#111111]"
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">
                  Estimated Budget (optional)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={budgetDollars}
                  onChange={(event) => setBudgetDollars(event.target.value)}
                  placeholder="1500"
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm tabular-nums focus:outline-none ${
                    isDark
                      ? "border-white/15 bg-[#222222] text-white placeholder:text-white/40 focus:border-white/40"
                      : "border-slate-200 bg-[#FAF9F6] text-[#111111] focus:border-[#111111]"
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold">
                Tell me what you have in mind
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                maxLength={1500}
                value={projectIdea}
                onChange={(event) => setProjectIdea(event.target.value)}
                placeholder="Share your product, target timeline, and deliverables..."
                className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none ${
                  isDark
                    ? "border-white/15 bg-[#222222] text-white placeholder:text-white/40 focus:border-white/40"
                    : "border-slate-200 bg-[#FAF9F6] text-[#111111] focus:border-[#111111]"
                }`}
              />
            </div>

            {errorMsg ? (
              <div
                role="alert"
                className="rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
              >
                {errorMsg}
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className={`rounded-full px-4 py-2 text-xs font-semibold ${
                  isDark ? "text-white/70 hover:text-white" : "text-[#64646A]"
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold transition-opacity disabled:opacity-60 ${
                  isDark
                    ? "bg-[#F5F5F4] text-[#111111] hover:opacity-90"
                    : "bg-[#111111] text-white hover:opacity-90"
                }`}
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? "Sending..." : "Send inquiry"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
