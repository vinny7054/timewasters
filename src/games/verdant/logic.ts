import { shuffle } from '../../lib/rng';

export type Token = 'water' | 'stone' | 'trunk' | 'leaf' | 'field' | 'roof';
export const TOKENS: Token[] = ['water', 'stone', 'trunk', 'leaf', 'field', 'roof'];
const BAG: Record<Token, number> = { water: 20, stone: 20, trunk: 18, leaf: 18, field: 18, roof: 14 };

export const CELLS: [number, number][] = [];
for (let q = -2; q <= 2; q++) {
  for (let r = -2; r <= 2; r++) {
    if (Math.abs(q + r) <= 2) CELLS.push([q, r]);
  }
}
const KEY = new Map(CELLS.map(([q, r], i) => [`${q},${r}`, i]));
export const NEIGHBORS: number[][] = CELLS.map(([q, r]) =>
  [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]]
    .map(([dq, dr]) => KEY.get(`${q + dq},${r + dr}`))
    .filter((i): i is number => i !== undefined),
);

export type Board = Token[][];

export interface State {
  names: string[];
  boards: Board[];
  market: Token[][];
  bag: Token[];
  pending: Token[];
  turn: number;
  lastRound: boolean;
  rng: number;
  log: string;
  over: boolean;
}

export type Move = { t: 'take'; slot: number } | { t: 'place'; token: number; cell: number };

export function setup(names: string[], seed: number): State {
  const all = TOKENS.flatMap((t) => Array<Token>(BAG[t]).fill(t));
  const [bag, rng] = shuffle(all, seed);
  const market = Array.from({ length: 5 }, () => bag.splice(0, 3));
  return {
    names, boards: names.map(() => CELLS.map(() => [])), market, bag, pending: [],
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

export interface Score { groves: number; peaks: number; meadows: number; houses: number; river: number; total: number }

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

export function score(board: Board): Score {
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
  return { groves, peaks, meadows, houses, river, total: groves + peaks + meadows + houses + river };
}

export const emptyCells = (board: Board) => board.filter((s) => s.length === 0).length;
const placeable = (board: Board, t: Token) => board.some((s) => canPlace(s, t));

function endTurn(s: State) {
  const board = s.boards[s.turn];
  if (emptyCells(board) <= 2 || s.market.some((slot) => slot.length < 3)) s.lastRound = true;
  s.turn = (s.turn + 1) % s.names.length;
  if (s.lastRound && s.turn === 0) {
    s.over = true;
    const scores = s.boards.map((b) => score(b).total);
    const best = Math.max(...scores);
    s.log = `Game over — ${s.names.filter((_, i) => scores[i] === best).join(' & ')} wins!`;
  }
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over || seat !== prev.turn) return prev;
  const s: State = structuredClone(prev);
  const name = s.names[seat];
  const board = s.boards[seat];

  if (move.t === 'take') {
    if (s.pending.length > 0 || !s.market[move.slot]?.length) return prev;
    s.pending = s.market[move.slot];
    s.market[move.slot] = s.bag.splice(0, 3);
    s.log = `${name} took ${s.pending.join(', ')}`;
  } else {
    const t = s.pending[move.token];
    const stack = board[move.cell];
    if (!t || !stack || !canPlace(stack, t)) return prev;
    stack.push(t);
    s.pending.splice(move.token, 1);
    s.log = `${name} placed ${t}`;
  }
  s.pending = s.pending.filter((t) => placeable(board, t));
  if (s.pending.length === 0) endTurn(s);
  return s;
}

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  const scores = s.boards.map((b) => score(b).total);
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

export function bot(s: State, seat: number): Move {
  const board = structuredClone(s.boards[seat]);
  if (s.pending.length === 0) {
    let bestSlot = 0, bestValue = -Infinity;
    s.market.forEach((slot, i) => {
      if (!slot.length) return;
      const v = greedy(board, slot).value;
      if (v > bestValue) { bestValue = v; bestSlot = i; }
    });
    return { t: 'take', slot: bestSlot };
  }
  const { first } = greedy(board, s.pending);
  return { t: 'place', token: first!.token, cell: first!.cell };
}
