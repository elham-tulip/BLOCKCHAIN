import { STUDENT_DOCUMENTS_BUCKET, supabase } from '../supabase';
import type { CampaignCategory } from '../../types/campaign';
import type {
  CampaignDocumentRow,
  CampaignRow,
  NotificationRow,
  StudentApplicationRow,
} from '../../types/database';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateSupportingDocument(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return 'Only PDF, JPEG, PNG, and WebP files are allowed.';
  }
  if (file.size <= 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Maximum file size is 10 MB.';
  }
  return null;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

export async function listMyApplications(studentId: string): Promise<StudentApplicationRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('student_applications')
    .select('*')
    .eq('student_id', studentId)
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as StudentApplicationRow[];
}

export async function listMyDocuments(ownerId: string): Promise<CampaignDocumentRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('campaign_documents')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as CampaignDocumentRow[];
}

export async function listMyCampaigns(userId: string): Promise<CampaignRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('created_by', userId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as CampaignRow[];
}

export async function listMyNotifications(userId: string): Promise<NotificationRow[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []) as NotificationRow[];
}

export async function markNotificationRead(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export interface CreateApplicationInput {
  studentId: string;
  title: string;
  category: CampaignCategory;
  university: string;
  department: string;
  circumstances: string;
  targetEtb: number;
  submitNow: boolean;
}

export async function createStudentApplication(
  input: CreateApplicationInput,
): Promise<StudentApplicationRow> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const status = input.submitNow ? 'submitted' : 'draft';
  const { data, error } = await supabase
    .from('student_applications')
    .insert({
      student_id: input.studentId,
      title: input.title.trim(),
      category: input.category,
      university: input.university.trim(),
      department: input.department.trim() || null,
      circumstances: input.circumstances.trim(),
      target_etb: input.targetEtb,
      status,
      submitted_at: input.submitNow ? new Date().toISOString() : null,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as StudentApplicationRow;
}

export async function updateStudentApplication(
  applicationId: string,
  updates: {
    title: string;
    category: CampaignCategory;
    university: string;
    department: string;
    circumstances: string;
    targetEtb: number;
    resubmit: boolean;
  },
): Promise<StudentApplicationRow> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('student_applications')
    .update({
      title: updates.title.trim(),
      category: updates.category,
      university: updates.university.trim(),
      department: updates.department.trim() || null,
      circumstances: updates.circumstances.trim(),
      target_etb: updates.targetEtb,
      status: updates.resubmit ? 'submitted' : 'draft',
      submitted_at: updates.resubmit ? new Date().toISOString() : null,
    })
    .eq('id', applicationId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as StudentApplicationRow;
}

export async function uploadPrivateApplicationDocument(params: {
  ownerId: string;
  applicationId: string;
  file: File;
  documentType?: string;
}): Promise<CampaignDocumentRow> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const validationError = validateSupportingDocument(params.file);
  if (validationError) throw new Error(validationError);

  const safeName = sanitizeFilename(params.file.name);
  const storagePath = `${params.ownerId}/${params.applicationId}/${Date.now()}_${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(STUDENT_DOCUMENTS_BUCKET)
    .upload(storagePath, params.file, {
      cacheControl: '3600',
      upsert: false,
      contentType: params.file.type,
    });

  if (uploadError) throw new Error(uploadError.message);

  const { data, error: metaError } = await supabase
    .from('campaign_documents')
    .insert({
      owner_id: params.ownerId,
      application_id: params.applicationId,
      storage_bucket: STUDENT_DOCUMENTS_BUCKET,
      storage_path: storagePath,
      original_filename: params.file.name,
      mime_type: params.file.type,
      file_size_bytes: params.file.size,
      document_type: params.documentType ?? 'supporting_document',
    })
    .select('*')
    .single();

  if (metaError) {
    // Clean up orphaned file if metadata insert fails
    await supabase.storage.from(STUDENT_DOCUMENTS_BUCKET).remove([storagePath]);
    throw new Error(metaError.message);
  }

  return data as CampaignDocumentRow;
}

export async function getPrivateDocumentSignedUrl(
  storagePath: string,
  expiresInSeconds = 120,
): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.storage
    .from(STUDENT_DOCUMENTS_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Could not create signed URL.');
  }
  return data.signedUrl;
}

export async function deletePrivateDocument(doc: CampaignDocumentRow): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error: storageError } = await supabase.storage
    .from(doc.storage_bucket)
    .remove([doc.storage_path]);
  if (storageError) throw new Error(storageError.message);

  const { error: dbError } = await supabase
    .from('campaign_documents')
    .delete()
    .eq('id', doc.id);
  if (dbError) throw new Error(dbError.message);
}
