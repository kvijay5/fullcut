import type { Metadata } from "next";
import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Simple, flat creator pricing with 0% commission on your brand deals and a 14-day refund guarantee.",
};

const PLANS = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    badge: "START HERE",
    description:
      "Everything you need to organize your first brand deals and share a clean media kit.",
    featured: false,
    ctaLabel: "Start free",
    ctaHref: "/contact?topic=Early+Access",
    features: [
      "Up to 3 active brand deals",
      "2 Check My Contract scans each month",
      "Live media kit page (/kit/yourname)",
      "Manual PDF invoices with your payout link",
      "0% commission on every sponsorship",
    ],
  },
  {
    name: "Founding Creator",
    price: "$9",
    cadence: "/mo locked for life",
    badge: "FIRST 100 CREATORS",
    description:
      "Full Creator Pro access at more than half off forever for our first 100 solo creators.",
    featured: true,
    ctaLabel: "Claim Founding spot",
    ctaHref: "/contact?topic=Founding+Creator+spot",
    features: [
      "Unlimited active brand deals",
      "20 Check My Contract PDF scans each month",
      "Automatic late-invoice email reminders",
      "When Brands Must Stop Running Your Ad alerts",
      "Brand Approval Link for fast draft sign-off",
      "0% commission — brands pay you directly",
    ],
  },
  {
    name: "Creator Pro",
    price: "$19",
    cadence: "/mo flat",
    badge: "FULL STUDIO",
    description:
      "Predictable flat pricing once you have steady monthly sponsorships and ad-rights renewals.",
    featured: false,
    ctaLabel: "Choose Creator Pro",
    ctaHref: "/contact?topic=Creator+Pro",
    features: [
      "Unlimited active brand deals",
      "Unlimited Check My Contract PDF scans",
      "Automatic late-invoice email reminders",
      "Ad Rights & exclusivity expiry alerts",
      "Editorial Dark & Studio Light media kit themes",
      "0% commission — keep 100% of every deal",
    ],
  },
] as const;

export default function PricingPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mx-auto max-w-2xl space-y-4 text-center">
        <span className="mono-pill bg-white">0% COMMISSION ALWAYS</span>
        <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-5xl">
          Flat monthly pricing.{" "}
          <span className="inline-block rounded-xl border border-[#111111] bg-[#FDE047] px-2.5 py-0.5">
            Zero cut
          </span>{" "}
          of your deals.
        </h1>
        <p className="text-base leading-relaxed text-[#64646A] sm:text-lg">
          Whether your next sponsorship is $300 or $12,000, brands pay you
          directly through your own saved payment link. Fullcut never takes a
          percentage.
        </p>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-3 lg:items-stretch">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col justify-between rounded-[24px] p-7 sm:p-8 ${
              plan.featured
                ? "border-2 border-[#111111] bg-[#111111] text-[#FAF9F6] shadow-[0_20px_50px_rgba(17,17,17,0.16)]"
                : "card-soft border border-[#111111]/12 bg-white text-[#111111]"
            }`}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] ${
                    plan.featured
                      ? "border-[#FDE047] bg-[#FDE047] font-semibold text-[#111111]"
                      : "border-[#111111] text-[#111111]"
                  }`}
                >
                  {plan.badge}
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-[-0.02em]">
                  {plan.name}
                </h2>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-medium tracking-[-0.03em] tabular-nums sm:text-5xl">
                    {plan.price}
                  </span>
                  <span
                    className={`font-mono text-xs uppercase tracking-[0.05em] ${
                      plan.featured ? "text-[#FAF9F6]/70" : "text-[#64646A]"
                    }`}
                  >
                    {plan.cadence}
                  </span>
                </div>
                <p
                  className={`mt-3 text-sm leading-relaxed ${
                    plan.featured ? "text-[#FAF9F6]/80" : "text-[#64646A]"
                  }`}
                >
                  {plan.description}
                </p>
              </div>

              <ul className="space-y-3 border-t border-current/10 pt-5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm">
                    <Check
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        plan.featured ? "text-[#FDE047]" : "text-[#10B981]"
                      }`}
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-8">
              <Link
                href={plan.ctaHref}
                className={`inline-flex w-full items-center justify-center rounded-full px-6 py-3.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 ${
                  plan.featured
                    ? "bg-[#FDE047] text-[#111111]"
                    : "bg-[#111111] text-white"
                }`}
              >
                {plan.ctaLabel} →
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* 14-day refund note */}
      <div className="mt-10 rounded-[20px] border border-[#111111]/12 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#10B981]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#111111]">
                14-day no-questions-asked refund guarantee
              </h3>
              <p className="mt-1 text-sm text-[#64646A]">
                Try Founding Creator or Creator Pro on real brand deals. If
                Fullcut doesn&apos;t save you time and stress in your first 14
                days, email us for a full refund.
              </p>
            </div>
          </div>
          <Link
            href="/refunds"
            className="shrink-0 font-mono text-xs font-medium uppercase tracking-[0.06em] text-[#111111] underline underline-offset-4"
          >
            Read refund policy
          </Link>
        </div>
      </div>
    </section>
  );
}
