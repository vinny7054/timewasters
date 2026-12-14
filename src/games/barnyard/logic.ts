export const ROWS = 3;
export const MAX_COLS = 6;
export const START_COLS = 3;
export const ROUNDS = 8;
export const WORKERS = 3;
export const TYPES = ['sheep', 'pig', 'cow', 'horse'] as const;
export type Animal = (typeof TYPES)[number];
export const EMOJI: Record<Animal, string> = { sheep: '🐑', pig: '🐖', cow: '🐄', horse: '🐎' };
export const STABLE_COST = 2;

export interface ActionDef { id: string; name: string; gives?: Partial<Record<string, number>>; grows?: Partial<Record<string, number>> }

export const ACTIONS: ActionDef[] = [
  { id: 'forest', name: 'Forest', grows: { wood: 3 } },
  { id: 'grove', name: 'Grove', grows: { wood: 1 } },
  { id: 'quarry', name: 'Quarry', grows: { stone: 1 } },
  { id: 'mixed', name: 'Wood & stone', gives: { wood: 1, stone: 1 } },
  { id: 'sheep', name: 'Sheep meadow', grows: { sheep: 1 } },
  { id: 'pig', name: 'Pig wallow', grows: { pig: 1 } },
  { id: 'cow', name: 'Cattle ranch', grows: { cow: 1 } },
  { id: 'horse', name: 'Horse paddock', grows: { horse: 1 } },
  { id: 'market', name: 'Market', gives: { sheep: 1, wood: 1 } },
  { id: 'fence', name: 'Build fences' },
  { id: 'stable', name: 'Build stables' },
  { id: 'expand', name: 'Expand farm' },
  { id: 'first', name: 'Start player', gives: { wood: 1 } },
];

export interface Farm {
  cols: number;
  pastures: number[][];
  stables: number[];
  wood: number;
  stone: number;
  animals: Record<Animal, number>;
}

export interface Slot { cells: number[]; cap: number; type: Animal | null; n: number }

export interface State {
  names: string[];
  farms: Farm[];
  pools: Record<string, Record<string, number>>;
  taken: Record<string, number>;
  round: number;
  placed: number;
  turn: number;
  first: number;
  nextFirst: number;
  over: boolean;
  log: string;
}

export type Move = { t: 'act'; a: string; cells?: number[] };

export const cellId = (r: number, c: number) => r * MAX_COLS + c;
export const cellsOf = (f: Farm) => Array.from({ length: ROWS * f.cols }, (_, k) => cellId(k % ROWS, Math.floor(k / ROWS)));

function neighbors(cell: number, cols: number): (number | null)[] {
  const r = Math.floor(cell / MAX_COLS), c = cell % MAX_COLS;
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].map(([rr, cc]) => (rr < 0 || rr >= ROWS || cc < 0 || cc >= cols ? null : cellId(rr, cc)));
}

export function perimeter(cells: number[], cols: number): string[] {
  const set = new Set(cells);
  const edges: string[] = [];
  for (const cell of cells) {
    neighbors(cell, cols).forEach((n, dir) => {
      if (n !== null && set.has(n)) return;
      edges.push(n === null ? `${cell}o${dir}` : `${Math.min(cell, n)}-${Math.max(cell, n)}`);
    });
  }
  return edges;
}

export function fenceCost(f: Farm, cells: number[]): number {
  const existing = new Set(f.pastures.flatMap((p) => perimeter(p, f.cols)));
  return perimeter(cells, f.cols).filter((e) => !existing.has(e)).length;
}

