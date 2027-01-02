-- Run in a trusted SQL editor. The final exception deliberately rolls back
-- every temporary fixture, including role and status changes.
DO $test$
DECLARE v_card uuid; v_owner uuid; v_admin uuid; n integer;
BEGIN
 SELECT c.id,c.user_id INTO v_card,v_owner FROM public.cards c WHERE c.is_paid AND NOT public.is_super_admin(c.user_id) LIMIT 1;
 SELECT id INTO v_admin FROM public.profiles WHERE public.is_super_admin(id) LIMIT 1;
 IF v_card IS NULL OR v_admin IS NULL THEN RAISE EXCEPTION 'Missing test fixtures'; END IF;
 INSERT INTO public.card_appointments(card_id,owner_user_id,visitor_name,visitor_email,appointment_date,appointment_time,status) VALUES(v_card,v_owner,'Security test','test@example.com','2099-01-01','09:00','confirmed');
 UPDATE public.cards SET is_published=false WHERE id=v_card;
 PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
 PERFORM set_config('request.jwt.claim.sub','',true);
 EXECUTE 'SET LOCAL ROLE anon';
 SELECT count(*) INTO n FROM public.get_booked_appointment_slots(v_card,'2099-01-01');
 IF n<>0 THEN RAISE EXCEPTION 'FAIL hidden times visible'; END IF;
 SELECT count(*) INTO n FROM public.card_appointments;
 IF n<>0 THEN RAISE EXCEPTION 'FAIL inquiry data visible'; END IF;
 SELECT count(*) INTO n FROM public.leads;
 IF n<>0 THEN RAISE EXCEPTION 'FAIL lead data visible'; END IF;
 BEGIN
   PERFORM referred_by_name FROM public.cards LIMIT 1;
   RAISE EXCEPTION 'FAIL private card data visible';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 EXECUTE 'RESET ROLE';
 UPDATE public.profiles SET status='suspended' WHERE id=v_owner;
 INSERT INTO public.user_roles(user_id,role) VALUES(v_owner,'admin');
 IF public.is_super_admin(v_owner) THEN RAISE EXCEPTION 'FAIL suspended admin'; END IF;
 IF public.is_paid_member(v_owner) THEN RAISE EXCEPTION 'FAIL suspended paid'; END IF;
 UPDATE public.profiles SET status='inactive' WHERE id=v_owner;
 IF public.is_super_admin(v_owner) THEN RAISE EXCEPTION 'FAIL inactive admin'; END IF;
 IF NOT public.is_super_admin(v_admin) THEN RAISE EXCEPTION 'FAIL main admin'; END IF;
 RAISE EXCEPTION 'PASS: privacy checks passed; all temporary changes rolled back';
END $test$;
