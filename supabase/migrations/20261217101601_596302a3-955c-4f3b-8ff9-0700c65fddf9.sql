-- Uploads save a file and then read it back. The earlier removal of the broad
-- "list every file" rules left no read-back rule for several folders, so those
-- uploads were refused. These rules are scoped to the uploader's own files.

CREATE POLICY "Members read their own media uploads"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  AND (
    (auth.uid())::text IN ((storage.foldername(name))[1], (storage.foldername(name))[2], (storage.foldername(name))[3])
    OR public.is_resource_admin(auth.uid())
  )
);

CREATE POLICY "Members upload media into their own nested folder"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'media'
  AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  AND lower(storage.extension(name)) = ANY (ARRAY['jpg','jpeg','png','gif','webp'])
  AND (auth.uid())::text IN ((storage.foldername(name))[2], (storage.foldername(name))[3])
);

CREATE POLICY "Members replace media in their own nested folder"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'media'
  AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  AND (auth.uid())::text IN ((storage.foldername(name))[2], (storage.foldername(name))[3])
)
WITH CHECK (
  bucket_id = 'media'
  AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  AND lower(storage.extension(name)) = ANY (ARRAY['jpg','jpeg','png','gif','webp'])
  AND (auth.uid())::text IN ((storage.foldername(name))[2], (storage.foldername(name))[3])
);

CREATE POLICY "Members read their own QR code files"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'qrcodes'
  AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  AND ((storage.foldername(name))[1] = (auth.uid())::text OR public.is_resource_admin(auth.uid()))
);

CREATE POLICY "Members read their own product image files"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'cardex-products'
  AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  AND ((storage.foldername(name))[1] = (auth.uid())::text OR public.is_super_admin(auth.uid()))
);

CREATE POLICY "Resource admins read resource files"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'resources'
  AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  AND public.is_resource_admin(auth.uid())
);