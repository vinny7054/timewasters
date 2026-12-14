import { deck, top, type PCard } from '../../lib/cards';
import { newSeedFrom } from '../../lib/rng';

export const TARGET = 100;
export const cardPoints = (c: PCard) => Math.min(c.r, 10);
export const sameCard = (a: PCard, b: { s: number; r: number }) => a.s === b.s && a.r === b.r;

export interface Result { knocker: number; text: string; melds: PCard[][][]; dead: PCard[][] }

export interface State {
  names: string[];
  hands: PCard[][];
  stock: PCard[];
  discard: PCard[];
  turn: number;
  phase: 'draw' | 'discard' | 'done';
  starter: number;
  scores: number[];
  result: Result | null;
  rng: number;
  over: boolean;
  log: string;
}

export type Move =
  | { t: 'draw'; from: 'stock' | 'discard' }
  | { t: 'discard'; card: { s: number; r: number }; knock?: boolean }
  | { t: 'next' };

function deal(names: string[], scores: number[], starter: number, rng: number): State {
  const cards = deck(rng).map((c) => ({ ...c, up: true }));
  const hands = [cards.splice(0, 10), cards.splice(0, 10)];
  const discard = [cards.pop()!];
  return {
    names, hands, stock: cards, discard, turn: starter, phase: 'draw', starter, scores,
    result: null, rng: newSeedFrom(rng), over: false, log: `${names[starter]} goes first`,
  };
}

export const setup = (names: string[], seed: number) => deal(names, [0, 0], 0, seed);

export function candidateMelds(cards: PCard[]): number[][] {
  const melds: number[][] = [];
  for (let r = 1; r <= 13; r++) {
    const idx = cards.map((c, i) => (c.r === r ? i : -1)).filter((i) => i >= 0);
    if (idx.length >= 3) {
      if (idx.length === 4) {
        melds.push(idx);
        for (let skip = 0; skip < 4; skip++) melds.push(idx.filter((_, k) => k !== skip));
      } else melds.push(idx);
    }
  }
  for (let s = 0; s < 4; s++) {
    const byRank = new Map(cards.map((c, i) => [c, i] as const).filter(([c]) => c.s === s).map(([c, i]) => [c.r, i]));
    for (let start = 1; start <= 11; start++) {
      const run: number[] = [];
      for (let r = start; r <= 13 && byRank.has(r); r++) {
        run.push(byRank.get(r)!);
        if (run.length >= 3) melds.push(run.slice());
      }
    }
  }
  return melds;
}

export function arrange(cards: PCard[]): { dead: number; melds: PCard[][]; loose: PCard[] } {
  const melds = candidateMelds(cards);
  const memo = new Map<number, { dead: number; pick: number[] }>();
  const best = (mask: number): { dead: number; pick: number[] } => {
    if (mask === 0) return { dead: 0, pick: [] };
    const hit = memo.get(mask);
    if (hit) return hit;
    const i = Math.log2(mask & -mask);
    const rest = best(mask & ~(1 << i));
    let out = { dead: rest.dead + cardPoints(cards[i]), pick: rest.pick };
    melds.forEach((m, k) => {
      if (!m.includes(i) || m.some((j) => !(mask & (1 << j)))) return;
      const sub = best(m.reduce((acc, j) => acc & ~(1 << j), mask));
      if (sub.dead < out.dead) out = { dead: sub.dead, pick: [k, ...sub.pick] };
    });
    memo.set(mask, out);
    return out;
  };
  const r = best((1 << cards.length) - 1);
  const used = new Set(r.pick.flatMap((k) => melds[k]));
  return { dead: r.dead, melds: r.pick.map((k) => melds[k].map((j) => cards[j])), loose: cards.filter((_, i) => !used.has(i)) };
}

function layOff(melds: PCard[][], loose: PCard[]): PCard[] {
  let remaining = loose.slice();
  let changed = true;
  const grown = melds.map((m) => m.slice());
  while (changed) {
    changed = false;
    for (const c of remaining) {
      const target = grown.find((m) => {
        const isSet = m.every((x) => x.r === m[0].r);
        if (isSet) return c.r === m[0].r && m.length < 4;
        const lo = Math.min(...m.map((x) => x.r)), hi = Math.max(...m.map((x) => x.r));
        return c.s === m[0].s && (c.r === lo - 1 || c.r === hi + 1);
      });
      if (target) {
        target.push(c);
        remaining = remaining.filter((x) => x !== c);
        changed = true;
        break;
      }
    }
  }
  return remaining;
}

