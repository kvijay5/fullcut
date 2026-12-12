import { Suspense } from "react";
import { connection } from "next/server";
import {
  SettingsClient,
  type PayoutInstructionsData,
} from "@/components/settings/settings-client";
import { requireUser } from "@/lib/auth";

function parsePayoutInstructions(raw: unknown): PayoutInstructionsData {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  return {
    paypalLink: typeof obj.paypalLink === "string" ? obj.paypalLink : "",
    stripeLink: typeof obj.stripeLink === "string" ? obj.stripeLink : "",
    bankDetails: typeof obj.bankDetails === "string" ? obj.bankDetails : "",
    upiId: typeof obj.upiId === "string" ? obj.upiId : "",
    notes: typeof obj.notes === "string" ? obj.notes : "",
  };
}

async function SettingsContent() {
  await connection();
  const user = await requireUser();

  return (
    <SettingsClient
      initialUser={{
        id: user.id,
        name: user.name,
        email: user.email,
        handle: user.handle,
        planTier: user.planTier,
        subscriptionStatus: user.subscriptionStatus,
        hasBillingCustomer: Boolean(user.billingCustomerId),
        aiCreditsUsedMonth: user.aiCreditsUsedMonth,
        defaultCurrency: user.defaultCurrency,
        defaultPaymentDays: user.defaultPaymentDays,
        payoutInstructions: parsePayoutInstructions(user.payoutInstructions),
      }}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="card-soft p-8 text-sm text-[#64646A]">
          Loading your settings...
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
