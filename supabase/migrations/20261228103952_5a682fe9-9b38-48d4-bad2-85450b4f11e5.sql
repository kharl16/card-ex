DROP FUNCTION public.apply_owned_card_layout(uuid, boolean);

CREATE FUNCTION public.apply_owned_card_layout(p_template_id uuid, p_keep_cover boolean, p_card_id uuid DEFAULT NULL)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE v_template_id uuid; v_name text; v_count integer; v_targets uuid[];
BEGIN
 IF auth.uid() IS NULL OR COALESCE((auth.jwt()->>'is_anonymous')::boolean,false) THEN RAISE EXCEPTION 'Sign in with a member account to apply a layout' USING ERRCODE='42501'; END IF;
 SELECT id, name INTO v_template_id, v_name FROM public.card_templates WHERE id=p_template_id;
 IF v_template_id IS NULL THEN RAISE EXCEPTION 'This layout is not available' USING ERRCODE='42501'; END IF;
 v_targets := ARRAY(SELECT id FROM public.cards WHERE user_id=auth.uid() AND (p_card_id IS NULL OR id=p_card_id));
 IF cardinality(v_targets)=0 THEN RAISE EXCEPTION 'No owned cards were updated' USING ERRCODE='23514'; END IF;
 IF cardinality(v_targets)>1 AND lower(COALESCE(auth.jwt()->>'email','')) <> 'kharl16@gmail.com' THEN
   RAISE EXCEPTION 'Choose the one card to change' USING ERRCODE='42501';
 END IF;
 PERFORM public.save_card_layout_backups(v_targets, v_name);
 UPDATE public.cards c SET
 theme = public.resolve_layout_theme_background(s.layout_data) || jsonb_build_object('layoutKeepCover',COALESCE(p_keep_cover,true)),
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
 image_carousels=public.merge_layout_image_carousels(c.image_carousels, s.layout_data->'image_carousels', COALESCE(p_keep_cover,true)),
 show_daily_quote=COALESCE((s.layout_data->>'show_daily_quote')::boolean,false),
 show_referral_earnings=COALESCE((s.layout_data->>'show_referral_earnings')::boolean,false),
 linked_template_id=s.id
 FROM public.card_templates s WHERE s.id=p_template_id AND c.user_id=auth.uid() AND c.id = ANY(v_targets);
 GET DIAGNOSTICS v_count=ROW_COUNT;
 IF v_count=0 THEN RAISE EXCEPTION 'No owned cards were updated' USING ERRCODE='23514'; END IF;
 RETURN v_count;
END $function$;

REVOKE ALL ON FUNCTION public.apply_owned_card_layout(uuid, boolean, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_owned_card_layout(uuid, boolean, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.sync_linked_template_cards()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE s jsonb:=NEW.layout_data;
BEGIN
 IF NEW.layout_data IS NOT DISTINCT FROM OLD.layout_data THEN RETURN NEW; END IF;
 -- A card holder's change never alters other cards; only the admin account pushes to linked cards.
 IF auth.uid() IS NOT NULL AND NOT public.is_permanent_super_admin(auth.uid()) THEN RETURN NEW; END IF;
 UPDATE public.cards c SET
 theme=public.resolve_layout_theme_background(s) || jsonb_build_object('layoutKeepCover',COALESCE(c.theme->'layoutKeepCover','false'::jsonb)),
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
 image_carousels=public.merge_layout_image_carousels(c.image_carousels, s->'image_carousels', c.theme->'layoutKeepCover'='true'::jsonb),
 show_daily_quote=COALESCE((s->>'show_daily_quote')::boolean,false),
 show_referral_earnings=COALESCE((s->>'show_referral_earnings')::boolean,false)
 WHERE c.linked_template_id=NEW.id;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.save_owned_card_branding(p_card_id uuid, p_title text, p_subtitle text, p_description text, p_scope text DEFAULT 'card'::text)
 RETURNS SETOF cards
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false) THEN
    RAISE EXCEPTION 'Sign in with a member account to save branding' USING ERRCODE = '42501';
  END IF;
  IF p_scope NOT IN ('card', 'owned', 'all') THEN
    RAISE EXCEPTION 'Choose a valid branding scope' USING ERRCODE = '23514';
  END IF;
  IF p_scope <> 'card' AND lower(COALESCE(auth.jwt() ->> 'email', '')) <> 'kharl16@gmail.com' THEN
    RAISE EXCEPTION 'Only the admin account can change more than one card' USING ERRCODE = '42501';
  END IF;
  IF length(COALESCE(p_title, '')) > 100 OR length(COALESCE(p_subtitle, '')) > 100 OR length(COALESCE(p_description, '')) > 1000 THEN
    RAISE EXCEPTION 'Branding text is too long' USING ERRCODE = '23514';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cards WHERE id = p_card_id AND (user_id = auth.uid() OR public.is_super_admin(auth.uid()))) THEN
    RAISE EXCEPTION 'You can only brand a card that you own' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  UPDATE public.cards
  SET
    title = NULLIF(btrim(COALESCE(p_title, '')), ''),
    company = NULLIF(btrim(COALESCE(p_subtitle, '')), ''),
    bio = NULLIF(btrim(COALESCE(p_description, '')), '')
  WHERE
    (p_scope = 'all' AND public.is_super_admin(auth.uid()))
    OR (p_scope = 'owned' AND user_id = auth.uid())
    OR (p_scope = 'card' AND id = p_card_id AND (user_id = auth.uid() OR public.is_super_admin(auth.uid())))
  RETURNING *;
END;
$function$;