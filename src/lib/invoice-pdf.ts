import React from "react";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { PlanTier } from "@/generated/prisma/client";
import { formatMoney, formatShortDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export interface PayoutRow {
  label: string;
  value: string;
}

export interface ParsedPayoutSummary {
  hasDetails: boolean;
  rows: PayoutRow[];
  textBlock: string;
}

export function formatPayoutSummary(
  payoutInstructions: unknown
): ParsedPayoutSummary {
  if (
    !payoutInstructions ||
    typeof payoutInstructions !== "object" ||
    Array.isArray(payoutInstructions)
  ) {
    return {
      hasDetails: false,
      rows: [],
      textBlock: "Please reply to this email for payment transfer details.",
    };
  }

  const record = payoutInstructions as Record<string, unknown>;
  const candidates: Array<{ key: string; label: string }> = [
    { key: "paypalLink", label: "PayPal" },
    { key: "stripeLink", label: "Stripe Link" },
    { key: "upiId", label: "UPI ID" },
    { key: "bankDetails", label: "Bank Transfer" },
    { key: "notes", label: "Payout Note" },
  ];

  const rows: PayoutRow[] = [];
  for (const field of candidates) {
    const raw = record[field.key];
    if (typeof raw === "string" && raw.trim().length > 0) {
      rows.push({ label: field.label, value: raw.trim() });
    }
  }

  if (rows.length === 0) {
    return {
      hasDetails: false,
      rows: [],
      textBlock: "Please reply to this email for payment transfer details.",
    };
  }

  return {
    hasDetails: true,
    rows,
    textBlock: rows.map((row) => `${row.label}: ${row.value}`).join("\n"),
  };
}

export async function generateNextInvoiceNumber(
  userId: string
): Promise<string> {
  const existing = await prisma.invoice.findMany({
    where: {
      userId,
      invoiceNumber: { startsWith: "FC-" },
    },
    select: { invoiceNumber: true },
  });

  let maxNum = 0;
  for (const row of existing) {
    const match = /^FC-(\d+)$/.exec(row.invoiceNumber);
    if (match) {
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > maxNum) {
        maxNum = value;
      }
    }
  }

  return `FC-${String(maxNum + 1).padStart(3, "0")}`;
}

export interface RenderInvoicePdfInput {
  invoiceNumber: string;
  issuedAt: Date | string;
  dueAt: Date | string;
  amountCents: number;
  currency: string;
  paymentTermsDays: number;
  creatorName: string;
  creatorEmail: string;
  planTier: PlanTier;
  brandName: string;
  brandContactName?: string | null;
  brandContactEmail?: string | null;
  dealTitle: string;
  agreedSummary?: string | null;
  deliverables: Array<{
    platform: string;
    title: string;
  }>;
  payoutInstructions: unknown;
}

const pdfStyles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#111111",
    backgroundColor: "#FFFFFF",
    paddingTop: 48,
    paddingBottom: 56,
    paddingHorizontal: 48,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 18,
  },
  creatorName: {
    fontFamily: "Helvetica-Bold",
    fontSize: 16,
    color: "#111111",
  },
  mutedText: {
    fontSize: 9.5,
    color: "#64646A",
    marginTop: 3,
  },
  invoiceTitleBlock: {
    alignItems: "flex-end",
  },
  invoiceHeading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 18,
    letterSpacing: 1.5,
    color: "#111111",
  },
  monoMeta: {
    fontFamily: "Courier",
    fontSize: 9.5,
    color: "#111111",
    marginTop: 4,
  },
  monoMuted: {
    fontFamily: "Courier",
    fontSize: 8.5,
    color: "#64646A",
    marginTop: 2,
  },
  section: {
    marginTop: 22,
  },
  sectionLabel: {
    fontFamily: "Courier",
    fontSize: 8.5,
    color: "#64646A",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  billToName: {
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
    color: "#111111",
  },
  tableHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#111111",
    paddingBottom: 6,
    marginTop: 8,
  },
  tableHeaderText: {
    fontFamily: "Courier",
    fontSize: 8.5,
    color: "#64646A",
    textTransform: "uppercase",
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingVertical: 10,
  },
  tableLeft: {
    flex: 1,
    paddingRight: 16,
  },
  itemTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    color: "#111111",
  },
  itemSub: {
    fontSize: 9,
    color: "#64646A",
    marginTop: 2,
  },
  tableAmount: {
    fontFamily: "Courier",
    fontSize: 10,
    color: "#111111",
    textAlign: "right",
  },
  totalStrip: {
    marginTop: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1.5,
    borderTopColor: "#111111",
    paddingTop: 12,
  },
  totalSubNote: {
    fontSize: 9,
    color: "#64646A",
    marginTop: 2,
  },
  totalRight: {
    alignItems: "flex-end",
  },
  totalLabel: {
    fontFamily: "Courier",
    fontSize: 8.5,
    color: "#64646A",
  },
  totalValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 18,
    color: "#111111",
    marginTop: 2,
  },
  payoutBox: {
    marginTop: 24,
    backgroundColor: "#FAF9F6",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    padding: 14,
  },
  payoutTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10.5,
    color: "#111111",
    marginBottom: 8,
  },
  payoutRow: {
    flexDirection: "row",
    marginBottom: 5,
  },
  payoutLabel: {
    fontFamily: "Courier",
    fontSize: 8.5,
    color: "#64646A",
    width: 100,
  },
  payoutValue: {
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: "#111111",
    flex: 1,
  },
  footer: {
    position: "absolute",
    bottom: 28,
    left: 48,
    right: 48,
    textAlign: "center",
    fontFamily: "Courier",
    fontSize: 8,
    color: "#94A3B8",
  },
});

