import { deck, top, type PCard } from '../../lib/cards';

export interface State {
  names: string[];
  pyr: (PCard | null)[];
  stock: PCard[];
  waste: PCard[];
  recycles: number;
  over: boolean;
  won: boolean;
  log: string;
}

export type Ref = { p: 'pyr'; i: number } | { p: 'waste' };
export type Move = { t: 'remove'; a: Ref; b?: Ref } | { t: 'draw' };

export const rowOf = (i: number) => Math.floor((Math.sqrt(8 * i + 1) - 1) / 2);

export function setup(names: string[], seed: number): State {
  const cards = deck(seed).map((c) => ({ ...c, up: true }));
  const pyr = cards.splice(0, 28);
  return { names, pyr, stock: cards, waste: [], recycles: 2, over: false, won: false, log: 'Remove pairs that add up to 13' };
}

export function exposed(pyr: (PCard | null)[], i: number): boolean {
  if (!pyr[i]) return false;
  const r = rowOf(i);
  if (r === 6) return true;
  const k = i - (r * (r + 1)) / 2;
  const below = ((r + 1) * (r + 2)) / 2 + k;
  return !pyr[below] && !pyr[below + 1];
}

export function cardAt(s: State, ref: Ref): PCard | null {
  if (ref.p === 'waste') return top(s.waste) ?? null;
  return exposed(s.pyr, ref.i) ? s.pyr[ref.i] : null;
}

const same = (a: Ref, b: Ref) => a.p === b.p && (a.p === 'waste' || a.i === (b as { i: number }).i);

export function canRemove(s: State, a: Ref, b?: Ref): boolean {
  const ca = cardAt(s, a);
  if (!ca) return false;
  if (!b) return ca.r === 13;
  const cb = cardAt(s, b);
  return !!cb && !same(a, b) && ca.r + cb.r === 13;
}

function anyMove(s: State): boolean {
  const refs: Ref[] = [{ p: 'waste' }, ...s.pyr.map((_, i) => ({ p: 'pyr' as const, i }))];
  const live = refs.filter((r) => cardAt(s, r));
  return live.some((a) => canRemove(s, a) || live.some((b) => canRemove(s, a, b)));
}

export function apply(prev: State, _seat: number, move: Move): State {
  if (prev.over) return prev;
  const s: State = structuredClone(prev);
  if (move.t === 'draw') {
    if (s.stock.length) s.waste.push(s.stock.pop()!);
    else if (s.recycles > 0 && s.waste.length) {
      s.stock = s.waste.reverse();
      s.waste = [];
      s.recycles--;
    } else return prev;
  } else {
    if (!canRemove(s, move.a, move.b)) return prev;
    for (const ref of move.b ? [move.a, move.b] : [move.a]) {
      if (ref.p === 'waste') s.waste.pop();
      else s.pyr[ref.i] = null;
    }
  }
  s.won = s.pyr.every((c) => !c);
  s.over = s.won || (!s.stock.length && (s.recycles === 0 || !s.waste.length) && !anyMove(s));
  const remaining = s.pyr.filter(Boolean).length;
  s.log = s.won ? 'Pyramid cleared!' : s.over ? `Out of moves — ${remaining} left in the pyramid` : `${remaining} left · ${s.stock.length} in stock · ${s.recycles} redeals`;
  return s;
}
