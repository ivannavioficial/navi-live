-- NAVI Live: auth profile bootstrap, public room listing and realtime publication.
-- Run once in Supabase SQL Editor after 202612280001_navi_live_foundation.sql.

alter table public.rooms
  add column if not exists topic text not null default 'Gioco della Bottiglia • NAVI DESTINY';

create or replace function public.handle_new_navi_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'NAVI Player')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_navi_profile on auth.users;
create trigger on_auth_user_created_navi_profile
  after insert on auth.users
  for each row execute function public.handle_new_navi_profile();

-- Backfill profiles for accounts that existed before this trigger was installed.
insert into public.profiles (id, display_name)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), split_part(u.email, '@', 1), 'NAVI Player')
from auth.users u
on conflict (id) do nothing;

create or replace function public.list_public_rooms()
returns table (
  id uuid,
  name text,
  topic text,
  capacity smallint,
  occupied bigint,
  status text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication_required';
  end if;

  return query
    select r.id, r.name, r.topic, r.capacity, count(m.user_id)::bigint, r.status, r.created_at
    from public.rooms r
    left join public.room_members m on m.room_id = r.id
    where r.is_private = false and r.status <> 'closed'
    group by r.id
    order by r.last_activity_at desc;
end;
$$;

create or replace function public.create_public_room(p_name text, p_topic text, p_capacity integer default 12)
returns uuid
language plpgsql
security definer
set search_path = ''
as $navi$
declare
  v_room uuid;
begin
  v_room := public.create_room(p_name, false, p_capacity);
  update public.rooms
  set topic = coalesce(nullif(trim(p_topic), ''), 'Gioco della Bottiglia • NAVI DESTINY')
  where id = v_room;
  return v_room;
end;
$navi$;

revoke all on function public.create_public_room(text, text, integer) from public, anon;
grant execute on function public.create_public_room(text, text, integer) to authenticated;

revoke all on function public.list_public_rooms() from public, anon;
grant execute on function public.list_public_rooms() to authenticated;

-- Enable Supabase Realtime for room lists and in-room state where the publication exists.
do $$
declare
  v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array['rooms', 'room_members', 'game_rounds', 'room_gifts']
    loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = v_table
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end;
$$;
