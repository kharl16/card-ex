CREATE OR REPLACE FUNCTION public.resolve_layout_theme_background(p_layout jsonb)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $function$
DECLARE
  v_theme jsonb := COALESCE(p_layout->'theme', '{}'::jsonb);
  v_cover text := p_layout->>'cover_url';
  v_bg_patch jsonb;
  v_variants jsonb;
BEGIN
  IF COALESCE(v_theme->>'backgroundType', '') <> 'photo'
     AND v_cover IS NOT NULL
     AND v_cover ~ '/template-(automotive|real_estate|medical|dental|pet_care|finance|fitness|beauty|legal|events|consulting)\.webp(\?.*)?$' THEN
    v_bg_patch := jsonb_build_object('backgroundType', 'photo', 'backgroundPhotoUrl', v_cover);
    v_theme := v_theme || v_bg_patch;
    IF jsonb_typeof(v_theme->'variants') = 'object' THEN
      v_variants := v_theme->'variants';
      IF v_variants ? 'A' THEN
        v_variants := jsonb_set(v_variants, '{A}', (v_variants->'A') || v_bg_patch, false);
      END IF;
      IF v_variants ? 'B' THEN
        v_variants := jsonb_set(v_variants, '{B}', (v_variants->'B') || v_bg_patch, false);
      END IF;
      v_theme := jsonb_set(v_theme, '{variants}', v_variants, false);
    END IF;
  END IF;
  RETURN v_theme;
END
$function$;

CREATE OR REPLACE FUNCTION public.merge_layout_image_carousels(
  p_existing jsonb,
  p_incoming jsonb,
  p_keep_cover boolean
)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN COALESCE(p_keep_cover, true) THEN p_existing
    WHEN jsonb_typeof(p_incoming) = 'object' AND p_incoming ? 'cover' AND p_incoming->'cover' IS NOT NULL
      THEN COALESCE(CASE WHEN jsonb_typeof(p_existing) = 'object' THEN p_existing ELSE '{}'::jsonb END, '{}'::jsonb)
           || jsonb_build_object('cover', p_incoming->'cover')
    WHEN jsonb_typeof(p_existing) = 'object'
      THEN NULLIF(p_existing - 'cover', '{}'::jsonb)
    ELSE NULL
  END;
$function$;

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

DO $$
DECLARE
  v_snap record;
  v_before jsonb;
  v_after text;
BEGIN
  CREATE TEMP TABLE _linked_cards_snap ON COMMIT DROP AS
  SELECT
    c.id,
    c.theme,
    c.cover_url,
    c.logo_url,
    c.carousel_enabled,
    c.carousel_settings,
    c.product_images,
    c.package_images,
    c.testimony_images,
    c.video_items,
    c.brochure_images,
    c.showcase_display_mode,
    c.image_carousels,
    c.show_daily_quote,
    c.show_referral_earnings,
    md5((to_jsonb(c) - 'updated_at')::text) AS fp
  FROM public.cards c
  JOIN public.card_templates t ON t.id = c.linked_template_id
  WHERE t.visibility = 'global'
    AND t.layout_data->>'cover_url' ~ '/template-(automotive|real_estate|medical|dental|pet_care|finance|fitness|beauty|legal|events|consulting)\.webp(\?.*)?$';

  UPDATE public.card_templates t
  SET layout_data = jsonb_set(
    t.layout_data,
    '{theme}',
    public.resolve_layout_theme_background(t.layout_data),
    true
  )
  WHERE t.visibility = 'global'
    AND t.layout_data->>'cover_url' ~ '/template-(automotive|real_estate|medical|dental|pet_care|finance|fitness|beauty|legal|events|consulting)\.webp(\?.*)?$';

  UPDATE public.cards c
  SET
    theme = s.theme,
    cover_url = s.cover_url,
    logo_url = s.logo_url,
    carousel_enabled = s.carousel_enabled,
    carousel_settings = s.carousel_settings,
    product_images = s.product_images,
    package_images = s.package_images,
    testimony_images = s.testimony_images,
    video_items = s.video_items,
    brochure_images = s.brochure_images,
    showcase_display_mode = s.showcase_display_mode,
    image_carousels = s.image_carousels,
    show_daily_quote = s.show_daily_quote,
    show_referral_earnings = s.show_referral_earnings
  FROM _linked_cards_snap s
  WHERE c.id = s.id;

  FOR v_snap IN SELECT id, fp FROM _linked_cards_snap LOOP
    SELECT md5((to_jsonb(c) - 'updated_at')::text) INTO v_after FROM public.cards c WHERE c.id = v_snap.id;
    IF v_after IS DISTINCT FROM v_snap.fp THEN
      RAISE EXCEPTION 'Linked card % changed unexpectedly during template background update', v_snap.id;
    END IF;
  END LOOP;
END $$;