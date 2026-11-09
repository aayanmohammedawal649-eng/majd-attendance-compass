-- Weekly whole-school leaderboard: names, class and totals only. Visible to admins, teachers and parents with a linked child.
create or replace function public.school_leaderboard(_from date, _to date)
returns table (student_id uuid, full_name text, class_id uuid, class_name text, total integer, sessions integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.has_role(auth.uid(),'admin')
          or public.has_role(auth.uid(),'teacher')
          or exists (select 1 from public.students p where p.parent_id = auth.uid())) then
    raise exception 'not allowed';
  end if;
  return query
    select s.id, s.full_name, c.id, c.name,
           coalesce(sum(b.points), 0)::integer,
           count(b.id)::integer
    from public.students s
    join public.classes c on c.id = s.class_id
    left join public.behaviour_marks b on b.student_id = s.id and b.date between _from and _to
    group by s.id, s.full_name, c.id, c.name;
end;
$$;
revoke execute on function public.school_leaderboard(date, date) from public, anon;
grant execute on function public.school_leaderboard(date, date) to authenticated;