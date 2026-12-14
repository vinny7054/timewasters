import { next } from '../../lib/rng';

export const CATS = [
  'Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes',
  'Three of a kind', 'Four of a kind', 'Full house', 'Small straight', 'Large straight', 'Five Dice', 'Chance',
];
export const FIVE = 11;

export interface State {
  names: string[];
  dice: number[];
  held: boolean[];
  rolls: number;
  cards: (number | null)[][];
  bonus: number[];
  turn: number;
  rng: number;
  over: boolean;
  log: string;
}

export type Move = { t: 'roll' } | { t: 'hold'; held: boolean[] } | { t: 'score'; cat: number };

export function setup(names: string[], seed: number): State {
  return {
    names, dice: [1, 2, 3, 4, 5], held: Array(5).fill(false), rolls: 0,
    cards: names.map(() => Array(13).fill(null)), bonus: names.map(() => 0),
    turn: 0, rng: seed, over: false, log: `${names[0]} starts`,
  };
}

const sum = (d: number[]) => d.reduce((a, b) => a + b, 0);

function runLength(d: number[]): number {
  const set = new Set(d);
  let best = 0, cur = 0;
  for (let v = 1; v <= 6; v++) {
    cur = set.has(v) ? cur + 1 : 0;
    best = Math.max(best, cur);
  }
  return best;
}

export function value(d: number[], cat: number): number {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const x of d) counts[x]++;
  const max = Math.max(...counts);
  if (cat < 6) return counts[cat + 1] * (cat + 1);
  switch (cat) {
    case 6: return max >= 3 ? sum(d) : 0;
    case 7: return max >= 4 ? sum(d) : 0;
    case 8: return counts.includes(3) && counts.includes(2) ? 25 : 0;
    case 9: return runLength(d) >= 4 ? 30 : 0;
    case 10: return runLength(d) >= 5 ? 40 : 0;
    case 11: return max === 5 ? 50 : 0;
    default: return sum(d);
  }
}

export function upper(card: (number | null)[]): number {
  return card.slice(0, 6).reduce<number>((a, b) => a + (b ?? 0), 0);
}

export function total(s: State, seat: number): number {
  const card = s.cards[seat];
  const up = upper(card);
  return card.reduce<number>((a, b) => a + (b ?? 0), 0) + (up >= 63 ? 35 : 0) + s.bonus[seat];
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over || seat !== prev.turn) return prev;
  const s: State = structuredClone(prev);
  const name = s.names[seat];

  if (move.t === 'roll') {
    if (s.rolls >= 3) return prev;
    s.dice = s.dice.map((d, i) => {
      if (s.held[i] && s.rolls > 0) return d;
      const [x, ns] = next(s.rng);
      s.rng = ns;
      return 1 + Math.floor(x * 6);
    });
    s.rolls++;
    s.log = `${name} rolled ${s.dice.join(' ')}`;
    return s;
  }
  if (move.t === 'hold') {
    if (s.rolls === 0 || s.rolls >= 3 || move.held.length !== 5) return prev;
    s.held = move.held.slice();
    return s;
  }
  const card = s.cards[seat];
  if (s.rolls === 0 || card[move.cat] !== null || move.cat < 0 || move.cat > 12) return prev;
  if (value(s.dice, FIVE) === 50 && card[FIVE] === 50) s.bonus[seat] += 100;
  card[move.cat] = value(s.dice, move.cat);
  s.log = `${name} scored ${card[move.cat]} in ${CATS[move.cat]}`;
  s.rolls = 0;
  s.held = Array(5).fill(false);
  s.turn = (seat + 1) % s.names.length;
  if (s.cards.every((c) => c.every((x) => x !== null))) {
    s.over = true;
    const totals = s.names.map((_, i) => total(s, i));
    const best = Math.max(...totals);
    s.log = `Game over — ${s.names.filter((_, i) => totals[i] === best).join(' & ')} wins with ${best}`;
  }
  return s;
}

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  const totals = s.names.map((_, i) => total(s, i));
  const best = Math.max(...totals);
  return totals.map((t, i) => (t === best ? i : -1)).filter((i) => i >= 0);
}

const BASELINE = [2, 5, 8, 11, 14, 17, 15, 8, 12, 18, 12, 8, 22];

function bestCategory(s: State): { cat: number; gain: number } {
  const card = s.cards[s.turn];
  let cat = -1, gain = -Infinity;
  for (let c = 0; c < 13; c++) {
    if (card[c] !== null) continue;
    const g = value(s.dice, c) - BASELINE[c];
    if (g > gain) { gain = g; cat = c; }
  }
  return { cat, gain };
}

function wantedHolds(s: State): boolean[] {
  const card = s.cards[s.turn];
  const d = s.dice;
  const straightsOpen = card[9] === null || card[10] === null;
  if (straightsOpen && runLength(d) >= 3) {
    const set = new Set(d);
    let bestStart = 1, bestLen = 0;
    for (let start = 1; start <= 4; start++) {
      let len = 0;
      while (set.has(start + len)) len++;
      if (len > bestLen) { bestLen = len; bestStart = start; }
    }
    const keep = new Set<number>();
    return d.map((x) => {
      if (x >= bestStart && x < bestStart + bestLen && !keep.has(x)) { keep.add(x); return true; }
      return false;
    });
  }
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const x of d) counts[x]++;
  let mode = 6;
  for (let v = 6; v >= 1; v--) if (counts[v] > counts[mode]) mode = v;
  return d.map((x) => x === mode);
}

export function bot(s: State): Move {
  if (s.rolls === 0) return { t: 'roll' };
  const { cat, gain } = bestCategory(s);
  const great = [8, 10, 11].includes(cat) && gain > 0;
  if (s.rolls >= 3 || great) return { t: 'score', cat };
  const want = wantedHolds(s);
  if (want.some((w, i) => w !== s.held[i])) return { t: 'hold', held: want };
  return { t: 'roll' };
}
