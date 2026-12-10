import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refunds", label: "Refunds" },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-[#111111]/10 bg-[#FAF9F6]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-[#111111]"
            >
              <span
                aria-hidden="true"
                className="grid h-6 w-6 grid-cols-2 grid-rows-2 gap-0.5 rounded-md bg-[#111111] p-1"
              >
                <span className="rounded-[1.5px] bg-[#FDE047]" />
                <span className="rounded-[1.5px] bg-[#FAF9F6]" />
                <span className="rounded-[1.5px] bg-[#FF6B4A]" />
                <span className="rounded-[1.5px] bg-[#2DD4BF]" />
              </span>
              <span className="text-base font-extrabold tracking-[-0.03em]">
                Fullcut
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-[#64646A]">
              One calm home for your brand deals, plain-English contract
              checks, live media kit, and invoice reminders. Built for solo
              YouTubers and UGC creators—with 0% cut on what you earn.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-3"
          >
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#64646A] transition-colors hover:text-[#111111]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#111111]/10 pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
            0% COMMISSION · DIRECT CREATOR PAYOUTS · BUILT FOR SOLO CREATORS
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
            © 2026 FULLCUT
          </p>
        </div>
      </div>
    </footer>
  );
}
