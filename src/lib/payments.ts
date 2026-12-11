import DodoPayments from "dodopayments";
import type { UnwrapWebhookEvent } from "dodopayments/resources/webhooks/webhooks";
import type { PlanTier, User } from "@/generated/prisma/client";

export type PaidPlanTier = Extract<PlanTier, "FOUNDING" | "PRO">;

export class PaymentServiceError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "PaymentServiceError";
    this.status = status;
  }
}

function getDodoApiKey(): string | null {
  const key = (
    process.env.DODO_API_KEY ||
    process.env.DODO_PAYMENTS_API_KEY ||
    ""
  ).trim();
  if (!key || key === "your-dodo-api-key") return null;
  return key;
}

function getDodoWebhookSecret(): string | null {
  const secret = (
    process.env.DODO_WEBHOOK_SECRET ||
    process.env.DODO_PAYMENTS_WEBHOOK_KEY ||
    ""
  ).trim();
  if (!secret || secret === "your-dodo-webhook-secret") return null;
  return secret;
}

function getDodoEnvironment(apiKey: string): "test_mode" | "live_mode" {
  const explicit = process.env.DODO_ENVIRONMENT?.trim();
  if (explicit === "test_mode" || explicit === "live_mode") {
    return explicit;
  }
  return apiKey.startsWith("dodo_test_") ? "test_mode" : "live_mode";
}

function getProductIdForPlan(plan: PaidPlanTier): string | null {
  const raw =
    plan === "FOUNDING"
      ? process.env.DODO_FOUNDING_PRODUCT_ID
      : process.env.DODO_PRO_PRODUCT_ID;
  const trimmed = raw?.trim() || "";
  if (
    !trimmed ||
    trimmed === "pdt_pro_example" ||
    trimmed === "pdt_founding_example"
  ) {
    return null;
  }
  return trimmed;
}

export function isDodoConfigured(): boolean {
  return Boolean(
    getDodoApiKey() &&
      (getProductIdForPlan("FOUNDING") || getProductIdForPlan("PRO"))
  );
}

function createDodoClient(): DodoPayments {
  const apiKey = getDodoApiKey();
  if (!apiKey) {
    throw new PaymentServiceError(
      503,
      "Online upgrades are being finalized right now. Reach out via Contact to claim a Founding Creator spot directly!"
    );
  }

  return new DodoPayments({
    bearerToken: apiKey,
    webhookKey: getDodoWebhookSecret(),
    environment: getDodoEnvironment(apiKey),
  });
}

export async function createDodoCheckoutSession({
  user,
  plan,
}: {
  user: User;
  plan: PaidPlanTier;
}): Promise<{ sessionId: string; checkoutUrl: string }> {
  const productId = getProductIdForPlan(plan);
  if (!productId) {
    throw new PaymentServiceError(
      503,
      "Online upgrades are being finalized right now. Reach out via Contact to claim a Founding Creator spot directly!"
    );
  }

  const client = createDodoClient();
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  try {
    const session = await client.checkoutSessions.create({
      product_cart: [{ product_id: productId, quantity: 1 }],
      customer: {
        email: user.email,
        name: user.name || user.handle,
      },
      return_url: `${appUrl}/settings?tab=billing&billing=success`,
      metadata: {
        userId: user.id,
        planTier: plan,
      },
    });

    if (!session.checkout_url) {
      throw new PaymentServiceError(
        503,
        "Could not start the checkout session right now. Please try again in a moment."
      );
    }

    return {
      sessionId: session.session_id,
      checkoutUrl: session.checkout_url,
    };
  } catch (error) {
    if (error instanceof PaymentServiceError) throw error;
    console.error("[Fullcut Dodo Checkout] Failed:", error);
    throw new PaymentServiceError(
      503,
      "Could not reach our payment provider right now. Please try again in a moment."
    );
  }
}

export async function createDodoPortalSession(
  customerId: string
): Promise<{ portalUrl: string }> {
  const client = createDodoClient();

  try {
    const portal = await client.customers.customerPortal.create(customerId, {
      send_email: false,
    });

    if (!portal.link) {
      throw new PaymentServiceError(
        503,
        "Could not open your billing portal right now."
      );
    }

    return { portalUrl: portal.link };
  } catch (error) {
    if (error instanceof PaymentServiceError) throw error;
    console.error("[Fullcut Dodo Portal] Failed:", error);
    throw new PaymentServiceError(
      503,
      "Could not reach your billing portal right now. Please try again shortly."
    );
  }
}

export interface VerifiedDodoWebhook {
  webhookId: string;
  eventType: UnwrapWebhookEvent["type"];
  data: UnwrapWebhookEvent["data"];
}

export function verifyDodoWebhook(
  rawBody: string,
  headers: Headers
): VerifiedDodoWebhook {
  const webhookSecret = getDodoWebhookSecret();
  if (!webhookSecret) {
    throw new PaymentServiceError(
      503,
      "Webhook secret is not configured."
    );
  }

  const webhookId = headers.get("webhook-id")?.trim();
  const webhookSignature = headers.get("webhook-signature")?.trim();
  const webhookTimestamp = headers.get("webhook-timestamp")?.trim();

  if (!webhookId || !webhookSignature || !webhookTimestamp) {
    throw new PaymentServiceError(401, "Invalid webhook signature");
  }

  const client = new DodoPayments({
    bearerToken: getDodoApiKey() ?? "webhook-verifier",
    webhookKey: webhookSecret,
    environment: "test_mode",
  });

  try {
    const event = client.webhooks.unwrap(rawBody, {
      headers: {
        "webhook-id": webhookId,
        "webhook-signature": webhookSignature,
        "webhook-timestamp": webhookTimestamp,
      },
      key: webhookSecret,
    });

    return {
      webhookId,
      eventType: event.type,
      data: event.data,
    };
  } catch {
    throw new PaymentServiceError(401, "Invalid webhook signature");
  }
}
