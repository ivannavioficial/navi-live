-- NAVI DESTINY: server-authoritative round core.
-- Apply after the two foundation migrations. No client table writes are granted.
create index if not exists game_rounds_players_recent_idx
  on public.game_rounds (player_one, started_at desc);
create index if not exists game_rounds_player_two_recent_idx
  on public.game_rounds (player_two, started_at desc);

create or replace function public.start_destiny_round(p_room_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_players uuid[];
  v_first uuid;
  v_second uuid;
  v_round uuid;
begin
  if v_user is null then raise exception 'authentication_required'; end if;

  perform 1 from public.rooms
    where id = p_room_id and status <> 'closed'
    for update;
  if not found then raise exception 'room_not_available'; end if;

  if not exists (
    select 1 from public.room_members
    where room_id = p_room_id and user_id = v_user
  ) then raise exception 'room_membership_required'; end if;

  if exists (
    select 1 from public.game_rounds
    where room_id = p_room_id and status in ('selecting','choosing')
  ) then raise exception 'round_already_active'; end if;

  -- Players selected in either of the last two completed rounds receive
  -- a 10% selection weight; each room member appears exactly once.
  select array_agg(candidate.user_id order by candidate.weighted_rank desc)
    into v_players
  from (
    select m.user_id,
      random() * case when recent.recent_count > 0 then 0.1 else 1.0 end as weighted_rank
    from public.room_members m
    left join lateral (
      select count(*) as recent_count
      from (
        select selections.user_id
        from (
          select gr.player_one as user_id, gr.started_at
          from public.game_rounds gr
          where gr.room_id = p_room_id and gr.status = 'completed'
          union all
          select gr.player_two as user_id, gr.started_at
          from public.game_rounds gr
          where gr.room_id = p_room_id and gr.status = 'completed'
        ) selections
        order by selections.started_at desc
        limit 4
      ) recent_selections
      where recent_selections.user_id = m.user_id
    ) recent on true
    where m.room_id = p_room_id
  ) candidate;

  if coalesce(array_length(v_players, 1), 0) < 2 then
    raise exception 'not_enough_players';
  end if;

  -- Randomized weighted order; both selected identities are stored server-side.
  v_first := v_players[1];
  v_second := v_players[2];

  insert into public.game_rounds (
    room_id, status, player_one, player_two, choice_deadline
  ) values (
    p_room_id, 'selecting', v_first, v_second, now() + interval '30 seconds'
  ) returning id into v_round;

  return v_round;
end;
$$;

create or replace function public.choose_destiny_challenge(
  p_round_id uuid,
  p_challenge text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_round public.game_rounds%rowtype;
begin
  if v_user is null then raise exception 'authentication_required'; end if;
  if p_challenge not in ('cards','kiss') then raise exception 'invalid_challenge'; end if;

  select * into v_round from public.game_rounds
    where id = p_round_id for update;
  if not found or v_round.status <> 'selecting' then raise exception 'round_not_selecting'; end if;
  if v_user not in (v_round.player_one, v_round.player_two) then
    raise exception 'selected_player_required';
  end if;

  update public.game_rounds
    set challenge_type = p_challenge,
        status = 'choosing',
        choice_deadline = now() + interval '8 seconds'
    where id = p_round_id;
end;
$$;

create or replace function public.submit_destiny_choice(
  p_round_id uuid,
  p_choice text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_round public.game_rounds%rowtype;
  v_count integer;
  v_choice_one text;
  v_choice_two text;
  v_points integer := 0;
  v_result jsonb;
begin
  if v_user is null then raise exception 'authentication_required'; end if;

  select * into v_round from public.game_rounds
    where id = p_round_id for update;
  if not found or v_round.status <> 'choosing' then raise exception 'round_not_active'; end if;
  if now() > v_round.choice_deadline then raise exception 'choice_window_closed'; end if;
  if v_user not in (v_round.player_one, v_round.player_two) then
    raise exception 'selected_player_required';
  end if;

  if v_round.challenge_type = 'kiss' and p_choice not in ('yes','no') then
    raise exception 'invalid_kiss_choice';
  elsif v_round.challenge_type = 'cards'
    and p_choice not in ('heart','rose','kiss','ring','crown','star') then
    raise exception 'invalid_card_choice';
  end if;

  insert into public.private_choices(round_id, user_id, choice)
  values (p_round_id, v_user, p_choice)
  on conflict (round_id, user_id) do nothing;

  select count(*) into v_count
    from public.private_choices where round_id = p_round_id;

  if v_count < 2 then
    return jsonb_build_object('status','waiting');
  end if;

  select choice into v_choice_one from public.private_choices
    where round_id = p_round_id and user_id = v_round.player_one;
  select choice into v_choice_two from public.private_choices
    where round_id = p_round_id and user_id = v_round.player_two;

  if v_round.challenge_type = 'kiss' and v_choice_one = 'yes' and v_choice_two = 'yes' then
    v_points := 10;
  elsif v_round.challenge_type = 'cards' and v_choice_one = v_choice_two then
    v_points := 10;
  end if;

  v_result := jsonb_build_object(
    'challenge', v_round.challenge_type,
    'player_one_choice', v_choice_one,
    'player_two_choice', v_choice_two,
    'points_each', v_points
  );

  update public.game_rounds
    set status = 'completed', result = v_result,
        revealed_at = now(), completed_at = now()
    where id = p_round_id;

  if v_points > 0 then
    insert into public.score_ledger(user_id, room_id, round_id, points, reason)
    values
      (v_round.player_one, v_round.room_id, p_round_id, v_points,
       case when v_round.challenge_type = 'kiss' then 'mutual_kiss' else 'matching_cards' end),
      (v_round.player_two, v_round.room_id, p_round_id, v_points,
       case when v_round.challenge_type = 'kiss' then 'mutual_kiss' else 'matching_cards' end)
    on conflict (round_id, user_id, reason) do nothing;
  end if;

  return jsonb_build_object('status','completed','result',v_result);
end;
$$;

-- Expired rounds can be safely closed by either selected player; no choice is revealed
-- and no points are awarded when one or both players time out.
create or replace function public.expire_destiny_round(p_round_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_round public.game_rounds%rowtype;
begin
  if v_user is null then raise exception 'authentication_required'; end if;
  select * into v_round from public.game_rounds
    where id = p_round_id for update;
  if not found then raise exception 'round_not_found'; end if;
  if v_user not in (v_round.player_one, v_round.player_two) then
    raise exception 'selected_player_required';
  end if;
  if v_round.status not in ('selecting','choosing') then
    return jsonb_build_object('status',v_round.status);
  end if;
  if now() <= v_round.choice_deadline then raise exception 'round_not_expired'; end if;

  update public.game_rounds
    set status = 'cancelled', completed_at = now()
    where id = p_round_id;
  return jsonb_build_object('status','cancelled','points',0);
end;
$$;

revoke all on function public.start_destiny_round(uuid) from public, anon;
revoke all on function public.choose_destiny_challenge(uuid,text) from public, anon;
revoke all on function public.submit_destiny_choice(uuid,text) from public, anon;
revoke all on function public.expire_destiny_round(uuid) from public, anon;
grant execute on function public.start_destiny_round(uuid) to authenticated;
grant execute on function public.choose_destiny_challenge(uuid,text) to authenticated;
grant execute on function public.submit_destiny_choice(uuid,text) to authenticated;
grant execute on function public.expire_destiny_round(uuid) to authenticated;
