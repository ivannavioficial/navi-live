-- NAVI Live / Supabase foundation
-- Apply with Supabase SQL Editor. Client-side writes to game state are intentionally disabled.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'NAVI Player' check (char_length(display_name) between 1 and 32),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 48),
  is_private boolean not null default false,
  created_by uuid not null references auth.users(id),
  host_user_id uuid not null references auth.users(id),
  status text not null default 'open' check (status in ('open','in_game','closed')),
  capacity smallint not null default 12 check (capacity between 2 and 50),
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  empty_since timestamptz
);

create table if not exists public.room_members (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('host','moderator','member')),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index if not exists rooms_public_listing_idx
  on public.rooms (status, is_private, last_activity_at desc);
create index if not exists room_members_user_idx
  on public.room_members (user_id, last_seen_at desc);

create table if not exists public.game_rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  status text not null default 'selecting' check (status in ('selecting','choosing','revealed','completed','cancelled')),
  challenge_type text check (challenge_type in ('cards','kiss','balloons')),
  player_one uuid not null references auth.users(id),
  player_two uuid not null references auth.users(id),
  started_at timestamptz not null default now(),
  choice_deadline timestamptz,
  revealed_at timestamptz,
  completed_at timestamptz,
  result jsonb,
  check (player_one <> player_two)
);
create index if not exists game_rounds_room_idx on public.game_rounds (room_id, started_at desc);

-- Private choices are never included in public room broadcasts.
create table if not exists public.private_choices (
  round_id uuid not null references public.game_rounds(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  choice text not null,
  submitted_at timestamptz not null default now(),
  primary key (round_id, user_id)
);

create table if not exists public.score_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  room_id uuid references public.rooms(id),
  round_id uuid references public.game_rounds(id),
  points integer not null check (points > 0),
  reason text not null check (reason in ('round_participation','mutual_kiss','matching_cards','balloon_win')),
  created_at timestamptz not null default now(),
  unique (round_id, user_id, reason)
);
create index if not exists score_ledger_user_idx on public.score_ledger (user_id, created_at desc);

create table if not exists public.room_gifts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  sender_id uuid not null references auth.users(id),
  recipient_id uuid not null references auth.users(id),
  gift_code text not null,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);
create index if not exists room_gifts_room_idx on public.room_gifts (room_id, created_at);

-- SECURITY DEFINER helper avoids recursive RLS when a policy checks room membership.
create or replace function public.is_current_user_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.room_members m
    where m.room_id = p_room_id and m.user_id = auth.uid()
  );
$$;
revoke all on function public.is_current_user_room_member(uuid) from public, anon;
grant execute on function public.is_current_user_room_member(uuid) to authenticated;

-- All client-facing tables use RLS. Game writes are reserved for trusted server functions.
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.game_rounds enable row level security;
alter table public.private_choices enable row level security;
alter table public.score_ledger enable row level security;
alter table public.room_gifts enable row level security;

drop policy if exists "profiles readable by signed-in users" on public.profiles;
create policy "profiles readable by signed-in users" on public.profiles
  for select to authenticated using (true);
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "public rooms and own private rooms readable" on public.rooms;
create policy "public rooms and own private rooms readable" on public.rooms
  for select to authenticated using (
    (is_private = false and status <> 'closed')
    or created_by = auth.uid()
    or public.is_current_user_room_member(rooms.id)
  );

drop policy if exists "members visible to room participants" on public.room_members;
create policy "members visible to room participants" on public.room_members
  for select to authenticated using (
    public.is_current_user_room_member(room_members.room_id)
  );

drop policy if exists "rounds visible to room participants" on public.game_rounds;
create policy "rounds visible to room participants" on public.game_rounds
  for select to authenticated using (
    public.is_current_user_room_member(game_rounds.room_id)
  );

drop policy if exists "players see only their own private choices" on public.private_choices;
create policy "players see only their own private choices" on public.private_choices
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "users see own score ledger" on public.score_ledger;
create policy "users see own score ledger" on public.score_ledger
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "room participants see room gifts" on public.room_gifts;
create policy "room participants see room gifts" on public.room_gifts
  for select to authenticated using (
    public.is_current_user_room_member(room_gifts.room_id)
  );

grant select on public.profiles, public.rooms, public.room_members,
  public.game_rounds, public.private_choices, public.score_ledger,
  public.room_gifts to authenticated;
grant update (display_name, avatar_url, updated_at) on public.profiles to authenticated;

-- Create a room and atomically add its creator as host.
create or replace function public.create_room(p_name text, p_is_private boolean default false, p_capacity integer default 12)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_room uuid;
begin
  if v_user is null then raise exception 'authentication_required'; end if;
  if p_name is null or char_length(trim(p_name)) not between 2 and 48 then
    raise exception 'invalid_room_name';
  end if;
  if p_capacity < 2 or p_capacity > 50 then raise exception 'invalid_capacity'; end if;

  insert into public.rooms(name, is_private, created_by, host_user_id, capacity)
  values (trim(p_name), coalesce(p_is_private, false), v_user, v_user, p_capacity)
  returning id into v_room;

  insert into public.room_members(room_id, user_id, role)
  values (v_room, v_user, 'host');
  return v_room;
end;
$$;

-- Join only public rooms. Private rooms need a separate invite-token flow before launch.
create or replace function public.join_public_room(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_count integer;
begin
  if v_user is null then raise exception 'authentication_required'; end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if not found or v_room.status = 'closed' or v_room.is_private then
    raise exception 'room_not_available';
  end if;

  if exists (select 1 from public.room_members where room_id = p_room_id and user_id = v_user) then
    return;
  end if;

  select count(*) into v_count from public.room_members where room_id = p_room_id;
  if v_count >= v_room.capacity then raise exception 'room_full'; end if;

  insert into public.room_members(room_id, user_id, role)
  values (p_room_id, v_user, 'member');

  update public.rooms set empty_since = null, last_activity_at = now()
  where id = p_room_id;
end;
$$;

-- Leave without destroying an occupied room; transfer host to the longest-present member.
create or replace function public.leave_room(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_next_host uuid;
begin
  if v_user is null then raise exception 'authentication_required'; end if;

  perform 1 from public.rooms where id = p_room_id for update;
  if not found then return; end if;

  delete from public.room_members where room_id = p_room_id and user_id = v_user;

  select user_id into v_next_host
  from public.room_members
  where room_id = p_room_id
  order by joined_at asc
  limit 1;

  if v_next_host is not null then
    update public.rooms set host_user_id = v_next_host, last_activity_at = now(), empty_since = null
    where id = p_room_id;
    update public.room_members set role = case when user_id = v_next_host then 'host' else 'member' end
    where room_id = p_room_id;
  else
    update public.rooms set empty_since = now(), last_activity_at = now()
    where id = p_room_id;
  end if;
end;
$$;

revoke all on function public.create_room(text, boolean, integer) from public, anon;
revoke all on function public.join_public_room(uuid) from public, anon;
revoke all on function public.leave_room(uuid) from public, anon;
grant execute on function public.create_room(text, boolean, integer) to authenticated;
grant execute on function public.join_public_room(uuid) to authenticated;
grant execute on function public.leave_room(uuid) to authenticated;
