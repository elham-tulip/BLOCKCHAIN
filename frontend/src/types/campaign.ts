export type CampaignType = 'individual' | 'university';

export type CampaignCategory =
  | 'education_materials'
  | 'food_necessities'
  | 'accommodation'
  | 'transportation'
  | 'emergency_assistance'
  | 'other';

export type CampaignStatus =
  | 'draft'
  | 'pending_review'
  | 'info_requested'
  | 'approved'
  | 'active'
  | 'completed'
  | 'rejected'
  | 'suspended';

export interface PreviewCampaign {
  id: string;
  slug: string;
  title: string;
  type: CampaignType;
  category: CampaignCategory;
  categoryLabel: string;
  university: string;
  departmentOrScope: string;
  summary: string;
  story: string;
  /** Target is always expressed in ETB (no invented ETB->ETH conversion rate). */
  targetEtb: number;
  /** Testnet donations are tracked strictly in Sepolia ETH once contracts are deployed. */
  sepoliaEthReceived: string;
  /** Optional real on-chain campaign ID (never invented on preview records). */
  onchainCampaignId?: number;
  status: CampaignStatus;
  verifiedByAdmin: boolean;
  recipientNote: string;
  imageUrl: string;
  imageAlt: string;
  createdAt: string;
  isDemoData: true;
}

export const CATEGORY_LABELS: Record<CampaignCategory, string> = {
  education_materials: 'Education & Materials',
  food_necessities: 'Food & Basic Necessities',
  accommodation: 'Accommodation',
  transportation: 'Transportation',
  emergency_assistance: 'Emergency Assistance',
  other: 'Other Student Needs',
};
