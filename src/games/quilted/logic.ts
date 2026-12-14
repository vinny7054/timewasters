import { shuffle } from '../../lib/rng';

export const N = 9;
export const END = 53;
export const INCOME_AT = [5, 11, 17, 23, 29, 35, 41, 47, 53];
export const SQUARES_AT = [20, 26, 32, 44, 50];

export interface Patch { id: number; cells: [number, number][]; cost: number; time: number; buttons: number }

const RAW: [string, number, number, number][] = [
  ['XX', 2, 1, 0], ['XXX', 2, 2, 0], ['XX,X.', 1, 3, 0], ['XX,XX', 6, 5, 2], ['XXX,X..', 4, 2, 1],
  ['XXXX', 3, 3, 1], ['XXX,.X.', 2, 2, 0], ['XX.,.XX', 3, 2, 1], ['XXXXX', 7, 1, 1], ['X.X,XXX', 1, 2, 0],
  ['XXX,X.X', 3, 3, 1], ['.X.,XXX,.X.', 5, 4, 2], ['XXXX,X...', 6, 5, 2], ['XX..,.XXX', 4, 2, 0], ['X..,XXX,..X', 2, 1, 0],
  ['XXX,XXX', 8, 6, 3], ['X...,XXXX', 10, 3, 2], ['.XX.,XXXX', 7, 4, 2], ['X..,XX.,.XX', 10, 4, 3], ['XXX,.X.,.X.', 5, 5, 2],
  ['XX,X.,XX', 2, 3, 0], ['XXXX,.XX.', 7, 6, 3], ['X.X.,XXXX', 2, 3, 0], ['XX,XX,.X', 4, 2, 2], ['.X.,XXX,X.X', 3, 6, 2],
  ['XXXXX,..X..', 7, 2, 2], ['X..X,XXXX', 1, 5, 1], ['.XX,XX.,.X.', 5, 3, 1], ['XXX,X..,X..', 10, 5, 3], ['X.,XX,.X,.X', 3, 4, 1],
];

export const PATCHES: Patch[] = RAW.map(([shape, cost, time, buttons], id) => ({
  id, cost, time, buttons,
  cells: shape.split(',').flatMap((row, r) => [...row].map((ch, c) => (ch === 'X' ? [r, c] as [number, number] : null)).filter((x): x is [number, number] => !!x)),
}));

