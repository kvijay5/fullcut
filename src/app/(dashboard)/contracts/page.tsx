import { Suspense } from "react";
import { ContractsClient } from "@/components/contracts/contracts-client";

export default function ContractsPage() {
  return (
    <Suspense
      fallback={
        <div className="card-soft p-8 text-sm text-[#64646A]">
          Loading Check My Contract...
        </div>
      }
    >
      <ContractsClient />
    </Suspense>
  );
}
