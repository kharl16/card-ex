-- The filtered projection bypasses table rules by design, so it lives outside the exposed API schema.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

CREATE VIEW private.visible_cards WITH (security_barrier = true) AS
SELECT id, user_id, organization_id, slug, custom_slug, full_name, prefix, first_name, middle_name,
  last_name, suffix, owner_name, title, company, bio, phone, email, website, location, avatar_url,
  cover_url, logo_url, theme, qr_code_url, vcard_url, wallet_pass_url, share_url, public_url,
  social_links, product_images, package_images, testimony_images, carousel_settings,
  carousel_enabled, video_items, ad_banner, image_carousels, show_daily_quote, card_type,
  is_published, published_at, created_at, updated_at, brochure_images, showcase_display_mode,
  chatbot_name
FROM public.cards
WHERE is_published = true
  AND (
    ((COALESCE(is_paid, false) OR trial_ends_at IS NULL OR trial_ends_at > now()) AND public.is_card_published(id))
    OR user_id = auth.uid()
    OR public.is_org_admin(auth.uid(), organization_id)
    OR public.is_super_admin(auth.uid())
  );
REVOKE ALL ON private.visible_cards FROM PUBLIC, anon, authenticated;
GRANT SELECT ON private.visible_cards TO anon, authenticated, service_role;

CREATE OR REPLACE VIEW public.cards_public WITH (security_invoker = true) AS
SELECT id, user_id, organization_id, slug, custom_slug, full_name, prefix, first_name, middle_name,
  last_name, suffix, owner_name, title, company, bio, phone, email, website, location, avatar_url,
  cover_url, logo_url, theme, qr_code_url, vcard_url, wallet_pass_url, share_url, public_url,
  social_links, product_images, package_images, testimony_images, carousel_settings,
  carousel_enabled, video_items, ad_banner, image_carousels, show_daily_quote, card_type,
  is_published, published_at, created_at, updated_at, brochure_images, showcase_display_mode,
  chatbot_name
FROM private.visible_cards;