import type { CampaignCategory, CampaignStatus, CampaignType } from './campaign';

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'info_requested'
  | 'approved'
  | 'rejected';

export interface StudentApplicationRow {
  id: string;
  student_id: string;
  title: string;
  category: CampaignCategory;
  university: string;
  department: string | null;
  circumstances: string;
  target_etb: number;
  status: ApplicationStatus;
  admin_feedback: string | null;
  reviewed_by: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampaignRow {
  id: string;
  slug: string;
  application_id: string | null;
  created_by: string;
  campaign_type: CampaignType;
  category: CampaignCategory;
  title: string;
  summary: string;
  story: string;
  university: string;
  department_or_scope: string | null;
  target_etb: number;
  onchain_campaign_id: number | null;
  recipient_wallet: string | null;
  recipient_governance_note: string | null;
  total_donated_wei: string;
  total_withdrawn_wei: string;
  status: CampaignStatus;
  is_verified: boolean;
  verified_at: string | null;
  verified_by: string | null;
  is_demo_data: boolean;
  cover_image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampaignDocumentRow {
  id: string;
  owner_id: string;
  application_id: string | null;
  campaign_id: string | null;
  storage_bucket: string;
  storage_path: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  document_type: string;
  created_at: string;
}

export interface DonationRow {
  id: string;
  campaign_id: string;
  donor_wallet: string;
  amount_wei: string;
  chain_id: number;
  tx_hash: string;
  log_index: number;
  block_number: number;
  block_timestamp: string | null;
  status: 'pending' | 'confirmed' | 'failed';
  created_at: string;
}

export interface WithdrawalRow {
  id: string;
  campaign_id: string;
  authorized_by: string | null;
  recipient_wallet: string;
  amount_wei: string;
  reason: string | null;
  chain_id: number;
  tx_hash: string;
  log_index: number;
  block_number: number;
  block_timestamp: string | null;
  status: 'pending' | 'confirmed' | 'failed';
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  message: string;
  category: string;
  link_path: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}
