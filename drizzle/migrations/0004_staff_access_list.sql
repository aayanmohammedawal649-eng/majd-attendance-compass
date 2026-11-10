-- Approved staff emails. Only emails on this list get a role (and so any access) after confirming their address.
create table public.staff_access (
  email text primary key check (email = lower(btrim(email)) and position('@' in email) > 1),
  role public.app_role not null default 'teacher' check (role in ('teacher', 'admin')),
  added_by uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.staff_access to authenticated;
grant all on public.staff_access to service_role;
alter table public.staff_access enable row level security;
create policy "staff access read" on public.staff_access for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'super_admin'));
create policy "staff access manage" on public.staff_access for all to authenticated
  using (public.has_role(auth.uid(), 'super_admin')) with check (public.has_role(auth.uid(), 'super_admin'));

-- Sets a user's role from the approved list. Super admins are never changed.
create or replace function public.apply_staff_access(_user_id uuid, _email text)
returns void language plpgsql security definer set search_path = public as $$
declare _role public.app_role;
begin
  if public.has_role(_user_id, 'super_admin') then return; end if;
  select role into _role from public.staff_access where email = lower(btrim(_email));
  delete from public.user_roles where user_id = _user_id;
  if _role is not null then
    insert into public.user_roles (user_id, role) values (_user_id, _role) on conflict do nothing;
  end if;
end; $$;
revoke execute on function public.apply_staff_access(uuid, text) from public, anon, authenticated;

-- Re-applies roles for confirmed accounts whenever the list changes.
create or replace function public.staff_access_changed()
returns trigger language plpgsql security definer set search_path = public as $$
declare _uid uuid; _emails text[];
begin
  if tg_op = 'DELETE' then _emails := array[old.email];
  elsif tg_op = 'UPDATE' then _emails := array[old.email, new.email];
  else _emails := array[new.email];
  end if;
  for _uid in select u.id from auth.users u where lower(u.email) = any(_emails) and u.email_confirmed_at is not null loop
    perform public.apply_staff_access(_uid, (select email from auth.users where id = _uid));
  end loop;
  return null;
end; $$;
revoke execute on function public.staff_access_changed() from public, anon, authenticated;
create trigger on_staff_access_changed after insert or update or delete on public.staff_access
  for each row execute function public.staff_access_changed();

-- New accounts: first account becomes super admin; others get a role only if their confirmed email is approved.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), coalesce(new.email,''));
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin'), (new.id, 'super_admin');
  elsif new.email_confirmed_at is not null then
    perform public.apply_staff_access(new.id, new.email);
  end if;
  return new;
end; $$;

-- Email sign-ups get their role only once they confirm the address.
create or replace function public.handle_user_confirmed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.apply_staff_access(new.id, new.email);
  return new;
end; $$;
revoke execute on function public.handle_user_confirmed() from public, anon, authenticated;
create trigger on_auth_user_confirmed_staff after update of email_confirmed_at on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_user_confirmed();

-- Roles now follow the approved list; only the super admin may touch role rows directly, and never the super admin role.
drop policy if exists "admin roles manage" on public.user_roles;
create policy "super admin roles manage" on public.user_roles for all to authenticated
  using (public.has_role(auth.uid(), 'super_admin') and role <> 'super_admin')
  with check (public.has_role(auth.uid(), 'super_admin') and role <> 'super_admin');