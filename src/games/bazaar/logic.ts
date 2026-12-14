import { shuffle } from '../../lib/rng';

export type Good = 'ruby' | 'gold' | 'silver' | 'silk' | 'spice' | 'leather' | 'camel';
export const GOODS: Good[] = ['ruby', 'gold', 'silver', 'silk', 'spice', 'leather'];
export const PRECIOUS: Good[] = ['ruby', 'gold', 'silver'];
const COUNTS: Record<Good, number> = { ruby: 6, gold: 6, silver: 6, silk: 8, spice: 8, leather: 10, camel: 11 };
const TOKENS: Record<string, number[]> = {
  ruby: [7, 7, 5, 5, 5], gold: [6, 6, 5, 5, 5], silver: [5, 5, 5, 5, 5],
  silk: [5, 4, 3, 2, 2, 1, 1], spice: [5, 3, 3, 2, 2, 1, 1], leather: [4, 3, 2, 1, 1, 1, 1, 1, 1],
};
const HAND_LIMIT = 7;

export interface Round {
  deck: Good[];
  market: Good[];
  hands: Good[][];
  herds: number[];
  tokens: Record<string, number[]>;
  bonus: Record<number, number[]>;
  points: number[];
  bonusCount: number[];
  tokenCount: number[];
}

export interface State {
  names: string[];
  round: Round;
  seals: number[];
  roundNo: number;
  turn: number;
  rng: number;
  between: string | null;
  over: boolean;
  log: string;
}

export type Move =
  | { t: 'take'; i: number }
  | { t: 'camels' }
  | { t: 'swap'; take: number[]; give: number[]; camels: number }
  | { t: 'sell'; good: Good; n: number }
  | { t: 'next' };

function newRound(seed: number): [Round, number] {
  const all: Good[] = [];
  for (const g of Object.keys(COUNTS) as Good[]) {
    const n = g === 'camel' ? COUNTS[g] - 3 : COUNTS[g];
    for (let k = 0; k < n; k++) all.push(g);
  }
  let [deck, rng] = shuffle(all, seed);
  const market: Good[] = ['camel', 'camel', 'camel', deck.pop()!, deck.pop()!];
  const hands: Good[][] = [[], []];
  const herds = [0, 0];
  for (const p of [0, 1]) {
    for (let k = 0; k < 5; k++) {
      const g = deck.pop()!;
      if (g === 'camel') herds[p]++;
      else hands[p].push(g);
    }
  }
  const bonus: Record<number, number[]> = {};
  for (const [n, vals] of [[3, [1, 1, 2, 2, 2, 3, 3]], [4, [4, 4, 5, 5, 6, 6]], [5, [8, 8, 9, 10, 10]]] as [number, number[]][]) {
    [bonus[n], rng] = shuffle(vals, rng);
  }
  const tokens = Object.fromEntries(Object.entries(TOKENS).map(([k, v]) => [k, v.slice()]));
  return [{ deck, market, hands, herds, tokens, bonus, points: [0, 0], bonusCount: [0, 0], tokenCount: [0, 0] }, rng];
}

export function setup(names: string[], seed: number): State {
  const [round, rng] = newRound(seed);
  return { names, round, seals: [0, 0], roundNo: 1, turn: 0, rng, between: null, over: false, log: `${names[0]} starts` };
}

function refill(r: Round) {
  while (r.market.length < 5 && r.deck.length) r.market.push(r.deck.pop()!);
}

const roundEnds = (r: Round) => r.market.length < 5 || GOODS.filter((g) => !r.tokens[g].length).length >= 3;

