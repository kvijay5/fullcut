import Link from "next/link";
import { Receipt } from "lucide-react";

export default function InvoicesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
          Waiting to Get Paid
        </h1>
        <p className="mt-1 text-sm text-[#64646A]">
          Create clean PDF invoices with your own payout link and polite
          follow-up reminders.
        </p>
      </div>

      <div className="card-soft flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#F59E0B]">
          <Receipt className="h-6 w-6" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-lg font-bold text-[#111111]">
          0% commission direct invoices
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64646A]">
          Fullcut never touches your brand payouts. Save your PayPal, Stripe,
          bank, or UPI details in Settings so they appear automatically on every
          invoice PDF.
        </p>
        <Link
          href="/settings"
          className="mt-6 inline-flex items-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
        >
          Add your payout instructions
        </Link>
      </div>
    </div>
  );
}
