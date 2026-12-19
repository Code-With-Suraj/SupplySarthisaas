-- SupplySarthi 2.0 — Migration 009: Add missing UPDATE policy for tenant storage objects
-- Required whenever Supabase Storage uploads replace/upsert an existing file.

DROP POLICY IF EXISTS storage_tenant_update ON storage.objects;

CREATE POLICY storage_tenant_update ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('product-images','business-assets','issue-evidence','delivery-proof','invoice-documents','payment-attachments','import-files','export-files')
    AND public.is_tenant_member((storage.foldername(name))[1]::UUID)
  )
  WITH CHECK (
    bucket_id IN ('product-images','business-assets','issue-evidence','delivery-proof','invoice-documents','payment-attachments','import-files','export-files')
    AND public.is_tenant_member((storage.foldername(name))[1]::UUID)
  );

