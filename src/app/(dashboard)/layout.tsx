import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { DashboardProviders } from "@/components/dashboard/providers";
import { DashboardShell } from "@/components/dashboard/shell";
import { requireUser } from "@/lib/auth";

async function AuthenticatedDashboard({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const user = await requireUser();

  return (
    <DashboardProviders>
      <DashboardShell
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          handle: user.handle,
          avatarUrl: user.avatarUrl,
          planTier: user.planTier,
        }}
      >
        {children}
      </DashboardShell>
    </DashboardProviders>
  );
}

export default function DashboardLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F4F6FA] text-sm font-medium text-[#64646A]">
          Loading your workspace...
        </div>
      }
    >
      <AuthenticatedDashboard>{children}</AuthenticatedDashboard>
    </Suspense>
  );
}
