import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileSearch,
  Layers,
  Receipt,
  Sparkles,
} from "lucide-react";
import { SavingsCalculator } from "@/components/marketing/savings-calculator";

const TICKER_ITEMS = [
  "MESSY EMAIL THREADS → ONE CALM DEAL LIST",
  "SCARY LEGAL JARGON → PLAIN-ENGLISH FLAGS",
  "5% PLATFORM CUTS → 0% COMMISSION",
  "AWKWARD PAYMENT CHASING → POLITE AUTO-REMINDERS",
  "OUTDATED MEDIA KIT PDFS → LIVE CREATOR LINK",
] as const;

const FEATURE_CARDS = [
  {
    tag: "YOUR BRAND DEALS",
    title: "Know whose turn it is in two seconds.",
    body: "Stop digging through Gmail and Instagram DMs. See every deal sorted by Your Turn vs. Waiting on Brand, along with What You Promised to Post and when it goes live.",
    badgeBg: "bg-[#2DD4BF]/25 border-[#111111]",
    icon: Layers,
  },
  {
    tag: "CHECK MY CONTRACT",
    title: "Spot forever ad rights before you sign.",
    body: "Drop in a brand PDF and get plain-English warnings for perpetual usage, hidden category bans, or NET-60 payment traps—plus a friendly reply you can copy and send.",
    badgeBg: "bg-[#FF6B4A]/25 border-[#111111]",
    icon: FileSearch,
  },
  {
    tag: "LIVE MEDIA KIT",
    title: "One clean link brands actually reply to.",
    body: "Share /kit/yourname with live YouTube numbers, your clear rate packages, and a built-in sponsorship inquiry form that drops straight into Your Brand Deals.",
    badgeBg: "bg-[#F472B6]/25 border-[#111111]",
    icon: Sparkles,
  },
  {
    tag: "WAITING TO GET PAID",
    title: "Get paid straight to your own link.",
    body: "Send crisp PDF invoices showing your PayPal, Stripe, bank, or UPI details. Fullcut watches due dates and sends polite follow-ups when a brand is late.",
    badgeBg: "bg-[#FDE047]/60 border-[#111111]",
    icon: Receipt,
  },
] as const;

const FAQ_ITEMS = [
  {
    question: "How does 0% commission actually work?",
    answer:
      "Fullcut never sits in the middle of your money. You save your own PayPal, Stripe, bank transfer, or UPI details once, and we print them right on your PDF invoices. Brands pay you directly—every single dollar goes straight to you.",
  },
  {
    question: "Is Check My Contract actual legal advice?",
    answer:
      "No—think of Check My Contract like a sharp creator friend reading a contract beside you. It translates confusing paragraphs into plain English and highlights Watch Out and Risky clauses so you know what to negotiate or take to a lawyer.",
  },
  {
    question: "What happens if a brand forgets to pay an invoice?",
    answer:
      "On Founding Creator and Creator Pro, you can turn on gentle automatic reminders. When an invoice passes its due date, Fullcut emails your brand contact politely and keeps a clear count of every nudge sent.",
  },
  {
    question: "What is the Founding Creator $9/mo plan?",
    answer:
      "It gives the first 100 creators full Creator Pro access—unlimited deals, automatic invoice reminders, ad-rights alerts, and contract checks—locked at $9/mo for life, with a 14-day no-questions-asked refund window.",
  },
] as const;

