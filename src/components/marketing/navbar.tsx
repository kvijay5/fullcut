"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
  { href: "/#demo-desk", label: "Try live demo" },
] as const;

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#111111]/10 bg-[#FAF9F6]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[#111111] transition-opacity hover:opacity-80"
        >
          <span
            aria-hidden="true"
            className="grid h-7 w-7 grid-cols-2 grid-rows-2 gap-0.5 rounded-lg bg-[#111111] p-1"
          >
            <span className="rounded-[2px] bg-[#FDE047]" />
            <span className="rounded-[2px] bg-[#FAF9F6]" />
            <span className="rounded-[2px] bg-[#FF6B4A]" />
            <span className="rounded-[2px] bg-[#2DD4BF]" />
          </span>
          <span className="text-lg font-extrabold tracking-[-0.03em]">
            Fullcut
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#64646A] transition-colors hover:text-[#111111]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-transform hover:-translate-y-0.5 hover:bg-[#111111]/90"
          >
            Start free <span aria-hidden="true">→</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#111111]/15 bg-white text-[#111111] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-[#111111]/10 bg-[#FAF9F6] px-4 py-4 md:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-3"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[#111111] hover:bg-black/5"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/pricing"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex items-center justify-center rounded-full bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Start free →
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
