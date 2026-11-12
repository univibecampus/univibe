CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- PROFILES
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  handle text NOT NULL UNIQUE,
  hostel text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles readable by students" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- private identifier hashes for crush matching (no client access)
CREATE TABLE public.user_identifiers (
  user_id uuid NOT NULL,
  kind text NOT NULL,
  id_hash text NOT NULL,
  PRIMARY KEY (user_id, kind)
);
CREATE INDEX ON public.user_identifiers(id_hash);
GRANT ALL ON public.user_identifiers TO service_role;
ALTER TABLE public.user_identifiers ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.hash_identifier(_v text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public, extensions AS $$
  SELECT encode(extensions.digest('univibe:' || lower(trim(both from ltrim(trim(_v), '@'))), 'sha256'), 'hex')
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  adj text[] := ARRAY['Midnight','Neon','Silent','Cosmic','Velvet','Electric','Lunar','Shadow','Crimson','Pixel','Mystic','Frosty','Golden','Hidden','Lazy','Wild','Sleepy','Chill','Retro','Spicy'];
  noun text[] := ARRAY['Owl','Vibe','Fox','Panda','Tiger','Ghost','Comet','Raven','Wolf','Koala','Phoenix','Otter','Lynx','Falcon','Mango','Chai','Samosa','Nomad','Echo','Byte'];
  h text;
  dom text;
BEGIN
  dom := lower(split_part(NEW.email, '@', 2));
  IF dom NOT IN ('cuchd.in', 'cumail.in') THEN
    RAISE EXCEPTION 'Only Chandigarh University emails (@cuchd.in or @cumail.in) are allowed';
  END IF;
  LOOP
    h := adj[1 + floor(random()*array_length(adj,1))::int] || noun[1 + floor(random()*array_length(noun,1))::int] || '_' || lpad((floor(random()*100))::int::text, 2, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE handle = h);
  END LOOP;
  INSERT INTO public.profiles (id, handle) VALUES (NEW.id, h);
  INSERT INTO public.user_identifiers (user_id, kind, id_hash) VALUES (NEW.id, 'email', public.hash_identifier(NEW.email));
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- hostel can be set once
CREATE OR REPLACE FUNCTION public.protect_profile()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.handle <> OLD.handle THEN RAISE EXCEPTION 'Handle is permanent'; END IF;
  IF OLD.hostel IS NOT NULL AND NEW.hostel IS DISTINCT FROM OLD.hostel THEN RAISE EXCEPTION 'Hostel already set'; END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER profiles_protect BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile();

-- POSTS
CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  hostel text NOT NULL,
  category text NOT NULL CHECK (category IN ('general','sos','confession','event','afterhours')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  poll_options jsonb,
  score int NOT NULL DEFAULT 0,
  comment_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.posts(created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.posts TO authenticated;
GRANT ALL ON public.posts TO service_role;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "posts readable" ON public.posts FOR SELECT TO authenticated USING (true);
CREATE POLICY "posts insert own" ON public.posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id AND hostel = (SELECT hostel FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "posts delete own" ON public.posts FOR DELETE TO authenticated USING (auth.uid() = author_id);

CREATE TABLE public.post_votes (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  value smallint NOT NULL CHECK (value IN (-1, 1)),
  PRIMARY KEY (post_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.post_votes TO authenticated;
GRANT ALL ON public.post_votes TO service_role;
ALTER TABLE public.post_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own votes read" ON public.post_votes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own votes insert" ON public.post_votes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own votes update" ON public.post_votes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own votes delete" ON public.post_votes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.poll_votes (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  option_idx int NOT NULL CHECK (option_idx BETWEEN 0 AND 5),
  PRIMARY KEY (post_id, user_id)
);
GRANT SELECT, INSERT ON public.poll_votes TO authenticated;
GRANT ALL ON public.poll_votes TO service_role;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "poll votes readable" ON public.poll_votes FOR SELECT TO authenticated USING (true);
CREATE POLICY "poll vote own" ON public.poll_votes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.comments(post_id);
GRANT SELECT, INSERT, DELETE ON public.comments TO authenticated;
GRANT ALL ON public.comments TO service_role;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "comments readable" ON public.comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "comments insert own" ON public.comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);
CREATE POLICY "comments delete own" ON public.comments FOR DELETE TO authenticated USING (auth.uid() = author_id);

-- HOSTEL POINTS LEDGER
CREATE TABLE public.hostel_points (
  id bigserial PRIMARY KEY,
  hostel text NOT NULL,
  points int NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.hostel_points(created_at);
GRANT ALL ON public.hostel_points TO service_role;
ALTER TABLE public.hostel_points ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.points_on_post() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.hostel_points(hostel, points, reason) VALUES (NEW.hostel, 10, 'post');
  RETURN NEW;
END; $$;
CREATE TRIGGER posts_points AFTER INSERT ON public.posts FOR EACH ROW EXECUTE FUNCTION public.points_on_post();

CREATE OR REPLACE FUNCTION public.on_vote_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE delta int := 0; up_delta int := 0; pid uuid; h text;
BEGIN
  IF TG_OP = 'INSERT' THEN delta := NEW.value; pid := NEW.post_id; up_delta := CASE WHEN NEW.value = 1 THEN 1 ELSE 0 END;
  ELSIF TG_OP = 'UPDATE' THEN delta := NEW.value - OLD.value; pid := NEW.post_id;
    up_delta := (CASE WHEN NEW.value = 1 THEN 1 ELSE 0 END) - (CASE WHEN OLD.value = 1 THEN 1 ELSE 0 END);
  ELSE delta := -OLD.value; pid := OLD.post_id; up_delta := CASE WHEN OLD.value = 1 THEN -1 ELSE 0 END;
  END IF;
  UPDATE public.posts SET score = score + delta WHERE id = pid RETURNING hostel INTO h;
  IF up_delta <> 0 AND h IS NOT NULL THEN
    INSERT INTO public.hostel_points(hostel, points, reason) VALUES (h, 2 * up_delta, 'upvote');
  END IF;
  RETURN NULL;
END; $$;
CREATE TRIGGER votes_change AFTER INSERT OR UPDATE OR DELETE ON public.post_votes FOR EACH ROW EXECUTE FUNCTION public.on_vote_change();

CREATE OR REPLACE FUNCTION public.on_comment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET comment_count = comment_count + 1 WHERE id = NEW.post_id;
    SELECT hostel INTO h FROM public.profiles WHERE id = NEW.author_id;
    IF h IS NOT NULL THEN INSERT INTO public.hostel_points(hostel, points, reason) VALUES (h, 1, 'comment'); END IF;
    RETURN NEW;
  ELSE
    UPDATE public.posts SET comment_count = greatest(comment_count - 1, 0) WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
END; $$;
CREATE TRIGGER comments_change AFTER INSERT OR DELETE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.on_comment();

CREATE OR REPLACE FUNCTION public.week_start_ist() RETURNS timestamptz LANGUAGE sql STABLE AS $$
  SELECT (date_trunc('week', now() AT TIME ZONE 'Asia/Kolkata')) AT TIME ZONE 'Asia/Kolkata'
$$;

CREATE OR REPLACE FUNCTION public.get_hostel_leaderboard()
RETURNS TABLE(hostel text, points bigint, posts bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT hostel, sum(points)::bigint, count(*) FILTER (WHERE reason = 'post')::bigint
  FROM public.hostel_points WHERE created_at >= public.week_start_ist()
  GROUP BY hostel ORDER BY 2 DESC
$$;
REVOKE EXECUTE ON FUNCTION public.get_hostel_leaderboard() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.get_hostel_leaderboard() TO authenticated;

-- MESS RATINGS
CREATE TABLE public.mess_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  hostel text NOT NULL,
  meal text NOT NULL CHECK (meal IN ('breakfast','lunch','snacks','dinner')),
  day date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  stars smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
  tag text CHECK (tag IS NULL OR char_length(tag) <= 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, meal, day)
);
GRANT SELECT, INSERT, UPDATE ON public.mess_ratings TO authenticated;
GRANT ALL ON public.mess_ratings TO service_role;
ALTER TABLE public.mess_ratings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ratings read" ON public.mess_ratings FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "rate own hostel" ON public.mess_ratings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND hostel = (SELECT hostel FROM public.profiles WHERE id = auth.uid()) AND day = (now() AT TIME ZONE 'Asia/Kolkata')::date);
CREATE POLICY "update own rating" ON public.mess_ratings FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND day = (now() AT TIME ZONE 'Asia/Kolkata')::date);

CREATE OR REPLACE FUNCTION public.get_mess_pulse(_hostel text)
RETURNS TABLE(meal text, avg_stars numeric, votes bigint, top_tag text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.meal, round(avg(m.stars)::numeric, 1), count(*)::bigint,
    (SELECT tag FROM public.mess_ratings t WHERE t.hostel = _hostel AND t.meal = m.meal AND t.day = (now() AT TIME ZONE 'Asia/Kolkata')::date AND t.tag IS NOT NULL GROUP BY tag ORDER BY count(*) DESC LIMIT 1)
  FROM public.mess_ratings m
  WHERE m.hostel = _hostel AND m.day = (now() AT TIME ZONE 'Asia/Kolkata')::date
  GROUP BY m.meal
$$;
REVOKE EXECUTE ON FUNCTION public.get_mess_pulse(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.get_mess_pulse(text) TO authenticated;

-- AFTER HOURS
CREATE OR REPLACE FUNCTION public.is_after_hours() RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT extract(hour FROM now() AT TIME ZONE 'Asia/Kolkata') >= 22 OR extract(hour FROM now() AT TIME ZONE 'Asia/Kolkata') < 2
$$;

CREATE TABLE public.night_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 400),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.night_messages TO authenticated;
GRANT ALL ON public.night_messages TO service_role;
ALTER TABLE public.night_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "night readable during hours" ON public.night_messages FOR SELECT TO authenticated USING (public.is_after_hours() AND created_at > now() - interval '5 hours');
CREATE POLICY "night post during hours" ON public.night_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id AND public.is_after_hours());

-- CRUSH RADAR
CREATE TABLE public.crushes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  target_hash text NOT NULL,
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_hash)
);
GRANT ALL ON public.crushes TO service_role;
ALTER TABLE public.crushes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.crush_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL,
  user_b uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_a, user_b)
);
GRANT SELECT ON public.crush_matches TO authenticated;
GRANT ALL ON public.crush_matches TO service_role;
ALTER TABLE public.crush_matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "see own matches" ON public.crush_matches FOR SELECT TO authenticated USING (auth.uid() = user_a OR auth.uid() = user_b);

CREATE OR REPLACE FUNCTION public.mask_identifier(_v text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN position('@' in trim(_v)) > 1 THEN
    left(lower(trim(_v)), 2) || '•••@' || split_part(lower(trim(_v)), '@', 2)
  ELSE '@' || left(lower(ltrim(trim(_v), '@')), 2) || '•••' END
$$;

CREATE OR REPLACE FUNCTION public.check_crush_matches(_uid uuid) RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n int := 0;
BEGIN
  FOR r IN
    SELECT DISTINCT ui.user_id AS other
    FROM public.crushes c
    JOIN public.user_identifiers ui ON ui.id_hash = c.target_hash
    WHERE c.user_id = _uid AND ui.user_id <> _uid
      AND EXISTS (
        SELECT 1 FROM public.crushes c2 JOIN public.user_identifiers mine ON mine.id_hash = c2.target_hash
        WHERE c2.user_id = ui.user_id AND mine.user_id = _uid)
  LOOP
    INSERT INTO public.crush_matches(user_a, user_b) VALUES (least(_uid, r.other), greatest(_uid, r.other)) ON CONFLICT DO NOTHING;
    IF FOUND THEN n := n + 1; END IF;
  END LOOP;
  RETURN n;
END; $$;
REVOKE EXECUTE ON FUNCTION public.check_crush_matches(uuid) FROM anon, authenticated, public;

CREATE OR REPLACE FUNCTION public.add_crush(_target text) RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); t text := trim(_target); hsh text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF t IS NULL OR char_length(t) < 3 OR char_length(t) > 100 THEN RAISE EXCEPTION 'Enter a valid CU email or Instagram handle'; END IF;
  IF position('@' in t) > 1 AND lower(split_part(t, '@', 2)) NOT IN ('cuchd.in','cumail.in') THEN
    RAISE EXCEPTION 'Emails must be @cuchd.in or @cumail.in';
  END IF;
  IF position('@' in t) <= 1 AND ltrim(t, '@') !~ '^[A-Za-z0-9._]{1,30}$' THEN RAISE EXCEPTION 'Invalid Instagram handle'; END IF;
  hsh := public.hash_identifier(t);
  IF EXISTS (SELECT 1 FROM public.user_identifiers WHERE user_id = uid AND id_hash = hsh) THEN RAISE EXCEPTION 'That''s you 😅'; END IF;
  IF (SELECT count(*) FROM public.crushes WHERE user_id = uid) >= 3 THEN RAISE EXCEPTION 'You can only have 3 crushes on radar'; END IF;
  INSERT INTO public.crushes(user_id, target_hash, label) VALUES (uid, hsh, public.mask_identifier(t)) ON CONFLICT DO NOTHING;
  RETURN public.check_crush_matches(uid);
END; $$;
REVOKE EXECUTE ON FUNCTION public.add_crush(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.add_crush(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.remove_crush(_id uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.crushes WHERE id = _id AND user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.remove_crush(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.remove_crush(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.my_crushes() RETURNS TABLE(id uuid, label text, created_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id, label, created_at FROM public.crushes WHERE user_id = auth.uid() ORDER BY created_at
$$;
REVOKE EXECUTE ON FUNCTION public.my_crushes() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.my_crushes() TO authenticated;

CREATE OR REPLACE FUNCTION public.set_instagram(_handle text) RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); hh text := ltrim(trim(_handle), '@');
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF hh = '' THEN DELETE FROM public.user_identifiers WHERE user_id = uid AND kind = 'instagram'; RETURN 0; END IF;
  IF hh !~ '^[A-Za-z0-9._]{1,30}$' THEN RAISE EXCEPTION 'Invalid Instagram handle'; END IF;
  INSERT INTO public.user_identifiers(user_id, kind, id_hash) VALUES (uid, 'instagram', public.hash_identifier(hh))
  ON CONFLICT (user_id, kind) DO UPDATE SET id_hash = EXCLUDED.id_hash;
  RETURN public.check_crush_matches(uid);
END; $$;
REVOKE EXECUTE ON FUNCTION public.set_instagram(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.set_instagram(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.has_instagram() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_identifiers WHERE user_id = auth.uid() AND kind = 'instagram')
$$;
REVOKE EXECUTE ON FUNCTION public.has_instagram() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.has_instagram() TO authenticated;

CREATE OR REPLACE FUNCTION public.my_matches() RETURNS TABLE(id uuid, other_handle text, created_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, p.handle, m.created_at FROM public.crush_matches m
  JOIN public.profiles p ON p.id = CASE WHEN m.user_a = auth.uid() THEN m.user_b ELSE m.user_a END
  WHERE auth.uid() IN (m.user_a, m.user_b) ORDER BY m.created_at DESC
$$;
REVOKE EXECUTE ON FUNCTION public.my_matches() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.my_matches() TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.night_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.crush_matches;