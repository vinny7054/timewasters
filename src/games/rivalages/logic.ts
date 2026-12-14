import { shuffle } from '../../lib/rng';
import { AGE_ROWS, CARDS, PROGRESS, WONDERS, type Card, type Color } from './data';

export interface Slot { card: number; row: number; x: number; up: boolean; taken: boolean }
export interface City { cards: number[]; wonders: { id: number; built: boolean }[]; coins: number; progress: string[] }

export interface State {
  names: string[];
  age: number;
  layout: Slot[];
  decks: number[][];
  cities: City[];
  conflict: number;
  loot: boolean[];
  pool: string[];
  box: string[];
  pendingProgress: number | null;
  wondersBuilt: number;
  discards: number[];
  turn: number;
  rng: number;
  over: boolean;
  victory: { seat: number; how: string } | null;
  log: string;
}

export type Move =
  | { t: 'build'; slot: number }
  | { t: 'discard'; slot: number }
  | { t: 'wonder'; slot: number; wonder: number }
  | { t: 'progress'; id: string };

function makeLayout(age: number, cards: number[]): Slot[] {
  const rows = AGE_ROWS[age];
  const out: Slot[] = [];
  let k = 0;
  rows.forEach((n, row) => {
    for (let i = 0; i < n; i++) out.push({ card: cards[k++], row, x: i - (n - 1) / 2, up: row % 2 === 0, taken: false });
  });
  return out;
}

export const coveredBy = (layout: Slot[], i: number) =>
  layout.map((_, j) => j).filter((j) => layout[j].row === layout[i].row + 1 && Math.abs(layout[j].x - layout[i].x) === 0.5);

export const accessible = (s: State, i: number) => !s.layout[i].taken && coveredBy(s.layout, i).every((j) => s.layout[j].taken);

export function setup(names: string[], seed: number): State {
  let rng = seed;
  const byAge = (age: number) => CARDS.filter((c) => c.age === age && c.color !== 'purple').map((c) => c.id);
  let a1: number[], a2: number[], a3: number[], guilds: number[], wonders: number[], progress: string[];
  [a1, rng] = shuffle(byAge(1), rng);
  [a2, rng] = shuffle(byAge(2), rng);
  [a3, rng] = shuffle(byAge(3), rng);
  [guilds, rng] = shuffle(CARDS.filter((c) => c.color === 'purple').map((c) => c.id), rng);
  let mixed: number[];
  [mixed, rng] = shuffle([...a3.slice(0, 17), ...guilds.slice(0, 3)], rng);
  [wonders, rng] = shuffle(WONDERS.map((w) => w.id), rng);
  [progress, rng] = shuffle(Object.keys(PROGRESS), rng);
  return {
    names, age: 1, layout: makeLayout(1, a1.slice(0, 20)), decks: [[], a1.slice(0, 20), a2.slice(0, 20), mixed],
    cities: [0, 1].map((p) => ({ cards: [], wonders: wonders.slice(p * 4, p * 4 + 4).map((id) => ({ id, built: false })), coins: 7, progress: [] })),
    conflict: 0, loot: [false, false, false, false], pool: progress.slice(0, 5), box: progress.slice(5),
    pendingProgress: null, wondersBuilt: 0, discards: [], turn: 0, rng, over: false, victory: null, log: `Age I — ${names[0]} starts`,
  };
}

const cardsOf = (city: City) => city.cards.map((id) => CARDS[id]);
const count = (city: City, color: Color) => cardsOf(city).filter((c) => c.color === color).length;

export function fixedProduction(city: City): Record<string, number> {
  const out: Record<string, number> = { W: 0, C: 0, S: 0, G: 0, P: 0 };
  for (const c of cardsOf(city)) for (const r of c.prod ?? '') out[r]++;
  return out;
}

function choices(city: City): string[] {
  return [...cardsOf(city).filter((c) => c.choice).map((c) => c.choice!), ...city.wonders.filter((w) => w.built && WONDERS[w.id].choice).map((w) => WONDERS[w.id].choice!)];
}

export function unitPrice(s: State, seat: number, r: string): number {
  if (cardsOf(s.cities[seat]).some((c) => c.fix?.includes(r))) return 1;
  return 2 + fixedProduction(s.cities[1 - seat])[r];
}

