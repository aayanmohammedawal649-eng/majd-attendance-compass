create table public.behaviour_marks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null,
  session smallint not null check (session between 1 and 6),
  points smallint not null check (points between 0 and 20),
  marked_by uuid,
  updated_at timestamptz not null default now(),
  unique (student_id, date, session)
);
create index behaviour_marks_date_idx on public.behaviour_marks (date);

grant select, insert, update, delete on public.behaviour_marks to authenticated;
grant all on public.behaviour_marks to service_role;

alter table public.behaviour_marks enable row level security;

create policy "behaviour read" on public.behaviour_marks for select to authenticated
  using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id) or public.parent_of_student(auth.uid(), student_id));
create policy "behaviour insert" on public.behaviour_marks for insert to authenticated
  with check (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "behaviour update" on public.behaviour_marks for update to authenticated
  using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));
create policy "behaviour delete" on public.behaviour_marks for delete to authenticated
  using (public.has_role(auth.uid(),'admin') or public.teaches_student(auth.uid(), student_id));

-- Weekly class leaderboard: names and totals only, visible to admins, the class teacher and parents with a child in the class.
create or replace function public.class_leaderboard(_class_id uuid, _from date, _to date)
returns table (student_id uuid, full_name text, total integer, sessions integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.has_role(auth.uid(),'admin')
          or exists (select 1 from public.classes c where c.id = _class_id and c.teacher_id = auth.uid())
          or public.parent_in_class(auth.uid(), _class_id)) then
    raise exception 'not allowed';
  end if;
  return query
    select s.id, s.full_name,
           coalesce(sum(b.points), 0)::integer,
           count(b.id)::integer
    from public.students s
    left join public.behaviour_marks b on b.student_id = s.id and b.date between _from and _to
    where s.class_id = _class_id
    group by s.id, s.full_name;
end;
$$;
revoke execute on function public.class_leaderboard(uuid, date, date) from public, anon;
grant execute on function public.class_leaderboard(uuid, date, date) to authenticated;