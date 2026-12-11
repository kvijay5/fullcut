import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-4 py-16 text-[#111111]">
      <div className="w-full max-w-md rounded-[28px] border border-[#111111]/12 bg-white p-8 text-center shadow-[0_20px_60px_rgba(15,23,42,0.06)] sm:p-10">
        <div className="mx-auto mb-5 flex w-fit items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid h-8 w-8 grid-cols-2 grid-rows-2 gap-0.5 rounded-lg bg-[#111111] p-1.5"
          >
            <span className="rounded-[2px] bg-[#FDE047]" />
            <span className="rounded-[2px] bg-[#FF6B4A]" />
            <span className="rounded-[2px] bg-[#2DD4BF]" />
            <span className="rounded-[2px] bg-[#F472B6]" />
          </span>
          <span className="text-lg font-extrabold tracking-[-0.03em]">
            Fullcut
          </span>
        </div>

        <span className="inline-flex rounded-full border border-[#111111] bg-[#FAF9F6] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.08em]">
          404 • PAGE NOT FOUND
        </span>

        <h1 className="mt-5 text-3xl font-extrabold tracking-[-0.03em]">
          We couldn&apos;t find that page.
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-[#64646A]">
          The link might have moved, expired, or been mistyped. Head back home
          or explore Maya&apos;s interactive workspace.
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Fullcut</span>
          </Link>

          <Link
            href="/demo"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#111111]/20 bg-white px-5 py-3 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Try live demo</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
