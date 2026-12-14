import { shuffle } from '../../lib/rng';
import { CREATURES, creatureScore, fits } from './creatures';
import { CELLS, NEIGHBORS } from './hex';

export { CELLS, NEIGHBORS };
export type Token = 'water' | 'stone' | 'trunk' | 'leaf' | 'field' | 'roof';
export const TOKENS: Token[] = ['water', 'stone', 'trunk', 'leaf', 'field', 'roof'];
const BAG: Record<Token, number> = { water: 20, stone: 20, trunk: 18, leaf: 18, field: 18, roof: 14 };
export const MAX_HELD = 4;

export type Board = Token[][];

export interface Held { card: number; cells: number[] }

export interface State {
  names: string[];
  boards: Board[];
  market: Token[][];
  bag: Token[];
  pending: Token[];
  creatures: number[];
  creatureDeck: number[];
  held: Held[][];
  tookTokens: boolean;
  tookCard: boolean;
  turn: number;
  lastRound: boolean;
  rng: number;
  log: string;
  over: boolean;
}

export type Move =
  | { t: 'take'; slot: number }
  | { t: 'place'; token: number; cell: number }
  | { t: 'card'; id: number }
  | { t: 'creature'; held: number; cell: number }
  | { t: 'end' };

export function setup(names: string[], seed: number): State {
  const all = TOKENS.flatMap((t) => Array<Token>(BAG[t]).fill(t));
  const [bag, rng1] = shuffle(all, seed);
  const [creatureDeck, rng] = shuffle(CREATURES.map((c) => c.id), rng1);
  const market = Array.from({ length: 5 }, () => bag.splice(0, 3));
  return {
    names, boards: names.map(() => CELLS.map(() => [])), market, bag, pending: [],
    creatures: creatureDeck.splice(0, 5), creatureDeck, held: names.map(() => []),
    tookTokens: false, tookCard: false,
    turn: 0, lastRound: false, rng, log: `${names[0]} starts`, over: false,
  };
}

export function canPlace(stack: Token[], t: Token): boolean {
  const h = stack.length;
  const top = stack[h - 1];
  if (h === 0) return true;
  switch (t) {
    case 'stone': return h < 3 && stack.every((x) => x === 'stone');
    case 'trunk': return h === 1 && top === 'trunk';
    case 'leaf': return h <= 2 && stack.every((x) => x === 'trunk');
    case 'roof': return h === 1 && (top === 'stone' || top === 'trunk' || top === 'roof');
    default: return false;
  }
}

export interface Score { groves: number; peaks: number; meadows: number; houses: number; river: number; creatures: number; total: number }

function longestPath(cells: number[]): number {
  const set = new Set(cells);
  let best = 0;
  const seen = new Set<number>();
  const dfs = (i: number, len: number) => {
    best = Math.max(best, len);
    for (const n of NEIGHBORS[i]) {
      if (set.has(n) && !seen.has(n)) {
        seen.add(n);
        dfs(n, len + 1);
        seen.delete(n);
      }
    }
  };
  for (const c of cells) {
    seen.add(c);
    dfs(c, 1);
    seen.delete(c);
  }
  return best;
}

const RIVER = [0, 0, 2, 4, 7, 10];

export function score(board: Board, held: Held[] = []): Score {
  const top = board.map((s) => s[s.length - 1]);
  let groves = 0, peaks = 0, meadows = 0, houses = 0;
  board.forEach((s, i) => {
    if (top[i] === 'leaf') groves += [0, 1, 3, 6][s.length];
    if (top[i] === 'stone' && NEIGHBORS[i].some((n) => top[n] === 'stone')) peaks += [0, 1, 3, 6][s.length];
    if (top[i] === 'roof' && s.length === 2) {
      const kinds = new Set(NEIGHBORS[i].map((n) => top[n]).filter(Boolean));
      if (kinds.size >= 3) houses += 4;
    }
  });
  const seen = new Set<number>();
  board.forEach((_, i) => {
    if (top[i] !== 'field' || seen.has(i)) return;
    let size = 0;
    const queue = [i];
    seen.add(i);
    while (queue.length) {
      const c = queue.pop()!;
      size++;
      for (const n of NEIGHBORS[c]) if (top[n] === 'field' && !seen.has(n)) { seen.add(n); queue.push(n); }
    }
    if (size >= 2) meadows += size + 2;
  });
  const water = board.map((_, i) => i).filter((i) => top[i] === 'water');
  const len = longestPath(water);
  const river = len < RIVER.length ? RIVER[len] : 10 + (len - 5) * 4;
  const creatures = held.reduce((sum, h) => sum + creatureScore(CREATURES[h.card], h.cells.length), 0);
  return { groves, peaks, meadows, houses, river, creatures, total: groves + peaks + meadows + houses + river + creatures };
}

export const emptyCells = (board: Board) => board.filter((s) => s.length === 0).length;
const placeable = (board: Board, t: Token) => board.some((s) => canPlace(s, t));

function endTurn(s: State) {
  const board = s.boards[s.turn];
  if (emptyCells(board) <= 2 || s.market.some((slot) => slot.length < 3)) s.lastRound = true;
  s.turn = (s.turn + 1) % s.names.length;
  if (s.lastRound && s.turn === 0) {
    s.over = true;
    const scores = totals(s);
    const best = Math.max(...scores);
    s.log = `Game over — ${s.names.filter((_, i) => scores[i] === best).join(' & ')} wins!`;
  }
}

