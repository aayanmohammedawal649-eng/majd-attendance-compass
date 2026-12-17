-- Configurable staff experience and metadata-only audit history.
ALTER TABLE public.school_settings
  ADD COLUMN IF NOT EXISTS welcome_tour_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS welcome_tour_version integer NOT NULL DEFAULT 1 CHECK (welcome_tour_version >= 1),
  ADD COLUMN IF NOT EXISTS session_idle_minutes smallint NOT NULL DEFAULT 15
    CHECK (session_idle_minutes BETWEEN 5 AND 120);

CREATE TABLE IF NOT EXISTS public.activity_audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE')),
  table_name text NOT NULL,
  record_id text,
  changed_columns text[] NOT NULL DEFAULT '{}',
  occurred_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.activity_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.activity_audit_logs FROM anon, authenticated;
GRANT SELECT ON public.activity_audit_logs TO authenticated;

CREATE POLICY "super admins read activity audit logs"
ON public.activity_audit_logs FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::public.app_role));

CREATE OR REPLACE FUNCTION public.capture_activity_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  old_row jsonb;
  new_row jsonb;
  row_data jsonb;
  changed text[] := '{}';
  key_name text;
  record_key text;
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') THEN old_row := to_jsonb(OLD); END IF;
  IF TG_OP IN ('INSERT','UPDATE') THEN new_row := to_jsonb(NEW); END IF;
  IF TG_OP = 'INSERT' THEN
    row_data := new_row;
  ELSIF TG_OP = 'DELETE' THEN
    row_data := old_row;
  ELSE
    row_data := new_row;
    FOR key_name IN SELECT jsonb_object_keys(new_row) LOOP
      IF old_row -> key_name IS DISTINCT FROM new_row -> key_name THEN
        changed := array_append(changed, key_name);
      END IF;
    END LOOP;
    IF cardinality(changed) = 0 THEN RETURN NEW; END IF;
  END IF;
  record_key := COALESCE(row_data ->> 'id', row_data ->> 'user_id', row_data ->> 'email',
                         row_data ->> 'student_id', row_data ->> 'guardian_id');
  INSERT INTO public.activity_audit_logs(actor_id, action, table_name, record_id, changed_columns)
  VALUES (auth.uid(), TG_OP, TG_TABLE_NAME, record_key,
          CASE WHEN TG_OP = 'UPDATE' THEN changed ELSE ARRAY(SELECT jsonb_object_keys(row_data)) END);
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DO $$
DECLARE table_to_audit text;
BEGIN
  FOREACH table_to_audit IN ARRAY ARRAY[
    'profiles','user_roles','classes','students','attendance','behaviour_marks',
    'staff_access','behaviour_deductions','parent_contacts','notifications',
    'lessons','guardians','guardian_students','school_settings','site_slides','announcements'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS audit_changes ON public.%I', table_to_audit);
    EXECUTE format('CREATE TRIGGER audit_changes AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.capture_activity_audit()', table_to_audit);
  END LOOP;
END;
$$;
