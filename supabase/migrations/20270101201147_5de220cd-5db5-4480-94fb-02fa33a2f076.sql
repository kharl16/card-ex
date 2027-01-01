-- Private card fields (referrer names/IDs, payment flags, assessment results) must not be
-- readable by visitors or by other members. Public reads of other cards go through cards_public.
CREATE OR REPLACE VIEW public.cards_public
WITH (security_invoker = false, security_barrier = true) AS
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

-- The view bypasses table rules by design, so it must be strictly read-only.
REVOKE ALL ON public.cards_public FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.cards_public TO anon, authenticated;
GRANT ALL ON public.cards_public TO service_role;

-- Visitors may read only the public columns of the cards table itself.
REVOKE SELECT ON public.cards FROM anon;
GRANT SELECT (id, user_id, organization_id, slug, custom_slug, full_name, prefix, first_name, middle_name,
  last_name, suffix, owner_name, title, company, bio, phone, email, website, location, avatar_url,
  cover_url, logo_url, theme, qr_code_url, vcard_url, wallet_pass_url, share_url, public_url,
  social_links, product_images, package_images, testimony_images, carousel_settings,
  carousel_enabled, video_items, ad_banner, image_carousels, show_daily_quote, card_type,
  is_published, published_at, created_at, updated_at, brochure_images, showcase_display_mode,
  chatbot_name) ON public.cards TO anon;

-- Signed-in members no longer read other members' full card rows.
ALTER POLICY "Public can view published cards" ON public.cards TO anon;

-- Rules that depend on "is this card publicly visible" now ask the safe view.
ALTER POLICY "Anyone can view links for published cards" ON public.card_links USING (
  EXISTS (SELECT 1 FROM public.cards_public p WHERE p.id = card_links.card_id)
  OR card_id IN (SELECT id FROM public.cards WHERE user_id = auth.uid())
  OR card_id IN (SELECT c.id FROM public.cards c WHERE c.organization_id IN
       (SELECT m.organization_id FROM public.memberships m WHERE m.user_id = auth.uid()))
  OR public.is_super_admin(auth.uid()));

ALTER POLICY "read card images for published cards or owner" ON public.card_images USING (
  EXISTS (SELECT 1 FROM public.cards_public p WHERE p.id = card_images.card_id)
  OR EXISTS (SELECT 1 FROM public.cards c WHERE c.id = card_images.card_id AND c.user_id = auth.uid())
  OR public.is_super_admin(auth.uid()));

ALTER POLICY "Anyone can read brochure overrides for published cards or owner" ON public.card_global_brochure_overrides USING (
  EXISTS (SELECT 1 FROM public.cards_public p WHERE p.id = card_global_brochure_overrides.card_id)
  OR EXISTS (SELECT 1 FROM public.cards c WHERE c.id = card_global_brochure_overrides.card_id AND c.user_id = auth.uid())
  OR public.is_super_admin(auth.uid()));

ALTER POLICY "Public can read active Q&A for published cards" ON public.ai_training_qa USING (
  is_active = true
  AND (card_id IS NULL OR EXISTS (SELECT 1 FROM public.cards_public p WHERE p.id = ai_training_qa.card_id)));

ALTER POLICY "Booking context can view availability settings" ON public.availability_settings USING (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM public.cards_public p WHERE p.user_id = availability_settings.user_id));

ALTER POLICY "Anyone can create appointments" ON public.card_appointments WITH CHECK (
  status = 'pending'
  AND length(TRIM(BOTH FROM visitor_name)) BETWEEN 1 AND 100
  AND length(visitor_email) <= 255
  AND visitor_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  AND EXISTS (SELECT 1 FROM public.cards_public p
              WHERE p.id = card_appointments.card_id AND p.user_id = card_appointments.owner_user_id));

ALTER POLICY "Anyone can insert leads for actual card owner" ON public.leads WITH CHECK (
  card_id IS NOT NULL
  AND owner_user_id = (SELECT p.user_id FROM public.cards_public p WHERE p.id = leads.card_id));

-- Members can only ask about their own paid status.
CREATE OR REPLACE FUNCTION public.is_paid_member(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $fn$
  SELECT (auth.uid() IS NULL OR _user_id = auth.uid() OR public.is_super_admin(auth.uid()))
    AND (public.is_super_admin(_user_id) OR EXISTS (
      SELECT 1 FROM public.cards
      WHERE user_id = _user_id
        AND (is_paid = true OR (trial_ends_at IS NOT NULL AND trial_ends_at > now()))));
$fn$;