CREATE TABLE public.card_layout_backups (
  card_id uuid PRIMARY KEY REFERENCES public.cards(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  design jsonb NOT NULL,
  layout_name text,
  is_redo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX card_layout_backups_user_id_idx ON public.card_layout_backups (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.card_layout_backups TO authenticated;
GRANT ALL ON public.card_layout_backups TO service_role;
ALTER TABLE public.card_layout_backups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage their own layout backups" ON public.card_layout_backups
  FOR ALL TO authenticated
  USING (user_id = auth.uid() AND NOT COALESCE((auth.jwt()->>'is_anonymous')::boolean,false))
  WITH CHECK (user_id = auth.uid() AND NOT COALESCE((auth.jwt()->>'is_anonymous')::boolean,false)
    AND EXISTS (SELECT 1 FROM public.cards c WHERE c.id = card_id AND c.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.card_layout_design(c public.cards)
RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT jsonb_object_agg(k, to_jsonb(c)->k)
  FROM unnest(ARRAY['theme','cover_url','logo_url','carousel_enabled','carousel_settings','product_images','package_images','testimony_images','video_items','brochure_images','showcase_display_mode','image_carousels','show_daily_quote','show_referral_earnings','linked_template_id']) k
$$;

CREATE OR REPLACE FUNCTION public.save_card_layout_backups(p_card_ids uuid[], p_layout_name text)
RETURNS integer LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE v_count integer;
BEGIN
  IF auth.uid() IS NULL OR COALESCE((auth.jwt()->>'is_anonymous')::boolean,false) THEN RAISE EXCEPTION 'Sign in with a member account' USING ERRCODE='42501'; END IF;
  INSERT INTO public.card_layout_backups (card_id, user_id, design, layout_name, is_redo, created_at)
  SELECT c.id, c.user_id, public.card_layout_design(c), left(p_layout_name, 200), false, now()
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
  SELECT public.card_layout_design(c) INTO v_current FROM public.cards c WHERE c.id = p_card_id AND c.user_id = auth.uid() FOR UPDATE;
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

REVOKE ALL ON FUNCTION public.save_card_layout_backups(uuid[], text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.undo_card_layout(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.card_layout_design(public.cards) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_card_layout_backups(uuid[], text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.undo_card_layout(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.card_layout_design(public.cards) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.apply_owned_card_layout(p_template_id uuid, p_keep_cover boolean)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE v_template_id uuid; v_name text; v_count integer;
BEGIN
 IF auth.uid() IS NULL OR COALESCE((auth.jwt()->>'is_anonymous')::boolean,false) THEN RAISE EXCEPTION 'Sign in with a member account to apply a layout' USING ERRCODE='42501'; END IF;
 SELECT id, name INTO v_template_id, v_name FROM public.card_templates WHERE id=p_template_id;
 IF v_template_id IS NULL THEN RAISE EXCEPTION 'This layout is not available' USING ERRCODE='42501'; END IF;
 PERFORM public.save_card_layout_backups(ARRAY(SELECT id FROM public.cards WHERE user_id=auth.uid()), v_name);
 UPDATE public.cards c SET
 theme = COALESCE(s.layout_data->'theme','{}'::jsonb) || jsonb_build_object('layoutKeepCover',COALESCE(p_keep_cover,true)),
 cover_url = CASE WHEN COALESCE(p_keep_cover,true) THEN c.cover_url ELSE s.layout_data->>'cover_url' END,
 logo_url=COALESCE(NULLIF(c.logo_url,''), s.layout_data->>'logo_url'),
 carousel_enabled=COALESCE((s.layout_data->>'carousel_enabled')::boolean,true),
 carousel_settings=s.layout_data->'carousel_settings',
 product_images=COALESCE(s.layout_data->'product_images','[]'::jsonb),
 package_images=COALESCE(s.layout_data->'package_images','[]'::jsonb),
 testimony_images=COALESCE(s.layout_data->'testimony_images','[]'::jsonb),
 video_items=COALESCE(s.layout_data->'video_items','[]'::jsonb),
 brochure_images=COALESCE(s.layout_data->'brochure_images','[]'::jsonb),
 showcase_display_mode=COALESCE(s.layout_data->>'showcase_display_mode','immersive'),
 image_carousels=s.layout_data->'image_carousels',
 show_daily_quote=COALESCE((s.layout_data->>'show_daily_quote')::boolean,false),
 show_referral_earnings=COALESCE((s.layout_data->>'show_referral_earnings')::boolean,false),
 linked_template_id=s.id
 FROM public.card_templates s WHERE s.id=p_template_id AND c.user_id=auth.uid();
 GET DIAGNOSTICS v_count=ROW_COUNT;
 IF v_count=0 THEN RAISE EXCEPTION 'No owned cards were updated' USING ERRCODE='23514'; END IF;
 RETURN v_count;
END $function$;

CREATE OR REPLACE FUNCTION public.sync_linked_template_cards()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE s jsonb:=NEW.layout_data;
BEGIN
 IF NEW.layout_data IS NOT DISTINCT FROM OLD.layout_data THEN RETURN NEW; END IF;
 UPDATE public.cards c SET
 theme=COALESCE(s->'theme','{}'::jsonb) || jsonb_build_object('layoutKeepCover',COALESCE(c.theme->'layoutKeepCover','false'::jsonb)),
 cover_url=CASE WHEN c.theme->'layoutKeepCover'='true'::jsonb THEN c.cover_url ELSE s->>'cover_url' END,
 logo_url=COALESCE(NULLIF(c.logo_url,''), s->>'logo_url'),
 carousel_enabled=COALESCE((s->>'carousel_enabled')::boolean,true),
 carousel_settings=s->'carousel_settings',
 product_images=COALESCE(s->'product_images','[]'::jsonb),
 package_images=COALESCE(s->'package_images','[]'::jsonb),
 testimony_images=COALESCE(s->'testimony_images','[]'::jsonb),
 video_items=COALESCE(s->'video_items','[]'::jsonb),
 brochure_images=COALESCE(s->'brochure_images','[]'::jsonb),
 showcase_display_mode=COALESCE(s->>'showcase_display_mode','immersive'),
 image_carousels=s->'image_carousels',
 show_daily_quote=COALESCE((s->>'show_daily_quote')::boolean,false),
 show_referral_earnings=COALESCE((s->>'show_referral_earnings')::boolean,false)
 WHERE c.linked_template_id=NEW.id;
 RETURN NEW;
END $function$;