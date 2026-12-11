import type { RiskLevel } from "@/generated/prisma/client";
import type { AiQuotaStatus } from "@/lib/ai-quota";
import type {
  ContractExtractedTerms,
  ContractFlag,
} from "@/lib/validators/ai";

export interface ContractScanItem {
  id: string;
  dealId: string | null;
  fileKey: string;
  fileName: string;
  overallRisk: RiskLevel;
  plainSummary: string;
  extractedTerms: ContractExtractedTerms | null;
  flags: ContractFlag[];
  modelUsed: string;
  createdAt: string;
  deal: {
    id: string;
    title: string;
    brand: {
      name: string;
    };
  } | null;
}

export interface ContractDealOption {
  id: string;
  title: string;
  brandName: string;
}

export interface ContractsResponse {
  scans: ContractScanItem[];
  quota: AiQuotaStatus;
  deals: ContractDealOption[];
}
