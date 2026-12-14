import { deck, top, type PCard } from '../../lib/cards';

export interface State {
  names: string[];
  tab: PCard[][];
  stock: PCard[];
  done: number;
  won: boolean;
  log: string;
}

export type Move = { t: 'move'; from: { i: number; idx: number }; to: number } | { t: 'deal' };

export function setup(names: string[], seed: number): State {
  const cards = deck(seed, [0], 8);
  const tab = Array.from({ length: 10 }, (_, i) => {
    const col = cards.splice(0, i < 4 ? 6 : 5);
    top(col).up = true;
    return col;
  });
  return { names, tab, stock: cards, done: 0, won: false, log: '5 deals left' };
}

export function movableRun(col: PCard[], idx: number): boolean {
  if (idx < 0 || idx >= col.length || !col[idx].up) return false;
  for (let k = idx + 1; k < col.length; k++) {
    if (col[k].s !== col[k - 1].s || col[k].r !== col[k - 1].r - 1) return false;
  }
  return true;
}

export function canMove(s: State, from: { i: number; idx: number }, to: number): boolean {
  const col = s.tab[from.i];
  if (!col || from.i === to || !movableRun(col, from.idx) || !s.tab[to]) return false;
  const target = top(s.tab[to]);
  return !target || target.r === col[from.idx].r + 1;
}

function clearRuns(s: State) {
  for (const col of s.tab) {
    if (col.length >= 13) {
      const tail = col.slice(-13);
      if (tail[0].r === 13 && movableRun(col, col.length - 13)) {
        col.splice(-13);
        s.done++;
        if (col.length) top(col).up = true;
      }
    }
  }
}

export function apply(prev: State, _seat: number, move: Move): State {
  if (prev.won) return prev;
  const s: State = structuredClone(prev);
  if (move.t === 'deal') {
    if (s.stock.length < 10 || s.tab.some((c) => !c.length)) return prev;
    for (const col of s.tab) col.push({ ...s.stock.pop()!, up: true });
  } else {
    if (!canMove(s, move.from, move.to)) return prev;
    const col = s.tab[move.from.i];
    s.tab[move.to].push(...col.splice(move.from.idx));
    if (col.length) top(col).up = true;
  }
  clearRuns(s);
  s.won = s.done === 8;
  s.log = s.won ? 'Solved!' : `${s.done}/8 runs · ${s.stock.length / 10} deals left`;
  return s;
}