export function validPasture(f: Farm, cells: number[]): boolean {
  if (!cells.length) return false;
  const all = new Set(cellsOf(f));
  const used = new Set(f.pastures.flat());
  if (cells.some((c) => !all.has(c) || used.has(c)) || new Set(cells).size !== cells.length) return false;
  const set = new Set(cells);
  const seen = new Set([cells[0]]);
  const stack = [cells[0]];
  while (stack.length) {
    const c = stack.pop()!;
    for (const n of neighbors(c, f.cols)) if (n !== null && set.has(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
  }
  return seen.size === cells.length;
}

export function slots(f: Farm): Slot[] {
  const out: Slot[] = f.pastures.map((p) => ({ cells: p, cap: 2 * p.length * 2 ** p.filter((c) => f.stables.includes(c)).length, type: null, n: 0 }));
  const fenced = new Set(f.pastures.flat());
  for (const st of f.stables) if (!fenced.has(st)) out.push({ cells: [st], cap: 3, type: null, n: 0 });
  out.push({ cells: [], cap: 1, type: null, n: 0 });
  return out;
}

const TABLE = (n: number) => (n === 0 ? -3 : n <= 3 ? 0 : n <= 6 ? 2 : n <= 9 ? 4 : n <= 12 ? 6 : 8);

function keptValue(kept: Record<Animal, number>) {
  return TYPES.reduce((a, t) => a + TABLE(kept[t]) + kept[t] * 0.05, 0);
}

function fill(sl: Slot[], have: Record<Animal, number>, types: (Animal | null)[]): Record<Animal, number> {
  const left = { ...have };
  const kept = { sheep: 0, pig: 0, cow: 0, horse: 0 };
  sl.forEach((s, i) => {
    const t = types[i];
    if (!t) return;
    const n = Math.min(s.cap, left[t]);
    left[t] -= n;
    kept[t] += n;
  });
  return kept;
}

export function allocate(f: Farm, have: Record<Animal, number> = f.animals): { slots: Slot[]; kept: Record<Animal, number> } {
  const sl = slots(f);
  const order = sl.map((_, i) => i).sort((a, b) => sl[b].cap - sl[a].cap);
  const types: (Animal | null)[] = sl.map(() => null);
  const left = { ...have };
  for (const i of order) {
    const t = [...TYPES].sort((a, b) => left[b] - left[a])[0];
    if (left[t] > 0) { types[i] = t; left[t] -= Math.min(sl[i].cap, left[t]); }
  }
  let best = keptValue(fill(sl, have, types));
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < sl.length; i++) {
      for (const t of [null, ...TYPES]) {
        const old = types[i];
        types[i] = t;
        const v = keptValue(fill(sl, have, types));
        if (v > best + 1e-9) best = v;
        else types[i] = old;
      }
    }
  }
  const remaining = { ...have };
  sl.forEach((s, i) => {
    const t = types[i];
    if (!t) return;
    s.type = t;
    s.n = Math.min(s.cap, remaining[t]);
    remaining[t] -= s.n;
  });
  return { slots: sl, kept: fill(sl, have, types) };
}

function settle(f: Farm) {
  f.animals = allocate(f).kept;
}

export const unused = (f: Farm) => {
  const fenced = new Set([...f.pastures.flat(), ...f.stables]);
  return cellsOf(f).filter((c) => !fenced.has(c)).length;
};

export function score(f: Farm): number {
  const total = TYPES.reduce((a, t) => a + f.animals[t], 0);
  return TYPES.reduce((a, t) => a + TABLE(f.animals[t]), 0) + Math.floor(total / 3) - unused(f);
}

export const typePoints = TABLE;

function freshPools(): Record<string, Record<string, number>> {
  return Object.fromEntries(ACTIONS.filter((a) => a.grows).map((a) => [a.id, { ...a.grows } as Record<string, number>]));
}

export function setup(names: string[]): State {
  return {
    names,
    farms: names.map(() => ({ cols: START_COLS, pastures: [], stables: [], wood: 2, stone: 0, animals: { sheep: 0, pig: 0, cow: 0, horse: 0 } })),
    pools: freshPools(), taken: {}, round: 1, placed: 0, turn: 0, first: 0, nextFirst: 0, over: false,
    log: `Round 1 of ${ROUNDS} — ${names[0]} starts`,
  };
}

function gain(f: Farm, res: Record<string, number>) {
  for (const [k, v] of Object.entries(res)) {
    if (k === 'wood') f.wood += v;
    else if (k === 'stone') f.stone += v;
    else f.animals[k as Animal] += v;
  }
}

export function canAct(s: State, seat: number, a: string, cells: number[] = []): boolean {
  if (s.taken[a] !== undefined || !ACTIONS.some((x) => x.id === a)) return false;
  const f = s.farms[seat];
  if (a === 'fence') return validPasture(f, cells) && fenceCost(f, cells) <= f.wood;
  if (a === 'stable') {
    const all = new Set(cellsOf(f));
    return cells.length >= 1 && cells.length <= 2 && new Set(cells).size === cells.length &&
      cells.every((c) => all.has(c) && !f.stables.includes(c)) && f.stone >= STABLE_COST * cells.length;
  }
  if (a === 'expand') return f.cols < MAX_COLS;
  return true;
}

