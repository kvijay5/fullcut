"use client";

import { useState } from "react";
import Link from "next/link";

const MIN_MONTHLY = 500;
const MAX_MONTHLY = 15000;
const STEP = 250;
const COMMISSION_RATE = 0.05;
const PRO_MONTHLY = 19;
const FOUNDING_MONTHLY = 9;

function formatDollars(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function SavingsCalculator() {
  const [monthlyIncome, setMonthlyIncome] = useState(4000);

  const annualIncome = monthlyIncome * 12;
  const fivePercentMonthlyFee = monthlyIncome * COMMISSION_RATE;
  const fivePercentAnnualFee = fivePercentMonthlyFee * 12;

  const proAnnualCost = PRO_MONTHLY * 12;
  const foundingAnnualCost = FOUNDING_MONTHLY * 12;

  const proAnnualSavings = fivePercentAnnualFee - proAnnualCost;
  const foundingAnnualSavings = fivePercentAnnualFee - foundingAnnualCost;

  return (
    <section
      id="calculator"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="card-soft border border-[#111111]/10 p-6 sm:p-10 lg:p-12">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <span className="mono-pill">STOP GIVING AWAY 5%</span>
            <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-4xl">
              See how much extra you keep every year.
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-[#64646A]">
              Brands pay you directly via your own PayPal, Stripe, bank, or UPI
              link. Fullcut charges one small flat subscription—never a slice of
              your sponsorship.
            </p>

            <div className="rounded-2xl border border-[#111111]/10 bg-[#FAF9F6] p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label
                  htmlFor="monthly-deals-slider"
                  className="text-sm font-semibold text-[#111111]"
                >
                  Your monthly brand deal income
                </label>
                <span className="font-mono text-2xl font-medium tabular-nums text-[#111111] sm:text-3xl">
                  {formatDollars(monthlyIncome)}
                  <span className="text-sm text-[#64646A]">/mo</span>
                </span>
              </div>

              <input
                id="monthly-deals-slider"
                type="range"
                min={MIN_MONTHLY}
                max={MAX_MONTHLY}
                step={STEP}
                value={monthlyIncome}
                onChange={(event) => setMonthlyIncome(Number(event.target.value))}
                className="mt-5 h-2.5 w-full cursor-pointer appearance-none rounded-full bg-[#111111]/15 accent-[#111111]"
              />

              <div className="mt-2.5 flex justify-between font-mono text-[11px] uppercase tracking-[0.06em] tabular-nums text-[#64646A]">
                <span>{formatDollars(MIN_MONTHLY)}/MO</span>
                <span>{formatDollars(annualIncome)}/YR IN DEALS</span>
                <span>{formatDollars(MAX_MONTHLY)}/MO</span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#111111]/10 bg-[#FAF9F6] p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                  5% COMMISSION PLATFORMS
                </p>
                <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#111111]">
                  {formatDollars(fivePercentAnnualFee)}
                  <span className="text-xs text-[#64646A]">/yr lost</span>
                </p>
                <p className="mt-1 text-xs text-[#64646A] tabular-nums">
                  That&apos;s {formatDollars(fivePercentMonthlyFee)} taken out
                  every month.
                </p>
              </div>

              <div className="rounded-2xl border border-[#111111]/10 bg-[#FAF9F6] p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
                  FULLCUT FLAT PLANS
                </p>
                <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#111111]">
                  {formatDollars(FOUNDING_MONTHLY)}–{formatDollars(PRO_MONTHLY)}
                  <span className="text-xs text-[#64646A]">/mo flat</span>
                </p>
                <p className="mt-1 text-xs text-[#64646A] tabular-nums">
                  {formatDollars(foundingAnnualCost)}/yr Founding ·{" "}
                  {formatDollars(proAnnualCost)}/yr Pro
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[20px] border border-[#111111] bg-[#FDE047] p-6 sm:p-8">
              <span className="mono-pill bg-white">YOUR YEARLY WIN</span>

              <div className="mt-6 space-y-5">
                <div>
                  <p className="text-sm font-semibold text-[#111111]/80">
                    Extra cash kept on Creator Pro ($19/mo)
                  </p>
                  <p className="mt-1 font-mono text-4xl font-medium tracking-[-0.03em] tabular-nums text-[#111111] sm:text-5xl">
                    {proAnnualSavings >= 0
                      ? formatDollars(proAnnualSavings)
                      : `-${formatDollars(Math.abs(proAnnualSavings))}`}
                    <span className="text-base font-normal">/yr</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-[#111111]/15 bg-white/80 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#111111]">
                    FOUNDING CREATOR ($9/MO LOCKED)
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#111111]">
                    {foundingAnnualSavings >= 0
                      ? `${formatDollars(foundingAnnualSavings)}/yr saved`
                      : `${formatDollars(foundingAnnualCost)}/yr flat`}
                  </p>
                  <p className="mt-1 text-xs text-[#64646A]">
                    {proAnnualSavings > 0
                      ? "Even one medium brand deal pays for your whole year."
                      : "Start on our Free $0 plan until your monthly deal volume grows."}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/pricing"
                  className="inline-flex w-full items-center justify-center rounded-full bg-[#111111] px-6 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
                >
                  Compare plans →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