const h = React.createElement;

export async function renderInvoicePdfBuffer(
  input: RenderInvoicePdfInput
): Promise<Buffer> {
  const formattedTotal = formatMoney(input.amountCents, input.currency);
  const payout = formatPayoutSummary(input.payoutInstructions);
  const issuedLabel = formatShortDate(input.issuedAt);
  const dueLabel = formatShortDate(input.dueAt);

  const lineItems =
    input.deliverables.length > 0
      ? input.deliverables.map((item, index) => ({
          key: `${item.platform}-${index}`,
          title: item.title,
          subtitle: item.platform,
          amountText: index === 0 ? formattedTotal : "Included",
        }))
      : [
          {
            key: "deal-summary",
            title: input.dealTitle,
            subtitle: input.agreedSummary?.trim() || "Brand sponsorship package",
            amountText: formattedTotal,
          },
        ];

  const doc = h(
    Document,
    {
      title: `Invoice ${input.invoiceNumber}`,
      author: input.creatorName,
    },
    h(
      Page,
      { size: "A4", style: pdfStyles.page },
      // Header
      h(
        View,
        { style: pdfStyles.headerRow },
        h(
          View,
          null,
          h(Text, { style: pdfStyles.creatorName }, input.creatorName),
          h(Text, { style: pdfStyles.mutedText }, input.creatorEmail)
        ),
        h(
          View,
          { style: pdfStyles.invoiceTitleBlock },
          h(Text, { style: pdfStyles.invoiceHeading }, "INVOICE"),
          h(Text, { style: pdfStyles.monoMeta }, input.invoiceNumber),
          h(Text, { style: pdfStyles.monoMuted }, `Issued: ${issuedLabel}`),
          h(Text, { style: pdfStyles.monoMuted }, `Due: ${dueLabel}`)
        )
      ),
      // Bill To
      h(
        View,
        { style: pdfStyles.section },
        h(Text, { style: pdfStyles.sectionLabel }, "BILL TO"),
        h(Text, { style: pdfStyles.billToName }, input.brandName),
        input.brandContactName
          ? h(Text, { style: pdfStyles.mutedText }, input.brandContactName)
          : null,
        input.brandContactEmail
          ? h(Text, { style: pdfStyles.mutedText }, input.brandContactEmail)
          : null,
        h(Text, { style: pdfStyles.mutedText }, `Campaign: ${input.dealTitle}`)
      ),
      // What Was Delivered Table
      h(
        View,
        { style: pdfStyles.section },
        h(Text, { style: pdfStyles.sectionLabel }, "WHAT WAS DELIVERED"),
        h(
          View,
          { style: pdfStyles.tableHeader },
          h(Text, { style: pdfStyles.tableHeaderText }, "DELIVERABLE"),
          h(Text, { style: pdfStyles.tableHeaderText }, "AMOUNT")
        ),
        ...lineItems.map((row) =>
          h(
            View,
            { key: row.key, style: pdfStyles.tableRow },
            h(
              View,
              { style: pdfStyles.tableLeft },
              h(Text, { style: pdfStyles.itemTitle }, row.title),
              h(Text, { style: pdfStyles.itemSub }, row.subtitle)
            ),
            h(Text, { style: pdfStyles.tableAmount }, row.amountText)
          )
        )
      ),
      // Total Strip
      h(
        View,
        { style: pdfStyles.totalStrip },
        h(
          View,
          null,
          h(
            Text,
            { style: pdfStyles.monoMeta },
            `Payment Terms: NET-${input.paymentTermsDays}`
          ),
          h(
            Text,
            { style: pdfStyles.totalSubNote },
            "Direct creator payment — 0% platform cut."
          )
        ),
        h(
          View,
          { style: pdfStyles.totalRight },
          h(Text, { style: pdfStyles.totalLabel }, "TOTAL DUE"),
          h(Text, { style: pdfStyles.totalValue }, formattedTotal)
        )
      ),
      // How to Pay Box
      h(
        View,
        { style: pdfStyles.payoutBox },
        h(Text, { style: pdfStyles.payoutTitle }, "How to Pay"),
        ...(payout.hasDetails
          ? payout.rows.map((row) =>
              h(
                View,
                { key: row.label, style: pdfStyles.payoutRow },
                h(Text, { style: pdfStyles.payoutLabel }, row.label),
                h(Text, { style: pdfStyles.payoutValue }, row.value)
              )
            )
          : [
              h(
                Text,
                { style: pdfStyles.mutedText },
                "Please reply to this email for payment transfer details."
              ),
            ])
      ),
      // Free-tier Footer
      input.planTier === "FREE"
        ? h(Text, { style: pdfStyles.footer }, "Invoice created with Fullcut")
        : null
    )
  );

  return renderToBuffer(doc);
}

