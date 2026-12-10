import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function ContractsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
          Check My Contract
        </h1>
        <p className="mt-1 text-sm text-[#64646A]">
          Upload any sponsorship PDF to spot risky clauses in plain English.
        </p>
      </div>

      <div className="card-soft flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#EF4444]">
          <ShieldCheck className="h-6 w-6" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-lg font-bold text-[#111111]">
          Private PDF contract checks live here
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64646A]">
          Every contract PDF is stored in a private bucket visible only to you,
          and checked for forever Ad Rights, late-pay traps, and exclusivity
          limits (informational guide, not legal advice).
        </p>
        <Link
          href="/settings"
          className="mt-6 inline-flex items-center rounded-xl bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          Check monthly scan credits
        </Link>
      </div>
    </div>
  );
}