function finishRound(s: State) {
  const r = s.round;
  if (r.herds[0] !== r.herds[1]) r.points[r.herds[0] > r.herds[1] ? 0 : 1] += 5;
  const [a, b] = r.points;
  let w: number;
  if (a !== b) w = a > b ? 0 : 1;
  else if (r.bonusCount[0] !== r.bonusCount[1]) w = r.bonusCount[0] > r.bonusCount[1] ? 0 : 1;
  else w = r.tokenCount[0] >= r.tokenCount[1] ? 0 : 1;
  s.seals[w]++;
  s.between = `${s.names[w]} wins round ${s.roundNo} (${a}–${b}${r.herds[0] !== r.herds[1] ? ', camel bonus included' : ''})`;
  s.log = s.between;
  if (s.seals[w] >= 2) {
    s.over = true;
    s.log = `${s.names[w]} wins the bazaar!`;
  }
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over) return prev;
  if (move.t === 'next') {
    if (!prev.between) return prev;
    const s: State = structuredClone(prev);
    [s.round, s.rng] = newRound(s.rng);
    s.roundNo++;
    s.between = null;
    s.turn = s.roundNo % 2 === 0 ? 1 : 0;
    s.log = `Round ${s.roundNo}`;
    return s;
  }
  if (prev.between || seat !== prev.turn) return prev;
  const s: State = structuredClone(prev);
  const r = s.round;
  const hand = r.hands[seat];
  const name = s.names[seat];

  if (move.t === 'take') {
    const g = r.market[move.i];
    if (!g || g === 'camel' || hand.length >= HAND_LIMIT) return prev;
    hand.push(g);
    r.market.splice(move.i, 1);
    s.log = `${name} took ${g}`;
  } else if (move.t === 'camels') {
    const n = r.market.filter((g) => g === 'camel').length;
    if (!n) return prev;
    r.herds[seat] += n;
    r.market = r.market.filter((g) => g !== 'camel');
    s.log = `${name} took ${n} camel${n > 1 ? 's' : ''}`;
  } else if (move.t === 'swap') {
    const take = [...new Set(move.take)];
    const give = [...new Set(move.give)];
    if (take.length < 2 || take.length !== give.length + move.camels || move.camels > r.herds[seat] || move.camels < 0) return prev;
    const taking = take.map((i) => r.market[i]);
    const giving = give.map((i) => hand[i]);
    if (taking.some((g) => !g || g === 'camel') || giving.some((g) => !g)) return prev;
    if (taking.some((g) => giving.includes(g))) return prev;
    if (hand.length - give.length + take.length > HAND_LIMIT) return prev;
    r.market = r.market.filter((_, i) => !take.includes(i));
    r.market.push(...giving, ...Array<Good>(move.camels).fill('camel'));
    r.hands[seat] = hand.filter((_, i) => !give.includes(i)).concat(taking);
    r.herds[seat] -= move.camels;
    s.log = `${name} exchanged ${take.length} cards`;
  } else {
    const have = hand.filter((g) => g === move.good).length;
    if (move.good === 'camel' || move.n < 1 || move.n > have || (PRECIOUS.includes(move.good) && move.n < 2)) return prev;
    let left = move.n;
    r.hands[seat] = hand.filter((g) => !(g === move.good && left-- > 0));
    let pts = 0;
    for (let k = 0; k < move.n; k++) {
      const t = r.tokens[move.good].shift();
      if (t !== undefined) { pts += t; r.tokenCount[seat]++; }
    }
    const tier = Math.min(5, move.n);
    if (tier >= 3 && r.bonus[tier].length) {
      pts += r.bonus[tier].pop()!;
      r.bonusCount[seat]++;
    }
    r.points[seat] += pts;
    s.log = `${name} sold ${move.n} ${move.good} for ${pts}`;
  }
  refill(r);
  if (roundEnds(r)) finishRound(s);
  else s.turn = 1 - seat;
  return s;
}

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  return [s.seals[0] >= 2 ? 0 : 1];
}

export function current(s: State): number {
  return s.between ? 0 : s.turn;
}

export function bot(s: State, seat: number): Move {
  if (s.between) return { t: 'next' };
  const r = s.round;
  const hand = r.hands[seat];
  const count = (g: Good) => hand.filter((x) => x === g).length;
  const value = (g: Good) => (r.tokens[g]?.[0] ?? 0);

  let bestSell: Move | null = null, bestSellV = 0;
  for (const g of GOODS) {
    const n = count(g);
    if (!n || (PRECIOUS.includes(g) && n < 2)) continue;
    const pts = r.tokens[g].slice(0, n).reduce((a, b) => a + b, 0) + (n >= 5 ? 9 : n >= 4 ? 5 : n >= 3 ? 2 : 0);
    const urgency = hand.length >= 6 ? 4 : 0;
    const v = pts - (n < 3 && !PRECIOUS.includes(g) ? 6 : 0) + urgency;
    if (v > bestSellV) { bestSellV = v; bestSell = { t: 'sell', good: g, n }; }
  }
  if (bestSell && bestSellV >= 9) return bestSell;

  if (hand.length < HAND_LIMIT) {
    let bi = -1, bv = 0;
    r.market.forEach((g, i) => {
      if (g === 'camel') return;
      const v = value(g) + count(g) * 1.5;
      if (v > bv) { bv = v; bi = i; }
    });
    if (bi >= 0 && bv >= 3) return { t: 'take', i: bi };
  }
  const camels = r.market.filter((g) => g === 'camel').length;
  if (camels >= 2 || (camels && hand.length >= HAND_LIMIT)) return { t: 'camels' };
  if (bestSell) return bestSell;
  if (hand.length < HAND_LIMIT) {
    const i = r.market.findIndex((g) => g !== 'camel');
    if (i >= 0) return { t: 'take', i };
  }
  if (camels) return { t: 'camels' };
  const g = GOODS.find((x) => count(x) >= (PRECIOUS.includes(x) ? 2 : 1))!;
  return { t: 'sell', good: g, n: count(g) };
}
