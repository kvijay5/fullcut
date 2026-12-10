import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Refund Policy",
  description:
    "Our 14-day no-questions-asked refund policy for Fullcut creator subscriptions.",
};

export default function RefundsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="space-y-4">
        <span className="mono-pill bg-[#D1FAE5]">14-DAY GUARANTEE</span>
        <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-[#111111]">
          Refund Policy
        </h1>
        <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#64646A]">
          LAST UPDATED · DECEMBER 2026
        </p>
      </div>

      <div className="card-soft mt-8 space-y-8 border border-[#111111]/10 p-6 text-sm leading-relaxed text-[#64646A] sm:p-10 sm:text-base">
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            14-day no-questions-asked refunds
          </h2>
          <p>
            If you upgrade to Founding Creator ($9/mo) or Creator Pro ($19/mo)
            and decide within 14 days that Fullcut isn&apos;t the right fit for
            your workflow, we&apos;ll refund your payment in full—no long forms
            or guilt trips.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            How to ask for a refund
          </h2>
          <p>
            Send us a quick note through the{" "}
            <Link
              href="/contact"
              className="font-semibold text-[#111111] underline underline-offset-2"
            >
              Contact page
            </Link>{" "}
            using the email address on your Fullcut account, and choose{" "}
            <span className="font-semibold text-[#111111]">
              Billing or refund
            </span>
            . We process requests back to your original payment method within a
            few business days.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            Brand sponsorship payouts
          </h2>
          <p>
            Because Fullcut takes 0% commission and never holds sponsorship
            funds between brands and creators, sponsorship payments happen
            directly between you and the brand on your chosen payout method.
          </p>
        </section>
      </div>
    </article>
  );
}
