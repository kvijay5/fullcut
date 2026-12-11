"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Sparkles, Wand2, X } from "lucide-react";
import type { ParsedDmDeal } from "@/lib/validators/ai";

interface AiDmModalProps {
  open: boolean;
  onClose: () => void;
  onParsed: (parsed: ParsedDmDeal) => void;
}

const SAMPLE_DM = `Hey Maya! Loved your recent desk setup video. We're launching the Luma Studio Mic next month and would love to sponsor a 60-second YouTube integration plus 2 Instagram Stories.

Budget is $2,200 USD (paid NET-30 after the video goes live). We'd also like 60 days of paid ad whitelisting after posting, and just 2 weeks of category exclusivity around audio mics. Let me know if alex@lumaaudio.com can send over the brief!`;

export function AiDmModal({ open, onClose, onParsed }: AiDmModalProps) {
  const [rawText, setRawText] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setLimitReached(false);
    setLoading(true);

    try {
      const response = await fetch("/api/ai/parse-dm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      });

      const data = (await response.json()) as {
        parsed?: ParsedDmDeal;
        code?: string;
        error?: string;
      };

      if (!response.ok || !data.parsed) {
        if (response.status === 403 && data.code === "AI_LIMIT_REACHED") {
          setLimitReached(true);
        }
        setErrorMsg(
          data.error ?? "Couldn't read the deal details from that message."
        );
        return;
      }

      setRawText("");
      onParsed(data.parsed);
    } catch {
      setErrorMsg("Network error—please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-dm-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/40 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-xl rounded-[24px] bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.18)] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
              <Sparkles className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div>
              <h2
                id="ai-dm-title"
                className="text-xl font-extrabold tracking-[-0.02em] text-[#111111]"
              >
                Paste a DM or Brand Email
              </h2>
              <p className="mt-0.5 text-xs text-[#64646A]">
                We&apos;ll pull out the brand, fee, promised posts, and terms
                so you can review and save in one click.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Paste a DM modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {limitReached ? (
          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#F59E0B]/35 bg-[#FEF3C7] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#78350F]">
                Monthly AI helper limit reached
              </p>
              <p className="text-xs leading-relaxed text-[#92400E]">
                {errorMsg}
              </p>
            </div>
            <Link
              href="/settings?tab=billing"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white"
            >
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="ai-dm-textarea"
                className="text-xs font-semibold text-[#111111]"
              >
                Brand message
              </label>
              <button
                type="button"
                onClick={() => {
                  setRawText(SAMPLE_DM);
                  setErrorMsg(null);
                  setLimitReached(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
              >
                <Wand2 className="h-3 w-3" />
                <span>Try with an example DM</span>
              </button>
            </div>

            <textarea
              id="ai-dm-textarea"
              rows={7}
              required
              minLength={15}
              maxLength={12000}
              value={rawText}
              onChange={(event) => setRawText(event.target.value)}
              placeholder="Paste any messy Instagram DM, WhatsApp message, or brand email here..."
              className="w-full rounded-2xl border border-slate-200 bg-[#F4F6FA]/60 px-4 py-3 text-sm leading-relaxed text-[#111111] placeholder:text-[#64646A]/65 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || rawText.trim().length < 15}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.18)] hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              <span>{loading ? "Reading message..." : "Pull out deal details"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
