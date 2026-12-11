import { z } from "zod";

export const DEAL_STAGE_VALUES = [
  "INQUIRY",
  "TALKING",
  "SIGNED",
  "MAKING",
  "SENT",
  "INVOICED",
  "PAID",
  "LOST",
] as const;

export const TURN_OWNER_VALUES = ["CREATOR", "BRAND"] as const;

export const AD_RIGHTS_VALUES = [
  "ORGANIC_ONLY",
  "PAID_ADS",
  "FOREVER",
] as const;

export const CURRENCY_VALUES = [
  "USD",
  "INR",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
] as const;

export const DELIVERABLE_PLATFORM_VALUES = [
  "YouTube",
  "Instagram",
  "TikTok",
  "Podcast",
  "UGC",
  "Newsletter",
  "Other",
] as const;

export const DELIVERABLE_STATUS_VALUES = [
  "TODO",
  "SENT_FOR_REVIEW",
  "CHANGES_ASKED",
  "APPROVED",
  "POSTED",
] as const;

const optionalDateSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || !Number.isNaN(new Date(val).getTime()),
    "Please choose a valid date."
  )
  .nullable()
  .optional();

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500, "Link must be 500 characters or fewer.")
  .refine((val) => {
    if (val === "") return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Please enter a full link starting with https:// or http://.")
  .nullable()
  .optional();

const optionalEmailSchema = z
  .string()
  .trim()
  .max(200)
  .refine(
    (val) => val === "" || z.string().email().safeParse(val).success,
    "Please enter a valid contact email."
  )
  .nullable()
  .optional();

export const initialDeliverableSchema = z.object({
  platform: z.enum(DELIVERABLE_PLATFORM_VALUES).default("YouTube"),
  title: z
    .string()
    .trim()
    .min(2, "Deliverable title must be at least 2 characters.")
    .max(140, "Deliverable title must be 140 characters or fewer."),
  dueDate: optionalDateSchema,
});

export const createDealSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Please enter a short deal title (at least 2 characters).")
    .max(120, "Deal title must be 120 characters or fewer."),
  brandName: z
    .string()
    .trim()
    .min(1, "Please enter the brand name.")
    .max(80, "Brand name must be 80 characters or fewer."),
  contactName: z.string().trim().max(80).nullable().optional(),
  contactEmail: optionalEmailSchema,
  stage: z.enum(DEAL_STAGE_VALUES).default("INQUIRY"),
  turnOwner: z.enum(TURN_OWNER_VALUES).default("CREATOR"),
  amountDollars: z
    .number({ message: "Please enter a valid deal amount." })
    .min(0, "Deal amount cannot be negative.")
    .max(10_000_000, "Deal amount is too large.")
    .default(0),
  currency: z.enum(CURRENCY_VALUES).default("USD"),
  paymentTermsDays: z
    .number()
    .int("Payment days must be a whole number.")
    .min(1, "Payment days must be at least 1.")
    .max(120, "Payment days must be 120 or fewer.")
    .default(30),
  agreedSummary: z.string().trim().max(1000).nullable().optional(),
  nextActionNote: z.string().trim().max(300).nullable().optional(),
  stageDueDate: optionalDateSchema,
  adRightsType: z.enum(AD_RIGHTS_VALUES).default("ORGANIC_ONLY"),
  adRightsExpiryDate: optionalDateSchema,
  exclusivityNotes: z.string().trim().max(400).nullable().optional(),
  exclusivityExpiryDate: optionalDateSchema,
  deliverables: z.array(initialDeliverableSchema).max(20).optional(),
});

export const updateDealSchema = createDealSchema.partial().extend({
  brandId: z.string().uuid().optional(),
});

export const createDeliverableSchema = z.object({
  platform: z.enum(DELIVERABLE_PLATFORM_VALUES).default("YouTube"),
  title: z
    .string()
    .trim()
    .min(2, "Deliverable title must be at least 2 characters.")
    .max(140, "Deliverable title must be 140 characters or fewer."),
  dueDate: optionalDateSchema,
  draftUrl: optionalUrlSchema,
  liveUrl: optionalUrlSchema,
  status: z.enum(DELIVERABLE_STATUS_VALUES).default("TODO"),
});

export const updateDeliverableSchema = createDeliverableSchema.partial();

export function parseOptionalDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized =
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00.000Z` : trimmed;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
