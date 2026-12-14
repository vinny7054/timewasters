import { bestMove } from '../../lib/search';

export interface State {
  names: string[];
  pits: number[];
  turn: number;
  over: boolean;
  last: number | null;
  log: string;
}

export type Move = { pit: number };

export const store = (seat: number) => (seat === 0 ? 6 : 13);
export const pitIndex = (seat: number, k: number) => seat * 7 + k;

export function setup(names: string[]): State {
  const pits = Array(14).fill(4);
  pits[6] = pits[13] = 0;
  return { names, pits, turn: 0, over: false, last: null, log: `${names[0]} starts` };
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over || seat !== prev.turn || move.pit < 0 || move.pit > 5) return prev;
  const start = pitIndex(seat, move.pit);
  const pits = prev.pits.slice();
  let seeds = pits[start];
  if (!seeds) return prev;
  pits[start] = 0;
  let i = start;
  while (seeds > 0) {
    i = (i + 1) % 14;
    if (i === store(1 - seat)) continue;
    pits[i]++;
    seeds--;
  }
  const s: State = { ...prev, pits, last: i, log: `${prev.names[seat]} sowed ${prev.pits[start]}` };
  const mineRange = i >= seat * 7 && i < seat * 7 + 6;
  if (mineRange && pits[i] === 1 && pits[12 - i] > 0) {
    const won = pits[12 - i] + 1;
    pits[store(seat)] += won;
    pits[i] = pits[12 - i] = 0;
    s.log = `${prev.names[seat]} captured ${won}`;
  }
  const sideEmpty = (p: number) => pits.slice(p * 7, p * 7 + 6).every((x) => x === 0);
  if (sideEmpty(0) || sideEmpty(1)) {
    for (const p of [0, 1]) {
      for (let k = 0; k < 6; k++) {
        pits[store(p)] += pits[p * 7 + k];
        pits[p * 7 + k] = 0;
      }
    }
    s.over = true;
    const [a, b] = [pits[6], pits[13]];
    s.log = a === b ? `Draw ${a}–${b}` : `${prev.names[a > b ? 0 : 1]} wins ${Math.max(a, b)}–${Math.min(a, b)}`;
  } else if (i === store(seat)) {
    s.log += ' — extra turn!';
  } else {
    s.turn = 1 - seat;
  }
  return s;
}

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  const [a, b] = [s.pits[6], s.pits[13]];
  return a === b ? [0, 1] : [a > b ? 0 : 1];
}

export function bot(s: State): Move {
  return bestMove<State, Move>({
    moves: (x) => [0, 1, 2, 3, 4, 5].filter((k) => x.pits[pitIndex(x.turn, k)] > 0).map((pit) => ({ pit })),
    play: (x, m) => apply(x, x.turn, m),
    turn: (x) => x.turn,
    done: (x) => x.over,
    score: (x, me) => x.pits[store(me)] - x.pits[store(1 - me)],
  }, s, 7);
}
