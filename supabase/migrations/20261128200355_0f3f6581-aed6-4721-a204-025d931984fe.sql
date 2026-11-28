ALTER TABLE public.cards ADD COLUMN IF NOT EXISTS linked_template_id uuid REFERENCES public.card_templates(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS cards_linked_template_id_idx ON public.cards(linked_template_id);

CREATE OR REPLACE FUNCTION public.sync_linked_template_cards()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s jsonb := NEW.layout_data;
BEGIN
  IF NEW.layout_data IS NOT DISTINCT FROM OLD.layout_data THEN RETURN NEW; END IF;
  UPDATE public.cards c SET
    theme = s->'theme',
    cover_url = s->>'cover_url',
    logo_url = s->>'logo_url',
    carousel_enabled = COALESCE((s->>'carousel_enabled')::boolean, true),
    carousel_settings = s->'carousel_settings',
    product_images = COALESCE(s->'product_images', '[]'::jsonb),
    package_images = COALESCE(s->'package_images', '[]'::jsonb),
    testimony_images = COALESCE(s->'testimony_images', '[]'::jsonb),
    video_items = COALESCE(s->'video_items', '[]'::jsonb),
    brochure_images = COALESCE(s->'brochure_images', '[]'::jsonb),
    showcase_display_mode = COALESCE(s->>'showcase_display_mode', 'immersive'),
    image_carousels = s->'image_carousels',
    show_daily_quote = COALESCE((s->>'show_daily_quote')::boolean, false),
    show_referral_earnings = COALESCE((s->>'show_referral_earnings')::boolean, false)
  WHERE c.linked_template_id = NEW.id;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS sync_linked_template_cards ON public.card_templates;
CREATE TRIGGER sync_linked_template_cards AFTER UPDATE OF layout_data ON public.card_templates
FOR EACH ROW EXECUTE FUNCTION public.sync_linked_template_cards();