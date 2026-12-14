import { deck, top, type PCard } from '../../lib/cards';

export interface State {
  names: string[];
  tab: PCard[][];
  stock: PCard[];
  waste: PCard[];
  over: boolean;
  won: boolean;
  log: string;
}

export type Move = { t: 'play'; col: number } | { t: 'draw' };

export function setup(names: string[], seed: number): State {
  const cards = deck(seed).map((c) => ({ ...c, up: true }));
  const tab = Array.from({ length: 7 }, () => cards.splice(0, 5));
  const waste = [cards.pop()!];
  return { names, tab, stock: cards, waste, over: false, won: false, log: 'Play cards one higher or lower than the pile' };
}

export const playable = (s: State, col: number) => {
  const c = top(s.tab[col]);
  return !!c && Math.abs(c.r - top(s.waste).r) === 1;
};

export const left = (s: State) => s.tab.reduce((n, c) => n + c.length, 0);

export function apply(prev: State, _seat: number, move: Move): State {
  if (prev.over) return prev;
  const s: State = structuredClone(prev);
  if (move.t === 'draw') {
    if (!s.stock.length) return prev;
    s.waste.push(s.stock.pop()!);
  } else {
    if (!playable(s, move.col)) return prev;
    s.waste.push(s.tab[move.col].pop()!);
  }
  s.won = left(s) === 0;
  s.over = s.won || (!s.stock.length && !s.tab.some((_, i) => playable(s, i)));
  s.log = s.won ? 'Cleared!' : s.over ? `Out of moves — ${left(s)} cards left` : `${left(s)} cards left · ${s.stock.length} in stock`;
  return s;
}
