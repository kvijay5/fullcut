import type {
  AdRightsType,
  DealStage,
  DeliverableStatus,
  InvoiceStatus,
  KitTheme,
  PlanTier,
  RiskLevel,
  TurnOwner,
} from "@/generated/prisma/client";
import type {
  ContractExtractedTerms,
  ContractFlag,
} from "@/lib/validators/ai";
import type {
  PastCollab,
  RatePackage,
  StatsSnapshot,
} from "@/lib/validators/media-kit";

export const DEMO_ANCHOR_ISO = "2026-12-11T12:00:00.000Z";

export function addDaysIso(baseDate: Date | string, deltaDays: number): string {
  const base =
    baseDate instanceof Date ? new Date(baseDate) : new Date(baseDate);
  const shifted = new Date(
    Date.UTC(
      base.getUTCFullYear(),
      base.getUTCMonth(),
      base.getUTCDate() + deltaDays,
      12,
      0,
      0
    )
  );
  return shifted.toISOString();
}

export function daysBetweenUtc(
  targetIso: string | null,
  referenceIso: string = DEMO_ANCHOR_ISO
): number | null {
  if (!targetIso) return null;
  const target = new Date(targetIso);
  const ref = new Date(referenceIso);
  if (Number.isNaN(target.getTime()) || Number.isNaN(ref.getTime())) {
    return null;
  }

  const targetUtc = Date.UTC(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    target.getUTCDate()
  );
  const refUtc = Date.UTC(
    ref.getUTCFullYear(),
    ref.getUTCMonth(),
    ref.getUTCDate()
  );
  return Math.round((targetUtc - refUtc) / (1000 * 60 * 60 * 24));
}

export interface DemoDeliverable {
  id: string;
  platform: string;
  title: string;
  dueDate: string | null;
  draftUrl: string | null;
  liveUrl: string | null;
  status: DeliverableStatus;
  approvedAt: string | null;
  approvedByEmail: string | null;
  brandFeedback: string | null;
}

export interface DemoActivityLog {
  id: string;
  actorType: "CREATOR" | "BRAND" | "SYSTEM";
  message: string;
  createdAt: string;
}

export interface DemoDeal {
  id: string;
  brandId: string;
  brandName: string;
  contactName: string;
  contactEmail: string;
  title: string;
  stage: DealStage;
  turnOwner: TurnOwner;
  nextActionNote: string;
  stageDueDate: string | null;
  agreedSummary: string;
  amountCents: number;
  currency: string;
  paymentTermsDays: number;
  adRightsType: AdRightsType;
  adRightsExpiryDate: string | null;
  exclusivityNotes: string | null;
  exclusivityExpiryDate: string | null;
  portalToken: string;
  updatedAt: string;
  deliverables: DemoDeliverable[];
  activityLogs: DemoActivityLog[];
}

export interface DemoContractScan {
  id: string;
  dealId: string | null;
  dealTitle: string | null;
  brandName: string | null;
  fileKey: string;
  fileName: string;
  overallRisk: RiskLevel;
  plainSummary: string;
  extractedTerms: ContractExtractedTerms;
  flags: ContractFlag[];
  modelUsed: string;
  createdAt: string;
}

export interface DemoInvoice {
  id: string;
  dealId: string;
  brandName: string;
  contactEmail: string;
  dealTitle: string;
  invoiceNumber: string;
  amountCents: number;
  currency: string;
  issuedAt: string;
  dueAt: string;
  paidAt: string | null;
  status: InvoiceStatus;
  autoChaseEnabled: boolean;
  lastReminderSentAt: string | null;
  reminderCount: number;
}

