-- Regression checks for role-status probing, the one-published-card rule, the visit-event
-- limit and the one-time job token. Everything is rolled back: the block always ends with
-- an exception, and "PASS" in that message means every check held.
DO $test$
DECLARE
  v_admin uuid;
  v_member uuid;
  v_card uuid;
  v_second uuid := gen_random_uuid();
  v_token uuid;
  v_blocked boolean;
  i int;
BEGIN
  SELECT id INTO v_admin FROM auth.users WHERE lower(email) = 'kharl16@gmail.com';
  SELECT c.user_id, c.id INTO v_member, v_card FROM public.cards c
   WHERE c.is_published AND NOT public.is_super_admin(c.user_id)
     AND (SELECT count(*) FROM public.cards x WHERE x.user_id = c.user_id) = 1
   LIMIT 1;
  IF v_admin IS NULL OR v_member IS NULL THEN RAISE EXCEPTION 'FAIL: fixtures not found'; END IF;

  -- A second, paid, unpublished card for the member (so only the publish rule applies).
  EXECUTE (SELECT format('INSERT INTO public.cards (%1$s) SELECT %1$s FROM jsonb_populate_record(NULL::public.cards, $1)',
      string_agg(quote_ident(column_name), ','))
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'cards' AND is_generated = 'NEVER')
  USING (SELECT to_jsonb(c) || jsonb_build_object('id', v_second, 'slug', 'sec-test-' || v_second,
      'custom_slug', NULL, 'is_published', false, 'is_template', true, 'is_paid', true, 'owner_referral_code', NULL)
    FROM public.cards c WHERE c.id = v_card);

  -- Visitors learn nothing about anyone's role.
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  IF public.is_super_admin(v_admin) OR public.has_role(v_admin, 'admin') THEN
    RAISE EXCEPTION 'FAIL: visitor can read admin status';
  END IF;

  -- Members learn nothing about other accounts.
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub', v_member)::text, true);
  SET LOCAL ROLE authenticated;
  IF public.is_super_admin(v_admin) OR public.has_role(v_admin, 'admin') OR public.is_kharl_super_admin(v_admin) THEN
    RAISE EXCEPTION 'FAIL: member can read another account''s admin status';
  END IF;

  -- A member cannot publish a second card by updating it, but can still edit the first.
  v_blocked := false;
  BEGIN
    UPDATE public.cards SET is_published = true, is_template = false WHERE id = v_second;
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE 'You can only have one published card%' THEN RAISE EXCEPTION 'FAIL: wrong block: %', SQLERRM; END IF;
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'FAIL: member published a second card'; END IF;
  UPDATE public.cards SET title = 'Security test', is_published = true WHERE id = v_card;
  IF NOT FOUND THEN RAISE EXCEPTION 'FAIL: member cannot edit the published card'; END IF;

  -- Members cannot call the server-only helpers.
  v_blocked := false;
  BEGIN
    PERFORM public.consume_card_event_slot('x', v_card);
  EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'FAIL: member can call the event limiter'; END IF;
  v_blocked := false;
  BEGIN
    PERFORM public.consume_job_token(gen_random_uuid(), 'send-free-access-emails');
  EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'FAIL: member can call the job token check'; END IF;

  -- The main admin keeps full access and may publish a second card for a member.
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub', v_admin)::text, true);
  SET LOCAL ROLE authenticated;
  IF NOT public.is_super_admin(v_admin) THEN RAISE EXCEPTION 'FAIL: admin lost own access'; END IF;
  IF public.is_super_admin(v_member) THEN RAISE EXCEPTION 'FAIL: member reads as admin'; END IF;
  UPDATE public.cards SET is_published = true, is_template = false WHERE id = v_second;
  IF NOT FOUND THEN RAISE EXCEPTION 'FAIL: admin cannot publish for a member'; END IF;

  -- Server code keeps seeing roles.
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  SET LOCAL ROLE service_role;
  IF NOT public.is_super_admin(v_admin) THEN RAISE EXCEPTION 'FAIL: server lost admin check'; END IF;

  -- Ten events per visitor per card per hour, then refused.
  FOR i IN 1..10 LOOP
    IF NOT public.consume_card_event_slot('security-test', v_card) THEN RAISE EXCEPTION 'FAIL: refused event %', i; END IF;
  END LOOP;
  IF public.consume_card_event_slot('security-test', v_card) THEN RAISE EXCEPTION 'FAIL: 11th event accepted'; END IF;

  -- A job token works once, and not after 10 minutes.
  RESET ROLE;
  INSERT INTO private.job_tokens (job) VALUES ('send-free-access-emails') RETURNING token INTO v_token;
  IF NOT public.consume_job_token(v_token, 'send-free-access-emails') THEN RAISE EXCEPTION 'FAIL: fresh token refused'; END IF;
  IF public.consume_job_token(v_token, 'send-free-access-emails') THEN RAISE EXCEPTION 'FAIL: token reused'; END IF;
  INSERT INTO private.job_tokens (job, created_at) VALUES ('send-free-access-emails', now() - interval '11 minutes') RETURNING token INTO v_token;
  IF public.consume_job_token(v_token, 'send-free-access-emails') THEN RAISE EXCEPTION 'FAIL: expired token accepted'; END IF;

  RAISE EXCEPTION 'PASS: security hardening checks passed; all temporary changes rolled back';
END
$test$;