export const active = (held: Held[]) => held.filter((h) => h.cells.length < CREATURES[h.card].points.length);
export const markerCells = (held: Held[]) => new Set(held.flatMap((h) => h.cells));
export const totals = (s: State) => s.boards.map((b, i) => score(b, s.held[i]).total);

export function canAttract(s: State, seat: number, heldIdx: number, cell: number): boolean {
  const h = s.held[seat][heldIdx];
  if (!h) return false;
  const c = CREATURES[h.card];
  return h.cells.length < c.points.length && fits(s.boards[seat], c, cell, markerCells(s.held[seat]));
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over || seat !== prev.turn) return prev;
  const s: State = structuredClone(prev);
  const name = s.names[seat];
  const board = s.boards[seat];

  switch (move.t) {
    case 'take':
      if (s.tookTokens || !s.market[move.slot]?.length) return prev;
      s.pending = s.market[move.slot];
      s.market[move.slot] = s.bag.splice(0, 3);
      s.tookTokens = true;
      s.log = `${name} took ${s.pending.join(', ')}`;
      break;
    case 'place': {
      const t = s.pending[move.token];
      const stack = board[move.cell];
      if (!t || !stack || !canPlace(stack, t)) return prev;
      stack.push(t);
      s.pending.splice(move.token, 1);
      s.log = `${name} placed ${t}`;
      break;
    }
    case 'card': {
      const idx = s.creatures.indexOf(move.id);
      if (s.tookCard || idx < 0 || active(s.held[seat]).length >= MAX_HELD) return prev;
      s.creatures.splice(idx, 1);
      if (s.creatureDeck.length) s.creatures.push(s.creatureDeck.shift()!);
      s.held[seat].push({ card: move.id, cells: [] });
      s.tookCard = true;
      s.log = `${name} took the ${CREATURES[move.id].name} card`;
      break;
    }
    case 'creature':
      if (!canAttract(s, seat, move.held, move.cell)) return prev;
      s.held[seat][move.held].cells.push(move.cell);
      s.log = `${name} attracted a ${CREATURES[s.held[seat][move.held].card].name}`;
      break;
    case 'end':
      if (!s.tookTokens || s.pending.length) return prev;
      s.tookTokens = false;
      s.tookCard = false;
      endTurn(s);
      return s;
  }
  s.pending = s.pending.filter((t) => placeable(board, t));
  return s;
}

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  const scores = totals(s);
  const best = Math.max(...scores);
  return scores.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
}

function value(board: Board): number {
  const sc = score(board).total;
  let potential = 0;
  board.forEach((st) => {
    if (st.length === 1 && st[0] === 'trunk') potential += 0.8;
    if (st.length === 2 && st[1] === 'trunk') potential += 1.5;
  });
  return sc + potential;
}

function greedy(board: Board, tokens: Token[]): { value: number; first?: { token: number; cell: number } } {
  if (tokens.length === 0) return { value: value(board) };
  let best: { value: number; first?: { token: number; cell: number } } = { value: -Infinity };
  tokens.forEach((t, ti) => {
    let cellBest = -Infinity, cellIdx = -1;
    board.forEach((st, ci) => {
      if (!canPlace(st, t)) return;
      st.push(t);
      const v = value(board);
      st.pop();
      if (v > cellBest) { cellBest = v; cellIdx = ci; }
    });
    const rest = tokens.filter((_, i) => i !== ti);
    if (cellIdx < 0) {
      const r = greedy(board, rest);
      if (r.value > best.value) best = { value: r.value, first: r.first };
      return;
    }
    board[cellIdx].push(t);
    const r = greedy(board, rest);
    board[cellIdx].pop();
    if (r.value > best.value) best = { value: r.value, first: { token: ti, cell: cellIdx } };
  });
  return best;
}

function cardPotential(s: State, seat: number, id: number): number {
  const c = CREATURES[id];
  const taken = markerCells(s.held[seat]);
  const fitsNow = s.boards[seat].filter((_, cell) => fits(s.boards[seat], c, cell, taken)).length;
  return Math.min(fitsNow, c.points.length) * 10 + c.points[0];
}

export function bot(s: State, seat: number): Move {
  const board = structuredClone(s.boards[seat]);
  if (!s.tookTokens) {
    let bestSlot = 0, bestValue = -Infinity;
    s.market.forEach((slot, i) => {
      if (!slot.length) return;
      const v = greedy(board, slot).value;
      if (v > bestValue) { bestValue = v; bestSlot = i; }
    });
    return { t: 'take', slot: bestSlot };
  }
  if (s.pending.length) {
    const { first } = greedy(board, s.pending);
    return { t: 'place', token: first!.token, cell: first!.cell };
  }
  for (let h = 0; h < s.held[seat].length; h++) {
    for (let cell = 0; cell < board.length; cell++) {
      if (canAttract(s, seat, h, cell)) return { t: 'creature', held: h, cell };
    }
  }
  if (!s.tookCard && s.creatures.length && active(s.held[seat]).length < MAX_HELD) {
    const id = [...s.creatures].sort((a, b) => cardPotential(s, seat, b) - cardPotential(s, seat, a))[0];
    return { t: 'card', id };
  }
  return { t: 'end' };
}
