import { shuffle } from '../../lib/rng';

export type Color = 'r' | 'y' | 'g' | 'b';
export type Value = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'skip' | 'rev' | '+2' | 'wild' | '+4';
export interface Card { id: number; c: Color | 'w'; v: Value }

export interface State {
  names: string[];
  hands: Card[][];
  draw: Card[];
  discard: Card[];
  color: Color;
  turn: number;
  dir: 1 | -1;
  drawnId: number | null;
  log: string;
  rng: number;
  winner: number | null;
}

export type Move = { t: 'play'; id: number; color?: Color } | { t: 'draw' } | { t: 'pass' };

export const COLORS: Color[] = ['r', 'y', 'g', 'b'];
export const COLOR_NAMES: Record<Color, string> = { r: 'red', y: 'yellow', g: 'green', b: 'blue' };

function deck(): Card[] {
  const cards: Card[] = [];
  let id = 0;
  for (const c of COLORS) {
    cards.push({ id: id++, c, v: '0' });
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'rev', '+2'] as Value[]) {
      cards.push({ id: id++, c, v }, { id: id++, c, v });
    }
  }
  for (let i = 0; i < 4; i++) cards.push({ id: id++, c: 'w', v: 'wild' }, { id: id++, c: 'w', v: '+4' });
  return cards;
}

export function setup(names: string[], seed: number): State {
  const [draw, rng] = shuffle(deck(), seed);
  const hands = names.map(() => draw.splice(0, 7));
  const first = draw.findIndex((c) => /^\d$/.test(c.v));
  const [top] = draw.splice(first, 1);
  return {
    names, hands, draw, discard: [top], color: top.c as Color, turn: 0, dir: 1,
    drawnId: null, log: `${names[0]} starts`, rng, winner: null,
  };
}

export const top = (s: State) => s.discard[s.discard.length - 1];

export function playable(s: State, card: Card): boolean {
  return card.c === 'w' || card.c === s.color || card.v === top(s).v;
}

function step(s: State, n: number): number {
  const p = s.names.length;
  return (((s.turn + s.dir * n) % p) + p) % p;
}

function takeCards(s: State, seat: number, n: number) {
  for (let i = 0; i < n; i++) {
    if (s.draw.length === 0) {
      const keep = s.discard.pop()!;
      [s.draw, s.rng] = shuffle(s.discard, s.rng);
      s.discard = [keep];
    }
    const card = s.draw.pop();
    if (card) s.hands[seat].push(card);
  }
}

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.winner !== null || seat !== prev.turn) return prev;
  const s: State = structuredClone(prev);
  const name = s.names[seat];
  const hand = s.hands[seat];

  if (move.t === 'draw') {
    if (s.drawnId !== null) return prev;
    takeCards(s, seat, 1);
    const card = hand[hand.length - 1];
    if (card && playable(s, card)) {
      s.drawnId = card.id;
      s.log = `${name} drew a card`;
    } else {
      s.turn = step(s, 1);
      s.log = `${name} drew and passed`;
    }
    return s;
  }

  if (move.t === 'pass') {
    if (s.drawnId === null) return prev;
    s.drawnId = null;
    s.turn = step(s, 1);
    s.log = `${name} passed`;
    return s;
  }

  const idx = hand.findIndex((c) => c.id === move.id);
  if (idx < 0) return prev;
  const card = hand[idx];
  if (!playable(s, card) || (s.drawnId !== null && s.drawnId !== card.id)) return prev;
  if (card.c === 'w' && !move.color) return prev;

  hand.splice(idx, 1);
  s.discard.push(card);
  s.color = card.c === 'w' ? move.color! : card.c;
  s.drawnId = null;
  s.log = `${name} played ${card.c === 'w' ? `${card.v === '+4' ? 'Wild +4' : 'Wild'} (${COLOR_NAMES[s.color]})` : `${COLOR_NAMES[card.c]} ${card.v}`}`;

  if (hand.length === 0) {
    s.winner = seat;
    s.log = `${name} wins!`;
    return s;
  }

  const two = s.names.length === 2;
  if (card.v === 'skip' || (card.v === 'rev' && two)) {
    s.turn = step(s, 2);
  } else if (card.v === 'rev') {
    s.dir = s.dir === 1 ? -1 : 1;
    s.turn = step(s, 1);
  } else if (card.v === '+2' || card.v === '+4') {
    const victim = step(s, 1);
    takeCards(s, victim, card.v === '+2' ? 2 : 4);
    s.turn = step(s, 2);
  } else {
    s.turn = step(s, 1);
  }
  if (hand.length === 1) s.log += ' — one card left!';
  return s;
}

function bestColor(hand: Card[]): Color {
  const counts = COLORS.map((c) => hand.filter((h) => h.c === c).length);
  return COLORS[counts.indexOf(Math.max(...counts))];
}

export function bot(s: State, seat: number): Move {
  const hand = s.hands[seat];
  if (s.drawnId !== null) {
    const card = hand.find((c) => c.id === s.drawnId)!;
    return { t: 'play', id: card.id, color: card.c === 'w' ? bestColor(hand.filter((h) => h.id !== card.id)) : undefined };
  }
  const options = hand.filter((c) => playable(s, c));
  if (options.length === 0) return { t: 'draw' };
  const nextSeat = step(s, 1);
  const threat = s.hands[nextSeat].length <= 2;
  const rank = (c: Card) => {
    if (c.v === '+4') return threat ? 0 : 9;
    if (c.v === 'wild') return 8;
    if (c.v === '+2' || c.v === 'skip' || c.v === 'rev') return threat ? 1 : 5;
    return c.c === s.color ? 3 : 4;
  };
  const card = options.sort((a, b) => rank(a) - rank(b))[0];
  return { t: 'play', id: card.id, color: card.c === 'w' ? bestColor(hand.filter((h) => h.id !== card.id)) : undefined };
}