export interface BuildPoliteChaseEmailInput {
  step: 1 | 2 | 3;
  creatorName: string;
  brandName: string;
  brandContactName?: string | null;
  dealTitle: string;
  invoiceNumber: string;
  amountCents: number;
  currency: string;
  dueAt: Date | string;
  daysLate: number;
  payoutInstructions: unknown;
}

export function buildPoliteChaseEmail(input: BuildPoliteChaseEmailInput): {
  subject: string;
  text: string;
} {
  const amount = formatMoney(input.amountCents, input.currency);
  const dueDateLabel = formatShortDate(input.dueAt);
  const greetingName = input.brandContactName?.trim() || `${input.brandName} team`;
  const payout = formatPayoutSummary(input.payoutInstructions);
  const safeDaysLate = Math.max(0, input.daysLate);

  if (input.step === 1) {
    return {
      subject: `Quick check-in: Invoice ${input.invoiceNumber} (${amount})`,
      text: [
        `Hi ${greetingName},`,
        "",
        `Hope your week is going well! Sending a quick friendly check-in on Invoice ${input.invoiceNumber} for "${input.dealTitle}" (${amount}), which was due on ${dueDateLabel}.`,
        "",
        "Could you let me know when payment is scheduled to go out?",
        "",
        "Direct payment details:",
        payout.textBlock,
        "",
        "Thanks so much!",
        input.creatorName,
      ].join("\n"),
    };
  }

  if (input.step === 2) {
    return {
      subject: `Friendly follow-up: Invoice ${input.invoiceNumber} is ${safeDaysLate} days past due`,
      text: [
        `Hi ${greetingName},`,
        "",
        `Just bumping this up in your inbox—Invoice ${input.invoiceNumber} (${amount}) for "${input.dealTitle}" had a due date of ${dueDateLabel} (${safeDaysLate} days ago).`,
        "",
        "If it's already in the queue with your finance team, feel free to share a quick confirmation or ETA.",
        "",
        "Direct payment details:",
        payout.textBlock,
        "",
        "Appreciate your help getting this wrapped up!",
        input.creatorName,
      ].join("\n"),
    };
  }

  return {
    subject: `Payment follow-up: Invoice ${input.invoiceNumber} (${safeDaysLate} days overdue)`,
    text: [
      `Hi ${greetingName},`,
      "",
      `Following up once more on Invoice ${input.invoiceNumber} (${amount}) for "${input.dealTitle}", originally due on ${dueDateLabel} (${safeDaysLate} days past due).`,
      "",
      "Please share an update or payment confirmation this week so we can close this invoice out cleanly.",
      "",
      "Direct payment details:",
      payout.textBlock,
      "",
      "Thank you,",
      input.creatorName,
    ].join("\n"),
  };
}
