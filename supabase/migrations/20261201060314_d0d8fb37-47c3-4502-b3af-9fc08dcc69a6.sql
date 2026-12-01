CREATE OR REPLACE VIEW public.cards_public
WITH (security_invoker = false, security_barrier = true) AS
SELECT
  c.id, c.user_id, c.organization_id, c.slug, c.custom_slug, c.full_name, c.prefix,
  c.first_name, c.middle_name, c.last_name, c.suffix, c.owner_name, c.title, c.company,
  c.bio, c.phone, c.email, c.website, c.location, c.avatar_url, c.cover_url, c.logo_url,
  c.theme, c.qr_code_url, c.vcard_url, c.wallet_pass_url, c.share_url, c.public_url,
  c.social_links, c.product_images, c.package_images, c.testimony_images, c.carousel_settings,
  c.carousel_enabled, c.video_items, c.ad_banner, c.image_carousels, c.show_daily_quote,
  c.card_type, c.is_published, c.published_at, c.created_at, c.updated_at, c.brochure_images,
  c.showcase_display_mode, c.chatbot_name
FROM public.cards c
JOIN public.profiles p ON p.id = c.user_id
WHERE c.is_published = true
  AND p.status = 'active'::public.account_status
  AND (COALESCE(c.is_paid, false) OR c.trial_ends_at IS NULL OR c.trial_ends_at > now());