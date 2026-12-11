import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toSafeHttpUrl } from "@/lib/safe-url";
import type { User } from "@/generated/prisma/client";

const RESERVED_HANDLES = new Set([
  "login",
  "demo",
  "pricing",
  "contact",
  "privacy",
  "terms",
  "refunds",
  "overview",
  "deals",
  "contracts",
  "invoices",
  "ad-rights",
  "media-kit",
  "settings",
  "api",
  "kit",
  "portal",
]);

const optionalPayoutLinkSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => val === "" || toSafeHttpUrl(val) !== null,
    "Please enter a valid payment link starting with https:// or http://."
  )
  .optional();

const payoutInstructionsSchema = z
  .object({
    paypalLink: optionalPayoutLinkSchema,
    stripeLink: optionalPayoutLinkSchema,
    bankDetails: z.string().trim().max(1000).optional(),
    upiId: z.string().trim().max(150).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .optional();

const settingsPatchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please enter your display name.")
    .max(80, "Name must be 80 characters or fewer."),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9][a-z0-9-]{2,29}$/,
      "Link name must be 3–30 lowercase letters, numbers, or hyphens (starting with a letter or number)."
    ),
  defaultCurrency: z.enum(["USD", "INR", "EUR", "GBP", "CAD", "AUD"]),
  defaultPaymentDays: z
    .number()
    .int("Payment days must be a whole number.")
    .min(1, "Payment days must be at least 1.")
    .max(120, "Payment days must be 120 or fewer."),
  payoutInstructions: payoutInstructionsSchema,
});

function serializeUserSettings(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    handle: user.handle,
    avatarUrl: user.avatarUrl,
    planTier: user.planTier,
    aiCreditsUsedMonth: user.aiCreditsUsedMonth,
    defaultCurrency: user.defaultCurrency,
    defaultPaymentDays: user.defaultPaymentDays,
    payoutInstructions: user.payoutInstructions,
  };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view your settings." },
      { status: 401 }
    );
  }

  return NextResponse.json({ user: serializeUserSettings(user) });
}

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to update your settings." },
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

  const parsed = settingsPatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Please check your settings fields." },
      { status: 400 }
    );
  }

  const { name, handle, defaultCurrency, defaultPaymentDays, payoutInstructions } =
    parsed.data;

  if (RESERVED_HANDLES.has(handle)) {
    return NextResponse.json(
      { error: "That link name is reserved—please pick another one." },
      { status: 400 }
    );
  }

  const existingWithHandle = await prisma.user.findFirst({
    where: {
      handle,
      NOT: { id: user.id },
    },
    select: { id: true },
  });

  if (existingWithHandle) {
    return NextResponse.json(
      { error: "That link name is already taken—try another one." },
      { status: 409 }
    );
  }

  const normalizedPayout = {
    paypalLink: payoutInstructions?.paypalLink ?? "",
    stripeLink: payoutInstructions?.stripeLink ?? "",
    bankDetails: payoutInstructions?.bankDetails ?? "",
    upiId: payoutInstructions?.upiId ?? "",
    notes: payoutInstructions?.notes ?? "",
  };

  try {
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        handle,
        defaultCurrency,
        defaultPaymentDays,
        payoutInstructions: normalizedPayout,
      },
    });

    return NextResponse.json({ user: serializeUserSettings(updatedUser) });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "That link name is already taken—try another one." },
        { status: 409 }
      );
    }

    console.error("[Fullcut Settings] Update failed:", error);
    return NextResponse.json(
      { error: "Could not save your settings right now. Please try again." },
      { status: 500 }
    );
  }
}
