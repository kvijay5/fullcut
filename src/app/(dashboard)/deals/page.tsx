import Link from "next/link";
import { Briefcase, Plus } from "lucide-react";

export default function DealsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
            Your Brand Deals
          </h1>
          <p className="mt-1 text-sm text-[#64646A]">
            See every deal clearly sorted by Your Turn vs. Waiting on Brand.
          </p>
        </div>
      </div>

      <div className="card-soft flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
          <Briefcase className="h-6 w-6" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-lg font-bold text-[#111111]">
          Your deal board is ready for your first brand
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64646A]">
          Soon you&apos;ll be able to paste any brand DM or email to auto-fill
          What You Promised to Post, Brand Approval Links, and payout tracking.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            <span>Set up payout details first</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
