import Link from "next/link";
import { Clock } from "lucide-react";

export default function AdRightsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
          When Brands Must Stop Running Your Ad
        </h1>
        <p className="mt-1 text-sm text-[#64646A]">
          Keep track of Ad Rights expiry dates and category exclusivity windows.
        </p>
      </div>

      <div className="card-soft flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#F59E0B]">
          <Clock className="h-6 w-6" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-lg font-bold text-[#111111]">
          Never lose track of paid Ad Rights
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64646A]">
          As you add brand deals and contract terms, Fullcut tracks when paid
          usage ends so you can either remind the brand to pause ads or offer a
          paid renewal.
        </p>
        <Link
          href="/deals"
          className="mt-6 inline-flex items-center rounded-xl bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          Go to Your Brand Deals
        </Link>
      </div>
    </div>
  );
}
