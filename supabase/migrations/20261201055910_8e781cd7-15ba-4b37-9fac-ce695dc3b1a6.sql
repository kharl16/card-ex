CREATE OR REPLACE VIEW public.cards_public
WITH (security_invoker = true) AS
SELECT
  id, user_id, organization_id, slug, custom_slug, full_name, prefix, first_name,
  middle_name, last_name, suffix, owner_name, title, company, bio, phone, email,
  website, location, avatar_url, cover_url, logo_url, theme, qr_code_url, vcard_url,
  wallet_pass_url, share_url, public_url, social_links, product_images, package_images,
  testimony_images, carousel_settings, carousel_enabled, video_items, ad_banner,
  image_carousels, show_daily_quote, card_type, is_published, published_at, created_at,
  updated_at, brochure_images, showcase_display_mode, chatbot_name
FROM public.cards c
WHERE c.is_published = true
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = c.user_id AND p.status = 'active'::public.account_status
  );

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_org_admin(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_resource_admin(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_resource_super_admin(uuid) FROM anon;