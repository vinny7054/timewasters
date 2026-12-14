import { shuffle } from '../../lib/rng';

export const WILD = 0;
export const STOCK_SIZE = 20;
const HAND = 5;

export interface State {
  names: string[];
  stock: number[][];
  hands: number[][];
  discards: number[][][];
  build: number[][];
  draw: number[];
  done: number[];
  turn: number;
  rng: number;
  log: string;
  winner: number | null;
}

export type Source = { from: 'hand'; idx: number } | { from: 'stock' } | { from: 'discard'; idx: number };
export type Move = ({ t: 'play'; pile: number } & Source) | { t: 'discard'; idx: number; pile: number };

export const label = (card: number) => (card === WILD ? '★' : String(card));
export const need = (pile: number[]) => pile.length + 1;
export const fits = (card: number, pile: number[]) => card === WILD || card === need(pile);

export function setup(names: string[], seed: number): State {
  const cards: number[] = [];
  for (let v = 1; v <= 12; v++) for (let i = 0; i < 12; i++) cards.push(v);
  for (let i = 0; i < 18; i++) cards.push(WILD);
  const [draw, rng] = shuffle(cards, seed);
  const s: State = {
    names,
    stock: names.map(() => draw.splice(0, STOCK_SIZE)),
    hands: names.map(() => []),
    discards: names.map(() => [[], [], [], []]),
    build: [[], [], [], []],
    draw, done: [], turn: 0, rng, log: `${names[0]} starts`, winner: null,
  };
  refill(s, 0);
  return s;
}

function refill(s: State, seat: number) {
  const hand = s.hands[seat];
  while (hand.length < HAND) {
    if (s.draw.length === 0) {
      if (s.done.length === 0) return;
      [s.draw, s.rng] = shuffle(s.done, s.rng);
      s.done = [];
    }
    hand.push(s.draw.pop()!);
  }
}

export function sourceCard(s: State, seat: number, src: Source): number | undefined {
  if (src.from === 'hand') return s.hands[seat][src.idx];
  if (src.from === 'stock') return s.stock[seat].at(-1);
  return s.discards[seat][src.idx].at(-1);
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.winner !== null || seat !== prev.turn) return prev;
  const s: State = structuredClone(prev);
  const name = s.names[seat];

  if (move.t === 'discard') {
    const card = s.hands[seat][move.idx];
    if (card === undefined || !s.discards[seat][move.pile]) return prev;
    s.hands[seat].splice(move.idx, 1);
    s.discards[seat][move.pile].push(card);
    s.turn = (seat + 1) % s.names.length;
    refill(s, s.turn);
    s.log = `${name} discarded ${label(card)}`;
    return s;
  }

  const card = sourceCard(s, seat, move);
  const pile = s.build[move.pile];
  if (card === undefined || !pile || !fits(card, pile)) return prev;

  if (move.from === 'hand') s.hands[seat].splice(move.idx, 1);
  else if (move.from === 'stock') s.stock[seat].pop();
  else s.discards[seat][move.idx].pop();
  pile.push(card);
  s.log = `${name} played ${label(card)}${card === WILD ? ` as ${pile.length}` : ''}${move.from === 'stock' ? ' from stock' : ''}`;

  if (pile.length === 12) {
    s.done.push(...pile);
    s.build[move.pile] = [];
    s.log += ' — pile complete';
  }
  if (s.stock[seat].length === 0) {
    s.winner = seat;
    s.log = `${name} wins!`;
    return s;
  }
  if (s.hands[seat].length === 0) refill(s, seat);
  return s;
}

function playOn(s: State, card: number): number {
  if (card !== WILD) return s.build.findIndex((p) => fits(card, p));
  let best = 0;
  s.build.forEach((p, i) => { if (p.length > s.build[best].length) best = i; });
  return best;
}

export function bot(s: State, seat: number): Move {
  const stockTop = s.stock[seat].at(-1)!;
  const hand = s.hands[seat];
  const discards = s.discards[seat];

  const sp = playOn(s, stockTop);
  if (sp >= 0) return { t: 'play', from: 'stock', pile: sp };

  for (let i = 0; i < 4; i++) {
    const c = discards[i].at(-1);
    if (c !== undefined && c !== WILD) {
      const p = playOn(s, c);
      if (p >= 0) return { t: 'play', from: 'discard', idx: i, pile: p };
    }
  }
  for (let i = 0; i < hand.length; i++) {
    if (hand[i] !== WILD) {
      const p = playOn(s, hand[i]);
      if (p >= 0) return { t: 'play', from: 'hand', idx: i, pile: p };
    }
  }
  const wildIdx = hand.indexOf(WILD);
  if (wildIdx >= 0) {
    const bridge = s.build.findIndex((p) => p.length + 2 === stockTop);
    if (bridge >= 0 || hand.every((c) => c === WILD)) {
      return { t: 'play', from: 'hand', idx: wildIdx, pile: bridge >= 0 ? bridge : playOn(s, WILD) };
    }
  }

  const candidates = hand.map((c, i) => ({ c, i })).filter((x) => x.c !== WILD);
  const pick = (candidates.length ? candidates : hand.map((c, i) => ({ c, i }))).sort((a, b) => b.c - a.c)[0];
  const tops = discards.map((d) => d.at(-1));
  let pile = tops.findIndex((t) => t === pick.c || t === pick.c + 1);
  if (pile < 0) pile = tops.findIndex((t) => t === undefined);
  if (pile < 0) pile = tops.indexOf(Math.max(...(tops as number[])));
  return { t: 'discard', idx: pick.i, pile };
}
