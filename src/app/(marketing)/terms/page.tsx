import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Clear, plain-English terms for using Fullcut, including our 0% commission rule and Check My Contract disclaimer.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="space-y-4">
        <span className="mono-pill bg-white">PLAIN-ENGLISH TERMS</span>
        <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-[#111111]">
          Terms of Service
        </h1>
        <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#64646A]">
          LAST UPDATED · DECEMBER 2026
        </p>
      </div>

      <div className="card-soft mt-8 space-y-8 border border-[#111111]/10 p-6 text-sm leading-relaxed text-[#64646A] sm:p-10 sm:text-base">
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            1. 0% commission &amp; direct payouts
          </h2>
          <p>
            Fullcut provides software tools for managing brand deals, invoices,
            media kits, and contract reviews. Fullcut never acts as an escrow
            agent, marketplace, or payment processor for sponsorships—brands pay
            you directly using the payout details you place on your invoices.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            2. Check My Contract is not legal advice
          </h2>
          <p>
            Contract summaries and risk flags produced by Check My Contract are
            informational helpers meant to highlight common creator pitfalls in
            plain English. They are not legal advice and do not create an
            attorney-client relationship. Always consult a qualified lawyer for
            binding legal counsel.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            3. Subscriptions &amp; fair use
          </h2>
          <p>
            Paid subscriptions (Founding Creator and Creator Pro) are billed
            monthly through our Merchant of Record. You can cancel anytime, and
            eligible first-time purchases are covered by our{" "}
            <Link
              href="/refunds"
              className="font-semibold text-[#111111] underline underline-offset-2"
            >
              14-day refund policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            4. Questions
          </h2>
          <p>
            If anything in these terms feels unclear, write to us via our{" "}
            <Link
              href="/contact"
              className="font-semibold text-[#111111] underline underline-offset-2"
            >
              Contact page
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