export function tradeCost(s: State, seat: number, res: string, discount = 0): number {
  const city = s.cities[seat];
  const have = fixedProduction(city);
  const missing: string[] = [];
  for (const r of res) {
    if (have[r] > 0) have[r]--;
    else missing.push(r);
  }
  const opts = choices(city);
  let best = Infinity;
  const go = (k: number, left: string[]) => {
    if (k === opts.length) {
      const prices = left.map((r) => unitPrice(s, seat, r)).sort((a, b) => b - a).slice(discount);
      best = Math.min(best, prices.reduce((a, b) => a + b, 0));
      return;
    }
    go(k + 1, left);
    for (const r of new Set(opts[k])) {
      const i = left.indexOf(r);
      if (i >= 0) go(k + 1, [...left.slice(0, i), ...left.slice(i + 1)]);
    }
  };
  go(0, missing);
  return best;
}

export function cardCost(s: State, seat: number, card: Card): number {
  const discount = card.color === 'blue' && s.cities[seat].progress.includes('masonry') ? 2 : 0;
  return card.coins + tradeCost(s, seat, card.res, discount);
}

export function wonderCost(s: State, seat: number, wonder: number): number {
  const discount = s.cities[seat].progress.includes('architecture') ? 2 : 0;
  return tradeCost(s, seat, WONDERS[wonder].res, discount);
}

export const discardValue = (s: State, seat: number) => 2 + count(s.cities[seat], 'yellow');

export function symbols(city: City): string[] {
  const syms = cardsOf(city).filter((c) => c.sym).map((c) => c.sym!);
  if (city.progress.includes('law')) syms.push('law');
  return syms;
}

function military(s: State, seat: number, shields: number) {
  const dir = seat === 0 ? 1 : -1;
  s.conflict = Math.max(-9, Math.min(9, s.conflict + dir * shields));
  const loot = (idx: number, victim: number, amount: number) => {
    if (!s.loot[idx]) {
      s.loot[idx] = true;
      s.cities[victim].coins = Math.max(0, s.cities[victim].coins - amount);
      s.log += ` · ${s.names[victim]} loses ${amount} coins`;
    }
  };
  if (s.conflict >= 3) loot(0, 1, 2);
  if (s.conflict >= 6) loot(1, 1, 5);
  if (s.conflict <= -3) loot(2, 0, 2);
  if (s.conflict <= -6) loot(3, 0, 5);
  if (Math.abs(s.conflict) >= 9) {
    s.over = true;
    s.victory = { seat, how: 'military supremacy' };
    s.log = `${s.names[seat]} wins by military supremacy!`;
  }
}

function science(s: State, seat: number, sym: string) {
  const syms = symbols(s.cities[seat]);
  if (new Set(syms).size >= 6) {
    s.over = true;
    s.victory = { seat, how: 'scientific supremacy' };
    s.log = `${s.names[seat]} wins by scientific supremacy!`;
    return;
  }
  if (syms.filter((x) => x === sym).length === 2 && s.pool.length) s.pendingProgress = seat;
}

function payTrade(s: State, seat: number, coins: number, base: number) {
  s.cities[seat].coins -= coins;
  const traded = coins - base;
  if (traded > 0 && s.cities[1 - seat].progress.includes('economy')) s.cities[1 - seat].coins += traded;
}

function nextAge(s: State) {
  if (s.age === 3) {
    s.over = true;
    const [a, b] = [0, 1].map((p) => civilScore(s, p).total);
    const w = a === b ? (civilScore(s, 0).blue >= civilScore(s, 1).blue ? 0 : 1) : a > b ? 0 : 1;
    s.victory = { seat: w, how: 'civilian victory' };
    s.log = `${s.names[w]} wins on points, ${Math.max(a, b)} to ${Math.min(a, b)}`;
    return;
  }
  s.age++;
  s.layout = makeLayout(s.age, s.decks[s.age]);
  s.turn = s.conflict > 0 ? 1 : s.conflict < 0 ? 0 : 1 - s.turn;
  s.log = `Age ${'I'.repeat(s.age)} begins — ${s.names[s.turn]} starts`;
}

