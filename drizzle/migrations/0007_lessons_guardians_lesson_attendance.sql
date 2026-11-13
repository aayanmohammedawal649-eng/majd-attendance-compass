-- Lessons: the same 6 lessons each day for a class, with name and time.
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  session smallint not null check (session between 1 and 6),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  start_time time,
  end_time time,
  updated_at timestamptz not null default now(),
  unique (class_id, session),
  check (start_time is null or end_time is null or end_time > start_time)
);
grant select, insert, update, delete on public.lessons to authenticated;
grant all on public.lessons to service_role;
alter table public.lessons enable row level security;
create policy "lessons read" on public.lessons for select to authenticated
  using (public.has_role(auth.uid(),'admin') or exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid()));
create policy "lessons admin write" on public.lessons for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

-- Attendance per lesson (session 0 = whole-day records from before lessons).
alter table public.attendance add column session smallint not null default 0 check (session between 0 and 6);
alter table public.attendance drop constraint attendance_student_id_date_key;
alter table public.attendance add constraint attendance_student_date_session_key unique (student_id, date, session);

-- Parents / guardians: one parent can be attached to several students.
create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  email text check (email is null or email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  alt_phone text check (alt_phone is null or alt_phone ~ '^\+[1-9][0-9]{7,14}$'),
  preferred_method public.contact_method not null default 'whatsapp',
  consent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.guardian_students (
  guardian_id uuid not null references public.guardians(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  relationship text not null default 'Parent' check (char_length(relationship) between 1 and 40),
  created_at timestamptz not null default now(),
  primary key (guardian_id, student_id)
);
create index guardian_students_student_idx on public.guardian_students (student_id);

grant select, insert, update, delete on public.guardians to authenticated;
grant all on public.guardians to service_role;
grant select, insert, update, delete on public.guardian_students to authenticated;
grant all on public.guardian_students to service_role;
alter table public.guardians enable row level security;
alter table public.guardian_students enable row level security;

create policy "guardian links read" on public.guardian_students for select to authenticated
  using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "guardian links admin write" on public.guardian_students for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "guardians read" on public.guardians for select to authenticated
  using (public.has_role(auth.uid(),'admin') or exists (
    select 1 from public.guardian_students gs where gs.guardian_id = id and public.teaches_student(auth.uid(), gs.student_id)));
create policy "guardians admin write" on public.guardians for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

comment on table public.parent_contacts is 'DEPRECATED: replaced by guardians + guardian_students';

-- Messages: free messages, and "opened" = opened in WhatsApp/email on the staff device (staff press send there).
alter type public.notification_kind add value if not exists 'message';
alter type public.notification_status add value if not exists 'opened';
alter table public.notifications add column guardian_id uuid references public.guardians(id) on delete set null;
comment on column public.notifications.contact_id is 'DEPRECATED: replaced by guardian_id';

drop policy "notifications queue" on public.notifications;
create policy "notifications queue" on public.notifications for insert to authenticated
  with check (
    (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id))
    and status::text in ('pending','opened') and provider_message_id is null and sent_at is null
    and created_by = auth.uid()
    and (guardian_id is null or exists (select 1 from public.guardian_students gs where gs.guardian_id = notifications.guardian_id and gs.student_id = notifications.student_id))
  );