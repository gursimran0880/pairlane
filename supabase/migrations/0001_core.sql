-- Pairlane core schema.
-- Every table has row-level security. Writes that need more than a simple
-- ownership check go through SECURITY DEFINER functions with a fixed, empty
-- search_path. Grants are explicit: nothing relies on default privileges.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- tables

create table public.problems (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{1,60}$'),
  title         text not null check (char_length(title) between 1 and 120),
  difficulty    text not null check (difficulty in ('Easy', 'Medium', 'Hard')),
  statement     text not null check (char_length(statement) <= 10000),
  starter_code  text not null check (char_length(starter_code) <= 10000),
  function_name text not null check (function_name ~ '^[A-Za-z_$][A-Za-z0-9_$]{0,60}$'),
  tests         jsonb not null check (jsonb_typeof(tests) = 'array'),
  position      int not null default 0
);

create table public.rooms (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 80),
  created_by uuid not null references auth.users (id) on delete cascade,
  problem_id uuid not null references public.problems (id),
  status     text not null default 'open' check (status in ('open', 'ended')),
  is_demo    boolean not null default false,
  -- Part of the Realtime topic. Raising it moves everyone to a new channel,
  -- which is how a removed member loses access at once instead of when their
  -- token expires.
  epoch      int not null default 1,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index rooms_created_by_idx on public.rooms (created_by);
create index rooms_expires_at_idx on public.rooms (expires_at);

create table public.room_invites (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  token   text not null unique
);

