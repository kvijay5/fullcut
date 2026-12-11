import { Suspense } from "react";
import { InvoicesClient } from "@/components/invoices/invoices-client";

export default function InvoicesPage() {
  return (
    <Suspense
      fallback={
        <div className="card-soft p-8 text-sm text-[#64646A]">
          Loading Waiting to Get Paid...
        </div>
      }
    >
      <InvoicesClient />
    </Suspense>
  );
}
