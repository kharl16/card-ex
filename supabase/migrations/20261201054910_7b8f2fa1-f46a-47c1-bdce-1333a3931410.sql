DROP FUNCTION public.save_owned_card_branding(uuid, text, text, text, boolean);

CREATE OR REPLACE FUNCTION public.save_owned_card_branding(
  p_card_id uuid,
  p_title text,
  p_subtitle text,
  p_description text,
  p_scope text DEFAULT 'card'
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
  IF p_scope NOT IN ('card', 'owned', 'all') THEN
    RAISE EXCEPTION 'Choose a valid branding scope' USING ERRCODE = '23514';
  END IF;
  IF p_scope = 'all' AND NOT COALESCE(public.is_super_admin(auth.uid()), false) THEN
    RAISE EXCEPTION 'Only super admins can brand every card' USING ERRCODE = '42501';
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
$$;

REVOKE ALL ON FUNCTION public.save_owned_card_branding(uuid, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_owned_card_branding(uuid, text, text, text, text) TO authenticated;