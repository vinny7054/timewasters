import { altDown, deck, fitsFoundation, top, type PCard } from '../../lib/cards';

export interface State {
  names: string[];
  cells: (PCard | null)[];
  found: PCard[][];
  tab: PCard[][];
  won: boolean;
  log: string;
}

export type From = { p: 'cell'; i: number } | { p: 'tab'; i: number; idx: number };
export type To = { p: 'found' | 'cell' | 'tab'; i: number };
export type Move = { t: 'move'; from: From; to: To } | { t: 'auto' };

export function setup(names: string[], seed: number): State {
  const cards = deck(seed).map((c) => ({ ...c, up: true }));
  const tab: PCard[][] = Array.from({ length: 8 }, () => []);
  cards.forEach((c, i) => tab[i % 8].push(c));
  return { names, cells: [null, null, null, null], found: [[], [], [], []], tab, won: false, log: 'Good luck!' };
}

const isRun = (cards: PCard[]) => cards.every((c, k) => k === 0 || altDown(c, cards[k - 1]));

function take(s: State, from: From): PCard[] | null {
  if (from.p === 'cell') return s.cells[from.i] ? [s.cells[from.i]!] : null;
  const col = s.tab[from.i];
  if (!col || from.idx < 0 || from.idx >= col.length) return null;
  const run = col.slice(from.idx);
  return isRun(run) ? run : null;
}

export function capacity(s: State, toEmptyCol: boolean): number {
  const free = s.cells.filter((c) => !c).length;
  const empty = s.tab.filter((c) => !c.length).length - (toEmptyCol ? 1 : 0);
  return (free + 1) * 2 ** empty;
}

export function canMove(s: State, from: From, to: To): boolean {
  const cards = take(s, from);
  if (!cards) return false;
  if (to.p === 'found') return cards.length === 1 && fitsFoundation(cards[0], s.found[to.i]);
  if (to.p === 'cell') return cards.length === 1 && !s.cells[to.i];
  if (from.p === 'tab' && from.i === to.i) return false;
  const target = top(s.tab[to.i]);
  if (cards.length > capacity(s, !target)) return false;
  return target ? altDown(cards[0], target) : true;
}

function doMove(s: State, from: From, to: To) {
  const cards = take(s, from)!;
  if (from.p === 'cell') s.cells[from.i] = null;
  else s.tab[from.i].splice(from.idx);
  if (to.p === 'cell') s.cells[to.i] = cards[0];
  else (to.p === 'found' ? s.found : s.tab)[to.i].push(...cards);
}

function autoStep(s: State): boolean {
  const sources: From[] = [
    ...s.cells.map((_, i) => ({ p: 'cell' as const, i })),
    ...s.tab.map((col, i) => ({ p: 'tab' as const, i, idx: col.length - 1 })),
  ];
  for (const from of sources) {
    for (let f = 0; f < 4; f++) {
      if (canMove(s, from, { p: 'found', i: f })) {
        doMove(s, from, { p: 'found', i: f });
        return true;
      }
    }
  }
  return false;
}

export function apply(prev: State, _seat: number, move: Move): State {
  if (prev.won) return prev;
  const s: State = structuredClone(prev);
  if (move.t === 'move') {
    if (!canMove(s, move.from, move.to)) return prev;
    doMove(s, move.from, move.to);
  } else {
    let moved = false;
    while (autoStep(s)) moved = true;
    if (!moved) return prev;
  }
  s.won = s.found.every((f) => f.length === 13);
  s.log = s.won ? 'Solved!' : `Can move ${capacity(s, false)} cards at once`;
  return s;
}
