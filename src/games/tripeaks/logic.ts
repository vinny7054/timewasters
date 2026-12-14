import { deck, top, type PCard } from '../../lib/cards';

export interface State {
  names: string[];
  peaks: (PCard | null)[];
  stock: PCard[];
  waste: PCard[];
  streak: number;
  best: number;
  over: boolean;
  won: boolean;
  log: string;
}

export type Move = { t: 'play'; i: number } | { t: 'draw' };

export function coveredBy(i: number): number[] {
  if (i < 3) return [3 + 2 * i, 4 + 2 * i];
  if (i < 9) {
    const j = i - 3, p = Math.floor(j / 2), q = j % 2;
    return [9 + 3 * p + q, 10 + 3 * p + q];
  }
  if (i < 18) return [18 + (i - 9), 19 + (i - 9)];
  return [];
}

export function xOf(i: number): number {
  if (i < 3) return 3 * i + 1.5;
  if (i < 9) { const j = i - 3; return 3 * Math.floor(j / 2) + (j % 2) + 1; }
  if (i < 18) return i - 9 + 0.5;
  return i - 18;
}

export const rowOf = (i: number) => (i < 3 ? 0 : i < 9 ? 1 : i < 18 ? 2 : 3);
export const exposed = (s: State, i: number) => !!s.peaks[i] && coveredBy(i).every((k) => !s.peaks[k]);

export const playable = (s: State, i: number) => {
  if (!exposed(s, i)) return false;
  const d = Math.abs(s.peaks[i]!.r - top(s.waste).r);
  return d === 1 || d === 12;
};

export function setup(names: string[], seed: number): State {
  const cards = deck(seed);
  const peaks = cards.splice(0, 28).map((c, i) => ({ ...c, up: i >= 18 }));
  const waste = [{ ...cards.pop()!, up: true }];
  return { names, peaks, stock: cards, waste, streak: 0, best: 0, over: false, won: false, log: 'Play one higher or lower — K and A connect' };
}

export function apply(prev: State, _seat: number, move: Move): State {
  if (prev.over) return prev;
  const s: State = structuredClone(prev);
  if (move.t === 'draw') {
    if (!s.stock.length) return prev;
    s.waste.push({ ...s.stock.pop()!, up: true });
    s.streak = 0;
  } else {
    if (!playable(s, move.i)) return prev;
    s.waste.push(s.peaks[move.i]!);
    s.peaks[move.i] = null;
    s.streak++;
    s.best = Math.max(s.best, s.streak);
    s.peaks.forEach((c, i) => { if (c && !c.up && exposed(s, i)) c.up = true; });
  }
  const left = s.peaks.filter(Boolean).length;
  s.won = left === 0;
  s.over = s.won || (!s.stock.length && !s.peaks.some((_, i) => playable(s, i)));
  s.log = s.won ? `Cleared! Best streak ${s.best}` : s.over ? `Out of moves — ${left} cards left` : `${left} left · ${s.stock.length} in stock · streak ${s.streak}`;
  return s;
}
