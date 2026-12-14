import { bestMove } from '../../lib/search';

export interface State {
  names: string[];
  board: number[];
  turn: number;
  over: boolean;
  last: number | null;
  log: string;
}

export type Move = { i: number };

const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

export function setup(names: string[]): State {
  const board = Array(64).fill(-1);
  board[27] = board[36] = 1;
  board[28] = board[35] = 0;
  return { names, board, turn: 0, over: false, last: null, log: `${names[0]} starts` };
}

export function flips(board: number[], i: number, seat: number): number[] {
  if (board[i] >= 0) return [];
  const r0 = Math.floor(i / 8), c0 = i % 8;
  const out: number[] = [];
  for (const [dr, dc] of DIRS) {
    const run: number[] = [];
    let r = r0 + dr, c = c0 + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === 1 - seat) {
      run.push(r * 8 + c);
      r += dr;
      c += dc;
    }
    if (run.length && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === seat) out.push(...run);
  }
  return out;
}

export const legal = (board: number[], seat: number) =>
  board.map((_, i) => i).filter((i) => flips(board, i, seat).length > 0);

export const count = (board: number[], seat: number) => board.filter((x) => x === seat).length;

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over || seat !== prev.turn) return prev;
  const f = flips(prev.board, move.i, seat);
  if (!f.length) return prev;
  const board = prev.board.slice();
  board[move.i] = seat;
  for (const i of f) board[i] = seat;
  const s: State = { ...prev, board, last: move.i, log: `${prev.names[seat]} flipped ${f.length}` };
  if (legal(board, 1 - seat).length) {
    s.turn = 1 - seat;
  } else if (legal(board, seat).length) {
    s.log += ` — ${prev.names[1 - seat]} has no move and passes`;
  } else {
    s.over = true;
    const a = count(board, 0), b = count(board, 1);
    s.log = a === b ? `Draw ${a}–${b}` : `${prev.names[a > b ? 0 : 1]} wins ${Math.max(a, b)}–${Math.min(a, b)}`;
  }
  return s;
}

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  const a = count(s.board, 0), b = count(s.board, 1);
  return a === b ? [0, 1] : [a > b ? 0 : 1];
}

const W = [
  100, -20, 10, 5, 5, 10, -20, 100,
  -20, -50, -2, -2, -2, -2, -50, -20,
  10, -2, 1, 1, 1, 1, -2, 10,
  5, -2, 1, 0, 0, 1, -2, 5,
  5, -2, 1, 0, 0, 1, -2, 5,
  10, -2, 1, 1, 1, 1, -2, 10,
  -20, -50, -2, -2, -2, -2, -50, -20,
  100, -20, 10, 5, 5, 10, -20, 100,
];

function evaluate(s: State, me: number): number {
  if (s.over) return (count(s.board, me) - count(s.board, 1 - me)) * 1000;
  let v = 0;
  s.board.forEach((x, i) => { if (x >= 0) v += x === me ? W[i] : -W[i]; });
  return v + (legal(s.board, me).length - legal(s.board, 1 - me).length) * 3;
}

export function bot(s: State): Move {
  return bestMove<State, Move>({
    moves: (x) => legal(x.board, x.turn).map((i) => ({ i })),
    play: (x, m) => apply(x, x.turn, m),
    turn: (x) => x.turn,
    done: (x) => x.over,
    score: evaluate,
  }, s, 4);
}
