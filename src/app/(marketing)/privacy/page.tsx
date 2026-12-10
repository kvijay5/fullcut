import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Fullcut handles your creator account, uploaded brand contracts, media kit info, and support messages.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="space-y-4">
        <span className="mono-pill bg-white">PLAIN-ENGLISH PRIVACY</span>
        <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-[#111111]">
          Privacy Policy
        </h1>
        <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#64646A]">
          LAST UPDATED · DECEMBER 2026
        </p>
      </div>

      <div className="card-soft mt-8 space-y-8 border border-[#111111]/10 p-6 text-sm leading-relaxed text-[#64646A] sm:p-10 sm:text-base">
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            1. Your deals and contracts stay yours
          </h2>
          <p>
            Fullcut stores the brand details, deal amounts, promised posts, and
            invoices you enter so your workspace works for you. We never sell
            your creator data, rate cards, or brand contacts to ad networks,
            talent agencies, or third-party brokers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            2. Private contract PDFs stay locked down
          </h2>
          <p>
            Any PDF you upload to Check My Contract is saved inside a private
            storage bucket that only your logged-in account can open through
            short-lived signed links. When you run a contract check, text is
            sent securely to our AI model solely to generate your plain-English
            report.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            3. What is public vs. private
          </h2>
          <p>
            Only the media kit profile you choose to publish (at{" "}
            <span className="font-mono text-xs text-[#111111]">
              /kit/yourhandle
            </span>
            ) and individual Brand Approval Links you explicitly share with a
            brand contact are viewable outside your dashboard.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
            4. Contact &amp; deletion requests
          </h2>
          <p>
            Want a copy of your data or want your account removed? Reach out
            anytime on our{" "}
            <Link
              href="/contact"
              className="font-semibold text-[#111111] underline underline-offset-2"
            >
              Contact page
            </Link>{" "}
            and we will take care of it promptly.
          </p>
        </section>
      </div>
    </article>
  );
}
