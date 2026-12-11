import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  createDodoPortalSession,
  PaymentServiceError,
} from "@/lib/payments";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to manage your subscription." },
      { status: 401 }
    );
  }

  if (!user.billingCustomerId) {
    return NextResponse.json(
      { error: "No active billing profile found yet." },
      { status: 400 }
    );
  }

  try {
    const { portalUrl } = await createDodoPortalSession(user.billingCustomerId);
    return NextResponse.json({ portalUrl });
  } catch (error) {
    if (error instanceof PaymentServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("[Fullcut Billing Portal] Failed:", error);
    return NextResponse.json(
      { error: "Could not open the billing portal right now." },
      { status: 500 }
    );
  }
}
