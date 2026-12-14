import { shuffle } from '../../lib/rng';

export const COLORS = 5;
export const FIRST = -1;
export const FLOOR_PENALTY = [-1, -1, -2, -2, -2, -3, -3];
export const wallCol = (row: number, color: number) => (color + row) % 5;
export const wallColor = (row: number, col: number) => (col - row + 5) % 5;

export interface Line { color: number; n: number }

export interface State {
  names: string[];
  bag: number[];
  lid: number[];
  factories: number[][];
  center: number[];
  lines: Line[][];
  walls: boolean[][];
  floors: number[][];
  scores: number[];
  turn: number;
  round: number;
  rng: number;
  over: boolean;
  log: string;
}

export type Move = { src: number; color: number; line: number };

const FACTORIES: Record<number, number> = { 2: 5, 3: 7, 4: 9 };

function fill(s: State) {
  s.factories = Array.from({ length: FACTORIES[s.names.length] }, () => {
    const tiles: number[] = [];
    while (tiles.length < 4) {
      if (!s.bag.length) {
        if (!s.lid.length) break;
        [s.bag, s.rng] = shuffle(s.lid, s.rng);
        s.lid = [];
      }
      tiles.push(s.bag.pop()!);
    }
    return tiles;
  });
  s.center = [FIRST];
}

export function setup(names: string[], seed: number): State {
  const tiles = Array.from({ length: 100 }, (_, i) => i % 5);
  const [bag, rng] = shuffle(tiles, seed);
  const s: State = {
    names, bag, lid: [], factories: [], center: [],
    lines: names.map(() => Array.from({ length: 5 }, () => ({ color: -1, n: 0 }))),
    walls: names.map(() => Array(25).fill(false)),
    floors: names.map(() => []),
    scores: names.map(() => 0), turn: 0, round: 1, rng, over: false, log: `${names[0]} starts`,
  };
  fill(s);
  return s;
}

export function canLine(s: State, seat: number, line: number, color: number): boolean {
  if (line === 5) return true;
  const l = s.lines[seat][line];
  if (l.n === line + 1) return false;
  if (l.color >= 0 && l.color !== color) return false;
  return !s.walls[seat][line * 5 + wallCol(line, color)];
}

function placeScore(wall: boolean[], idx: number): number {
  const r = Math.floor(idx / 5), c = idx % 5;
  let h = 1, v = 1;
  for (let k = c - 1; k >= 0 && wall[r * 5 + k]; k--) h++;
  for (let k = c + 1; k < 5 && wall[r * 5 + k]; k++) h++;
  for (let k = r - 1; k >= 0 && wall[k * 5 + c]; k--) v++;
  for (let k = r + 1; k < 5 && wall[k * 5 + c]; k++) v++;
  if (h === 1) return v;
  if (v === 1) return h;
  return h + v;
}

export function floorPenalty(floor: number[]): number {
  return floor.slice(0, 7).reduce((a, _, i) => a + FLOOR_PENALTY[i], 0);
}

function endRound(s: State) {
  let nextFirst = 0;
  s.names.forEach((_, p) => {
    const wall = s.walls[p];
    s.lines[p].forEach((l, row) => {
      if (l.n === row + 1) {
        const idx = row * 5 + wallCol(row, l.color);
        wall[idx] = true;
        s.scores[p] += placeScore(wall, idx);
        for (let k = 0; k < row; k++) s.lid.push(l.color);
        s.lines[p][row] = { color: -1, n: 0 };
      }
    });
    if (s.floors[p].includes(FIRST)) nextFirst = p;
    s.scores[p] = Math.max(0, s.scores[p] + floorPenalty(s.floors[p]));
    s.lid.push(...s.floors[p].filter((t) => t !== FIRST));
    s.floors[p] = [];
  });
  const rowDone = s.walls.some((w) => [0, 1, 2, 3, 4].some((r) => [0, 1, 2, 3, 4].every((c) => w[r * 5 + c])));
  if (rowDone) {
    s.names.forEach((_, p) => { s.scores[p] += bonus(s.walls[p]); });
    s.over = true;
    const best = Math.max(...s.scores);
    s.log = `Game over — ${s.names.filter((_, i) => s.scores[i] === best).join(' & ')} wins with ${best}`;
    return;
  }
  s.round++;
  s.turn = nextFirst;
  fill(s);
  s.log = `Round ${s.round} — ${s.names[nextFirst]} starts`;
}

