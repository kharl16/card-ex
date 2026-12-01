CREATE OR REPLACE FUNCTION public.is_card_published(_card_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.cards c
    JOIN public.profiles p ON p.id = c.user_id
    WHERE c.id = _card_id
      AND c.is_published = true
      AND p.status = 'active'::public.account_status
  );
$function$;

DROP POLICY "Public can view published cards" ON public.cards;
CREATE POLICY "Public can view published cards"
ON public.cards FOR SELECT
TO anon, authenticated
USING (
  is_published = true
  AND (COALESCE(is_paid, false) OR trial_ends_at IS NULL OR trial_ends_at > now())
  AND public.is_card_published(id)
);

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
FROM public.cards
WHERE is_published = true;

DROP FUNCTION public.is_card_owner_active(uuid);