import { z } from "zod";

const optionalDateSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || !Number.isNaN(new Date(val).getTime()),
    "Please choose a valid due date."
  )
  .nullable()
  .optional();

export const createInvoiceSchema = z.object({
  dealId: z.string().uuid("Please choose a valid brand deal."),
  amountDollars: z
    .number({ message: "Please enter a valid invoice amount." })
    .min(0, "Invoice amount cannot be negative.")
    .max(10_000_000, "Invoice amount is too large.")
    .optional(),
  dueDate: optionalDateSchema,
  autoChaseEnabled: z.boolean().optional().default(false),
});

export const updateInvoiceSchema = z.object({
  status: z.enum(["DRAFT", "SENT", "LATE", "PAID"]).optional(),
  dueDate: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || !Number.isNaN(new Date(val).getTime()),
      "Please choose a valid due date."
    )
    .optional(),
  autoChaseEnabled: z.boolean().optional(),
});

export const sendInvoiceSchema = z.object({
  recipientEmail: z
    .string()
    .trim()
    .email("Please enter a valid brand email.")
    .optional()
    .or(z.literal("")),
  personalNote: z
    .string()
    .trim()
    .max(600, "Personal note must be 600 characters or fewer.")
    .optional(),
});