export function bonus(wall: boolean[]): number {
  let b = 0;
  for (let i = 0; i < 5; i++) {
    if ([0, 1, 2, 3, 4].every((c) => wall[i * 5 + c])) b += 2;
    if ([0, 1, 2, 3, 4].every((r) => wall[r * 5 + i])) b += 7;
    if ([0, 1, 2, 3, 4].every((r) => wall[r * 5 + wallCol(r, i)])) b += 10;
  }
  return b;
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over || seat !== prev.turn) return prev;
  const pile = move.src < 0 ? prev.center : prev.factories[move.src];
  if (!pile || !pile.includes(move.color) || move.color < 0) return prev;
  if (move.line < 0 || move.line > 5 || !canLine(prev, seat, move.line, move.color)) return prev;
  const s: State = structuredClone(prev);
  const taken = pile.filter((t) => t === move.color).length;
  const floor = s.floors[seat];
  if (move.src < 0) {
    s.center = s.center.filter((t) => t !== move.color && t !== FIRST);
    if (prev.center.includes(FIRST)) floor.push(FIRST);
  } else {
    s.center.push(...pile.filter((t) => t !== move.color));
    s.factories[move.src] = [];
  }
  let extra = taken;
  if (move.line < 5) {
    const l = s.lines[seat][move.line];
    const room = move.line + 1 - l.n;
    const put = Math.min(room, taken);
    l.color = move.color;
    l.n += put;
    extra = taken - put;
  }
  for (let k = 0; k < extra; k++) {
    if (floor.length < 7) floor.push(move.color);
    else s.lid.push(move.color);
  }
  s.log = `${s.names[seat]} took ${taken} ${NAMES[move.color]}`;
  if (s.factories.every((f) => !f.length) && s.center.every((t) => t === FIRST)) {
    endRound(s);
  } else {
    s.turn = (seat + 1) % s.names.length;
  }
  return s;
}

export const NAMES = ['blue', 'yellow', 'red', 'black', 'teal'];

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  const best = Math.max(...s.scores);
  return s.scores.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
}

export function legalMoves(s: State, seat: number): Move[] {
  const out: Move[] = [];
  const sources: [number, number[]][] = [[-1, s.center], ...s.factories.map((f, i) => [i, f] as [number, number[]])];
  for (const [src, pile] of sources) {
    for (const color of new Set(pile.filter((t) => t !== FIRST))) {
      for (let line = 0; line <= 5; line++) if (canLine(s, seat, line, color)) out.push({ src, color, line });
    }
  }
  return out;
}

export function bot(s: State, seat: number): Move {
  let best: Move | null = null, bestV = -Infinity;
  for (const m of legalMoves(s, seat)) {
    const pile = m.src < 0 ? s.center : s.factories[m.src];
    const taken = pile.filter((t) => t === m.color).length;
    let v = 0;
    let overflow = taken;
    if (m.line < 5) {
      const l = s.lines[seat][m.line];
      const room = m.line + 1 - l.n;
      const put = Math.min(room, taken);
      overflow = taken - put;
      v += put * 1.2;
      if (put === room) v += 2 + (4 - m.line) * 0.3;
      const idx = m.line * 5 + wallCol(m.line, m.color);
      const r = m.line, c = idx % 5;
      if (c > 0 && s.walls[seat][idx - 1]) v += 0.6;
      if (c < 4 && s.walls[seat][idx + 1]) v += 0.6;
      if (r > 0 && s.walls[seat][idx - 5]) v += 0.6;
      if (r < 4 && s.walls[seat][idx + 5]) v += 0.6;
    }
    const floorNow = s.floors[seat].length;
    for (let k = 0; k < overflow; k++) v += FLOOR_PENALTY[Math.min(6, floorNow + k)] * 1.1;
    if (m.src < 0 && s.center.includes(FIRST)) v -= 0.8;
    v += Math.random() * 0.1;
    if (v > bestV) { bestV = v; best = m; }
  }
  return best!;
}
