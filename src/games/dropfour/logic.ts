import { bestMove } from '../../lib/search';

export const COLS = 7;
export const ROWS = 6;

export interface State {
  names: string[];
  board: number[];
  turn: number;
  winner: number | null;
  draw: boolean;
  line: number[];
  last: number | null;
  log: string;
}

export type Move = { col: number };

export function setup(names: string[]): State {
  return { names, board: Array(COLS * ROWS).fill(-1), turn: 0, winner: null, draw: false, line: [], last: null, log: `${names[0]} starts` };
}

export const dropRow = (board: number[], col: number) => {
  for (let r = ROWS - 1; r >= 0; r--) if (board[r * COLS + col] < 0) return r;
  return -1;
};

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

function findLine(board: number[], at: number): number[] {
  const p = board[at];
  const r0 = Math.floor(at / COLS), c0 = at % COLS;
  for (const [dr, dc] of DIRS) {
    const line = [at];
    for (const sign of [1, -1]) {
      let r = r0 + dr * sign, c = c0 + dc * sign;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r * COLS + c] === p) {
        line.push(r * COLS + c);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= 4) return line;
  }
  return [];
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.winner !== null || prev.draw || seat !== prev.turn) return prev;
  const r = dropRow(prev.board, move.col);
  if (r < 0) return prev;
  const at = r * COLS + move.col;
  const board = prev.board.slice();
  board[at] = seat;
  const line = findLine(board, at);
  const s: State = { ...prev, board, last: at, line, log: `${prev.names[seat]} dropped in column ${move.col + 1}` };
  if (line.length) {
    s.winner = seat;
    s.log = `${prev.names[seat]} wins!`;
  } else if (board.every((x) => x >= 0)) {
    s.draw = true;
    s.log = 'Board full — draw';
  } else {
    s.turn = 1 - seat;
  }
  return s;
}

function evaluate(s: State, me: number): number {
  if (s.winner !== null) return s.winner === me ? 10000 : -10000;
  let score = 0;
  const b = s.board;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      for (const [dr, dc] of DIRS) {
        const er = r + dr * 3, ec = c + dc * 3;
        if (er < 0 || er >= ROWS || ec < 0 || ec >= COLS) continue;
        let mine = 0, theirs = 0;
        for (let k = 0; k < 4; k++) {
          const v = b[(r + dr * k) * COLS + c + dc * k];
          if (v === me) mine++;
          else if (v >= 0) theirs++;
        }
        if (theirs === 0) score += [0, 1, 4, 20][mine] ?? 0;
        if (mine === 0) score -= [0, 1, 5, 30][theirs] ?? 0;
      }
    }
    if (b[r * COLS + 3] === me) score += 3;
  }
  return score;
}

const ORDER = [3, 2, 4, 1, 5, 0, 6];

export function bot(s: State): Move {
  return bestMove<State, Move>({
    moves: (x) => ORDER.filter((c) => dropRow(x.board, c) >= 0).map((col) => ({ col })),
    play: (x, m) => apply(x, x.turn, m),
    turn: (x) => x.turn,
    done: (x) => x.winner !== null || x.draw,
    score: evaluate,
  }, s, 5);
}
