import { supabase } from '../supabase';
import { CATEGORY_LABELS, type PreviewCampaign } from '../../types/campaign';
import type { CampaignRow, DonationRow, WithdrawalRow } from '../../types/database';
import { formatEthAmount } from '../blockchain/give2learnService';

function getFallbackImageForCategory(category: CampaignRow['category']): string {
  switch (category) {
    case 'education_materials':
      return '/images/student-library.jpg';
    case 'food_necessities':
    case 'emergency_assistance':
      return '/images/hero-students.jpg';
    default:
      return '/images/campus-walk.jpg';
  }
}

export function mapCampaignRowToView(row: CampaignRow): PreviewCampaign {
  const donatedWei = BigInt(row.total_donated_wei || '0');
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    type: row.campaign_type,
    category: row.category,
    categoryLabel: CATEGORY_LABELS[row.category] ?? row.category,
    university: row.university,
    departmentOrScope:
      row.department_or_scope ||
      (row.campaign_type === 'university' ? 'Campus-Wide Initiative' : 'Verified Student'),
    summary: row.summary,
    story: row.story,
    targetEtb: Number(row.target_etb),
    sepoliaEthReceived: formatEthAmount(donatedWei, 4),
    onchainCampaignId: row.onchain_campaign_id ?? undefined,
    status: row.status,
    verifiedByAdmin: row.is_verified,
    recipientNote:
      row.recipient_governance_note ||
      'Verified off-chain by an authorized Give2Learn administrator. Supporting documents remain private.',
    imageUrl: row.cover_image_url || getFallbackImageForCategory(row.category),
    imageAlt: `${row.title} — ${row.university}`,
    createdAt: new Date(row.created_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    isDemoData: row.is_demo_data as true,
  };
}

export async function listPublicApprovedCampaigns(): Promise<CampaignRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .in('status', ['approved', 'active', 'completed'])
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data ?? []) as CampaignRow[];
}

export async function getPublicCampaignBySlug(slug: string): Promise<CampaignRow | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('slug', slug)
    .in('status', ['approved', 'active', 'completed'])
    .maybeSingle();
  if (error || !data) return null;
  return data as CampaignRow;
}

export async function listPublicDonations(limit = 30): Promise<DonationRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('donations')
    .select('*')
    .order('block_number', { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as DonationRow[];
}

export async function listPublicWithdrawals(limit = 30): Promise<WithdrawalRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('withdrawals')
    .select('*')
    .order('block_number', { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as WithdrawalRow[];
}
