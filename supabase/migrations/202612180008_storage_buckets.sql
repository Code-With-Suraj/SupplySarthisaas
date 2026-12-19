-- SupplySarthi 2.0 — Migration 008: Private Storage Buckets & Tenant-Isolated Policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', FALSE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('business-assets', 'business-assets', FALSE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('issue-evidence', 'issue-evidence', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('delivery-proof', 'delivery-proof', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('invoice-documents', 'invoice-documents', FALSE, 10485760, ARRAY['application/pdf']),
  ('payment-attachments', 'payment-attachments', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('import-files', 'import-files', FALSE, 20971520, ARRAY['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv']),
  ('export-files', 'export-files', FALSE, 20971520, ARRAY['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/xml', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- Path convention: <tenant_id>/<entity>/<filename>
-- Storage RLS ensures tenant_id in folder[1] matches an authorized tenant member or connected buyer
CREATE POLICY storage_tenant_read ON storage.objects FOR SELECT
  USING (
    bucket_id IN ('product-images','business-assets','issue-evidence','delivery-proof','invoice-documents','payment-attachments','import-files','export-files')
    AND (
      public.is_platform_admin()
      OR public.is_tenant_member((storage.foldername(name))[1]::UUID)
      OR (
        bucket_id IN ('product-images', 'business-assets', 'issue-evidence', 'invoice-documents')
        AND EXISTS (
          SELECT 1 FROM public.supplier_customers sc
          JOIN public.buyer_members bm ON bm.buyer_org_id = sc.buyer_org_id
          WHERE sc.tenant_id = (storage.foldername(name))[1]::UUID
            AND bm.user_id = auth.uid()
            AND bm.is_active = TRUE
        )
      )
    )
  );

CREATE POLICY storage_tenant_insert ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('product-images','business-assets','issue-evidence','delivery-proof','invoice-documents','payment-attachments','import-files','export-files')
    AND (
      public.is_tenant_member((storage.foldername(name))[1]::UUID)
      OR (
        bucket_id = 'issue-evidence'
        AND EXISTS (
          SELECT 1 FROM public.supplier_customers sc
          JOIN public.buyer_members bm ON bm.buyer_org_id = sc.buyer_org_id
          WHERE sc.tenant_id = (storage.foldername(name))[1]::UUID
            AND bm.user_id = auth.uid()
            AND bm.is_active = TRUE
        )
      )
    )
  );

CREATE POLICY storage_tenant_delete ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('product-images','business-assets','issue-evidence','delivery-proof','invoice-documents','payment-attachments','import-files','export-files')
    AND public.has_tenant_permission((storage.foldername(name))[1]::UUID, 'manage_settings')
  );

