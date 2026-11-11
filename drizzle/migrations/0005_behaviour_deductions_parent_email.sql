alter table public.students add column parent_email text
  check (parent_email is null or parent_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$');

create table public.behaviour_deductions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null,
  session smallint check (session between 1 and 6),
  points smallint not null check (points between 1 and 20),
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  created_by uuid,
  created_at timestamptz not null default now(),
  parent_notified_at timestamptz
);
create index behaviour_deductions_student_date_idx on public.behaviour_deductions (student_id, date);

grant select, insert, update, delete on public.behaviour_deductions to authenticated;
grant all on public.behaviour_deductions to service_role;

alter table public.behaviour_deductions enable row level security;

create policy "deductions read" on public.behaviour_deductions for select to authenticated
  using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "deductions insert" on public.behaviour_deductions for insert to authenticated
  with check (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "deductions update" on public.behaviour_deductions for update to authenticated
  using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "deductions delete" on public.behaviour_deductions for delete to authenticated
  using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));

-- Leaderboards: weekly total = behaviour points minus misbehaviour deductions.
drop function if exists public.class_leaderboard(uuid, date, date);
create function public.class_leaderboard(_class_id uuid, _from date, _to date)
returns table (student_id uuid, full_name text, total integer, sessions integer, deducted integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.has_role(auth.uid(),'admin')
          or exists (select 1 from public.classes c where c.id = _class_id and c.teacher_id = auth.uid())
          or public.parent_in_class(auth.uid(), _class_id)) then
    raise exception 'not allowed';
  end if;
  return query
    select s.id, s.full_name,
           (coalesce(m.pts, 0) - coalesce(d.pts, 0))::integer,
           coalesce(m.cnt, 0)::integer,
           coalesce(d.pts, 0)::integer
    from public.students s
    left join (select b.student_id, sum(b.points) pts, count(*) cnt from public.behaviour_marks b
               where b.date between _from and _to group by b.student_id) m on m.student_id = s.id
    left join (select x.student_id, sum(x.points) pts from public.behaviour_deductions x
               where x.date between _from and _to group by x.student_id) d on d.student_id = s.id
    where s.class_id = _class_id;
end;
$$;
revoke execute on function public.class_leaderboard(uuid, date, date) from public, anon;
grant execute on function public.class_leaderboard(uuid, date, date) to authenticated;

drop function if exists public.school_leaderboard(date, date);
create function public.school_leaderboard(_from date, _to date)
returns table (student_id uuid, full_name text, class_id uuid, class_name text, total integer, sessions integer, deducted integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.has_role(auth.uid(),'admin')
          or public.has_role(auth.uid(),'teacher')
          or exists (select 1 from public.students p where p.parent_id = auth.uid())) then
    raise exception 'not allowed';
  end if;
  return query
    select s.id, s.full_name, c.id, c.name,
           (coalesce(m.pts, 0) - coalesce(d.pts, 0))::integer,
           coalesce(m.cnt, 0)::integer,
           coalesce(d.pts, 0)::integer
    from public.students s
    join public.classes c on c.id = s.class_id
    left join (select b.student_id, sum(b.points) pts, count(*) cnt from public.behaviour_marks b
               where b.date between _from and _to group by b.student_id) m on m.student_id = s.id
    left join (select x.student_id, sum(x.points) pts from public.behaviour_deductions x
               where x.date between _from and _to group by x.student_id) d on d.student_id = s.id;
end;
$$;
revoke execute on function public.school_leaderboard(date, date) from public, anon;
grant execute on function public.school_leaderboard(date, date) to authenticated;