import { Suspense } from "react";
import { DealsClient } from "@/components/deals/deals-client";

export default function DealsPage() {
  return (
    <Suspense
      fallback={
        <div className="card-soft p-8 text-sm text-[#64646A]">
          Loading Your Brand Deals...
        </div>
      }
    >
      <DealsClient />
    </Suspense>
  );
}
