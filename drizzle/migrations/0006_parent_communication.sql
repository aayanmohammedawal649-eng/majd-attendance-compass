create type public.contact_method as enum ('whatsapp','email','both');
create type public.notification_kind as enum ('behaviour','absence');
create type public.notification_channel as enum ('whatsapp','email');
create type public.notification_status as enum ('pending','accepted','sent','delivered','read','failed');

-- Parent / guardian contacts: several per student.
create table public.parent_contacts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  relationship text not null default 'Parent' check (char_length(relationship) <= 40),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  email text check (email is null or email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  alt_phone text check (alt_phone is null or alt_phone ~ '^\+[1-9][0-9]{7,14}$'),
  preferred_method public.contact_method not null default 'whatsapp',
  consent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index parent_contacts_student_idx on public.parent_contacts (student_id);

grant select, insert, update, delete on public.parent_contacts to authenticated;
grant all on public.parent_contacts to service_role;
alter table public.parent_contacts enable row level security;

create policy "contacts read" on public.parent_contacts for select to authenticated
  using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "contacts admin write" on public.parent_contacts for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

comment on column public.students.parent_email is 'DEPRECATED: replaced by parent_contacts';

-- Behaviour incident details on deductions (0 points = report only).
alter table public.behaviour_deductions
  add column category text not null default 'Other' check (char_length(category) <= 60),
  add column comment text check (comment is null or char_length(comment) <= 500),
  add column incident_time time;
alter table public.behaviour_deductions drop constraint behaviour_deductions_points_check;
alter table public.behaviour_deductions add constraint behaviour_deductions_points_check check (points between 0 and 20);
comment on column public.behaviour_deductions.parent_notified_at is 'DEPRECATED: replaced by notifications';

-- Parent notifications: queued after staff review; only the server changes delivery status.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  contact_id uuid references public.parent_contacts(id) on delete set null,
  kind public.notification_kind not null,
  source_key text not null,
  channel public.notification_channel not null,
  recipient text not null,
  body text not null check (char_length(body) between 1 and 2000),
  status public.notification_status not null default 'pending',
  status_note text,
  provider_message_id text,
  created_by uuid,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (kind, source_key, recipient, channel)
);
create index notifications_created_idx on public.notifications (created_at desc);
create index notifications_student_idx on public.notifications (student_id);

grant select, insert on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;

create policy "notifications read" on public.notifications for select to authenticated
  using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "notifications queue" on public.notifications for insert to authenticated
  with check (
    (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id))
    and status = 'pending' and provider_message_id is null and sent_at is null
    and created_by = auth.uid()
  );