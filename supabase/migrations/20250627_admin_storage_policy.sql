-- Grant admin users read access to all files in user-documents bucket.
-- Without this policy, createSignedUrl only works for the admin's own files
-- because the default storage RLS restricts access per-user.

-- Drop if already exists to make this migration idempotent
DROP POLICY IF EXISTS "admin_read_user_documents" ON storage.objects;

CREATE POLICY "admin_read_user_documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'user-documents'
  AND EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE auth_user_id = auth.uid() AND is_active = true
  )
);

-- Also grant access to profile-images bucket if it exists
DROP POLICY IF EXISTS "admin_read_profile_images" ON storage.objects;

CREATE POLICY "admin_read_profile_images"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'profile-images'
  AND EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE auth_user_id = auth.uid() AND is_active = true
  )
);
