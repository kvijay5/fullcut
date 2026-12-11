import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import {
  createDodoCheckoutSession,
  PaymentServiceError,
} from "@/lib/payments";

const checkoutBodySchema = z.object({
  plan: z.enum(["FOUNDING", "PRO"]),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in first to upgrade your plan." },
      { status: 401 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send valid JSON in your request." },
      { status: 400 }
    );
  }

  const parsed = checkoutBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please choose Founding Creator or Creator Pro." },
      { status: 400 }
    );
  }

  const { plan } = parsed.data;

  if (user.planTier === plan && user.subscriptionStatus === "active") {
    return NextResponse.json(
      {
        error:
          "You're already on this plan! Use Manage Subscription to view invoices or make changes.",
      },
      { status: 409 }
    );
  }

  try {
    const { checkoutUrl } = await createDodoCheckoutSession({ user, plan });
    return NextResponse.json({ checkoutUrl });
  } catch (error) {
    if (error instanceof PaymentServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("[Fullcut Billing Checkout] Failed:", error);
    return NextResponse.json(
      { error: "Could not start checkout right now. Please try again." },
      { status: 500 }
    );
  }
}
