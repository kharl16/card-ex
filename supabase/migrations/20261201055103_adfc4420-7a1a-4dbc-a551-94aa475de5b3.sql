DROP POLICY IF EXISTS "Anyone can view media" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view media files" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view media from published cards" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view qrcode files" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view qrcodes" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view vcard files" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view vcards" ON storage.objects;
DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
DROP POLICY IF EXISTS "Public read access to product images" ON storage.objects;
DROP POLICY IF EXISTS "Public read resources bucket" ON storage.objects;

CREATE POLICY "Members can list media files"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'media' AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);

CREATE POLICY "Members can list QR code files"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'qrcodes' AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);

CREATE POLICY "Members can list contact files"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'vcards' AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);

CREATE POLICY "Members can list product image files"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'cardex-products' AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);

CREATE POLICY "Members can list resource files"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'resources' AND COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);