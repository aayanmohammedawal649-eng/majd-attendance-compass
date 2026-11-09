create type public.app_role as enum ('admin','teacher','parent');
create type public.attendance_status as enum ('present','absent','late');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  teacher_id uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.classes to authenticated;
grant all on public.classes to service_role;
alter table public.classes enable row level security;

create table public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  full_name text not null,
  parent_id uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.students to authenticated;
grant all on public.students to service_role;
alter table public.students enable row level security;

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null,
  status attendance_status not null,
  marked_by uuid,
  updated_at timestamptz not null default now(),
  unique (student_id, date)
);
grant select, insert, update, delete on public.attendance to authenticated;
grant all on public.attendance to service_role;
alter table public.attendance enable row level security;

create or replace function public.teaches_student(_user_id uuid, _student_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.students s join public.classes c on c.id = s.class_id
    where s.id = _student_id and c.teacher_id = _user_id)
$$;
create or replace function public.parent_of_student(_user_id uuid, _student_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.students where id = _student_id and parent_id = _user_id)
$$;
create or replace function public.parent_in_class(_user_id uuid, _class_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.students where class_id = _class_id and parent_id = _user_id)
$$;

-- profiles
create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());
create policy "admin profile all" on public.profiles for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
-- roles
create policy "own roles read" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin roles manage" on public.user_roles for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
-- classes
create policy "classes read" on public.classes for select to authenticated using (public.has_role(auth.uid(),'admin') or teacher_id = auth.uid() or public.parent_in_class(auth.uid(), id));
create policy "classes admin" on public.classes for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
-- students
create policy "students read" on public.students for select to authenticated using (public.has_role(auth.uid(),'admin') or parent_id = auth.uid() or public.teaches_student(auth.uid(), id));
create policy "students admin" on public.students for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
-- attendance
create policy "attendance read" on public.attendance for select to authenticated using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id) or public.parent_of_student(auth.uid(), student_id));
create policy "attendance insert" on public.attendance for insert to authenticated with check (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "attendance update" on public.attendance for update to authenticated using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "attendance delete" on public.attendance for delete to authenticated using (public.has_role(auth.uid(),'admin'));

-- signup trigger: first user becomes admin, others parent (admin can change)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), coalesce(new.email,''));
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'parent');
  end if;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();