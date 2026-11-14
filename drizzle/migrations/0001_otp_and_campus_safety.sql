CREATE TABLE public.email_otps (email text NOT NULL, purpose text NOT NULL CHECK (purpose IN ('signup','reset')), otp_hash text NOT NULL, expires_at timestamptz NOT NULL, attempts integer NOT NULL DEFAULT 0, consumed_at timestamptz, PRIMARY KEY(email,purpose));
GRANT ALL ON public.email_otps TO service_role;
ALTER TABLE public.email_otps ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.consume_email_otp(_email text,_purpose text,_hash text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.email_otps;
BEGIN
SELECT * INTO r FROM public.email_otps WHERE email=_email AND purpose=_purpose FOR UPDATE;
IF NOT FOUND OR r.consumed_at IS NOT NULL OR r.expires_at<=now() OR r.attempts>=5 THEN RETURN false; END IF;
UPDATE public.email_otps SET attempts=attempts+1 WHERE email=_email AND purpose=_purpose;
IF r.otp_hash<>_hash THEN RETURN false; END IF;
UPDATE public.email_otps SET consumed_at=now() WHERE email=_email AND purpose=_purpose;
RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.consume_email_otp(text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.consume_email_otp(text,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.otp_auth_user(_email text) RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ SELECT id FROM auth.users WHERE lower(email)=lower(_email) LIMIT 1 $$;
REVOKE ALL ON FUNCTION public.otp_auth_user(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.otp_auth_user(text) TO service_role;
CREATE TABLE public.content_reports (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE, message_id uuid REFERENCES public.night_messages(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), CHECK ((post_id IS NOT NULL)::int+(message_id IS NOT NULL)::int=1), UNIQUE(user_id,post_id), UNIQUE(user_id,message_id));
GRANT SELECT,INSERT ON public.content_reports TO authenticated;
GRANT ALL ON public.content_reports TO service_role;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reports own read" ON public.content_reports FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY "reports own insert" ON public.content_reports FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid());
ALTER TABLE public.posts ADD COLUMN report_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.night_messages ADD COLUMN report_count integer NOT NULL DEFAULT 0;
CREATE OR REPLACE FUNCTION public.increment_content_reports() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.post_id IS NOT NULL THEN UPDATE public.posts SET report_count=report_count+1 WHERE id=NEW.post_id;
ELSE UPDATE public.night_messages SET report_count=report_count+1 WHERE id=NEW.message_id; END IF;
RETURN NEW; END $$;
CREATE TRIGGER count_unique_report AFTER INSERT ON public.content_reports FOR EACH ROW EXECUTE FUNCTION public.increment_content_reports();
CREATE POLICY "hide reported posts" ON public.posts AS RESTRICTIVE FOR SELECT TO authenticated USING(report_count<3);
CREATE POLICY "hide reported night messages" ON public.night_messages AS RESTRICTIVE FOR SELECT TO authenticated USING(report_count<3);
CREATE OR REPLACE FUNCTION public.validate_campus_content() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE content text;
BEGIN
content:=lower(NEW.body);
IF TG_TABLE_NAME='posts' THEN content:=content || ' ' || coalesce(NEW.poll_options::text,''); END IF;
IF content ~ '(^|[^0-9])([+]91[ .-]?)?[6-9]([ .-]?[0-9]){9}([^0-9]|$)' OR content ~ '@[[:space:]]*(cuchd|cumail)[[:space:]]*[.][[:space:]]*in' THEN RAISE EXCEPTION 'Remove personal phone numbers and CU email addresses before posting'; END IF;
IF content ~ '(^|[^a-z])(nigger|nigga|faggot|chink|rape you|kill yourself|go kill yourself|i will kill you|i will rape you|teri maa ki chut|madarchod|bhenchod|behenchod)([^a-z]|$)' THEN RAISE EXCEPTION 'Harassment and hateful content are not allowed'; END IF;
RETURN NEW;
END $$;
CREATE TRIGGER safe_posts BEFORE INSERT OR UPDATE OF body,poll_options ON public.posts FOR EACH ROW EXECUTE FUNCTION public.validate_campus_content();
CREATE TRIGGER safe_night_messages BEFORE INSERT OR UPDATE OF body ON public.night_messages FOR EACH ROW EXECUTE FUNCTION public.validate_campus_content();
CREATE TRIGGER safe_comments BEFORE INSERT OR UPDATE OF body ON public.comments FOR EACH ROW EXECUTE FUNCTION public.validate_campus_content();