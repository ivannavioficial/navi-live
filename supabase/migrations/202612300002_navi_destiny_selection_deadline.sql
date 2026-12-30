-- NAVI DESTINY: harden challenge selection validation and enforce the server deadline.
-- Apply after 202612300001_navi_destiny_round_engine.sql.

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
  if v_user is null then
    raise exception 'authentication_required';
  end if;

  if p_challenge is null or p_challenge not in ('cards','kiss') then
    raise exception 'invalid_challenge';
  end if;

  select * into v_round
  from public.game_rounds
  where id = p_round_id
  for update;

  if not found or v_round.status <> 'selecting' then
    raise exception 'round_not_selecting';
  end if;

  if v_round.choice_deadline is null or now() > v_round.choice_deadline then
    raise exception 'selection_window_closed';
  end if;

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

revoke all on function public.choose_destiny_challenge(uuid,text) from public, anon;
grant execute on function public.choose_destiny_challenge(uuid,text) to authenticated;
