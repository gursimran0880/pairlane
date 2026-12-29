-- Problems in several languages and of several kinds, and a language per room.

alter table public.problems
  add column category  text not null default 'Algorithms' check (char_length(category) between 1 and 40),
  add column languages text[] not null default '{javascript}' check (cardinality(languages) between 1 and 6),
  add column starters  jsonb not null default '{}' check (jsonb_typeof(starters) = 'object'),
  add column drivers   jsonb not null default '{}' check (jsonb_typeof(drivers) = 'object'),
  add column setup     text not null default '' check (char_length(setup) <= 10000);
update public.problems set starters = jsonb_build_object('javascript', starter_code);

alter table public.rooms
  add column language text not null default 'javascript'
  check (language in ('javascript', 'typescript', 'python', 'sql', 'html', 'text'));

create or replace function private.make_room(
  p_title text, p_name text, p_slug text, p_demo boolean, p_life interval
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_problem public.problems;
  v_room uuid;
begin
  select * into v_problem from public.problems where slug = p_slug;
  if v_problem.id is null then
    raise exception 'unknown problem' using errcode = '22023';
  end if;
  insert into public.rooms (title, created_by, problem_id, language, is_demo, expires_at)
  values (
    coalesce(nullif(private.clean_label(p_title, 80), ''), 'Interview'),
    me, v_problem.id, v_problem.languages[1], p_demo, now() + p_life
  )
  returning id into v_room;
  insert into public.room_members (room_id, user_id, role, display_name)
  values (v_room, me, 'interviewer',
          coalesce(nullif(private.clean_label(p_name, 40), ''), 'Interviewer'));
  insert into public.room_invites (room_id, token) values (v_room, private.new_token());
  insert into public.interviewer_notes (room_id) values (v_room);
  return v_room;
end
$$;

-- Keeps the room's language when the new problem offers it.
create or replace function public.set_problem(p_room uuid, p_problem text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_problem public.problems;
begin
  perform private.require_interviewer(p_room);
  select * into v_problem from public.problems where slug = p_problem;
  if v_problem.id is null then
    raise exception 'unknown problem' using errcode = '22023';
  end if;
  update public.rooms set
    problem_id = v_problem.id,
    language = case when language = any (v_problem.languages) then language else v_problem.languages[1] end
  where id = p_room and status = 'open';
end
$$;

-- Either person may choose the language: candidates usually pick their own.
create function public.set_language(p_room uuid, p_language text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.room_role(p_room) is null or not private.is_live(p_room) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.rooms r set language = p_language
  from public.problems p
  where r.id = p_room and p.id = r.problem_id and p_language = any (p.languages);
  if not found then
    raise exception 'unknown language' using errcode = '22023';
  end if;
end
$$;
revoke execute on function public.set_language(uuid, text) from public, anon;
grant execute on function public.set_language(uuid, text) to authenticated;