function afterTake(s: State, seat: number, again: boolean) {
  s.layout.forEach((sl, i) => { if (!sl.taken && !sl.up && accessible(s, i)) sl.up = true; });
  if (s.over || s.pendingProgress !== null) return;
  if (s.layout.every((sl) => sl.taken)) nextAge(s);
  else if (!again) s.turn = 1 - seat;
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over) return prev;
  if (move.t === 'progress') {
    if (prev.pendingProgress !== seat || !prev.pool.includes(move.id)) return prev;
    const s: State = structuredClone(prev);
    s.pool = s.pool.filter((p) => p !== move.id);
    takeProgress(s, seat, move.id);
    s.pendingProgress = null;
    if (move.id === 'law') science(s, seat, 'law');
    afterTake(s, seat, false);
    return s;
  }
  if (seat !== prev.turn || prev.pendingProgress !== null) return prev;
  const slot = prev.layout[move.slot];
  if (!slot || !accessible(prev, move.slot)) return prev;
  const s: State = structuredClone(prev);
  const city = s.cities[seat];
  const card = CARDS[slot.card];
  const name = s.names[seat];
  let again = false;

  if (move.t === 'discard') {
    city.coins += discardValue(s, seat);
    s.discards.push(card.id);
    s.log = `${name} sold ${card.name} for ${discardValue(prev, seat)} coins`;
  } else if (move.t === 'build') {
    const cost = cardCost(s, seat, card);
    if (cost > city.coins) return prev;
    payTrade(s, seat, cost, card.coins);
    city.cards.push(card.id);
    s.log = `${name} built ${card.name}`;
    if (card.gain) city.coins += card.gain;
    if (card.per) city.coins += (card.per === 'wonder' ? city.wonders.filter((w) => w.built).length : count(city, card.per)) * (card.perCoins ?? 0);
    if (card.shields) military(s, seat, card.shields + (city.progress.includes('strategy') ? 1 : 0));
    if (card.sym && !s.over) science(s, seat, card.sym);
  } else {
    const w = city.wonders.find((x) => x.id === move.wonder && !x.built);
    if (!w || s.wondersBuilt >= 7) return prev;
    const cost = wonderCost(s, seat, w.id);
    if (cost > city.coins) return prev;
    payTrade(s, seat, cost, 0);
    w.built = true;
    s.wondersBuilt++;
    const wd = WONDERS[w.id];
    s.log = `${name} built the ${wd.name}`;
    if (wd.gain) city.coins += wd.gain;
    if (wd.oppLose) s.cities[1 - seat].coins = Math.max(0, s.cities[1 - seat].coins - wd.oppLose);
    if (wd.destroy) {
      const opp = s.cities[1 - seat];
      const idx = [...opp.cards].reverse().find((id) => CARDS[id].color === wd.destroy);
      if (idx !== undefined) {
        opp.cards = opp.cards.filter((id) => id !== idx);
        s.discards.push(idx);
        s.log += ` and destroyed ${CARDS[idx].name}`;
      }
    }
    if (wd.progress && s.box.length) {
      const id = s.box.shift()!;
      takeProgress(s, seat, id);
      s.log += ` and gained ${id}`;
      if (id === 'law') science(s, seat, 'law');
    }
    if (wd.shields) military(s, seat, wd.shields);
    again = !!wd.again || city.progress.includes('theology');
    if (s.wondersBuilt === 7) {
      for (const c of s.cities) c.wonders = c.wonders.filter((x) => x.built);
      s.log += ' — the last wonder crumbles';
    }
  }
  s.layout[move.slot].taken = true;
  afterTake(s, seat, again);
  if (again && !s.over && s.turn === seat) s.log += ' · plays again';
  return s;
}

function takeProgress(s: State, seat: number, id: string) {
  const city = s.cities[seat];
  city.progress.push(id);
  if (id === 'agriculture' || id === 'urbanism') city.coins += 6;
}

