-- ==========================================
-- Supabase Storage Policy for Note Attachments
-- ==========================================

-- STEP 1: Create the storage bucket (via Supabase Dashboard UI)
-- Go to: Storage → Buckets → Create bucket
-- Name: note-attachments
-- Public: YES (checked)
-- File size limit: 5242880 (5MB in bytes)
-- Allowed MIME types: image/jpeg, image/jpg, image/png, image/gif, image/webp, application/pdf

-- STEP 2: Run these SQL policies in Supabase SQL Editor

-- Policy 1: Allow authenticated users to upload files
CREATE POLICY "Allow authenticated users to upload note attachments"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'note-attachments' AND
  auth.uid()::text = (storage.foldername(name))[1]  -- User can only upload to their own folder
);

-- Policy 2: Allow users to read their own files
CREATE POLICY "Allow authenticated users to read their note attachments"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'note-attachments' AND
  auth.uid()::text = (storage.foldername(name))[1]  -- User can only read from their own folder
);

-- Policy 3: Allow users to delete their own files
CREATE POLICY "Allow authenticated users to delete their note attachments"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'note-attachments' AND
  auth.uid()::text = (storage.foldername(name))[1]  -- User can only delete from their own folder
);

-- Policy 4: Allow public read access (if bucket is public)
CREATE POLICY "Allow public read access to note attachments"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'note-attachments');

-- ==========================================
-- ALTERNATIVE: Simpler policies (use these if above causes issues)
-- ==========================================

-- Simple upload policy
CREATE POLICY "Authenticated users can upload"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'note-attachments');

-- Simple read policy
CREATE POLICY "Authenticated users can read"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'note-attachments');

-- Simple delete policy
CREATE POLICY "Authenticated users can delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'note-attachments');

-- ==========================================
-- VERIFICATION QUERIES
-- ==========================================

-- Check if bucket exists
SELECT * FROM storage.buckets WHERE id = 'note-attachments';

-- Check policies
SELECT * FROM pg_policies WHERE tablename = 'objects' AND policyname LIKE '%note%';

-- Test upload (from application)
-- Should return success if policies are correct

