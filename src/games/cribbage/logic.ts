import { deck, type PCard } from '../../lib/cards';
import { newSeedFrom } from '../../lib/rng';

export const TARGET = 121;
export const val = (c: PCard) => Math.min(c.r, 10);
const same = (a: PCard, b: { s: number; r: number }) => a.s === b.s && a.r === b.r;

export interface Peg { seq: PCard[]; count: number; left: PCard[][]; last: number; turn: number }
export interface ShowLine { who: string; points: number; detail: string }

export interface State {
  names: string[];
  dealer: number;
  hands: PCard[][];
  crib: PCard[];
  starter: PCard | null;
  stock: PCard[];
  phase: 'discard' | 'peg' | 'show';
  peg: Peg;
  scores: number[];
  show: ShowLine[];
  rng: number;
  over: boolean;
  log: string;
}

export type Move = { t: 'discard'; cards: { s: number; r: number }[] } | { t: 'play'; card: { s: number; r: number } } | { t: 'next' };

function deal(names: string[], scores: number[], dealer: number, rng: number): State {
  const cards = deck(rng).map((c) => ({ ...c, up: true }));
  const hands = [cards.splice(0, 6), cards.splice(0, 6)];
  return {
    names, dealer, hands, crib: [], starter: null, stock: cards, phase: 'discard',
    peg: { seq: [], count: 0, left: [[], []], last: -1, turn: 1 - dealer },
    scores, show: [], rng: newSeedFrom(rng), over: false,
    log: `${names[dealer]} deals — put two cards in ${names[dealer]}’s crib`,
  };
}

export const setup = (names: string[], seed: number) => deal(names, [0, 0], 1, seed);

function subsets<T>(items: T[]): T[][] {
  const out: T[][] = [];
  for (let m = 1; m < 1 << items.length; m++) out.push(items.filter((_, i) => m & (1 << i)));
  return out;
}

const isRun = (ranks: number[]) => {
  const r = [...ranks].sort((a, b) => a - b);
  return r.every((x, i) => i === 0 || x === r[i - 1] + 1);
};

export function scoreHand(hand: PCard[], starter: PCard, crib: boolean): { points: number; detail: string } {
  const all = [...hand, starter];
  const subs = subsets(all);
  const fifteens = subs.filter((s) => s.reduce((a, c) => a + val(c), 0) === 15).length * 2;
  const pairs = subs.filter((s) => s.length === 2 && s[0].r === s[1].r).length * 2;
  let runs = 0;
  for (const len of [5, 4, 3]) {
    const n = subs.filter((s) => s.length === len && isRun(s.map((c) => c.r))).length;
    if (n) { runs = n * len; break; }
  }
  let flush = 0;
  if (hand.every((c) => c.s === hand[0].s)) {
    if (starter.s === hand[0].s) flush = 5;
    else if (!crib) flush = 4;
  }
  const nobs = hand.some((c) => c.r === 11 && c.s === starter.s) ? 1 : 0;
  const parts = [
    fifteens && `fifteens ${fifteens}`, pairs && `pairs ${pairs}`, runs && `runs ${runs}`,
    flush && `flush ${flush}`, nobs && 'nobs 1',
  ].filter(Boolean);
  return { points: fifteens + pairs + runs + flush + nobs, detail: parts.join(', ') || 'nothing' };
}

function award(s: State, seat: number, pts: number) {
  if (s.over || pts <= 0) return;
  s.scores[seat] = Math.min(TARGET, s.scores[seat] + pts);
  if (s.scores[seat] >= TARGET) {
    s.over = true;
    s.log = `${s.names[seat]} reaches ${TARGET} and wins!`;
  }
}

export function pegPoints(seq: PCard[], count: number): number {
  let pts = count === 15 || count === 31 ? 2 : 0;
  let same = 1;
  for (let i = seq.length - 2; i >= 0 && seq[i].r === seq[seq.length - 1].r; i--) same++;
  pts += [0, 0, 2, 6, 12][same];
  for (let k = seq.length; k >= 3; k--) {
    const ranks = seq.slice(-k).map((c) => c.r);
    if (new Set(ranks).size === k && isRun(ranks)) { pts += k; break; }
  }
  return pts;
}

const canPlay = (s: State, p: number) => s.peg.left[p].some((c) => s.peg.count + val(c) <= 31);

function enterShow(s: State) {
  s.phase = 'show';
  const non = 1 - s.dealer;
  const lines: [number, PCard[], boolean, string][] = [
    [non, s.hands[non], false, `${s.names[non]}’s hand`],
    [s.dealer, s.hands[s.dealer], false, `${s.names[s.dealer]}’s hand`],
    [s.dealer, s.crib, true, `${s.names[s.dealer]}’s crib`],
  ];
  for (const [seat, hand, crib, who] of lines) {
    if (s.over) break;
    const r = scoreHand(hand, s.starter!, crib);
    s.show.push({ who, points: r.points, detail: r.detail });
    award(s, seat, r.points);
  }
  if (!s.over) s.log = 'Hands counted';
}

