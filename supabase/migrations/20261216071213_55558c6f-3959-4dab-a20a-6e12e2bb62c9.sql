CREATE OR REPLACE FUNCTION public.card_layout_design_json(p jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT jsonb_object_agg(k, p->k)
  FROM unnest(ARRAY['theme','cover_url','logo_url','carousel_enabled','carousel_settings','product_images','package_images','testimony_images','video_items','brochure_images','showcase_display_mode','image_carousels','show_daily_quote','show_referral_earnings','linked_template_id']) k
$$;
REVOKE ALL ON FUNCTION public.card_layout_design_json(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.card_layout_design_json(jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.save_card_layout_backups(p_card_ids uuid[], p_layout_name text)
RETURNS integer LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE v_count integer;
BEGIN
  IF auth.uid() IS NULL OR COALESCE((auth.jwt()->>'is_anonymous')::boolean,false) THEN RAISE EXCEPTION 'Sign in with a member account' USING ERRCODE='42501'; END IF;
  INSERT INTO public.card_layout_backups (card_id, user_id, design, layout_name, is_redo, created_at)
  SELECT c.id, c.user_id, public.card_layout_design_json(to_jsonb(c)), left(p_layout_name, 200), false, now()
  FROM public.cards c WHERE c.id = ANY(p_card_ids) AND c.user_id = auth.uid()
  ON CONFLICT (card_id) DO UPDATE SET design = EXCLUDED.design, layout_name = EXCLUDED.layout_name, is_redo = false, created_at = now(), user_id = EXCLUDED.user_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END $$;

CREATE OR REPLACE FUNCTION public.undo_card_layout(p_card_id uuid)
RETURNS SETOF public.cards LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE b public.card_layout_backups; r public.cards; v_current jsonb;
BEGIN
  IF auth.uid() IS NULL OR COALESCE((auth.jwt()->>'is_anonymous')::boolean,false) THEN RAISE EXCEPTION 'Sign in with a member account' USING ERRCODE='42501'; END IF;
  SELECT * INTO b FROM public.card_layout_backups WHERE card_id = p_card_id AND user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Nothing to undo' USING ERRCODE='P0002'; END IF;
  SELECT public.card_layout_design_json(to_jsonb(c)) INTO v_current FROM public.cards c WHERE c.id = p_card_id AND c.user_id = auth.uid() FOR UPDATE;
  IF v_current IS NULL THEN RAISE EXCEPTION 'Card not found' USING ERRCODE='42501'; END IF;
  r := jsonb_populate_record(NULL::public.cards, b.design);
  UPDATE public.card_layout_backups SET design = v_current, is_redo = NOT b.is_redo, created_at = now() WHERE card_id = p_card_id;
  RETURN QUERY UPDATE public.cards c SET
    theme = r.theme, cover_url = r.cover_url, logo_url = r.logo_url,
    carousel_enabled = r.carousel_enabled, carousel_settings = r.carousel_settings,
    product_images = r.product_images, package_images = r.package_images,
    testimony_images = r.testimony_images, video_items = r.video_items,
    brochure_images = r.brochure_images, showcase_display_mode = r.showcase_display_mode,
    image_carousels = r.image_carousels, show_daily_quote = r.show_daily_quote,
    show_referral_earnings = r.show_referral_earnings, linked_template_id = r.linked_template_id
  WHERE c.id = p_card_id AND c.user_id = auth.uid() RETURNING c.*;
END $$;

DROP FUNCTION public.card_layout_design(public.cards);