export interface DemoWorkspaceData {
  anchorIso: string;
  creator: {
    email: string;
    name: string;
    firstName: string;
    handle: string;
    avatarUrl: string | null;
    planTier: PlanTier;
    defaultCurrency: string;
    defaultPaymentDays: number;
    payoutInstructions: {
      paypalLink: string;
      stripeLink: string;
      upiId: string;
      bankDetails: string;
      notes: string;
    };
  };
  mediaKit: {
    headline: string;
    bio: string;
    nicheTags: string[];
    theme: KitTheme;
    youtubeHandle: string;
    youtubeChannelId: string;
    statsSnapshot: StatsSnapshot;
    statsSyncedAt: string;
    ratePackages: RatePackage[];
    pastCollabs: PastCollab[];
    isPublished: boolean;
  };
  deals: DemoDeal[];
  contractScans: DemoContractScan[];
  invoices: DemoInvoice[];
}

export function buildDemoWorkspaceData(
  anchorDate: Date | string = DEMO_ANCHOR_ISO
): DemoWorkspaceData {
  const anchorIso =
    anchorDate instanceof Date
      ? anchorDate.toISOString()
      : new Date(anchorDate).toISOString();

  const deals: DemoDeal[] = [
    {
      id: "demo-deal-nordaudio",
      brandId: "demo-brand-nordaudio",
      brandName: "NordAudio",
      contactName: "Elena Vance",
      contactEmail: "elena@nordaudio.co",
      title: "NordAudio Headphones — 60s YouTube Integration",
      stage: "INVOICED",
      turnOwner: "BRAND",
      nextActionNote: "Invoice FC-014 is 4 days late — auto-reminder sent.",
      stageDueDate: addDaysIso(anchorIso, -4),
      agreedSummary:
        "One 60-second mid-roll YouTube integration inside my calm desk tour video, plus one pinned comment link with UTM tracking.",
      amountCents: 180000,
      currency: "USD",
      paymentTermsDays: 30,
      adRightsType: "ORGANIC_ONLY",
      adRightsExpiryDate: null,
      exclusivityNotes: null,
      exclusivityExpiryDate: null,
      portalToken: "demo-portal-nordaudio-940f2a",
      updatedAt: addDaysIso(anchorIso, -3),
      deliverables: [
        {
          id: "demo-deliv-nord-1",
          platform: "YouTube",
          title: "60s Mid-Roll Desk Tour Integration",
          dueDate: addDaysIso(anchorIso, -35),
          draftUrl: "https://frame.io/demo/nordaudio-v1",
          liveUrl: "https://youtube.com/watch?v=nordaudio-desk",
          status: "POSTED",
          approvedAt: addDaysIso(anchorIso, -38),
          approvedByEmail: "elena@nordaudio.co",
          brandFeedback: "Audio clarity demo sounded great—approved to post!",
        },
      ],
      activityLogs: [
        {
          id: "demo-log-nord-1",
          actorType: "SYSTEM",
          message:
            "Sent gentle reminder #1 for invoice FC-014 to elena@nordaudio.co",
          createdAt: addDaysIso(anchorIso, -3),
        },
        {
          id: "demo-log-nord-2",
          actorType: "SYSTEM",
          message: "Invoice FC-014 is now past due",
          createdAt: addDaysIso(anchorIso, -4),
        },
        {
          id: "demo-log-nord-3",
          actorType: "CREATOR",
          message: "Emailed invoice FC-014 ($1,800) to elena@nordaudio.co",
          createdAt: addDaysIso(anchorIso, -34),
        },
      ],
    },
    {
      id: "demo-deal-glowskin",
      brandId: "demo-brand-glowskin",
      brandName: "GlowSkin",
      contactName: "Marcus Chen",
      contactEmail: "marcus@glowskinlabs.com",
      title: "GlowSkin Morning Hydration Routine — Reel + Short",
      stage: "TALKING",
      turnOwner: "CREATOR",
      nextActionNote:
        "Push back on forever ad rights & 12-month skincare ban before signing.",
      stageDueDate: addDaysIso(anchorIso, 2),
      agreedSummary:
        "1 YouTube Short + 1 Instagram Reel showing my real morning desk reset routine. Contract draft needs redlines first.",
      amountCents: 220000,
      currency: "USD",
      paymentTermsDays: 60,
      adRightsType: "FOREVER",
      adRightsExpiryDate: null,
      exclusivityNotes:
        "12-month broad skincare, cosmetic & wellness category ban",
      exclusivityExpiryDate: addDaysIso(anchorIso, 365),
      portalToken: "demo-portal-glowskin-7b31c8",
      updatedAt: addDaysIso(anchorIso, -1),
      deliverables: [
        {
          id: "demo-deliv-glow-1",
          platform: "Instagram",
          title: "Morning Hydration Reel + YouTube Short Cutdown",
          dueDate: addDaysIso(anchorIso, 14),
          draftUrl: null,
          liveUrl: null,
          status: "TODO",
          approvedAt: null,
          approvedByEmail: null,
          brandFeedback: null,
        },
      ],
      activityLogs: [
        {
          id: "demo-log-glow-1",
          actorType: "CREATOR",
          message:
            "Scanned brand contract (GlowSkin_Creator_Agreement_2026.pdf) — Result: RISKY",
          createdAt: addDaysIso(anchorIso, -1),
        },
        {
          id: "demo-log-glow-2",
          actorType: "CREATOR",
          message: "Created brand deal with GlowSkin",
          createdAt: addDaysIso(anchorIso, -4),
        },
      ],
    },
    {
      id: "demo-deal-deskcraft",
      brandId: "demo-brand-deskcraft",
      brandName: "DeskCraft",
      contactName: "Samira Patel",
      contactEmail: "samira@deskcraft.design",
      title: "DeskCraft Walnut Standing Desk Deep Dive",
      stage: "SENT",
      turnOwner: "BRAND",
      nextActionNote:
        "Main video approved! Waiting on final Vertical Cutdown sign-off.",
      stageDueDate: addDaysIso(anchorIso, -5),
      agreedSummary:
        "Full studio makeover segment + vertical cutdown for Shorts. Main YouTube cut already signed off cleanly.",
      amountCents: 125000,
      currency: "USD",
      paymentTermsDays: 30,
      adRightsType: "ORGANIC_ONLY",
      adRightsExpiryDate: null,
      exclusivityNotes: "7 days around launch video",
      exclusivityExpiryDate: addDaysIso(anchorIso, 7),
      portalToken: "demo-portal-deskcraft-49e8b1",
      updatedAt: addDaysIso(anchorIso, -5),
      deliverables: [
        {
          id: "demo-deliv-desk-2",
          platform: "YouTube",
          title: "Vertical Cutdown Shorts Draft (V2)",
          dueDate: addDaysIso(anchorIso, 2),
          draftUrl: "https://frame.io/demo/deskcraft-cutdown-v2",
          liveUrl: null,
          status: "SENT_FOR_REVIEW",
          approvedAt: null,
          approvedByEmail: null,
          brandFeedback: null,
        },
        {
          id: "demo-deliv-desk-1",
          platform: "YouTube",
          title: "60s Walnut Standing Desk Studio Tour",
          dueDate: addDaysIso(anchorIso, -1),
          draftUrl: "https://frame.io/demo/deskcraft-main-v2",
          liveUrl: null,
          status: "APPROVED",
          approvedAt: addDaysIso(anchorIso, -2),
          approvedByEmail: "samira@deskcraft.design",
          brandFeedback:
            "Love the natural lighting on the cable tray close-up—approved!",
        },
      ],
      activityLogs: [
        {
          id: "demo-log-desk-1",
          actorType: "BRAND",
          message:
            "Approved '60s Walnut Standing Desk Studio Tour' via Brand Approval Link",
          createdAt: addDaysIso(anchorIso, -2),
        },
        {
          id: "demo-log-desk-2",
          actorType: "CREATOR",
          message: "Sent Vertical Cutdown Shorts Draft (V2) for review",
          createdAt: addDaysIso(anchorIso, -5),
        },
      ],
    },
    {
      id: "demo-deal-roastlab",
      brandId: "demo-brand-roastlab",
      brandName: "RoastLab Coffee",
      contactName: "Noah Becker",
      contactEmail: "noah@roastlab.coffee",
      title: "RoastLab Espresso Morning Vlog Mention",
      stage: "MAKING",
      turnOwner: "CREATOR",
      nextActionNote: "Film close-up crema pull for the Sunday studio vlog.",
      stageDueDate: addDaysIso(anchorIso, 3),
      agreedSummary:
        "30-second cozy morning coffee integration in Sunday's vlog + 1 matching TikTok cutdown.",
      amountCents: 95000,
      currency: "USD",
      paymentTermsDays: 15,
      adRightsType: "ORGANIC_ONLY",
      adRightsExpiryDate: null,
      exclusivityNotes: null,
      exclusivityExpiryDate: null,
      portalToken: "demo-portal-roastlab-18a902",
      updatedAt: addDaysIso(anchorIso, -2),
      deliverables: [
        {
          id: "demo-deliv-roast-1",
          platform: "YouTube",
          title: "30s Morning Desk Vlog Mention",
          dueDate: addDaysIso(anchorIso, 3),
          draftUrl: null,
          liveUrl: null,
          status: "TODO",
          approvedAt: null,
          approvedByEmail: null,
          brandFeedback: null,
        },
        {
          id: "demo-deliv-roast-2",
          platform: "TikTok",
          title: "Countertop Espresso Pour-Over Cutdown",
          dueDate: addDaysIso(anchorIso, 5),
          draftUrl: "https://frame.io/demo/roastlab-tiktok-v1",
          liveUrl: null,
          status: "SENT_FOR_REVIEW",
          approvedAt: null,
          approvedByEmail: null,
          brandFeedback: null,
        },
      ],
      activityLogs: [
        {
          id: "demo-log-roast-1",
          actorType: "CREATOR",
          message: "Marked TikTok cutdown as Sent for Review",
          createdAt: addDaysIso(anchorIso, -2),
        },
      ],
    },
    {
      id: "demo-deal-focuspad",
      brandId: "demo-brand-focuspad",
      brandName: "FocusPad",
      contactName: "Clara Wu",
      contactEmail: "clara@focuspad.app",
      title: "FocusPad Deep-Work Planning Workflow",
      stage: "PAID",
      turnOwner: "CREATOR",
      nextActionNote: "Pitch 90-day paid ad renewal before window closes.",
      stageDueDate: null,
      agreedSummary:
        "90s workflow walkthrough + 60-day whitelisting rights on the YouTube Short cutdown.",
      amountCents: 160000,
      currency: "USD",
      paymentTermsDays: 30,
      adRightsType: "PAID_ADS",
      adRightsExpiryDate: addDaysIso(anchorIso, 11),
      exclusivityNotes: "No competing note-taking apps for 30 days",
      exclusivityExpiryDate: addDaysIso(anchorIso, 5),
      portalToken: "demo-portal-focuspad-66f4d1",
      updatedAt: addDaysIso(anchorIso, -6),
      deliverables: [
        {
          id: "demo-deliv-focus-1",
          platform: "YouTube",
          title: "90s Weekly Reset Workflow Integration",
          dueDate: addDaysIso(anchorIso, -26),
          draftUrl: "https://frame.io/demo/focuspad-v2",
          liveUrl: "https://youtube.com/watch?v=focuspad-reset",
          status: "POSTED",
          approvedAt: addDaysIso(anchorIso, -28),
          approvedByEmail: "clara@focuspad.app",
          brandFeedback: "Super helpful screen overlays!",
        },
      ],
      activityLogs: [
        {
          id: "demo-log-focus-1",
          actorType: "CREATOR",
          message: "Marked invoice FC-013 as Paid ($1,600 direct via Stripe)",
          createdAt: addDaysIso(anchorIso, -6),
        },
      ],
    },
    {
      id: "demo-deal-lensly",
      brandId: "demo-brand-lensly",
      brandName: "Lensly",
      contactName: "Devon Brooks",
      contactEmail: "devon@lenslygear.com",
      title: "Lensly Pocket Tripod — Inbound Media Kit Inquiry",
      stage: "INQUIRY",
      turnOwner: "CREATOR",
      nextActionNote: "Reply with studio availability for late next week.",
      stageDueDate: addDaysIso(anchorIso, 4),
      agreedSummary:
        "Inbound from Live Media Kit: Q1 pocket tripod launch — 1 YouTube integration + 2 IG Stories.",
      amountCents: 140000,
      currency: "USD",
      paymentTermsDays: 30,
      adRightsType: "ORGANIC_ONLY",
      adRightsExpiryDate: null,
      exclusivityNotes: null,
      exclusivityExpiryDate: null,
      portalToken: "demo-portal-lensly-83c1e7",
      updatedAt: addDaysIso(anchorIso, -1),
      deliverables: [
        {
          id: "demo-deliv-lensly-1",
          platform: "YouTube",
          title: "60s Everyday Creator Camera Kit Mention",
          dueDate: addDaysIso(anchorIso, 18),
          draftUrl: null,
          liveUrl: null,
          status: "TODO",
          approvedAt: null,
          approvedByEmail: null,
          brandFeedback: null,
        },
      ],
      activityLogs: [
        {
          id: "demo-log-lensly-1",
          actorType: "BRAND",
          message:
            "Devon Brooks (Lensly) sent a collaboration inquiry via your Live Media Kit",
          createdAt: addDaysIso(anchorIso, -1),
        },
      ],
    },
  ];

  const contractScans: DemoContractScan[] = [
    {
      id: "demo-scan-glowskin",
      dealId: "demo-deal-glowskin",
      dealTitle: "GlowSkin Morning Hydration Routine — Reel + Short",
      brandName: "GlowSkin",
      fileKey: "demo/GlowSkin_Creator_Agreement_2026.pdf",
      fileName: "GlowSkin_Creator_Agreement_2026.pdf",
      overallRisk: "RISKY",
      plainSummary:
        "Hold off before signing as-is. This contract lets GlowSkin run paid ads using your video forever at $0 extra, bans all skincare sponsors for 12 months, and takes 60 days to pay.",
      extractedTerms: {
        pay: "$2,200 flat fee",
        paymentTiming: "Net-60 after final wrap report",
        adRights: "Perpetual worldwide paid ads & whitelisting",
        exclusivity: "12-month skincare, cosmetic & wellness ban",
        revisions: "Unlimited rounds until Brand satisfaction",
        killFee: "Not mentioned",
      },
      flags: [
        {
          title: "Forever paid-ad rights without extra pay",
          severity: "HIGH",
          quoteFromContract:
            "Creator grants Brand a perpetual, worldwide, irrevocable license to boost, run paid ads, and whitelist Content across all digital channels.",
          whatThisMeansInPlainEnglish:
            "Once you sign, GlowSkin can run paid Meta and TikTok ads using your face forever without paying licensing fees or letting you revoke permission.",
          politePushbackEmail: `Hi Marcus,

Excited to collaborate on the Morning Hydration Routine video! Looking through the agreement, I noticed paid ad usage is listed as perpetual right now.

My standard $2,200 rate covers organic posting plus organic reposts on GlowSkin's channels. If you'd like paid ad / whitelisting rights, I'd be happy to add a 90-day paid usage window for +30% ($660), with renewals optional after that.

Let me know if adjusting that clause to organic-only or 90-day paid usage works on your end!

Best,
Maya`,
        },
        {
          title: "12-month skincare competitor ban",
          severity: "HIGH",
          quoteFromContract:
            "Creator shall not promote, endorse, or feature any skincare, cosmetic, or personal wellness brand for twelve (12) months following go-live.",
          whatThisMeansInPlainEnglish:
            "A full-year category ban locks you out of dozens of everyday brand deals (sunscreen, lip balm, wellness drinks) for a single $2,200 sponsorship.",
          politePushbackEmail: `Hi Marcus,

Could we narrow section 6 (Exclusivity) from 12 months across all skincare/wellness down to 30 days focused specifically on facial hydration serums? A full-year category hold isn't sustainable alongside my existing channel calendar without an annual retainer.

Happy to hold 30 days around launch at no extra fee!

Best,
Maya`,
        },
        {
          title: "Slow Net-60 payment terms",
          severity: "MEDIUM",
          quoteFromContract:
            "Compensation shall be remitted within sixty (60) days following Brand receipt of final campaign performance wrap report.",
          whatThisMeansInPlainEnglish:
            "You'd wait over two months after posting to get paid—and tying the clock to a campaign wrap report adds extra delay.",
          politePushbackEmail: `Hi Marcus,

One quick bookkeeping tweak: could we update payment timing to Net-30 starting from the date the approved post goes live (rather than 60 days after wrap report)? That matches my standard studio terms.

Thanks so much!
Maya`,
        },
      ],
      modelUsed: "gemini-2.5-flash",
      createdAt: addDaysIso(anchorIso, -1),
    },
    {
      id: "demo-scan-deskcraft",
      dealId: "demo-deal-deskcraft",
      dealTitle: "DeskCraft Walnut Standing Desk Deep Dive",
      brandName: "DeskCraft",
      fileKey: "demo/DeskCraft_Standard_Brief.pdf",
      fileName: "DeskCraft_Standard_Brief.pdf",
      overallRisk: "SAFE",
      plainSummary:
        "Looks very fair! Pay is Net-30 after upload, usage rights are organic-only with zero surprise ad boosting, revisions are capped at two rounds, and there's a 50% kill fee.",
      extractedTerms: {
        pay: "$1,250 USD",
        paymentTiming: "Net-30 from video publish date",
        adRights: "Organic brand reposts only (no paid ads)",
        exclusivity: "7 days around launch date (standing desks only)",
        revisions: "2 reasonable rounds before final sign-off",
        killFee: "50% after filming begins",
      },
      flags: [
        {
          title: "Short 7-day standing desk window",
          severity: "LOW",
          quoteFromContract:
            "Creator will refrain from publishing competing standing desk sponsorships 7 days prior to and following go-live.",
          whatThisMeansInPlainEnglish:
            "Very creator-friendly—just avoid posting another desk sponsor during your launch week.",
          politePushbackEmail:
            "Looks fair as-is! No pushback needed unless you already booked another standing desk brand in the same week.",
        },
      ],
      modelUsed: "gemini-2.5-flash",
      createdAt: addDaysIso(anchorIso, -7),
    },
  ];

  const invoices: DemoInvoice[] = [
    {
      id: "demo-inv-014",
      dealId: "demo-deal-nordaudio",
      brandName: "NordAudio",
      contactEmail: "elena@nordaudio.co",
      dealTitle: "NordAudio Headphones — 60s YouTube Integration",
      invoiceNumber: "FC-014",
      amountCents: 180000,
      currency: "USD",
      issuedAt: addDaysIso(anchorIso, -34),
      dueAt: addDaysIso(anchorIso, -4),
      paidAt: null,
      status: "LATE",
      autoChaseEnabled: true,
      lastReminderSentAt: addDaysIso(anchorIso, -3),
      reminderCount: 1,
    },
    {
      id: "demo-inv-015",
      dealId: "demo-deal-deskcraft",
      brandName: "DeskCraft",
      contactEmail: "samira@deskcraft.design",
      dealTitle: "DeskCraft Walnut Standing Desk Deep Dive",
      invoiceNumber: "FC-015",
      amountCents: 125000,
      currency: "USD",
      issuedAt: addDaysIso(anchorIso, -1),
      dueAt: addDaysIso(anchorIso, 29),
      paidAt: null,
      status: "DRAFT",
      autoChaseEnabled: false,
      lastReminderSentAt: null,
      reminderCount: 0,
    },
    {
      id: "demo-inv-013",
      dealId: "demo-deal-focuspad",
      brandName: "FocusPad",
      contactEmail: "clara@focuspad.app",
      dealTitle: "FocusPad Deep-Work Planning Workflow",
      invoiceNumber: "FC-013",
      amountCents: 160000,
      currency: "USD",
      issuedAt: addDaysIso(anchorIso, -24),
      dueAt: addDaysIso(anchorIso, 6),
      paidAt: addDaysIso(anchorIso, -6),
      status: "PAID",
      autoChaseEnabled: false,
      lastReminderSentAt: null,
      reminderCount: 0,
    },
  ];

  return {
    anchorIso,
    creator: {
      email: "maya.demo@fullcut.app",
      name: "Maya Creates",
      firstName: "Maya",
      handle: "mayacreates",
      avatarUrl: null,
      planTier: "PRO",
      defaultCurrency: "USD",
      defaultPaymentDays: 30,
      payoutInstructions: {
        paypalLink: "https://paypal.me/mayacreates",
        stripeLink: "https://buy.stripe.com/demo-mayacreates",
        upiId: "",
        bankDetails: "ACH Routing & Account printed directly on PDF",
        notes: "Direct creator payment — 0% cut. Include invoice FC code.",
      },
    },
    mediaKit: {
      headline: "Cozy Desk Setups, Honest Tech & Everyday Creative Routines",
      bio: "I'm Maya, a Brooklyn-based YouTuber creating calm desk tours, everyday gear breakdowns, and honest studio workflows for designers and solo builders. My audience watches slowly from start to finish.",
      nicheTags: ["Desk Setup", "Productivity", "Minimal Tech", "UGC"],
      theme: "STUDIO_LIGHT",
      youtubeHandle: "@mayacreates",
      youtubeChannelId: "UC_DEMO_MAYACREATES",
      statsSnapshot: {
        subscribers: 64200,
        avgViewsLast10: 28400,
        totalViews: 3920000,
        channelTitle: "Maya Creates",
        instagramFollowers: "38.5K",
        tiktokFollowers: "49.1K",
        audienceSummary:
          "72% ages 22–34 designers, remote creatives & solo founders (US/UK/CA)",
      },
      statsSyncedAt: addDaysIso(anchorIso, -2),
      ratePackages: [
        {
          id: "demo-pkg-1",
          title: "60s–90s YouTube Integration",
          priceLabel: "$1,800",
          deliverables: "1 integrated segment + pinned link + story shoutout",
          description:
            "Organic integration woven naturally into a studio tour or desk reset video.",
        },
        {
          id: "demo-pkg-2",
          title: "Dedicated Deep-Dive Walkthrough",
          priceLabel: "$3,400",
          deliverables: "6–8 min YouTube spotlight + 1 vertical Shorts cutdown",
          description:
            "Hands-on honest walkthrough for flagship hardware, chairs, or software tools.",
        },
        {
          id: "demo-pkg-3",
          title: "UGC Ad Pack (No Posting Needed)",
          priceLabel: "$1,100",
          deliverables: "2 vertical 9:16 videos + 90-day paid ad rights",
          description:
            "Shot and edited specifically for your paid social testing—multiple hooks included.",
        },
      ],
      pastCollabs: [
        {
          id: "demo-collab-1",
          brandName: "NordAudio",
          title: "Quiet Mornings Studio Tour",
          format: "YouTube Integration",
          accentColor: "#FDE047",
          imageUrl: "",
          link: "",
        },
        {
          id: "demo-collab-2",
          brandName: "FocusPad",
          title: "How I Plan My Week in 20 Mins",
          format: "YouTube Dedicated",
          accentColor: "#2DD4BF",
          imageUrl: "",
          link: "",
        },
        {
          id: "demo-collab-3",
          brandName: "DeskCraft",
          title: "Warm Walnut Desk Makeover",
          format: "YouTube + Shorts",
          accentColor: "#FF6B4A",
          imageUrl: "",
          link: "",
        },
        {
          id: "demo-collab-4",
          brandName: "RoastLab",
          title: "3-Min Studio Pour-Over Ritual",
          format: "TikTok + IG Reel",
          accentColor: "#F472B6",
          imageUrl: "",
          link: "",
        },
      ],
      isPublished: true,
    },
    deals,
    contractScans,
    invoices,
  };
}
