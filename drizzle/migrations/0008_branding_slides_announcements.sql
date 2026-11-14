-- School branding: a single settings row, readable by everyone (homepage), editable by the super admin.
create table public.school_settings (
  id boolean primary key default true check (id),
  school_name text not null default 'Majd International School' check (char_length(btrim(school_name)) between 1 and 120),
  tagline text check (tagline is null or char_length(tagline) <= 200),
  logo_path text,
  contact_phone text check (contact_phone is null or contact_phone ~ '^\+[1-9][0-9]{7,14}$'),
  contact_email text check (contact_email is null or contact_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.school_settings (id, tagline) values (true, 'Every student, every day, accounted for.');
grant select on public.school_settings to anon, authenticated;
grant update on public.school_settings to authenticated;
grant all on public.school_settings to service_role;
alter table public.school_settings enable row level security;
create policy "settings public read" on public.school_settings for select to anon, authenticated using (true);
create policy "settings super admin update" on public.school_settings for update to authenticated
  using (public.has_role(auth.uid(), 'super_admin')) with check (public.has_role(auth.uid(), 'super_admin'));

-- Homepage slideshow. Live columns are public once published; draft_* columns hold unpublished edits.
create table public.site_slides (
  id uuid primary key default gen_random_uuid(),
  title text not null default '' check (char_length(title) <= 120),
  description text not null default '' check (char_length(description) <= 400),
  image_path text,
  draft_title text not null check (char_length(btrim(draft_title)) between 1 and 120),
  draft_description text not null default '' check (char_length(draft_description) <= 400),
  draft_image_path text,
  position integer not null default 0,
  is_published boolean not null default false,
  has_changes boolean not null default true,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index site_slides_position_idx on public.site_slides (position);
grant select (id, title, description, image_path, position, is_published) on public.site_slides to anon;
grant select, insert, update, delete on public.site_slides to authenticated;
grant all on public.site_slides to service_role;
alter table public.site_slides enable row level security;
create policy "slides public read" on public.site_slides for select to anon, authenticated
  using (is_published or public.has_role(auth.uid(), 'super_admin'));
create policy "slides super admin write" on public.site_slides for all to authenticated
  using (public.has_role(auth.uid(), 'super_admin')) with check (public.has_role(auth.uid(), 'super_admin'));

insert into public.site_slides (title, description, image_path, draft_title, draft_description, draft_image_path, position, is_published, has_changes, published_at) values
  ('Teaching with purpose', 'Our teachers bring every lesson to life, one classroom at a time.', 'builtin/slide-1.jpg', 'Teaching with purpose', 'Our teachers bring every lesson to life, one classroom at a time.', 'builtin/slide-1.jpg', 1, true, false, now()),
  ('Every child seen', 'Attention for each pupil, and attendance that never misses a name.', 'builtin/slide-2.jpg', 'Every child seen', 'Attention for each pupil, and attendance that never misses a name.', 'builtin/slide-2.jpg', 2, true, false, now()),
  ('Stronger together', 'Teachers, administrators and parents working as one school.', 'builtin/slide-3.jpg', 'Stronger together', 'Teachers, administrators and parents working as one school.', 'builtin/slide-3.jpg', 3, true, false, now());

-- Site images (logo + slides): anyone may view (needed for the public homepage), only the super admin may change.
create policy "site media read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'site-media');
create policy "site media super admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and public.has_role(auth.uid(), 'super_admin'));
create policy "site media super admin update" on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and public.has_role(auth.uid(), 'super_admin'))
  with check (bucket_id = 'site-media' and public.has_role(auth.uid(), 'super_admin'));
create policy "site media super admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and public.has_role(auth.uid(), 'super_admin'));

-- Announcements: admins write; teachers read published ones for the whole school or their own class.
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 150),
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  class_id uuid references public.classes(id) on delete cascade,
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index announcements_created_idx on public.announcements (created_at desc);
grant select, insert, update, delete on public.announcements to authenticated;
grant all on public.announcements to service_role;
alter table public.announcements enable row level security;
create policy "announcements read" on public.announcements for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or (is_published and (class_id is null or exists (
    select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid()))));
create policy "announcements admin write" on public.announcements for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));