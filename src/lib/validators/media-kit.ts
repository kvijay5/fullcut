import { z } from "zod";

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(500, "URL must be 500 characters or fewer.")
  .refine((val) => {
    if (val === "") return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Please enter a full URL starting with https:// or http://.")
  .optional()
  .default("");

export const ratePackageSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z
    .string()
    .trim()
    .min(2, "Package title must be at least 2 characters.")
    .max(80, "Package title must be 80 characters or fewer."),
  priceLabel: z
    .string()
    .trim()
    .min(1, "Please add a price (e.g., $1,200).")
    .max(40, "Price label must be 40 characters or fewer."),
  description: z.string().trim().max(300).default(""),
  deliverables: z.string().trim().max(200).default(""),
});

export type RatePackage = z.infer<typeof ratePackageSchema>;

export const pastCollabSchema = z.object({
  id: z.string().trim().min(1).max(80),
  brandName: z
    .string()
    .trim()
    .min(1, "Please enter the brand name.")
    .max(60, "Brand name must be 60 characters or fewer."),
  title: z
    .string()
    .trim()
    .min(2, "Campaign title must be at least 2 characters.")
    .max(100, "Campaign title must be 100 characters or fewer."),
  format: z.string().trim().max(50).default("YouTube Integration"),
  accentColor: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^#[0-9a-fA-F]{6}$/.test(val),
      "Choose a valid hex accent color."
    )
    .optional()
    .default("#FDE047"),
  imageUrl: optionalHttpUrlSchema,
  link: optionalHttpUrlSchema,
});

export type PastCollab = z.infer<typeof pastCollabSchema>;

export const statsSnapshotSchema = z.object({
  subscribers: z.number().nonnegative().optional(),
  avgViewsLast10: z.number().nonnegative().optional(),
  totalViews: z.number().nonnegative().optional(),
  channelTitle: z.string().trim().max(120).optional(),
  channelAvatar: z.string().trim().max(500).optional(),
  instagramFollowers: z.string().trim().max(30).optional(),
  tiktokFollowers: z.string().trim().max(30).optional(),
  audienceSummary: z.string().trim().max(160).optional(),
});

export type StatsSnapshot = z.infer<typeof statsSnapshotSchema>;

export const updateMediaKitSchema = z.object({
  headline: z
    .string()
    .trim()
    .min(2, "Headline must be at least 2 characters.")
    .max(120, "Headline must be 120 characters or fewer."),
  bio: z
    .string()
    .trim()
    .min(10, "Bio should be at least 10 characters.")
    .max(1000, "Bio must be 1,000 characters or fewer."),
  nicheTags: z
    .array(z.string().trim().min(1).max(30))
    .max(8, "Keep niche tags to 8 or fewer."),
  theme: z.enum(["STUDIO_LIGHT", "EDITORIAL_DARK"]),
  youtubeHandle: z.string().trim().max(120).nullable().optional(),
  isPublished: z.boolean(),
  statsSnapshot: statsSnapshotSchema.optional(),
  ratePackages: z
    .array(ratePackageSchema)
    .max(8, "You can list up to 8 rate packages."),
  pastCollabs: z
    .array(pastCollabSchema)
    .max(12, "You can showcase up to 12 past collabs."),
});

export const kitInquirySchema = z.object({
  brandName: z
    .string()
    .trim()
    .min(1, "Please enter your brand or company name.")
    .max(80, "Brand name must be 80 characters or fewer."),
  contactName: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(80, "Name must be 80 characters or fewer."),
  contactEmail: z
    .string()
    .trim()
    .email("Please enter a valid work email address.")
    .max(200),
  budgetDollars: z
    .number()
    .nonnegative("Budget cannot be negative.")
    .max(10_000_000)
    .nullable()
    .optional(),
  projectIdea: z
    .string()
    .trim()
    .min(10, "Share a few more details about the campaign (at least 10 characters).")
    .max(1500, "Message must be 1,500 characters or fewer."),
});

export const portalReviewSchema = z
  .object({
    deliverableId: z.string().uuid("Invalid deliverable ID."),
    action: z.enum(["APPROVE", "REQUEST_CHANGES"]),
    reviewerEmail: z
      .string()
      .trim()
      .max(200)
      .refine(
        (val) => val === "" || z.string().email().safeParse(val).success,
        "Please enter a valid email address."
      )
      .optional(),
    feedback: z.string().trim().max(1200).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.action === "REQUEST_CHANGES" &&
      (!data.feedback || data.feedback.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["feedback"],
        message:
          "Please share what you'd like changed (at least 5 characters).",
      });
    }
  });
