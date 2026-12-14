import { bestMove } from '../../lib/search';

export interface State {
  names: string[];
  board: number[];
  turn: number;
  chain: number | null;
  quiet: number;
  winner: number | null;
  draw: boolean;
  last: [number, number] | null;
  log: string;
}

export type Move = { from: number; to: number };

const own = (p: number, seat: number) => (seat === 0 ? p > 0 : p < 0);
export const isKing = (p: number) => Math.abs(p) === 2;

export function setup(names: string[]): State {
  const board = Array(64).fill(0);
  for (let i = 0; i < 64; i++) {
    const r = Math.floor(i / 8), c = i % 8;
    if ((r + c) % 2 === 1) {
      if (r <= 2) board[i] = -1;
      if (r >= 5) board[i] = 1;
    }
  }
  return { names, board, turn: 0, chain: null, quiet: 0, winner: null, draw: false, last: null, log: `${names[0]} starts` };
}

function dirs(p: number): [number, number][] {
  if (isKing(p)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  return p > 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

function pieceMoves(board: number[], i: number, jumpsOnly: boolean): { to: number; jump: boolean }[] {
  const p = board[i];
  const r = Math.floor(i / 8), c = i % 8;
  const out: { to: number; jump: boolean }[] = [];
  for (const [dr, dc] of dirs(p)) {
    const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
    if (r1 < 0 || r1 > 7 || c1 < 0 || c1 > 7) continue;
    const mid = board[r1 * 8 + c1];
    if (mid === 0) {
      if (!jumpsOnly) out.push({ to: r1 * 8 + c1, jump: false });
    } else if (Math.sign(mid) !== Math.sign(p) && r2 >= 0 && r2 <= 7 && c2 >= 0 && c2 <= 7 && board[r2 * 8 + c2] === 0) {
      out.push({ to: r2 * 8 + c2, jump: true });
    }
  }
  return out;
}

export function legalMoves(s: State): Move[] {
  if (s.chain !== null) return pieceMoves(s.board, s.chain, true).map((m) => ({ from: s.chain!, to: m.to }));
  const all: { from: number; to: number; jump: boolean }[] = [];
  s.board.forEach((p, i) => {
    if (own(p, s.turn)) for (const m of pieceMoves(s.board, i, false)) all.push({ from: i, ...m });
  });
  const jumps = all.filter((m) => m.jump);
  return (jumps.length ? jumps : all).map(({ from, to }) => ({ from, to }));
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.winner !== null || prev.draw || seat !== prev.turn) return prev;
  if (!legalMoves(prev).some((m) => m.from === move.from && m.to === move.to)) return prev;
  const board = prev.board.slice();
  const p = board[move.from];
  board[move.from] = 0;
  board[move.to] = p;
  const jump = Math.abs(move.to - move.from) > 9;
  if (jump) board[(move.from + move.to) / 2] = 0;
  const row = Math.floor(move.to / 8);
  const crowned = !isKing(p) && ((p > 0 && row === 0) || (p < 0 && row === 7));
  if (crowned) board[move.to] = p * 2;

  const s: State = { ...prev, board, chain: null, last: [move.from, move.to], quiet: jump ? 0 : prev.quiet + 1 };
  s.log = `${prev.names[seat]} ${jump ? 'captured' : 'moved'}${crowned ? ' and was crowned' : ''}`;
  if (jump && !crowned && pieceMoves(board, move.to, true).length) {
    s.chain = move.to;
    s.log += ' — jump again!';
    return s;
  }
  s.turn = 1 - seat;
  if (legalMoves(s).length === 0) {
    s.winner = seat;
    s.log = `${prev.names[seat]} wins!`;
  } else if (s.quiet >= 80) {
    s.draw = true;
    s.log = 'Draw — 40 moves each without a capture';
  }
  return s;
}

function evaluate(s: State, me: number): number {
  if (s.winner !== null) return s.winner === me ? 1000 : -1000;
  let v = 0;
  s.board.forEach((p, i) => {
    if (!p) return;
    const r = Math.floor(i / 8);
    const worth = isKing(p) ? 1.7 : 1 + (p > 0 ? 7 - r : r) * 0.04;
    v += (own(p, me) ? 1 : -1) * worth;
  });
  return v;
}

export function bot(s: State): Move {
  return bestMove<State, Move>({
    moves: legalMoves,
    play: (x, m) => apply(x, x.turn, m),
    turn: (x) => x.turn,
    done: (x) => x.winner !== null || x.draw,
    score: evaluate,
  }, s, 5);
}
