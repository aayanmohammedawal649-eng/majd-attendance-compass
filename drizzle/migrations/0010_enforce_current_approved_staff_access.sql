CREATE OR REPLACE FUNCTION public.staff_has_access(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT EXISTS (
   SELECT 1 FROM auth.users u
   WHERE u.id = _user_id AND u.email_confirmed_at IS NOT NULL
   AND (
     EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'super_admin')
     OR EXISTS (
       SELECT 1 FROM public.staff_access a JOIN public.user_roles r ON r.user_id = u.id AND r.role = a.role
       WHERE a.email = lower(btrim(u.email)) AND a.role IN ('admin', 'teacher')
     )
   )
 )
$$;
REVOKE ALL ON FUNCTION public.staff_has_access(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_has_access(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT public.staff_has_access(_user_id) AND EXISTS (
   SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
 )
$$;

CREATE OR REPLACE FUNCTION public.apply_staff_access(_user_id uuid, _email text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _role public.app_role;
BEGIN
 IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'super_admin') THEN RETURN; END IF;
 SELECT a.role INTO _role FROM public.staff_access a JOIN auth.users u ON u.id = _user_id
 WHERE u.email_confirmed_at IS NOT NULL AND lower(btrim(u.email)) = lower(btrim(_email))
 AND a.email = lower(btrim(u.email)) AND a.role IN ('admin', 'teacher');
 DELETE FROM public.user_roles WHERE user_id = _user_id;
 IF _role IS NOT NULL THEN
   INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role) ON CONFLICT DO NOTHING;
 END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.apply_staff_access(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_staff_access(uuid,text) TO service_role;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
 INSERT INTO public.profiles (id, full_name, email)
 VALUES (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), coalesce(new.email,''));
 IF new.email_confirmed_at IS NOT NULL THEN PERFORM public.apply_staff_access(new.id, new.email); END IF;
 RETURN new;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

CREATE OR REPLACE FUNCTION public.handle_user_confirmed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
 PERFORM public.apply_staff_access(new.id, new.email);
 UPDATE public.profiles SET email = coalesce(new.email, '') WHERE id = new.id;
 RETURN new;
END;
$$;
DROP TRIGGER IF EXISTS on_auth_user_confirmed_staff ON auth.users;
CREATE TRIGGER on_auth_user_confirmed_staff AFTER UPDATE OF email, email_confirmed_at ON auth.users
FOR EACH ROW WHEN (old.email IS DISTINCT FROM new.email OR old.email_confirmed_at IS DISTINCT FROM new.email_confirmed_at)
EXECUTE FUNCTION public.handle_user_confirmed();

DO $$
DECLARE _table text; _name text; _definition text;
BEGIN
 FOREACH _table IN ARRAY ARRAY['announcements','attendance','behaviour_deductions','behaviour_marks','classes','guardian_students','guardians','lessons','notifications','profiles','school_settings','site_slides','staff_access','students','user_roles'] LOOP
   EXECUTE format('CREATE POLICY "current approved staff required" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.staff_has_access(auth.uid())) WITH CHECK (public.staff_has_access(auth.uid()))', _table);
 END LOOP;
 FOREACH _name IN ARRAY ARRAY['class_leaderboard','school_leaderboard'] LOOP
   SELECT pg_get_functiondef(p.oid) INTO _definition FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname=_name;
   IF _definition IS NULL THEN RAISE EXCEPTION 'Missing leaderboard function %', _name; END IF;
   _definition := replace(_definition, E'begin\n', E'begin\n  if not public.staff_has_access(auth.uid()) then raise exception ''not allowed''; end if;\n');
   EXECUTE _definition;
 END LOOP;
END;
$$;