CREATE OR REPLACE FUNCTION public.is_card_owner_active(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_user_id AND status = 'active'::public.account_status
  );
$function$;
REVOKE EXECUTE ON FUNCTION public.is_card_owner_active(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_card_owner_active(uuid) TO anon, authenticated, service_role;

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
  AND public.is_card_owner_active(c.user_id);