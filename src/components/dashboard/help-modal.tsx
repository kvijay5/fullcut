"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, LifeBuoy, Send, X } from "lucide-react";

const HELP_TOPICS = [
  "Found a bug",
  "Billing help",
  "Feature idea",
  "Question before signing up",
] as const;

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
  defaultName: string;
  defaultEmail: string;
}

export function HelpModal({
  open,
  onClose,
  defaultName,
  defaultEmail,
}: HelpModalProps) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [topic, setTopic] = useState<string>(HELP_TOPICS[0]);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const pageUrl =
        typeof window !== "undefined" ? window.location.pathname : "/overview";
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          topic,
          message,
          pageUrl,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        setErrorMsg(
          data.error ?? "We couldn't send your note. Please double-check and try again."
        );
        return;
      }

      setSent(true);
      setMessage("");
    } catch {
      setErrorMsg("Network error—please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetAndClose() {
    setSent(false);
    setErrorMsg(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/35 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleResetAndClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-[20px] bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.16)] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
              <LifeBuoy className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div>
              <h2
                id="help-modal-title"
                className="text-lg font-bold tracking-[-0.02em] text-[#111111]"
              >
                Need Help?
              </h2>
              <p className="text-xs text-[#64646A]">
                Send a note straight to the Fullcut team.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close help dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#64646A] transition-colors hover:bg-[#F4F6FA] hover:text-[#111111]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {sent ? (
          <div className="mt-6 space-y-4 rounded-2xl bg-[#D1FAE5]/45 p-6 text-center">
            <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D1FAE5] text-[#10B981]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div className="space-y-1">
              <p className="text-base font-bold text-[#111111]">
                Got it—thanks for letting us know!
              </p>
              <p className="text-xs leading-relaxed text-[#64646A]">
                We&apos;ll reply to{" "}
                <span className="font-semibold text-[#111111]">{email}</span>{" "}
                shortly.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="inline-flex items-center justify-center rounded-xl bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Back to workspace
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="help-name"
                  className="block text-xs font-semibold text-[#111111]"
                >
                  Your name
                </label>
                <input
                  id="help-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="help-email"
                  className="block text-xs font-semibold text-[#111111]"
                >
                  Reply email
                </label>
                <input
                  id="help-email"
                  type="email"
                  required
                  maxLength={200}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="help-topic"
                className="block text-xs font-semibold text-[#111111]"
              >
                Topic
              </label>
              <select
                id="help-topic"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                {HELP_TOPICS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="help-message"
                className="block text-xs font-semibold text-[#111111]"
              >
                How can we help?
              </label>
              <textarea
                id="help-message"
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Tell us what happened or what would make Fullcut easier..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F4F6FA]/60 px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#64646A]/65 focus:border-[#2563EB] focus:bg-white focus:outline-none"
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
                onClick={handleResetAndClose}
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Sending..." : "Send message"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