function endRound(s: State) {
  for (const f of s.farms) {
    for (const t of TYPES) if (f.animals[t] >= 2) f.animals[t]++;
    settle(f);
  }
  if (s.round === ROUNDS) {
    s.over = true;
    const [a, b] = s.farms.map(score);
    s.log = a === b ? `Tie at ${a}` : `${s.names[a > b ? 0 : 1]} wins ${Math.max(a, b)} to ${Math.min(a, b)}`;
    return;
  }
  s.round++;
  for (const a of ACTIONS) {
    if (!a.grows) continue;
    if (s.taken[a.id] !== undefined) s.pools[a.id] = { ...a.grows } as Record<string, number>;
    else for (const [k, v] of Object.entries(a.grows)) s.pools[a.id][k] += v!;
  }
  s.taken = {};
  s.placed = 0;
  s.first = s.nextFirst;
  s.turn = s.first;
  s.log = `Round ${s.round} of ${ROUNDS} — animals bred. ${s.names[s.first]} starts`;
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over || seat !== prev.turn || !canAct(prev, seat, move.a, move.cells)) return prev;
  const s: State = structuredClone(prev);
  const f = s.farms[seat];
  const def = ACTIONS.find((x) => x.id === move.a)!;
  const cells = move.cells ?? [];
  s.taken[move.a] = seat;
  if (def.grows) {
    gain(f, s.pools[move.a]);
    s.pools[move.a] = Object.fromEntries(Object.keys(def.grows).map((k) => [k, 0]));
  }
  if (def.gives) gain(f, def.gives as Record<string, number>);
  if (move.a === 'fence') {
    f.wood -= fenceCost(f, cells);
    f.pastures.push(cells);
  } else if (move.a === 'stable') {
    f.stone -= STABLE_COST * cells.length;
    f.stables.push(...cells);
  } else if (move.a === 'expand') {
    f.cols++;
  } else if (move.a === 'first') {
    s.nextFirst = seat;
  }
  settle(f);
  s.log = `${s.names[seat]}: ${def.name}`;
  s.placed++;
  if (s.placed >= WORKERS * 2) endRound(s);
  else s.turn = 1 - seat;
  return s;
}

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  const [a, b] = s.farms.map(score);
  return a === b ? [0, 1] : [a > b ? 0 : 1];
}

function evaluate(f: Farm, roundsLeft: number): number {
  const cap = slots(f).reduce((a, x) => a + x.cap, 0);
  const total = TYPES.reduce((a, t) => a + f.animals[t], 0);
  return score(f) + Math.min(cap, total + roundsLeft * 2) * 0.35 * Math.min(1, roundsLeft / 3) + f.wood * 0.25 + f.stone * 0.3 +
    (f.cols - START_COLS) * (roundsLeft > 2 ? 0.8 : 0);
}

function candidatePastures(f: Farm): number[][] {
  const free = cellsOf(f).filter((c) => !f.pastures.flat().includes(c));
  const out: number[][] = [];
  const seen = new Set<string>();
  const grow = (cur: number[]) => {
    const key = [...cur].sort((a, b) => a - b).join(',');
    if (seen.has(key)) return;
    seen.add(key);
    out.push(cur);
    if (cur.length >= 4) return;
    for (const c of cur) for (const n of neighbors(c, f.cols)) if (n !== null && free.includes(n) && !cur.includes(n)) grow([...cur, n]);
  };
  for (const c of free) grow([c]);
  return out;
}

export function bot(s: State, seat: number): Move {
  const roundsLeft = ROUNDS - s.round;
  let best: Move = { t: 'act', a: ACTIONS.find((a) => s.taken[a.id] === undefined)!.id };
  let bestV = -Infinity;
  const tryMove = (m: Move) => {
    if (!canAct(s, seat, m.a, m.cells)) return;
    const next = apply(s, seat, m);
    const v = evaluate(next.farms[seat], roundsLeft) + Math.random() * 0.05;
    if (v > bestV) { bestV = v; best = m; }
  };
  for (const a of ACTIONS) {
    if (s.taken[a.id] !== undefined) continue;
    if (a.id === 'fence') {
      for (const cells of candidatePastures(s.farms[seat])) tryMove({ t: 'act', a: 'fence', cells });
    } else if (a.id === 'stable') {
      const f = s.farms[seat];
      const options = cellsOf(f).filter((c) => !f.stables.includes(c));
      for (const c of options) tryMove({ t: 'act', a: 'stable', cells: [c] });
      for (let i = 0; i < options.length; i++) for (let j = i + 1; j < options.length; j++) tryMove({ t: 'act', a: 'stable', cells: [options[i], options[j]] });
    } else tryMove({ t: 'act', a: a.id });
  }
  return best;
}
