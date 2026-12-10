"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Mail, Send } from "lucide-react";

const TOPICS = [
  "Question about Fullcut",
  "Founding Creator spot",
  "Creator Pro",
  "Early Access",
  "Bug or feedback",
  "Billing or refund",
] as const;

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          topic,
          message,
          pageUrl:
            typeof window !== "undefined" ? window.location.href : undefined,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        setErrorMsg(
          data.error ?? "Something went wrong. Please check your details and try again."
        );
        return;
      }

      setSentSuccess(true);
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setErrorMsg(
        "Could not reach the server. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <span className="mono-pill bg-white">REAL HUMAN REPLY</span>
          <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-[#111111]">
            Say hello to the founder.
          </h1>
          <p className="text-base leading-relaxed text-[#64646A]">
            Have a question about Check My Contract, want to claim a Founding
            Creator spot, or hit a snag? Drop a note here—every message goes
            straight to a real person.
          </p>

          <div className="card-soft border border-[#111111]/10 p-5">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDE047] text-[#111111]">
                <Mail className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#111111]">
                  Typical reply time
                </p>
                <p className="mt-1 text-sm text-[#64646A]">
                  Usually within 1 business day. If you&apos;re asking about a
                  refund, read our{" "}
                  <Link
                    href="/refunds"
                    className="font-medium text-[#111111] underline underline-offset-2"
                  >
                    14-day refund policy
                  </Link>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="card-soft border border-[#111111]/12 p-6 sm:p-8">
            {sentSuccess ? (
              <div className="space-y-4 py-6 text-center">
                <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D1FAE5] text-[#10B981]">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#111111]">
                  Message sent!
                </h2>
                <p className="mx-auto max-w-md text-sm leading-relaxed text-[#64646A]">
                  Thanks for reaching out. We&apos;ve got your message and will
                  reply straight to your inbox soon.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSentSuccess(false)}
                    className="inline-flex items-center rounded-full border border-[#111111]/20 px-5 py-2.5 text-sm font-semibold text-[#111111] hover:border-[#111111]"
                  >
                    Send another note
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Your name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Maya Lin"
                    className="mt-1.5 w-full rounded-xl border border-[#111111]/15 bg-[#FAF9F6] px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#64646A]/60 focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Your email
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    maxLength={200}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="maya@channel.com"
                    className="mt-1.5 w-full rounded-xl border border-[#111111]/15 bg-[#FAF9F6] px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#64646A]/60 focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    What&apos;s this about?
                  </label>
                  <select
                    id="contact-topic"
                    name="topic"
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#111111]/15 bg-[#FAF9F6] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    {TOPICS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Your message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={5}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Tell us what you're working on or how we can help..."
                    className="mt-1.5 w-full rounded-xl border border-[#111111]/15 bg-[#FAF9F6] px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#64646A]/60 focus:border-[#111111] focus:outline-none"
                  />
                </div>

                {errorMsg ? (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
                  >
                    {errorMsg}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Sending..." : "Send message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
