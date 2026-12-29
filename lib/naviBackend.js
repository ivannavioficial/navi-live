import { supabase } from './supabase';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase non è configurato. Controlla il file .env e riavvia Expo.');
  }
  return supabase;
}

export async function getCurrentSession() {
  const client = requireSupabase();
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function listenToAuthChanges(callback) {
  const client = requireSupabase();
  const { data } = client.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email, password) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  return data.session;
}

export async function signUp(email, password, displayName) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { display_name: displayName.trim() || 'NAVI Player' } },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const client = requireSupabase();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function listPublicRooms() {
  const client = requireSupabase();
  const { data, error } = await client.rpc('list_public_rooms');
  if (error) throw error;
  return (data || []).map(room => ({
    id: room.id,
    name: room.name,
    topic: room.topic || 'Gioco della Bottiglia • NAVI DESTINY',
    capacity: room.capacity,
    occupied: Number(room.occupied || 0),
    access: 'Pubblica',
    owner: 'NAVI Live',
    participants: [],
    backend: true,
    status: room.status,
  }));
}

export async function createPublicRoom(name, topic, capacity) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('create_public_room', {
    p_name: name.trim(),
    p_topic: topic.trim(),
    p_capacity: capacity,
  });
  if (error) throw error;
  return data;
}

export async function joinPublicRoom(roomId) {
  const client = requireSupabase();
  const { error } = await client.rpc('join_public_room', { p_room_id: roomId });
  if (error) throw error;
}

export async function leavePublicRoom(roomId) {
  const client = requireSupabase();
  const { error } = await client.rpc('leave_room', { p_room_id: roomId });
  if (error) throw error;
}

export async function getRoomMembers(roomId) {
  const client = requireSupabase();
  const { data: members, error } = await client
    .from('room_members')
    .select('user_id, role')
    .eq('room_id', roomId)
    .order('joined_at', { ascending: true });
  if (error) throw error;
  const ids = (members || []).map(member => member.user_id);
  if (!ids.length) return [];
  const { data: profiles, error: profileError } = await client
    .from('profiles')
    .select('id, display_name')
    .in('id', ids);
  if (profileError) throw profileError;
  const names = new Map((profiles || []).map(profile => [profile.id, profile.display_name]));
  return (members || []).map(member => ({
    userId: member.user_id,
    role: member.role,
    name: names.get(member.user_id) || 'NAVI Player',
  }));
}

export function subscribeToRoomChanges(onChange) {
  const client = requireSupabase();
  const channel = client
    .channel('navi-live-public-rooms')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members' }, onChange)
    .subscribe();
  return () => client.removeChannel(channel);
}
/**
 * Server-authoritative NAVI DESTINY round actions.
 * These RPCs are unavailable until migration 202612300001 is applied in Supabase.
 */
export async function getMyDestinyPoints() {
  const client = requireSupabase();
  const { data, error } = await client
    .from('score_ledger')
    .select('points')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).reduce((total, row) => total + Number(row.points || 0), 0);
}

export async function getActiveDestinyRound(roomId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('game_rounds')
    .select('id, room_id, status, challenge_type, player_one, player_two, choice_deadline, result, started_at')
    .eq('room_id', roomId)
    .in('status', ['selecting', 'choosing'])
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getDestinyRound(roundId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('game_rounds')
    .select('id, room_id, status, challenge_type, player_one, player_two, choice_deadline, result, started_at')
    .eq('id', roundId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getMyDestinyChoice(roundId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('private_choices')
    .select('choice, submitted_at')
    .eq('round_id', roundId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function subscribeToDestinyRounds(roomId, onChange) {
  const client = requireSupabase();
  const channel = client
    .channel(`navi-destiny-rounds-${roomId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'game_rounds',
      filter: `room_id=eq.${roomId}`,
    }, onChange)
    .subscribe();
  return () => client.removeChannel(channel);
}

export async function startDestinyRound(roomId) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('start_destiny_round', { p_room_id: roomId });
  if (error) throw error;
  return data;
}

export async function chooseDestinyChallenge(roundId, challenge) {
  const client = requireSupabase();
  const { error } = await client.rpc('choose_destiny_challenge', {
    p_round_id: roundId,
    p_challenge: challenge,
  });
  if (error) throw error;
}

export async function submitDestinyChoice(roundId, choice) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('submit_destiny_choice', {
    p_round_id: roundId,
    p_choice: choice,
  });
  if (error) throw error;
  return data;
}

export async function expireDestinyRound(roundId) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('expire_destiny_round', {
    p_round_id: roundId,
  });
  if (error) throw error;
  return data;
}
