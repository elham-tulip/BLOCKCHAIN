-- ============================================================================
-- Give2Learn — Migration 003: Private Supabase Storage Bucket & Policies
--
-- Bucket: student-documents (PRIVATE — public = false)
-- Path convention: {auth.uid()}/{application_or_campaign_id}/{filename}
--
-- Privacy guarantees:
-- - NO public URLs are allowed.
-- - Only the owning student and active admins can read files (via signed URLs).
-- - Allowed MIME types: PDF, JPEG, PNG, WebP (max 10 MB per file).
-- - Personal documents are NEVER stored on the blockchain.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-documents',
  'student-documents',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

-- Students can upload ONLY into their own folder: <user_id>/...
drop policy if exists "student_docs_insert_own_folder" on storage.objects;
create policy "student_docs_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Students can view ONLY their own files; active admins can review any file.
drop policy if exists "student_docs_select_own_or_admin" on storage.objects;
create policy "student_docs_select_own_or_admin"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'student-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- Students can remove ONLY their own files; admins may delete if needed.
drop policy if exists "student_docs_delete_own_or_admin" on storage.objects;
create policy "student_docs_delete_own_or_admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'student-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
