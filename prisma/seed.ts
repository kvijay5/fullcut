import dotenv from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { buildDemoWorkspaceData } from "../src/lib/demo-data";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function seedDemoWorkspace() {
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "Missing DATABASE_URL or DIRECT_URL in environment before running seed."
    );
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const dataset = buildDemoWorkspaceData(new Date());

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.upsert({
        where: { email: dataset.creator.email },
        update: {
          name: dataset.creator.name,
          handle: dataset.creator.handle,
          planTier: dataset.creator.planTier,
          subscriptionStatus: "active",
          defaultCurrency: dataset.creator.defaultCurrency,
          defaultPaymentDays: dataset.creator.defaultPaymentDays,
          payoutInstructions:
            dataset.creator.payoutInstructions as Prisma.InputJsonValue,
        },
        create: {
          authId: "demo-maya-auth-id",
          email: dataset.creator.email,
          name: dataset.creator.name,
          handle: dataset.creator.handle,
          planTier: dataset.creator.planTier,
          subscriptionStatus: "active",
          defaultCurrency: dataset.creator.defaultCurrency,
          defaultPaymentDays: dataset.creator.defaultPaymentDays,
          payoutInstructions:
            dataset.creator.payoutInstructions as Prisma.InputJsonValue,
        },
      });

      await tx.mediaKit.upsert({
        where: { userId: user.id },
        update: {
          headline: dataset.mediaKit.headline,
          bio: dataset.mediaKit.bio,
          nicheTags: dataset.mediaKit.nicheTags,
          theme: dataset.mediaKit.theme,
          youtubeHandle: dataset.mediaKit.youtubeHandle,
          youtubeChannelId: dataset.mediaKit.youtubeChannelId,
          statsSnapshot:
            dataset.mediaKit.statsSnapshot as Prisma.InputJsonValue,
          statsSyncedAt: new Date(dataset.mediaKit.statsSyncedAt),
          ratePackages:
            dataset.mediaKit.ratePackages as Prisma.InputJsonValue,
          pastCollabs: dataset.mediaKit.pastCollabs as Prisma.InputJsonValue,
          isPublished: dataset.mediaKit.isPublished,
        },
        create: {
          userId: user.id,
          headline: dataset.mediaKit.headline,
          bio: dataset.mediaKit.bio,
          nicheTags: dataset.mediaKit.nicheTags,
          theme: dataset.mediaKit.theme,
          youtubeHandle: dataset.mediaKit.youtubeHandle,
          youtubeChannelId: dataset.mediaKit.youtubeChannelId,
          statsSnapshot:
            dataset.mediaKit.statsSnapshot as Prisma.InputJsonValue,
          statsSyncedAt: new Date(dataset.mediaKit.statsSyncedAt),
          ratePackages:
            dataset.mediaKit.ratePackages as Prisma.InputJsonValue,
          pastCollabs: dataset.mediaKit.pastCollabs as Prisma.InputJsonValue,
          isPublished: dataset.mediaKit.isPublished,
        },
      });

      // Reset Maya's demo deals, brands, scans, and invoices for idempotency
      await tx.invoice.deleteMany({ where: { userId: user.id } });
      await tx.contractScan.deleteMany({ where: { userId: user.id } });
      await tx.deal.deleteMany({ where: { userId: user.id } });
      await tx.brand.deleteMany({ where: { userId: user.id } });

      const dealIdByDemoId = new Map<string, string>();

      for (const demoDeal of dataset.deals) {
        const brand = await tx.brand.create({
          data: {
            userId: user.id,
            name: demoDeal.brandName,
            contactName: demoDeal.contactName,
            contactEmail: demoDeal.contactEmail,
          },
        });

        const createdDeal = await tx.deal.create({
          data: {
            userId: user.id,
            brandId: brand.id,
            title: demoDeal.title,
            stage: demoDeal.stage,
            turnOwner: demoDeal.turnOwner,
            nextActionNote: demoDeal.nextActionNote,
            stageDueDate: demoDeal.stageDueDate
              ? new Date(demoDeal.stageDueDate)
              : null,
            agreedSummary: demoDeal.agreedSummary,
            amountCents: demoDeal.amountCents,
            currency: demoDeal.currency,
            paymentTermsDays: demoDeal.paymentTermsDays,
            adRightsType: demoDeal.adRightsType,
            adRightsExpiryDate: demoDeal.adRightsExpiryDate
              ? new Date(demoDeal.adRightsExpiryDate)
              : null,
            exclusivityNotes: demoDeal.exclusivityNotes,
            exclusivityExpiryDate: demoDeal.exclusivityExpiryDate
              ? new Date(demoDeal.exclusivityExpiryDate)
              : null,
            portalToken: demoDeal.portalToken,
          },
        });

        dealIdByDemoId.set(demoDeal.id, createdDeal.id);

        if (demoDeal.deliverables.length > 0) {
          await tx.deliverable.createMany({
            data: demoDeal.deliverables.map((d) => ({
              dealId: createdDeal.id,
              platform: d.platform,
              title: d.title,
              dueDate: d.dueDate ? new Date(d.dueDate) : null,
              draftUrl: d.draftUrl,
              liveUrl: d.liveUrl,
              status: d.status,
              approvedAt: d.approvedAt ? new Date(d.approvedAt) : null,
              approvedByEmail: d.approvedByEmail,
              brandFeedback: d.brandFeedback,
            })),
          });
        }

        if (demoDeal.activityLogs.length > 0) {
          await tx.activityLog.createMany({
            data: demoDeal.activityLogs.map((log) => ({
              dealId: createdDeal.id,
              actorType: log.actorType,
              message: log.message,
              createdAt: new Date(log.createdAt),
            })),
          });
        }
      }

      for (const scan of dataset.contractScans) {
        await tx.contractScan.create({
          data: {
            userId: user.id,
            dealId: scan.dealId ? dealIdByDemoId.get(scan.dealId) ?? null : null,
            fileKey: scan.fileKey,
            fileName: scan.fileName,
            overallRisk: scan.overallRisk,
            plainSummary: scan.plainSummary,
            extractedTerms: scan.extractedTerms as Prisma.InputJsonValue,
            flags: scan.flags as Prisma.InputJsonValue,
            modelUsed: scan.modelUsed,
            createdAt: new Date(scan.createdAt),
          },
        });
      }

      for (const inv of dataset.invoices) {
        const mappedDealId = dealIdByDemoId.get(inv.dealId);
        if (!mappedDealId) continue;

        await tx.invoice.create({
          data: {
            userId: user.id,
            dealId: mappedDealId,
            invoiceNumber: inv.invoiceNumber,
            amountCents: inv.amountCents,
            currency: inv.currency,
            issuedAt: new Date(inv.issuedAt),
            dueAt: new Date(inv.dueAt),
            paidAt: inv.paidAt ? new Date(inv.paidAt) : null,
            status: inv.status,
            autoChaseEnabled: inv.autoChaseEnabled,
            lastReminderSentAt: inv.lastReminderSentAt
              ? new Date(inv.lastReminderSentAt)
              : null,
            reminderCount: inv.reminderCount,
          },
        });
      }
    });

    console.log(
      `Seeded demo creator workspace (${dataset.creator.email}) cleanly.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

seedDemoWorkspace().catch((error) => {
  console.error("Failed to seed Fullcut demo data:", error);
  process.exit(1);
});
