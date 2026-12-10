"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  ChevronDown,
  Clock,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { HelpModal } from "@/components/dashboard/help-modal";

export interface DashboardShellUser {
  id: string;
  name: string | null;
  email: string;
  handle: string;
  avatarUrl: string | null;
  planTier: "FREE" | "FOUNDING" | "PRO";
}

interface DashboardShellProps {
  user: DashboardShellUser;
  children: ReactNode;
}

const PRIMARY_NAV = [
  { href: "/overview", label: "Home", icon: LayoutGrid },
  { href: "/deals", label: "Brand Deals", icon: Briefcase },
  { href: "/contracts", label: "Check Contract", icon: ShieldCheck },
  { href: "/invoices", label: "Invoices", icon: Receipt },
  { href: "/ad-rights", label: "Ad Rights", icon: Clock },
  { href: "/media-kit", label: "Media Kit", icon: Sparkles },
] as const;

function getInitials(name: string | null, email: string): string {
  const source = (name || email).trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function getPlanLabel(tier: DashboardShellUser["planTier"]): {
  text: string;
  className: string;
} {
  if (tier === "FOUNDING") {
    return {
      text: "FOUNDING",
      className: "bg-[#FEF3C7] text-[#B45309]",
    };
  }
  if (tier === "PRO") {
    return {
      text: "PRO",
      className: "bg-[#D1FAE5] text-[#047857]",
    };
  }
  return {
    text: "FREE",
    className: "bg-[#EFF6FF] text-[#2563EB]",
  };
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [formattedDate, setFormattedDate] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const formatted = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date());
    const parts = formatted.split(" ");
    const display =
      parts.length === 3 ? `${parts[0]} ${parts[1]}, ${parts[2]}` : formatted;

    const timer = window.setTimeout(() => {
      setFormattedDate(display);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function isNavActive(href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/deals?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/deals");
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setMenuOpen(false);
      router.push("/login");
      router.refresh();
    }
  }

  const planBadge = getPlanLabel(user.planTier);
  const displayName = user.name || user.email.split("@")[0] || "Creator";
  const initials = getInitials(user.name, user.email);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between px-4 py-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <Link
            href="/overview"
            onClick={() => setMobileNavOpen(false)}
            className="inline-flex items-center gap-2.5 text-[#111111]"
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

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#64646A] hover:bg-[#F4F6FA] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? "bg-[#EFF6FF] font-semibold text-[#2563EB]"
                    : "font-medium text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1 border-t border-slate-100 pt-4">
        <Link
          href="/settings"
          onClick={() => setMobileNavOpen(false)}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
            isNavActive("/settings")
              ? "bg-[#EFF6FF] font-semibold text-[#2563EB]"
              : "font-medium text-[#64646A] hover:bg-[#F4F6FA] hover:text-[#111111]"
          }`}
        >
          <Settings className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
          <span>Settings</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            setHelpOpen(true);
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#64646A] transition-colors hover:bg-[#F4F6FA] hover:text-[#111111]"
        >
          <LifeBuoy className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
          <span>Need Help?</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#111111]">
      {/* Desktop fixed sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#111111]/30 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-[232px] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main area */}
      <div className="flex min-h-screen flex-col lg:pl-[232px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-[#F4F6FA]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#111111] shadow-[0_8px_30px_rgba(15,23,42,0.04)] lg:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.8} />
            </button>

            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden w-full max-w-sm sm:block"
            >
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64646A]"
                strokeWidth={1.8}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search deals or brands..."
                aria-label="Search deals or brands"
                className="h-10 w-full rounded-full bg-white pl-10 pr-4 text-sm text-[#111111] shadow-[0_8px_30px_rgba(15,23,42,0.04)] placeholder:text-[#64646A]/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
              />
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {formattedDate ? (
              <span className="hidden font-mono text-xs uppercase tracking-[0.05em] text-[#64646A] md:inline-block">
                {formattedDate}
              </span>
            ) : null}

            <Link
              href="/deals?new=1"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.18)] transition-colors hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              <span>New Deal</span>
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-white py-1 pl-1.5 pr-3 shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#111111] font-mono text-xs font-medium text-white">
                  {initials}
                </span>
                <span
                  className={`hidden rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.05em] sm:inline-block ${planBadge.className}`}
                >
                  {planBadge.text}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64646A]" />
              </button>

              {menuOpen ? (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute right-0 z-40 mt-2 w-60 rounded-[20px] bg-white p-2 shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
                  >
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[#111111]">
                          {displayName}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${planBadge.className}`}
                        >
                          {planBadge.text}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#64646A]">
                        {user.email}
                      </p>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/settings"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#111111] hover:bg-[#F4F6FA]"
                      >
                        <Settings className="h-4 w-4 text-[#64646A]" />
                        <span>Settings &amp; payouts</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={signingOut}
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#EF4444] hover:bg-[#FEE2E2]/50 disabled:opacity-60"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-4 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <HelpModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        defaultName={displayName}
        defaultEmail={user.email}
      />
    </div>
  );
}
