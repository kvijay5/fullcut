import Link from "next/link";
import { Sparkles } from "lucide-react";

export default function MediaKitPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
          Live Media Kit
        </h1>
        <p className="mt-1 text-sm text-[#64646A]">
          Share one clean link with your bio, live channel stats, and sponsorship
          packages.
        </p>
      </div>

      <div className="card-soft flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D1FAE5] text-[#10B981]">
          <Sparkles className="h-6 w-6" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-lg font-bold text-[#111111]">
          Claim your custom /kit link
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64646A]">
          Pick your clean handle in Settings today. Full media kit editing,
          Studio Light &amp; Editorial Dark themes, and live YouTube sync arrive
          next.
        </p>
        <Link
          href="/settings"
          className="mt-6 inline-flex items-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
        >
          Choose your /kit link
        </Link>
      </div>
    </div>
  );
}
