import type {
  AdRightsType,
  DealStage,
  DeliverableStatus,
  PlanTier,
  RiskLevel,
  TurnOwner,
} from "@/generated/prisma/client";

export interface BrandSummary {
  id: string;
  name: string;
  website: string | null;
  contactName: string | null;
  contactEmail: string | null;
}

export interface DeliverableSummary {
  id: string;
  dealId: string;
  platform: string;
  title: string;
  dueDate: string | null;
  draftUrl: string | null;
  liveUrl: string | null;
  status: DeliverableStatus;
  approvedAt: string | null;
  brandFeedback: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DealListItem {
  id: string;
  userId: string;
  brandId: string;
  title: string;
  stage: DealStage;
  turnOwner: TurnOwner;
  nextActionNote: string | null;
  stageDueDate: string | null;
  agreedSummary: string | null;
  amountCents: number;
  currency: string;
  paymentTermsDays: number;
  adRightsType: AdRightsType;
  adRightsExpiryDate: string | null;
  exclusivityNotes: string | null;
  exclusivityExpiryDate: string | null;
  portalToken: string;
  createdAt: string;
  updatedAt: string;
  brand: BrandSummary;
  deliverables: DeliverableSummary[];
  _count: {
    invoices: number;
    contractScans: number;
  };
}

export interface DealDetailItem extends Omit<DealListItem, "_count"> {
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    amountCents: number;
    currency: string;
    status: string;
    dueAt: string;
    paidAt: string | null;
  }>;
  contractScans: Array<{
    id: string;
    fileName: string;
    overallRisk: RiskLevel;
    plainSummary: string;
    createdAt: string;
  }>;
  activityLogs: Array<{
    id: string;
    actorType: string;
    message: string;
    createdAt: string;
  }>;
}

export interface DealsListResponse {
  deals: DealListItem[];
  activeDealsCount: number;
  planTier: PlanTier;
  dealLimit: number | null;
}
