CREATE OR REPLACE FUNCTION public.apply_owned_card_layout(p_template_id uuid, p_keep_cover boolean)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE v_template_id uuid; v_count integer;
BEGIN
 IF auth.uid() IS NULL OR COALESCE((auth.jwt()->>'is_anonymous')::boolean,false) THEN RAISE EXCEPTION 'Sign in with a member account to apply a layout' USING ERRCODE='42501'; END IF;
 SELECT id INTO v_template_id FROM public.card_templates WHERE id=p_template_id;
 IF v_template_id IS NULL THEN RAISE EXCEPTION 'This layout is not available' USING ERRCODE='42501'; END IF;
 UPDATE public.cards c SET
 theme = COALESCE(s.layout_data->'theme','{}'::jsonb) || jsonb_build_object('layoutKeepCover',COALESCE(p_keep_cover,true)),
 cover_url = CASE WHEN COALESCE(p_keep_cover,true) THEN c.cover_url ELSE s.layout_data->>'cover_url' END,
 logo_url=s.layout_data->>'logo_url',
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
END $$;
REVOKE ALL ON FUNCTION public.apply_owned_card_layout(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.apply_owned_card_layout(uuid,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.apply_owned_card_layout(p_template_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN RETURN public.apply_owned_card_layout(p_template_id,false); END $$;
CREATE OR REPLACE FUNCTION public.sync_linked_template_cards()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s jsonb:=NEW.layout_data;
BEGIN
 IF NEW.layout_data IS NOT DISTINCT FROM OLD.layout_data THEN RETURN NEW; END IF;
 UPDATE public.cards c SET
 theme=COALESCE(s->'theme','{}'::jsonb) || jsonb_build_object('layoutKeepCover',COALESCE(c.theme->'layoutKeepCover','false'::jsonb)),
 cover_url=CASE WHEN c.theme->'layoutKeepCover'='true'::jsonb THEN c.cover_url ELSE s->>'cover_url' END,
 logo_url=s->>'logo_url',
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
END $$;
REVOKE ALL ON FUNCTION public.sync_linked_template_cards() FROM PUBLIC,anon,authenticated;