function resetCount(s: State) {
  const p = s.peg;
  p.seq = [];
  p.count = 0;
  if (!p.left[0].length && !p.left[1].length) {
    enterShow(s);
    return;
  }
  p.turn = p.left[1 - p.last].length ? 1 - p.last : p.last;
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over) return prev;
  if (move.t === 'next') {
    if (prev.phase !== 'show') return prev;
    return deal(prev.names, prev.scores.slice(), 1 - prev.dealer, prev.rng);
  }
  const s: State = structuredClone(prev);
  const name = s.names[seat];

  if (move.t === 'discard') {
    if (s.phase !== 'discard' || current(prev) !== seat || move.cards.length !== 2) return prev;
    const hand = s.hands[seat];
    const idx = move.cards.map((c) => hand.findIndex((h) => same(h, c)));
    if (idx.some((i) => i < 0) || idx[0] === idx[1]) return prev;
    s.crib.push(...idx.map((i) => hand[i]));
    s.hands[seat] = hand.filter((_, i) => !idx.includes(i));
    s.log = `${name} put two cards in the crib`;
    if (s.crib.length === 4) {
      s.starter = s.stock.pop()!;
      s.phase = 'peg';
      s.peg.left = s.hands.map((h) => h.slice());
      s.log = `Starter is ${label(s.starter)}`;
      if (s.starter.r === 11) {
        award(s, s.dealer, 2);
        s.log += ` — ${s.names[s.dealer]} scores 2 for his heels`;
      }
    }
    return s;
  }

  if (s.phase !== 'peg' || s.peg.turn !== seat) return prev;
  const p = s.peg;
  const idx = p.left[seat].findIndex((c) => same(c, move.card));
  if (idx < 0 || p.count + val(p.left[seat][idx]) > 31) return prev;
  const [card] = p.left[seat].splice(idx, 1);
  p.seq.push(card);
  p.count += val(card);
  p.last = seat;
  const pts = pegPoints(p.seq, p.count);
  s.log = `${name} played ${label(card)} — ${p.count}${pts ? ` for ${pts}` : ''}`;
  award(s, seat, pts);
  if (s.over) return s;

  const other = 1 - seat;
  if (p.count === 31) resetCount(s);
  else if (canPlay(s, other)) p.turn = other;
  else if (canPlay(s, seat)) {
    p.turn = seat;
    if (p.left[other].length) s.log += ` · ${s.names[other]} says go`;
  } else {
    award(s, seat, 1);
    s.log += !p.left[0].length && !p.left[1].length ? ' · 1 for last card' : ' · 1 for the go';
    if (!s.over) resetCount(s);
  }
  return s;
}

export function current(s: State): number {
  if (s.phase === 'discard') return [1 - s.dealer, s.dealer].find((p) => s.hands[p].length === 6) ?? 0;
  if (s.phase === 'peg') return s.peg.turn;
  return 0;
}

const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUIT = ['♠', '♥', '♦', '♣'];
export const label = (c: PCard) => `${RANK[c.r]}${SUIT[c.s]}`;

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  return [s.scores[0] >= TARGET ? 0 : 1];
}

function cribGuess(a: PCard, b: PCard): number {
  let v = 0;
  if (val(a) + val(b) === 15) v += 2;
  if (a.r === b.r) v += 2;
  if (Math.abs(a.r - b.r) === 1) v += 1;
  if (a.r === 5) v += 1;
  if (b.r === 5) v += 1;
  return v;
}

export function bot(s: State, seat: number): Move {
  if (s.phase === 'show') return { t: 'next' };
  if (s.phase === 'discard') {
    const hand = s.hands[seat];
    let best: [number, number] = [0, 1], bestV = -Infinity;
    for (let i = 0; i < 6; i++) {
      for (let j = i + 1; j < 6; j++) {
        const keep = hand.filter((_, k) => k !== i && k !== j);
        let total = 0;
        for (let r = 1; r <= 13; r++) total += scoreHand(keep, { s: 4, r, up: true }, false).points;
        const crib = cribGuess(hand[i], hand[j]);
        const v = total / 13 + (seat === s.dealer ? crib : -crib);
        if (v > bestV) { bestV = v; best = [i, j]; }
      }
    }
    return { t: 'discard', cards: best.map((i) => ({ s: hand[i].s, r: hand[i].r })) };
  }
  const p = s.peg;
  const options = p.left[seat].filter((c) => p.count + val(c) <= 31);
  const rank = (c: PCard) => {
    const count = p.count + val(c);
    let v = pegPoints([...p.seq, c], count) * 10;
    if (count === 5 || count === 21) v -= 6;
    if (p.count === 0 && c.r === 5) v -= 5;
    return v + val(c) * 0.1;
  };
  const card = options.sort((a, b) => rank(b) - rank(a))[0];
  return { t: 'play', card: { s: card.s, r: card.r } };
}
