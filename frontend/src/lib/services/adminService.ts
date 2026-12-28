import { STUDENT_DOCUMENTS_BUCKET, supabase } from '../supabase';
import type { CampaignCategory } from '../../types/campaign';
import type {
  AuditLogRow,
  CampaignDocumentRow,
  CampaignRow,
  StudentApplicationRow,
} from '../../types/database';

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'campaign'}-${suffix}`;
}

export async function listAllApplications(): Promise<StudentApplicationRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('student_applications')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as StudentApplicationRow[];
}

export async function listAllDocuments(): Promise<CampaignDocumentRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('campaign_documents')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as CampaignDocumentRow[];
}

export async function listAllCampaignsForAdmin(): Promise<CampaignRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as CampaignRow[];
}

export async function listAuditLogs(): Promise<AuditLogRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data ?? []) as AuditLogRow[];
}

export async function getAdminDocumentSignedUrl(storagePath: string): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.storage
    .from(STUDENT_DOCUMENTS_BUCKET)
    .createSignedUrl(storagePath, 120);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Could not generate signed document URL.');
  }
  return data.signedUrl;
}

export async function reviewStudentApplication(params: {
  adminId: string;
  application: StudentApplicationRow;
  decision: 'approved' | 'rejected' | 'info_requested';
  feedback: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const now = new Date().toISOString();

  const { error: appErr } = await supabase
    .from('student_applications')
    .update({
      status: params.decision,
      admin_feedback: params.feedback.trim() || null,
      reviewed_by: params.adminId,
      reviewed_at: now,
    })
    .eq('id', params.application.id);

  if (appErr) throw new Error(appErr.message);

  // Record verification decision
  const { error: verErr } = await supabase.from('verifications').insert({
    verifier_id: params.adminId,
    application_id: params.application.id,
    decision: params.decision,
    notes: params.feedback.trim() || null,
  });
  if (verErr) throw new Error(verErr.message);

  // If approved, automatically create an Individual campaign ready for on-chain registration
  if (params.decision === 'approved') {
    const { data: existing } = await supabase
      .from('campaigns')
      .select('id')
      .eq('application_id', params.application.id)
      .maybeSingle();

    if (!existing) {
      const { error: campErr } = await supabase.from('campaigns').insert({
        slug: slugifyTitle(params.application.title),
        application_id: params.application.id,
        created_by: params.application.student_id,
        campaign_type: 'individual',
        category: params.application.category,
        title: params.application.title,
        summary: params.application.circumstances.slice(0, 220),
        story: params.application.circumstances,
        university: params.application.university,
        department_or_scope: params.application.department,
        target_etb: params.application.target_etb,
        status: 'approved',
        is_verified: true,
        verified_at: now,
        verified_by: params.adminId,
        is_demo_data: false,
      });
      if (campErr) throw new Error(campErr.message);
    }
  }

  // Notify student
  const messageMap = {
    approved: 'Your application was approved and published as a verified campaign.',
    rejected: `Your application was rejected. ${params.feedback.trim()}`,
    info_requested: `More information requested: ${params.feedback.trim()}`,
  } as const;

  await supabase.from('notifications').insert({
    user_id: params.application.student_id,
    title:
      params.decision === 'approved'
        ? 'Application Approved'
        : params.decision === 'info_requested'
          ? 'More Information Requested'
          : 'Application Update',
    message: messageMap[params.decision],
    category: 'application_review',
    link_path: '/student',
  });

  // Immutable audit log
  await supabase.from('audit_logs').insert({
    actor_id: params.adminId,
    action: `application_${params.decision}`,
    entity_type: 'student_application',
    entity_id: params.application.id,
    metadata: {
      title: params.application.title,
      has_feedback: Boolean(params.feedback.trim()),
    },
  });
}

export async function createUniversityWideCampaign(params: {
  adminId: string;
  title: string;
  category: CampaignCategory;
  university: string;
  summary: string;
  story: string;
  targetEtb: number;
  recipientWallet: string;
  recipientGovernanceNote: string;
}): Promise<CampaignRow> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      slug: slugifyTitle(params.title),
      created_by: params.adminId,
      campaign_type: 'university',
      category: params.category,
      title: params.title.trim(),
      summary: params.summary.trim(),
      story: params.story.trim(),
      university: params.university.trim(),
      department_or_scope: 'Campus-Wide Student Initiative',
      target_etb: params.targetEtb,
      recipient_wallet: params.recipientWallet.trim() || null,
      recipient_governance_note: params.recipientGovernanceNote.trim(),
      status: 'approved',
      is_verified: true,
      verified_at: now,
      verified_by: params.adminId,
      is_demo_data: false,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);

  await supabase.from('audit_logs').insert({
    actor_id: params.adminId,
    action: 'university_campaign_created',
    entity_type: 'campaign',
    entity_id: (data as CampaignRow).id,
    metadata: { title: params.title.trim() },
  });

  return data as CampaignRow;
}

export async function linkCampaignOnChain(params: {
  adminId: string;
  campaignId: string;
  onchainCampaignId: number;
  recipientWallet: string;
  txHash: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('campaigns')
    .update({
      onchain_campaign_id: params.onchainCampaignId,
      recipient_wallet: params.recipientWallet.trim(),
      status: 'active',
    })
    .eq('id', params.campaignId);

  if (error) throw new Error(error.message);

  await supabase.from('verifications').insert({
    verifier_id: params.adminId,
    campaign_id: params.campaignId,
    decision: 'approved',
    notes: `Linked to Sepolia contract campaign ID #${params.onchainCampaignId}`,
    onchain_tx_hash: params.txHash,
  });

  await supabase.from('audit_logs').insert({
    actor_id: params.adminId,
    action: 'campaign_linked_onchain',
    entity_type: 'campaign',
    entity_id: params.campaignId,
    metadata: {
      onchain_campaign_id: params.onchainCampaignId,
      tx_hash: params.txHash,
    },
  });
}
