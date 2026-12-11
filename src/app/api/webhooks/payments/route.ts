import { NextRequest, NextResponse } from "next/server";
import type { PlanTier, User } from "@/generated/prisma/client";
import {
  PaymentServiceError,
  verifyDodoWebhook,
} from "@/lib/payments";
import { prisma } from "@/lib/prisma";

interface WebhookDataShape {
  metadata?: Record<string, string>;
  customer?: {
    customer_id?: string;
    email?: string;
  };
  subscription_id?: string | null;
  subscription_ids?: string[];
  product_id?: string | null;
  product_cart?: Array<{ product_id?: string }> | null;
  status?: string | null;
}

function asRecord(value: unknown): WebhookDataShape {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as WebhookDataShape;
}

function resolveTierFromPayload(data: WebhookDataShape): PlanTier | null {
  const metaTier = data.metadata?.planTier?.toUpperCase();
  if (metaTier === "FOUNDING" || metaTier === "PRO") {
    return metaTier;
  }

  const productId =
    data.product_id || data.product_cart?.[0]?.product_id || null;

  if (productId) {
    if (
      process.env.DODO_FOUNDING_PRODUCT_ID &&
      productId === process.env.DODO_FOUNDING_PRODUCT_ID.trim()
    ) {
      return "FOUNDING";
    }
    if (
      process.env.DODO_PRO_PRODUCT_ID &&
      productId === process.env.DODO_PRO_PRODUCT_ID.trim()
    ) {
      return "PRO";
    }
  }

  return null;
}

async function resolveTargetUser(data: WebhookDataShape): Promise<User | null> {
  const metaUserId = data.metadata?.userId?.trim();
  if (metaUserId) {
    const byId = await prisma.user.findUnique({ where: { id: metaUserId } });
    if (byId) return byId;
  }

  const customerId = data.customer?.customer_id?.trim();
  if (customerId) {
    const byCustomer = await prisma.user.findFirst({
      where: { billingCustomerId: customerId },
    });
    if (byCustomer) return byCustomer;
  }

  const customerEmail = data.customer?.email?.trim().toLowerCase();
  if (customerEmail) {
    const byEmail = await prisma.user.findUnique({
      where: { email: customerEmail },
    });
    if (byEmail) return byEmail;
  }

  return null;
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();

  let verified: ReturnType<typeof verifyDodoWebhook>;
  try {
    verified = verifyDodoWebhook(rawBody, request.headers);
  } catch (error) {
    if (error instanceof PaymentServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 401 }
    );
  }

  const { webhookId, eventType } = verified;

  try {
    const existingEvent = await prisma.webhookEvent.findUnique({
      where: { id: webhookId },
    });

    if (existingEvent) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    const data = asRecord(verified.data);
    const targetUser = await resolveTargetUser(data);
    const resolvedTier = resolveTierFromPayload(data);
    const targetTier: PlanTier =
      resolvedTier === "FOUNDING" || resolvedTier === "PRO"
        ? resolvedTier
        : "PRO";
    const customerId = data.customer?.customer_id?.trim() || null;
    const subscriptionId =
      data.subscription_id?.trim() ||
      data.subscription_ids?.[0]?.trim() ||
      null;

    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          id: webhookId,
          provider: "dodo",
          eventType,
        },
      });

      if (!targetUser) {
        return;
      }

      if (
        eventType === "subscription.active" ||
        eventType === "subscription.renewed" ||
        eventType === "subscription.plan_changed" ||
        (eventType === "subscription.updated" && data.status === "active")
      ) {
        await tx.user.update({
          where: { id: targetUser.id },
          data: {
            planTier: targetTier,
            subscriptionStatus: "active",
            ...(customerId ? { billingCustomerId: customerId } : {}),
            ...(subscriptionId ? { subscriptionId } : {}),
          },
        });
        return;
      }

      if (eventType === "payment.succeeded") {
        const isSubscriptionPayment = Boolean(
          subscriptionId || resolvedTier !== null
        );
        if (isSubscriptionPayment) {
          await tx.user.update({
            where: { id: targetUser.id },
            data: {
              planTier: targetTier,
              subscriptionStatus: "active",
              ...(customerId ? { billingCustomerId: customerId } : {}),
              ...(subscriptionId ? { subscriptionId } : {}),
            },
          });
        }
        return;
      }

      if (
        eventType === "subscription.past_due" ||
        eventType === "subscription.on_hold" ||
        eventType === "subscription.paused"
      ) {
        await tx.user.update({
          where: { id: targetUser.id },
          data: {
            subscriptionStatus: eventType.replace("subscription.", ""),
            ...(customerId ? { billingCustomerId: customerId } : {}),
            ...(subscriptionId ? { subscriptionId } : {}),
          },
        });
        return;
      }

      if (
        eventType === "subscription.cancelled" ||
        eventType === "subscription.expired" ||
        eventType === "subscription.failed"
      ) {
        await tx.user.update({
          where: { id: targetUser.id },
          data: {
            planTier: "FREE",
            subscriptionStatus: eventType.replace("subscription.", ""),
            ...(customerId ? { billingCustomerId: customerId } : {}),
          },
        });
        return;
      }

      if (eventType === "subscription.updated" && data.status) {
        await tx.user.update({
          where: { id: targetUser.id },
          data: {
            subscriptionStatus: data.status,
            ...(customerId ? { billingCustomerId: customerId } : {}),
            ...(subscriptionId ? { subscriptionId } : {}),
          },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const isUniqueConflict =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002";

    if (isUniqueConflict) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    console.error("[Fullcut Dodo Webhook] Processing failed:", error);
    return NextResponse.json(
      { error: "Could not process webhook event." },
      { status: 500 }
    );
  }
}
