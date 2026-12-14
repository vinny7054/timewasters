import { altDown, deck, fitsFoundation, top, type PCard } from '../../lib/cards';

export interface State {
  names: string[];
  stock: PCard[];
  waste: PCard[];
  found: PCard[][];
  tab: PCard[][];
  drawCount: number;
  won: boolean;
  log: string;
}

export type From = { p: 'waste' } | { p: 'found'; i: number } | { p: 'tab'; i: number; idx: number };
export type To = { p: 'found' | 'tab'; i: number };
export type Move = { t: 'draw' } | { t: 'move'; from: From; to: To } | { t: 'auto' };

export function setup(names: string[], seed: number, drawCount = 1): State {
  const cards = deck(seed);
  const tab = Array.from({ length: 7 }, (_, i) => {
    const col = cards.splice(0, i + 1);
    col[i].up = true;
    return col;
  });
  return { names, stock: cards, waste: [], found: [[], [], [], []], tab, drawCount, won: false, log: 'Good luck!' };
}

function take(s: State, from: From): PCard[] | null {
  if (from.p === 'waste') return s.waste.length ? [s.waste[s.waste.length - 1]] : null;
  if (from.p === 'found') return s.found[from.i]?.length ? [top(s.found[from.i])] : null;
  const col = s.tab[from.i];
  if (!col || !col[from.idx]?.up) return null;
  return col.slice(from.idx);
}

function remove(s: State, from: From, n: number) {
  if (from.p === 'waste') s.waste.pop();
  else if (from.p === 'found') s.found[from.i].pop();
  else {
    const col = s.tab[from.i];
    col.splice(col.length - n, n);
    if (col.length && !top(col).up) top(col).up = true;
  }
}

export function canMove(s: State, from: From, to: To): boolean {
  const cards = take(s, from);
  if (!cards) return false;
  if (to.p === 'found') return cards.length === 1 && from.p !== 'found' && fitsFoundation(cards[0], s.found[to.i]);
  if (from.p === 'tab' && from.i === to.i) return false;
  const target = top(s.tab[to.i]);
  return target ? altDown(cards[0], target) : cards[0].r === 13;
}

function autoStep(s: State): boolean {
  const sources: From[] = [{ p: 'waste' }, ...s.tab.map((col, i) => ({ p: 'tab' as const, i, idx: col.length - 1 }))];
  for (const from of sources) {
    for (let f = 0; f < 4; f++) {
      if (canMove(s, from, { p: 'found', i: f })) {
        const [card] = take(s, from)!;
        remove(s, from, 1);
        s.found[f].push(card);
        return true;
      }
    }
  }
  return false;
}

export function apply(prev: State, _seat: number, move: Move): State {
  if (prev.won) return prev;
  const s: State = structuredClone(prev);
  if (move.t === 'draw') {
    if (s.stock.length) {
      for (let k = 0; k < (s.drawCount ?? 1) && s.stock.length; k++) {
        const c = s.stock.pop()!;
        c.up = true;
        s.waste.push(c);
      }
    } else if (s.waste.length) {
      s.stock = s.waste.reverse().map((c) => ({ ...c, up: false }));
      s.waste = [];
    } else return prev;
  } else if (move.t === 'move') {
    if (!canMove(s, move.from, move.to)) return prev;
    const cards = take(s, move.from)!;
    remove(s, move.from, cards.length);
    (move.to.p === 'found' ? s.found : s.tab)[move.to.i].push(...cards);
  } else {
    let moved = false;
    while (autoStep(s)) moved = true;
    if (!moved) return prev;
  }
  s.won = s.found.every((f) => f.length === 13);
  s.log = s.won ? 'Solved!' : `${s.stock.length} in stock`;
  return s;
}