function settle(s: State, knocker: number) {
  const other = 1 - knocker;
  const k = arrange(s.hands[knocker]);
  const d = arrange(s.hands[other]);
  const gin = k.dead === 0;
  const defenderLoose = gin ? d.loose : layOff(k.melds, d.loose);
  const defenderDead = defenderLoose.reduce((a, c) => a + cardPoints(c), 0);
  let text: string;
  if (gin) {
    const pts = 25 + defenderDead;
    s.scores[knocker] += pts;
    text = `${s.names[knocker]} went gin! +${pts}`;
  } else if (defenderDead <= k.dead) {
    const pts = 25 + k.dead - defenderDead;
    s.scores[other] += pts;
    text = `${s.names[other]} undercut ${s.names[knocker]}! +${pts}`;
  } else {
    const pts = defenderDead - k.dead;
    s.scores[knocker] += pts;
    text = `${s.names[knocker]} knocked with ${k.dead}. +${pts}`;
  }
  const melds = [[], []] as PCard[][][];
  const dead = [[], []] as PCard[][];
  melds[knocker] = k.melds; dead[knocker] = k.loose;
  melds[other] = d.melds; dead[other] = defenderLoose;
  s.result = { knocker, text, melds, dead };
  s.phase = 'done';
  s.over = s.scores.some((x) => x >= TARGET);
  s.log = s.over ? `${s.names[s.scores[0] >= s.scores[1] ? 0 : 1]} wins the match!` : text;
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over) return prev;
  if (move.t === 'next') {
    if (prev.phase !== 'done') return prev;
    return deal(prev.names, prev.scores.slice(), 1 - prev.starter, prev.rng);
  }
  if (seat !== prev.turn) return prev;
  const s: State = structuredClone(prev);
  const hand = s.hands[seat];
  const name = s.names[seat];

  if (move.t === 'draw') {
    if (s.phase !== 'draw') return prev;
    if (move.from === 'discard') {
      if (!s.discard.length) return prev;
      hand.push(s.discard.pop()!);
      s.log = `${name} took the ${label(top(hand))}`;
    } else {
      hand.push(s.stock.pop()!);
      s.log = `${name} drew from the stock`;
    }
    s.phase = 'discard';
    return s;
  }

  if (s.phase !== 'discard') return prev;
  const idx = hand.findIndex((c) => sameCard(c, move.card));
  if (idx < 0) return prev;
  const [card] = hand.splice(idx, 1);
  if (move.knock && arrange(hand).dead > 10) return prev;
  s.discard.push(card);
  if (move.knock) {
    settle(s, seat);
    return s;
  }
  s.log = `${name} discarded the ${label(card)}`;
  if (s.stock.length <= 2) {
    s.phase = 'done';
    s.result = { knocker: -1, text: 'Stock ran out — no score this hand', melds: [[], []], dead: s.hands.map((h) => h) };
    s.log = s.result.text;
    return s;
  }
  s.turn = 1 - seat;
  s.phase = 'draw';
  return s;
}

const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUIT = ['♠', '♥', '♦', '♣'];
export const label = (c: PCard) => `${RANK[c.r]}${SUIT[c.s]}`;

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  return [s.scores[0] >= s.scores[1] ? 0 : 1];
}

function bestDiscard(hand: PCard[]): { card: PCard; dead: number } {
  let best = { card: hand[0], dead: Infinity };
  for (const c of hand) {
    const dead = arrange(hand.filter((x) => x !== c)).dead;
    if (dead < best.dead || (dead === best.dead && cardPoints(c) > cardPoints(best.card))) best = { card: c, dead };
  }
  return best;
}

export function bot(s: State, seat: number): Move {
  if (s.phase === 'done') return { t: 'next' };
  const hand = s.hands[seat];
  if (s.phase === 'draw') {
    const withDiscard = s.discard.length ? bestDiscard([...hand, top(s.discard)]).dead : Infinity;
    return { t: 'draw', from: withDiscard < arrange(hand).dead - 2 ? 'discard' : 'stock' };
  }
  const { card, dead } = bestDiscard(hand);
  return { t: 'discard', card: { s: card.s, r: card.r }, knock: dead <= 6 || (dead <= 10 && s.stock.length < 12) };
}
