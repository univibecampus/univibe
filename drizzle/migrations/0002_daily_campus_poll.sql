CREATE TABLE public.campus_poll_votes (user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, poll_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date, option_index integer NOT NULL CHECK(option_index BETWEEN 0 AND 3), UNIQUE(user_id,poll_date));
GRANT SELECT,INSERT ON public.campus_poll_votes TO authenticated;
GRANT ALL ON public.campus_poll_votes TO service_role;
ALTER TABLE public.campus_poll_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own poll vote" ON public.campus_poll_votes FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY "cast own daily vote" ON public.campus_poll_votes FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND poll_date=(now() AT TIME ZONE 'Asia/Kolkata')::date);
CREATE OR REPLACE FUNCTION public.daily_poll_pulse() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE today date:=(now() AT TIME ZONE 'Asia/Kolkata')::date; mine integer; total bigint; counts jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
SELECT option_index INTO mine FROM public.campus_poll_votes WHERE user_id=auth.uid() AND poll_date=today;
SELECT count(*) INTO total FROM public.campus_poll_votes WHERE poll_date=today;
IF mine IS NOT NULL THEN SELECT jsonb_agg(n ORDER BY option_index) INTO counts FROM (SELECT o.option_index,count(v.user_id) n FROM generate_series(0,3) o(option_index) LEFT JOIN public.campus_poll_votes v ON v.option_index=o.option_index AND v.poll_date=today GROUP BY o.option_index) s; END IF;
RETURN jsonb_build_object('poll_date',today,'total',total,'mine',mine,'counts',counts);
END $$;
REVOKE ALL ON FUNCTION public.daily_poll_pulse() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.daily_poll_pulse() TO authenticated;
CREATE OR REPLACE FUNCTION public.crush_activity_today() RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT count(*) FROM public.crushes WHERE created_at >= ((now() AT TIME ZONE 'Asia/Kolkata')::date::timestamp AT TIME ZONE 'Asia/Kolkata') AND auth.uid() IS NOT NULL $$;
REVOKE ALL ON FUNCTION public.crush_activity_today() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.crush_activity_today() TO authenticated;