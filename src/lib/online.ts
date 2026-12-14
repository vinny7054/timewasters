import { createClient } from '@supabase/supabase-js';
import type { Player } from './player';

const supabase = createClient(
  'https://usnzkdwegtnneojouzgd.supabase.co',
  'sb_publishable_Dm2gYE9yLWaVD3oKQgHjng_A3H-3U20',
);

export interface Room {
  code: string;
  game: string;
  max_players: number;
  players: Player[];
  state: any;
  version: number;
}

async function rpc(fn: string, args: Record<string, unknown>): Promise<Room | null> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data?.code ? (data as Room) : null;
}

export const createRoom = (game: string, max: number, player: Player) =>
  rpc('create_room', { p_game: game, p_max: max, p_player: player }) as Promise<Room>;
export const joinRoom = (code: string, player: Player) => rpc('join_room', { p_code: code, p_player: player });
export const getRoom = (code: string) => rpc('get_room', { p_code: code });
export const submitState = (code: string, version: number, state: unknown) =>
  rpc('submit_state', { p_code: code, p_version: version, p_state: state });

export function watchRoom(code: string, onChange: () => void) {
  const channel = supabase.channel(`room-${code}`).on('broadcast', { event: 'update' }, onChange).subscribe();
  return {
    notify: () => channel.send({ type: 'broadcast', event: 'update', payload: {} }),
    close: () => supabase.removeChannel(channel),
  };
}

export interface RecentRoom { code: string; game: string; at: number }

export function recentRooms(): RecentRoom[] {
  return JSON.parse(localStorage.getItem('tw-rooms') ?? '[]');
}

export function rememberRoom(code: string, game: string) {
  const list = recentRooms().filter((r) => r.code !== code);
  list.unshift({ code, game, at: Date.now() });
  localStorage.setItem('tw-rooms', JSON.stringify(list.slice(0, 8)));
}

export function forgetRoom(code: string) {
  localStorage.setItem('tw-rooms', JSON.stringify(recentRooms().filter((r) => r.code !== code)));
}