create table public.room_members (
  room_id      uuid not null references public.rooms (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         text not null check (role in ('interviewer', 'candidate')),
  display_name text not null check (char_length(display_name) between 1 and 40),
  joined_at    timestamptz not null default now(),
  primary key (room_id, user_id),
  -- Two seats: one interviewer and one candidate.
  unique (room_id, role)
);
create index room_members_user_idx on public.room_members (user_id);

create table public.messages (
  id         bigint generated always as identity primary key,
  room_id    uuid not null references public.rooms (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_room_idx on public.messages (room_id, id);

create table public.interviewer_notes (
  room_id    uuid primary key references public.rooms (id) on delete cascade,
  body       text not null default '' check (char_length(body) <= 20000),
  updated_at timestamptz not null default now()
);

create table public.room_snapshots (
  room_id    uuid primary key references public.rooms (id) on delete cascade,
  state      text not null check (char_length(state) <= 700000),
  rev        int not null default 1,
  updated_at timestamptz not null default now()
);

create table private.rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  count        int not null default 1
);

-- --------------------------------------------------------------- helpers

create function private.room_role(p_room uuid) returns text
language sql stable security definer set search_path = '' as $$
  select m.role from public.room_members m
  where m.room_id = p_room and m.user_id = (select auth.uid())
$$;

create function private.is_live(p_room uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.rooms r
    where r.id = p_room and r.status = 'open' and r.expires_at > now()
  )
$$;

-- Topics look like room:<uuid>:<epoch>.
create function private.can_use_topic(p_topic text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  parts text[] := regexp_match(
    p_topic,
    '^room:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):([0-9]{1,9})$'
  );
begin
  if parts is null then
    return false;
  end if;
  return exists (
    select 1
    from public.rooms r
    join public.room_members m on m.room_id = r.id
    where r.id = parts[1]::uuid
      and r.epoch = parts[2]::int
      and r.status = 'open'
      and r.expires_at > now()
      and m.user_id = (select auth.uid())
  );
end
$$;

-- Fixed-window counter. Returns false once the limit is passed.
create function private.allow(p_key text, p_max int, p_window interval) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  insert into private.rate_limits as l (key) values (p_key)
  on conflict (key) do update set
    count = case when l.window_start < now() - p_window then 1 else l.count + 1 end,
    window_start = case when l.window_start < now() - p_window then now() else l.window_start end
  returning l.count into n;
  return n <= p_max;
end
$$;

-- A one-way key for the caller's address, set by the API gateway. The address
-- itself is never stored.
create function private.caller_ip_key() returns text
language sql stable security definer set search_path = '' as $$
  select md5(coalesce(
    nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip',
    split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1),
    'unknown'
  ))
$$;

-- Removes control and text-direction characters that could disguise a name.
create function private.clean_label(p_text text, p_max int) returns text
language sql immutable set search_path = '' as $$
  select left(btrim(regexp_replace(
    coalesce(p_text, ''),
    '[\u0001-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]', '', 'g'
  )), p_max)
$$;

create function private.new_token() returns text
language sql volatile set search_path = '' as $$
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
$$;

create function private.require_interviewer(p_room uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.room_role(p_room) is distinct from 'interviewer' then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end
$$;

create function private.make_room(
  p_title text, p_name text, p_slug text, p_demo boolean, p_life interval
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_problem uuid;
  v_room uuid;
begin
  select id into v_problem from public.problems where slug = p_slug;
  if v_problem is null then
    raise exception 'unknown problem' using errcode = '22023';
  end if;
  insert into public.rooms (title, created_by, problem_id, is_demo, expires_at)
  values (
    coalesce(nullif(private.clean_label(p_title, 80), ''), 'Interview'),
    me, v_problem, p_demo, now() + p_life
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

-- ------------------------------------------------------------ public API

create function public.create_room(p_title text, p_name text, p_problem text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'sign in to create a room' using errcode = '42501';
  end if;
  if not private.allow('room:' || me, 20, interval '1 day') then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  return private.make_room(p_title, p_name, p_problem, false, interval '30 days');
end
$$;

-- Each visitor gets their own copy of the demo, so strangers never meet.
create function public.create_demo_room(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not private.allow('demo:user:' || me, 5, interval '1 hour')
     or not private.allow('demo:ip:' || private.caller_ip_key(), 10, interval '1 hour')
     or not private.allow('demo:all', 300, interval '1 day') then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  return private.make_room('Demo interview', p_name, 'two-sum', true, interval '24 hours');
end
$$;

-- Returns a status instead of raising: an exception would roll back the
-- rate-limit counter and allow unlimited guesses at tokens.
create function public.join_room(p_token text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r public.rooms;
begin
  if me is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not private.allow('join:user:' || me, 20, interval '10 minutes')
     or not private.allow('join:ip:' || private.caller_ip_key(), 60, interval '10 minutes') then
    return jsonb_build_object('status', 'rate_limited');
  end if;

  -- The row lock makes two people racing for the last seat take turns.
  select x.* into r from public.rooms x
  join public.room_invites i on i.room_id = x.id
  where i.token = p_token
  for update of x;

  if r.id is null or r.expires_at <= now() then
    return jsonb_build_object('status', 'not_found');
  end if;
  if exists (select 1 from public.room_members where room_id = r.id and user_id = me) then
    return jsonb_build_object('status', 'ok', 'room_id', r.id);
  end if;
  if r.status <> 'open' then
    return jsonb_build_object('status', 'ended');
  end if;
  if exists (select 1 from public.room_members where room_id = r.id and role = 'candidate') then
    return jsonb_build_object('status', 'full');
  end if;
  insert into public.room_members (room_id, user_id, role, display_name)
  values (r.id, me, 'candidate', coalesce(nullif(private.clean_label(p_name, 40), ''), 'Guest'));
  return jsonb_build_object('status', 'ok', 'room_id', r.id);
end
$$;

create function public.set_problem(p_room uuid, p_problem text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_problem uuid;
begin
  perform private.require_interviewer(p_room);
  select id into v_problem from public.problems where slug = p_problem;
  if v_problem is null then
    raise exception 'unknown problem' using errcode = '22023';
  end if;
  update public.rooms set problem_id = v_problem where id = p_room and status = 'open';
end
$$;

-- Removes the candidate, replaces the link and moves the room to a new channel.
create function public.reset_invite(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_interviewer(p_room);
  delete from public.room_members where room_id = p_room and role = 'candidate';
  update public.room_invites set token = private.new_token() where room_id = p_room;
  update public.rooms set epoch = epoch + 1 where id = p_room;
end
$$;

create function public.end_room(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_interviewer(p_room);
  update public.rooms set status = 'ended', epoch = epoch + 1
  where id = p_room and status = 'open';
end
$$;

-- Compare-and-swap. If someone saved first, their state comes back so the
-- client can merge it and try again; no save can silently erase another.
create function public.save_snapshot(p_room uuid, p_state text, p_rev int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.room_snapshots;
begin
  if private.room_role(p_room) is null or not private.is_live(p_room) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not private.allow('snap:' || auth.uid(), 60, interval '1 minute') then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  if p_rev = 0 then
    insert into public.room_snapshots (room_id, state) values (p_room, p_state)
    on conflict (room_id) do nothing
    returning * into s;
  else
    update public.room_snapshots
    set state = p_state, rev = rev + 1, updated_at = now()
    where room_id = p_room and rev = p_rev
    returning * into s;
  end if;
  if s.room_id is not null then
    return jsonb_build_object('saved', true, 'rev', s.rev);
  end if;
  select * into s from public.room_snapshots where room_id = p_room;
  return jsonb_build_object('saved', false, 'rev', coalesce(s.rev, 0), 'state', s.state);
end
$$;

-- -------------------------------------------------------------- triggers

create function private.before_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not private.allow('msg:' || new.user_id, 30, interval '1 minute') then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  return new;
end
$$;
create trigger before_message before insert on public.messages
for each row execute function private.before_message();

create function private.touch_notes() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end
$$;
create trigger touch_notes before update on public.interviewer_notes
for each row execute function private.touch_notes();

-- ---------------------------------------------------- row-level security

alter table public.problems enable row level security;
alter table public.rooms enable row level security;
alter table public.room_invites enable row level security;
alter table public.room_members enable row level security;
alter table public.messages enable row level security;
alter table public.interviewer_notes enable row level security;
alter table public.room_snapshots enable row level security;
alter table private.rate_limits enable row level security;

create policy "signed-in users read problems" on public.problems
  for select to authenticated using (true);
create policy "members read their room" on public.rooms
  for select to authenticated using ((select private.room_role(id)) is not null);
create policy "interviewer reads the invite" on public.room_invites
  for select to authenticated using ((select private.room_role(room_id)) = 'interviewer');
create policy "members read the member list" on public.room_members
  for select to authenticated using ((select private.room_role(room_id)) is not null);
create policy "members read messages" on public.messages
  for select to authenticated using ((select private.room_role(room_id)) is not null);
create policy "members send messages as themselves" on public.messages
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (select private.room_role(room_id)) is not null
    and (select private.is_live(room_id))
  );
create policy "only the interviewer reads notes" on public.interviewer_notes
  for select to authenticated using ((select private.room_role(room_id)) = 'interviewer');
create policy "only the interviewer edits notes" on public.interviewer_notes
  for update to authenticated
  using ((select private.room_role(room_id)) = 'interviewer')
  with check ((select private.room_role(room_id)) = 'interviewer');
create policy "members read the snapshot" on public.room_snapshots
  for select to authenticated using ((select private.room_role(room_id)) is not null);

-- Private Realtime channels: the same membership check, for both directions.
create policy "room members receive" on realtime.messages
  for select to authenticated using (
    extension in ('broadcast', 'presence')
    and (select private.can_use_topic((select realtime.topic())))
  );
create policy "room members send" on realtime.messages
  for insert to authenticated with check (
    extension in ('broadcast', 'presence')
    and (select private.can_use_topic((select realtime.topic())))
  );

-- ---------------------------------------------------------------- grants

revoke all on public.problems, public.rooms, public.room_invites, public.room_members,
  public.messages, public.interviewer_notes, public.room_snapshots from anon, authenticated;
grant select on public.problems, public.rooms, public.room_invites, public.room_members,
  public.messages, public.interviewer_notes, public.room_snapshots to authenticated;
grant insert (room_id, body) on public.messages to authenticated;
grant update (body) on public.interviewer_notes to authenticated;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.room_role(uuid), private.is_live(uuid),
  private.can_use_topic(text) to authenticated;

revoke execute on function
  public.create_room(text, text, text), public.create_demo_room(text),
  public.join_room(text, text), public.set_problem(uuid, text),
  public.reset_invite(uuid), public.end_room(uuid),
  public.save_snapshot(uuid, text, int) from public, anon;
grant execute on function
  public.create_room(text, text, text), public.create_demo_room(text),
  public.join_room(text, text), public.set_problem(uuid, text),
  public.reset_invite(uuid), public.end_room(uuid),
  public.save_snapshot(uuid, text, int) to authenticated;

-- --------------------------------------------------------- daily cleanup

create function private.daily_cleanup() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.rooms where expires_at < now();
  delete from private.rate_limits where window_start < now() - interval '1 day';
  -- Guests who are no longer in any room.
  delete from auth.users u
  where u.is_anonymous and u.created_at < now() - interval '2 days'
    and not exists (select 1 from public.room_members m where m.user_id = u.id);
end
$$;
revoke execute on function private.daily_cleanup() from public, anon, authenticated;
