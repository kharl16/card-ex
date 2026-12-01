CREATE OR REPLACE FUNCTION public.apply_owned_card_layout(p_template_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_template_id uuid;
  v_count integer;
BEGIN
  IF auth.uid() IS NULL OR COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) THEN
    RAISE EXCEPTION 'Sign in with a member account to apply a layout' USING ERRCODE = '42501';
  END IF;

  SELECT id INTO v_template_id FROM public.card_templates WHERE id = p_template_id;
  IF v_template_id IS NULL THEN
    RAISE EXCEPTION 'This layout is not available' USING ERRCODE = '42501';
  END IF;

  UPDATE public.cards c
  SET
    theme = s.layout_data -> 'theme',
    cover_url = s.layout_data ->> 'cover_url',
    logo_url = s.layout_data ->> 'logo_url',
    carousel_enabled = COALESCE((s.layout_data ->> 'carousel_enabled')::boolean, true),
    carousel_settings = s.layout_data -> 'carousel_settings',
    product_images = COALESCE(s.layout_data -> 'product_images', '[]'::jsonb),
    package_images = COALESCE(s.layout_data -> 'package_images', '[]'::jsonb),
    testimony_images = COALESCE(s.layout_data -> 'testimony_images', '[]'::jsonb),
    video_items = COALESCE(s.layout_data -> 'video_items', '[]'::jsonb),
    brochure_images = COALESCE(s.layout_data -> 'brochure_images', '[]'::jsonb),
    showcase_display_mode = COALESCE(s.layout_data ->> 'showcase_display_mode', 'immersive'),
    image_carousels = s.layout_data -> 'image_carousels',
    show_daily_quote = COALESCE((s.layout_data ->> 'show_daily_quote')::boolean, false),
    show_referral_earnings = COALESCE((s.layout_data ->> 'show_referral_earnings')::boolean, false),
    linked_template_id = s.id
  FROM public.card_templates s
  WHERE s.id = p_template_id AND c.user_id = auth.uid();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN
    RAISE EXCEPTION 'No owned cards were updated' USING ERRCODE = '23514';
  END IF;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_owned_card_layout(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_owned_card_layout(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_owned_card_layout(
  p_template_id uuid,
  p_source_card_id uuid,
  p_layout_data jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_template_id uuid;
  v_linked_count integer;
BEGIN
  IF auth.uid() IS NULL OR COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) THEN
    RAISE EXCEPTION 'Sign in with a member account to update a layout' USING ERRCODE = '42501';
  END IF;
  IF p_layout_data IS NULL OR jsonb_typeof(p_layout_data) <> 'object' THEN
    RAISE EXCEPTION 'A valid card layout is required' USING ERRCODE = '23514';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.cards WHERE id = p_source_card_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Choose a source card that you own' USING ERRCODE = '42501';
  END IF;

  UPDATE public.card_templates t
  SET layout_data = p_layout_data
  WHERE t.id = p_template_id
    AND (t.owner_id = auth.uid() OR public.is_super_admin(auth.uid()))
  RETURNING t.id INTO v_template_id;

  IF v_template_id IS NULL THEN
    RAISE EXCEPTION 'You can only update a layout that you own' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO v_linked_count
  FROM public.cards
  WHERE linked_template_id = p_template_id AND user_id = auth.uid();

  RETURN v_linked_count;
END;
$$;

REVOKE ALL ON FUNCTION public.update_owned_card_layout(uuid, uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_owned_card_layout(uuid, uuid, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.save_owned_card_branding(
  p_card_id uuid,
  p_title text,
  p_subtitle text,
  p_description text,
  p_apply_to_all boolean DEFAULT false
)
RETURNS SETOF public.cards
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) THEN
    RAISE EXCEPTION 'Sign in with a member account to save branding' USING ERRCODE = '42501';
  END IF;
  IF length(COALESCE(p_title, '')) > 100 OR length(COALESCE(p_subtitle, '')) > 100 OR length(COALESCE(p_description, '')) > 1000 THEN
    RAISE EXCEPTION 'Branding text is too long' USING ERRCODE = '23514';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cards WHERE id = p_card_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'You can only brand a card that you own' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  UPDATE public.cards
  SET
    title = NULLIF(btrim(COALESCE(p_title, '')), ''),
    company = NULLIF(btrim(COALESCE(p_subtitle, '')), ''),
    bio = NULLIF(btrim(COALESCE(p_description, '')), '')
  WHERE user_id = auth.uid()
    AND (p_apply_to_all OR id = p_card_id)
  RETURNING *;
END;
$$;

REVOKE ALL ON FUNCTION public.save_owned_card_branding(uuid, text, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_owned_card_branding(uuid, text, text, text, boolean) TO authenticated;