export function civilScore(s: State, seat: number) {
  const city = s.cities[seat];
  const other = s.cities[1 - seat];
  const cards = cardsOf(city);
  const blue = cards.filter((c) => c.color === 'blue').reduce((a, c) => a + (c.vp ?? 0), 0);
  const green = cards.filter((c) => c.color === 'green').reduce((a, c) => a + (c.vp ?? 0), 0);
  const yellow = cards.filter((c) => c.color === 'yellow').reduce((a, c) => a + (c.vp ?? 0), 0);
  const most = (f: (c: City) => number) => Math.max(f(city), f(other));
  const guild = cards.filter((c) => c.guild).reduce((a, c) => {
    switch (c.guild) {
      case 'wonder': return a + 2 * most((x) => x.wonders.filter((w) => w.built).length);
      case 'coins': return a + Math.floor(most((x) => x.coins) / 3);
      case 'browngrey': return a + most((x) => count(x, 'brown') + count(x, 'grey'));
      default: return a + most((x) => count(x, c.guild as Color));
    }
  }, 0);
  const wonders = city.wonders.filter((w) => w.built).reduce((a, w) => a + WONDERS[w.id].vp, 0);
  const prog = city.progress.reduce((a, p) => a + (p === 'agriculture' ? 4 : p === 'philosophy' ? 7 : p === 'mathematics' ? 3 * city.progress.length : 0), 0);
  const lead = seat === 0 ? s.conflict : -s.conflict;
  const mil = lead >= 6 ? 10 : lead >= 3 ? 5 : lead >= 1 ? 2 : 0;
  const coins = Math.floor(city.coins / 3);
  const total = blue + green + yellow + guild + wonders + prog + mil + coins;
  return { blue, green, yellow, guild, wonders, prog, mil, coins, total };
}

export function winners(s: State): number[] | null {
  return s.over && s.victory ? [s.victory.seat] : null;
}

export const current = (s: State) => s.pendingProgress ?? s.turn;

const PROGRESS_RANK = ['law', 'philosophy', 'agriculture', 'theology', 'strategy', 'urbanism', 'mathematics', 'economy', 'masonry', 'architecture'];

function cardValue(s: State, seat: number, card: Card): number {
  const city = s.cities[seat];
  const later = 3 - s.age;
  let v = (card.vp ?? 0) + (card.gain ?? 0) * 0.35;
  if (card.prod) v += card.prod.length * (later * 1.6 + 0.3);
  if (card.choice) v += later * 1.4 + 0.5;
  if (card.fix) v += later * 1.1 + 0.3;
  if (card.per) v += (card.per === 'wonder' ? city.wonders.filter((w) => w.built).length : count(city, card.per)) * (card.perCoins ?? 0) * 0.35;
  if (card.shields) {
    const lead = (seat === 0 ? s.conflict : -s.conflict) + card.shields;
    v += card.shields * 1.6 + (lead >= 9 ? 100 : 0) + (lead <= -5 ? 2 : 0);
  }
  if (card.sym) {
    const syms = symbols(city);
    const distinct = new Set([...syms, card.sym]).size;
    v += 2 + (syms.includes(card.sym) && s.pool.length ? 3 : 0) + (distinct >= 6 ? 100 : distinct >= 5 ? 4 : 0);
  }
  if (card.guild) v += 4;
  return v;
}

export function bot(s: State, seat: number): Move {
  if (s.pendingProgress === seat) {
    return { t: 'progress', id: [...s.pool].sort((a, b) => PROGRESS_RANK.indexOf(a) - PROGRESS_RANK.indexOf(b))[0] };
  }
  const city = s.cities[seat];
  let best: Move | null = null, bestV = -Infinity;
  s.layout.forEach((sl, i) => {
    if (!accessible(s, i)) return;
    const card = CARDS[sl.card];
    const deny = Math.max(0, cardValue(s, 1 - seat, card) - 3) * 0.5;
    const cost = cardCost(s, seat, card);
    if (cost <= city.coins) {
      const v = cardValue(s, seat, card) - cost * 0.35 + deny;
      if (v > bestV) { bestV = v; best = { t: 'build', slot: i }; }
    }
    const dv = discardValue(s, seat) * 0.35 - 0.6 + deny;
    if (dv > bestV) { bestV = dv; best = { t: 'discard', slot: i }; }
    if (s.wondersBuilt < 7) {
      for (const w of city.wonders) {
        if (w.built) continue;
        const wc = wonderCost(s, seat, w.id);
        if (wc > city.coins) continue;
        const wd = WONDERS[w.id];
        const v = wd.vp + (wd.gain ?? 0) * 0.35 + (wd.shields ?? 0) * 1.6 + (wd.again ? 2.5 : 0) + (wd.choice ? 2 : 0) + (wd.oppLose ?? 0) * 0.3 + (wd.destroy ? 1.5 : 0) + (wd.progress ? 4 : 0) - wc * 0.35 + deny - 0.5;
        if (v > bestV) { bestV = v; best = { t: 'wonder', slot: i, wonder: w.id }; }
      }
    }
  });
  return best!;
}
