import Link from "next/link";
import {
  Briefcase,
  Clock,
  Receipt,
  Settings,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const QUICK_LINKS = [
  {
    href: "/deals",
    title: "Your Brand Deals",
    description:
      "Track whose turn it is—Your Turn vs. Waiting on Brand—and What You Promised to Post.",
    icon: Briefcase,
    badge: "bg-[#EFF6FF] text-[#3B82F6]",
  },
  {
    href: "/contracts",
    title: "Check My Contract",
    description:
      "Upload any brand PDF for plain-English flags on forever ad rights or late-pay clauses.",
    icon: ShieldCheck,
    badge: "bg-[#FEE2E2] text-[#EF4444]",
  },
  {
    href: "/invoices",
    title: "Waiting to Get Paid",
    description:
      "Send PDF invoices with your own payout link and track gentle overdue reminders.",
    icon: Receipt,
    badge: "bg-[#FEF3C7] text-[#F59E0B]",
  },
  {
    href: "/ad-rights",
    title: "When Brands Must Stop Running Your Ad",
    description:
      "Keep an eye on paid Ad Rights end dates and category exclusivity windows.",
    icon: Clock,
    badge: "bg-[#FEF3C7] text-[#F59E0B]",
  },
  {
    href: "/media-kit",
    title: "Live Media Kit",
    description:
      "Share your live /kit link with updated channel stats and rate packages.",
    icon: Sparkles,
    badge: "bg-[#D1FAE5] text-[#10B981]",
  },
  {
    href: "/settings",
    title: "Save Your Payout Link",
    description:
      "Add your PayPal, Stripe, bank, or UPI info once so every invoice keeps 0% commission.",
    icon: Settings,
    badge: "bg-[#EFF6FF] text-[#2563EB]",
  },
] as const;

export default function OverviewPage() {
  return (
    <div className="space-y-6">
      <div className="card-soft p-6 sm:p-8">
        <span className="inline-flex rounded-full bg-[#EFF6FF] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#2563EB]">
          YOUR WORKSPACE
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
          Welcome to your Fullcut desk
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#64646A]">
          Start by adding your payout details in Settings so every invoice
          prints your direct link—with 0% cut taken by Fullcut.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="card-soft group flex flex-col justify-between p-6 transition-transform hover:-translate-y-0.5"
            >
              <div>
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${item.badge}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <h2 className="mt-4 text-base font-bold tracking-[-0.02em] text-[#111111] group-hover:text-[#2563EB]">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64646A]">
                  {item.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
