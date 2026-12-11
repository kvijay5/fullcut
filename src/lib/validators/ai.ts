import { z } from "zod";

export const parseDmInputSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(15, "Paste a bit more of the DM or email so we can read the details.")
    .max(12000, "Message is too long—keep it under 12,000 characters."),
});

export const parsedDmDeliverableSchema = z.object({
  platform: z.string().trim().min(1).default("YouTube"),
  title: z.string().trim().min(1),
  dueDate: z.string().trim().nullable().optional(),
});

export const parsedDmDealSchema = z.object({
  brandName: z.string().trim().default(""),
  contactName: z.string().trim().nullable().optional(),
  contactEmail: z.string().trim().nullable().optional(),
  title: z.string().trim().min(1).default("Brand Sponsorship"),
  agreedSummary: z.string().trim().default(""),
  amountDollars: z.number().nonnegative().default(0),
  currency: z
    .enum(["USD", "INR", "EUR", "GBP", "CAD", "AUD"])
    .default("USD"),
  paymentTermsDays: z.number().int().min(1).max(120).default(30),
  adRightsType: z
    .enum(["ORGANIC_ONLY", "PAID_ADS", "FOREVER"])
    .default("ORGANIC_ONLY"),
  exclusivityNotes: z.string().trim().nullable().optional(),
  deliverables: z.array(parsedDmDeliverableSchema).default([]),
});

export type ParsedDmDeal = z.infer<typeof parsedDmDealSchema>;

export const contractFlagSchema = z.object({
  title: z.string().trim().min(1),
  severity: z.enum(["HIGH", "MEDIUM", "LOW"]),
  quoteFromContract: z.string().trim(),
  whatThisMeansInPlainEnglish: z.string().trim().min(1),
  politePushbackEmail: z.string().trim().min(1),
});

export const contractExtractedTermsSchema = z.object({
  pay: z.string().trim(),
  paymentTiming: z.string().trim(),
  adRights: z.string().trim(),
  exclusivity: z.string().trim(),
  revisions: z.string().trim(),
  killFee: z.string().trim(),
});

export const contractReportSchema = z.object({
  overallRisk: z.enum(["SAFE", "WATCH_OUT", "RISKY"]),
  plainSummary: z.string().trim().min(1),
  extractedTerms: contractExtractedTermsSchema,
  flags: z.array(contractFlagSchema),
});

export type ContractReport = z.infer<typeof contractReportSchema>;
export type ContractFlag = z.infer<typeof contractFlagSchema>;
export type ContractExtractedTerms = z.infer<
  typeof contractExtractedTermsSchema
>;

export const uploadUrlRequestSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, "Please choose a PDF file.")
    .max(160, "File name must be 160 characters or fewer."),
  fileSize: z
    .number()
    .int()
    .positive("PDF file appears to be empty.")
    .max(10 * 1024 * 1024, "PDF must be 10 MB or smaller."),
  mimeType: z.literal("application/pdf", {
    message: "Only PDF files are supported.",
  }),
});

export const analyzeContractRequestSchema = z.object({
  fileKey: z.string().trim().min(5).max(300),
  fileName: z.string().trim().min(1).max(160),
  dealId: z.string().uuid().optional().nullable(),
});
