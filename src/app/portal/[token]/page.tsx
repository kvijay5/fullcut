import { Suspense } from "react";
import { BrandPortalClient } from "@/components/portal/brand-portal-client";

async function PortalContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <BrandPortalClient token={token} />;
}

export default function BrandPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] text-sm text-[#64646A]">
          Loading Brand Approval Link...
        </div>
      }
    >
      <PortalContent params={params} />
    </Suspense>
  );
}
