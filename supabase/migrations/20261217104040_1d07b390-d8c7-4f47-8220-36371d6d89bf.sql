DROP POLICY "Card admins manage layout backups" ON public.card_layout_backups;
DROP POLICY "Owners manage their own layout backups" ON public.card_layout_backups;

CREATE POLICY "Owners and card admins manage layout backups" ON public.card_layout_backups
  FOR ALL TO authenticated
  USING (
    NOT COALESCE(((select auth.jwt())->>'is_anonymous')::boolean, false)
    AND (
      user_id = (select auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.cards c
        WHERE c.id = card_layout_backups.card_id
          AND (
            public.is_super_admin((select auth.uid()))
            OR public.is_org_admin((select auth.uid()), c.organization_id)
          )
      )
    )
  )
  WITH CHECK (
    NOT COALESCE(((select auth.jwt())->>'is_anonymous')::boolean, false)
    AND (
      (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.cards c
          WHERE c.id = card_layout_backups.card_id
            AND c.user_id = (select auth.uid())
        )
      )
      OR EXISTS (
        SELECT 1 FROM public.cards c
        WHERE c.id = card_layout_backups.card_id
          AND c.user_id = card_layout_backups.user_id
          AND (
            public.is_super_admin((select auth.uid()))
            OR public.is_org_admin((select auth.uid()), c.organization_id)
          )
      )
    )
  );