const norm = (cells: [number, number][]) => {
  const r0 = Math.min(...cells.map((c) => c[0])), c0 = Math.min(...cells.map((c) => c[1]));
  return cells.map(([r, c]) => [r - r0, c - c0] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const keyOf = (cells: [number, number][]) => JSON.stringify(norm(cells));

export function orientations(cells: [number, number][]): [number, number][][] {
  const out = new Map<string, [number, number][]>();
  let cur = cells;
  for (let f = 0; f < 2; f++) {
    for (let r = 0; r < 4; r++) {
      out.set(keyOf(cur), norm(cur));
      cur = cur.map(([a, b]) => [b, -a]);
    }
    cur = cur.map(([a, b]) => [a, -b]);
  }
  return [...out.values()];
}

export interface State {
  names: string[];
  circle: number[];
  marker: number;
  boards: boolean[][];
  placed: { id: number; cells: number[] }[][];
  pos: number[];
  buttons: number[];
  income: number[];
  top: number;
  squares: number[];
  pendingSquare: number[];
  bonus: number;
  over: boolean;
  log: string;
}

export type Move = { t: 'advance' } | { t: 'buy'; k: number; cells: number[] } | { t: 'square'; cell: number };

export function setup(names: string[], seed: number): State {
  const [rest] = shuffle(PATCHES.slice(1).map((p) => p.id), seed);
  return {
    names, circle: [...rest, 0], marker: 0,
    boards: names.map(() => Array(N * N).fill(false)), placed: names.map(() => []),
    pos: [0, 0], buttons: [5, 5], income: [0, 0], top: 0, squares: SQUARES_AT.slice(),
    pendingSquare: [0, 0], bonus: -1, over: false, log: `${names[0]} starts`,
  };
}

export const offered = (s: State) => [0, 1, 2].map((k) => s.circle[(s.marker + k) % s.circle.length]).slice(0, Math.min(3, s.circle.length));

export function current(s: State): number {
  if (s.pendingSquare[0]) return 0;
  if (s.pendingSquare[1]) return 1;
  if (s.pos[0] !== s.pos[1]) return s.pos[0] < s.pos[1] ? 0 : 1;
  return s.top;
}

export function fitsAt(board: boolean[], cells: number[]): boolean {
  return cells.every((i) => i >= 0 && i < N * N && !board[i]);
}

export function placementCells(shape: [number, number][], row: number, col: number): number[] | null {
  const out: number[] = [];
  for (const [r, c] of shape) {
    const rr = row + r, cc = col + c;
    if (rr < 0 || rr >= N || cc < 0 || cc >= N) return null;
    out.push(rr * N + cc);
  }
  return out;
}

function matchesPatch(patch: Patch, cells: number[]): boolean {
  if (cells.length !== patch.cells.length || new Set(cells).size !== cells.length) return false;
  const k = keyOf(cells.map((i) => [Math.floor(i / N), i % N]));
  return orientations(patch.cells).some((o) => JSON.stringify(o) === k);
}

function hasSeven(board: boolean[]): boolean {
  for (let r = 0; r <= N - 7; r++) {
    for (let c = 0; c <= N - 7; c++) {
      let ok = true;
      for (let i = 0; i < 7 && ok; i++) for (let j = 0; j < 7 && ok; j++) if (!board[(r + i) * N + c + j]) ok = false;
      if (ok) return true;
    }
  }
  return false;
}

function moveTime(s: State, seat: number, to: number) {
  const from = s.pos[seat];
  to = Math.min(END, to);
  const paid = INCOME_AT.filter((x) => x > from && x <= to).length * s.income[seat];
  s.buttons[seat] += paid;
  const got = s.squares.filter((x) => x > from && x <= to);
  if (got.length) {
    s.squares = s.squares.filter((x) => !got.includes(x));
    s.pendingSquare[seat] += got.length;
  }
  s.pos[seat] = to;
  s.top = seat;
  if (paid) s.log += ` · income +${paid}`;
}

export const score = (s: State, seat: number) =>
  s.buttons[seat] - 2 * s.boards[seat].filter((x) => !x).length + (s.bonus === seat ? 7 : 0);

function checkEnd(s: State) {
  if (s.pos[0] >= END && s.pos[1] >= END && !s.pendingSquare[0] && !s.pendingSquare[1]) {
    s.over = true;
    const [a, b] = [score(s, 0), score(s, 1)];
    s.log = a === b ? `Tie at ${a}` : `${s.names[a > b ? 0 : 1]} wins ${Math.max(a, b)} to ${Math.min(a, b)}`;
  }
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over || current(prev) !== seat) return prev;
  const s: State = structuredClone(prev);
  const name = s.names[seat];

  if (move.t === 'square') {
    if (!s.pendingSquare[seat] || s.boards[seat][move.cell] !== false) return prev;
    s.boards[seat][move.cell] = true;
    s.pendingSquare[seat]--;
    s.log = `${name} placed a bonus square`;
  } else {
    if (s.pendingSquare[seat]) return prev;
    if (move.t === 'advance') {
      const to = Math.min(END, s.pos[1 - seat] + 1);
      const gain = to - s.pos[seat];
      s.buttons[seat] += gain;
      s.log = `${name} moved ahead and took ${gain} buttons`;
      moveTime(s, seat, to);
    } else {
      const opts = offered(s);
      const id = opts[move.k];
      const patch = PATCHES[id];
      if (id === undefined || patch.cost > s.buttons[seat] || !fitsAt(s.boards[seat], move.cells) || !matchesPatch(patch, move.cells)) return prev;
      for (const i of move.cells) s.boards[seat][i] = true;
      s.placed[seat].push({ id, cells: move.cells });
      s.buttons[seat] -= patch.cost;
      s.income[seat] += patch.buttons;
      const idx = (s.marker + move.k) % s.circle.length;
      s.circle.splice(idx, 1);
      s.marker = s.circle.length ? idx % s.circle.length : 0;
      s.log = `${name} sewed on a patch`;
      moveTime(s, seat, s.pos[seat] + patch.time);
    }
  }
  if (s.bonus < 0 && hasSeven(s.boards[seat])) {
    s.bonus = seat;
    s.log += ' · 7×7 bonus!';
  }
  checkEnd(s);
  return s;
}

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  const [a, b] = [score(s, 0), score(s, 1)];
  return a === b ? [0, 1] : [a > b ? 0 : 1];
}

function snugness(board: boolean[], cells: number[]): number {
  const set = new Set(cells);
  let v = 0;
  for (const i of cells) {
    const r = Math.floor(i / N), c = i % N;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || rr >= N || cc < 0 || cc >= N) v += 1;
      else if (board[rr * N + cc] && !set.has(rr * N + cc)) v += 1;
    }
  }
  return v;
}

export function bestPlacement(board: boolean[], patch: Patch): { cells: number[]; snug: number } | null {
  let best: { cells: number[]; snug: number } | null = null;
  for (const o of orientations(patch.cells)) {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const cells = placementCells(o, r, c);
        if (!cells || !fitsAt(board, cells)) continue;
        const snug = snugness(board, cells);
        if (!best || snug > best.snug) best = { cells, snug };
      }
    }
  }
  return best;
}

export function bot(s: State, seat: number): Move {
  const board = s.boards[seat];
  if (s.pendingSquare[seat]) {
    let best = board.indexOf(false), bestV = -1;
    board.forEach((f, i) => {
      if (f) return;
      const v = snugness(board, [i]);
      if (v > bestV) { bestV = v; best = i; }
    });
    return { t: 'square', cell: best };
  }
  const paydays = (time: number) => INCOME_AT.filter((x) => x > s.pos[seat] + time).length;
  let choice: Move = { t: 'advance' };
  let bestV = Math.min(END, s.pos[1 - seat] + 1) - s.pos[seat] + 0.5;
  offered(s).forEach((id, k) => {
    const p = PATCHES[id];
    if (p.cost > s.buttons[seat]) return;
    const place = bestPlacement(board, p);
    if (!place) return;
    const v = p.cells.length * 2 + p.buttons * paydays(p.time) - p.cost - p.time * 0.5 + place.snug * 0.3;
    if (v > bestV) { bestV = v; choice = { t: 'buy', k, cells: place.cells }; }
  });
  return choice;
}