export default function MarketingHomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-7 lg:col-span-6">
            <span className="mono-pill bg-white">
              0% COMMISSION · FOR SOLO CREATORS
            </span>

            <h1 className="text-5xl font-extrabold leading-[1.02] tracking-[-0.03em] text-[#111111] sm:text-6xl lg:text-[64px]">
              Keep your{" "}
              <span className="inline-block -rotate-2 rounded-xl border border-[#111111] bg-[#FDE047] px-3 py-0.5">
                full
              </span>{" "}
              <span className="inline-block rotate-1 rounded-xl border border-[#111111] bg-[#FF6B4A] px-3 py-0.5 text-[#111111]">
                cut.
              </span>
            </h1>

            <p className="max-w-xl text-lg leading-relaxed text-[#64646A] sm:text-xl">
              Manage your brand deals, check scary contracts in plain English,
              share a live media kit, and send polite invoice reminders—without
              giving a platform 5% of your sponsorships.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-7 py-3.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
              >
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/#how-it-works"
                className="inline-flex items-center gap-2 rounded-full border border-[#111111]/20 bg-white px-6 py-3.5 text-sm font-semibold text-[#111111] transition-colors hover:border-[#111111]"
              >
                See how it works
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
              <span>NO CARD TO START</span>
              <span>·</span>
              <span>DIRECT PAYOUT LINKS</span>
              <span>·</span>
              <span>BUILT FOR SOLO YOUTUBERS &amp; UGC</span>
            </div>
          </div>

          {/* Right-side floating creator desk preview */}
          <div id="demo-desk" className="lg:col-span-6">
            <div className="rounded-[24px] border border-[#111111]/12 bg-[#F4F6FA] p-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#EF4444]" />
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#F59E0B]" />
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#10B981]" />
                  <span className="ml-1 truncate font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                    YOUR BRAND DESK · LIVE PREVIEW
                  </span>
                </div>
                <span className="mono-pill bg-white">0% FEE</span>
              </div>

              <div className="space-y-3.5">
                {/* Card 1: Contract Trap Caught */}
                <div className="card-soft border border-[#EF4444]/20 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#EF4444]">
                        <AlertTriangle className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#111111]">
                          Contract Trap Caught
                        </p>
                        <p className="text-xs text-[#64646A]">
                          Luma Audio · Dedicated Video
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#FEE2E2] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[#EF4444]">
                      RISKY CLAUSE
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#64646A]">
                    Brand asked for{" "}
                    <span className="font-semibold text-[#111111]">
                      forever paid ad rights
                    </span>{" "}
                    in Clause 6.2 with no extra fee. Suggested reply ready to
                    cap Ad Rights at 90 days.
                  </p>
                </div>

                {/* Card 2: Waiting on Brand 4 Days Late */}
                <div className="card-soft border border-[#F59E0B]/25 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#F59E0B]">
                        <Clock className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#111111]">
                          Waiting on Brand · 4 Days Late
                        </p>
                        <p className="text-xs text-[#64646A]">
                          Kestrel Desk Co. · Invoice #FC-018
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-base font-medium tabular-nums text-[#111111]">
                      $2,400
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#FEF3C7] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.05em] text-[#B45309]">
                      NET-30 · GENTLE NUDGE SENT
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#64646A]">
                      DIRECT TO YOUR STRIPE LINK
                    </span>
                  </div>
                </div>

                {/* Card 3: Brand Approved Draft */}
                <div className="card-soft border border-[#10B981]/25 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#10B981]">
                        <CheckCircle2 className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#111111]">
                          Brand Approved Draft
                        </p>
                        <p className="text-xs text-[#64646A]">
                          OatCraft · 60s YouTube Integration
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#EFF6FF] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.05em] text-[#3B82F6]">
                      YOUR TURN
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[#64646A]">
                    Approved via Brand Approval Link. Drop your live video URL
                    and send invoice in one click.
                  </p>
                </div>
              </div>

              {/* 3 bottom metric tiles */}
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="card-soft p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                    WAITING TO GET PAID
                  </p>
                  <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#111111] sm:text-xl">
                    $6,850
                  </p>
                </div>
                <div className="card-soft p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                    FULLCUT CUT
                  </p>
                  <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#10B981] sm:text-xl">
                    $0 (0%)
                  </p>
                </div>
                <div className="card-soft p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#64646A]">
                    AD RIGHTS END
                  </p>
                  <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#111111] sm:text-xl">
                    14 DAYS
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pain-to-relief mono ticker strip */}
      <div className="border-y border-[#111111] bg-[#111111] py-3.5 text-[#FAF9F6]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 sm:px-6 lg:px-8">
          {TICKER_ITEMS.map((item, idx) => (
            <span
              key={item}
              className="inline-flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.07em]"
            >
              <span>{item}</span>
              {idx < TICKER_ITEMS.length - 1 ? (
                <span className="text-[#FDE047]" aria-hidden="true">
                  ✦
                </span>
              ) : null}
            </span>
          ))}
        </div>
      </div>

      {/* 4 plain-English feature cards */}
      <section
        id="how-it-works"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
      >
        <div className="max-w-2xl space-y-4">
          <span className="mono-pill bg-white">EVERYTHING IN ONE PLACE</span>
          <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-5xl">
            Built for how a solo creator actually works.
          </h2>
          <p className="text-base leading-relaxed text-[#64646A] sm:text-lg">
            No cluttered agency spreadsheets or confusing finance jargon. Just
            clear next steps from the first DM to money in your account.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {FEATURE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.tag}
                className="card-soft flex flex-col justify-between border border-[#111111]/10 p-6 sm:p-8"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="mono-pill bg-[#FAF9F6]">{card.tag}</span>
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${card.badgeBg}`}
                    >
                      <Icon className="h-5 w-5 text-[#111111]" />
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold tracking-[-0.02em] text-[#111111]">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#64646A] sm:text-base">
                    {card.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Savings Calculator */}
      <SavingsCalculator />

      {/* 4-item FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="space-y-3 text-center">
          <span className="mono-pill bg-white">STRAIGHT ANSWERS</span>
          <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-4xl">
            Questions creators ask before switching.
          </h2>
        </div>

        <div className="mt-10 space-y-4">
          {FAQ_ITEMS.map((faq) => (
            <div
              key={faq.question}
              className="card-soft border border-[#111111]/10 p-6 sm:p-7"
            >
              <h3 className="text-lg font-bold tracking-[-0.02em] text-[#111111]">
                {faq.question}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#64646A] sm:text-base">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Final dark CTA banner */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="rounded-[28px] bg-[#111111] px-6 py-12 text-[#FAF9F6] sm:px-12 sm:py-16">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-4">
              <span className="inline-flex items-center rounded-full border border-[#FDE047] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-[#FDE047]">
                FOUNDING CREATOR SPOTS OPEN
              </span>
              <h2 className="text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl">
                Stop losing 5% to tools that should just help you organize.
              </h2>
              <p className="text-base leading-relaxed text-[#FAF9F6]/75 sm:text-lg">
                Start free today, or lock in the Founding Creator plan at $9/mo
                before the first 100 spots fill up.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 rounded-full bg-[#FDE047] px-7 py-3.5 text-sm font-bold text-[#111111] transition-transform hover:-translate-y-0.5"
              >
                See plans &amp; start <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center rounded-full border border-white/25 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-white"
              >
                Ask a question
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
