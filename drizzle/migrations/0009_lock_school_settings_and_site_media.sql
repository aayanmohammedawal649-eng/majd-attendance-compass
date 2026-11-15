drop policy if exists "settings public read" on public.school_settings;
revoke select on public.school_settings from anon;
grant all on public.school_settings to service_role;
create policy "settings staff read" on public.school_settings
  for select to authenticated
  using (
    public.has_role(auth.uid(), 'super_admin')
    or public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  );

drop policy if exists "site media read" on storage.objects;
create policy "site media super admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'site-media' and public.has_role(auth.uid(), 'super_admin'));