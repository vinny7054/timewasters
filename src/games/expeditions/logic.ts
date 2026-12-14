import { shuffle } from '../../lib/rng';

export const COLORS = ['Desert', 'Ocean', 'Jungle', 'Peaks', 'Volcano'];
export const WAGER = 0;

export interface Card { c: number; v: number; id: number }

export interface State {
  names: string[];
  hands: Card[][];
  deck: Card[];
  piles: Card[][];
  routes: Card[][][];
  turn: number;
  phase: 'play' | 'draw';
  justDiscarded: number;
  over: boolean;
  log: string;
}

export type Move =
  | { t: 'play'; id: number }
  | { t: 'discard'; id: number }
  | { t: 'draw'; from: number };

export function setup(names: string[], seed: number): State {
  const cards: Card[] = [];
  let id = 0;
  for (let c = 0; c < 5; c++) {
    for (let k = 0; k < 3; k++) cards.push({ c, v: WAGER, id: id++ });
    for (let v = 2; v <= 10; v++) cards.push({ c, v, id: id++ });
  }
  const [deck] = shuffle(cards, seed);
  const hands = [deck.splice(0, 8), deck.splice(0, 8)];
  return {
    names, hands, deck, piles: [[], [], [], [], []], routes: names.map(() => [[], [], [], [], []]),
    turn: 0, phase: 'play', justDiscarded: -1, over: false, log: `${names[0]} starts`,
  };
}

export function canPlay(route: Card[], card: Card): boolean {
  const last = route[route.length - 1];
  if (!last) return true;
  if (card.v === WAGER) return last.v === WAGER;
  return card.v > last.v;
}

export function routeScore(route: Card[]): number {
  if (!route.length) return 0;
  const wagers = route.filter((c) => c.v === WAGER).length;
  const sum = route.reduce((a, c) => a + c.v, 0);
  return (sum - 20) * (1 + wagers) + (route.length >= 8 ? 20 : 0);
}

export const total = (s: State, seat: number) => s.routes[seat].reduce((a, r) => a + routeScore(r), 0);

export function apply(prev: State, seat: number, move: Move): State {
  if (prev.over || seat !== prev.turn) return prev;
  const s: State = structuredClone(prev);
  const hand = s.hands[seat];
  const name = s.names[seat];
  const label = (c: Card) => `${COLORS[c.c]} ${c.v === WAGER ? 'wager' : c.v}`;

  if (move.t === 'draw') {
    if (s.phase !== 'draw') return prev;
    if (move.from < 0) {
      hand.push(s.deck.pop()!);
      s.log = `${name} drew from the deck`;
    } else {
      const pile = s.piles[move.from];
      if (!pile?.length || move.from === s.justDiscarded) return prev;
      const c = pile.pop()!;
      hand.push(c);
      s.log = `${name} took ${label(c)}`;
    }
    s.phase = 'play';
    s.justDiscarded = -1;
    s.turn = 1 - seat;
    if (!s.deck.length) {
      s.over = true;
      const [a, b] = [total(s, 0), total(s, 1)];
      s.log = a === b ? `Tie at ${a}` : `${s.names[a > b ? 0 : 1]} wins ${Math.max(a, b)} to ${Math.min(a, b)}`;
    }
    return s;
  }

  if (s.phase !== 'play') return prev;
  const idx = hand.findIndex((c) => c.id === move.id);
  if (idx < 0) return prev;
  const card = hand[idx];
  if (move.t === 'play') {
    if (!canPlay(s.routes[seat][card.c], card)) return prev;
    s.routes[seat][card.c].push(card);
    s.log = `${name} played ${label(card)}`;
  } else {
    s.piles[card.c].push(card);
    s.justDiscarded = card.c;
    s.log = `${name} discarded ${label(card)}`;
  }
  hand.splice(idx, 1);
  s.phase = 'draw';
  return s;
}

export function winners(s: State): number[] | null {
  if (!s.over) return null;
  const [a, b] = [total(s, 0), total(s, 1)];
  return a === b ? [0, 1] : [a > b ? 0 : 1];
}

function potential(s: State, seat: number, c: number): number {
  const mine = s.hands[seat].filter((x) => x.c === c && x.v > 0).reduce((a, x) => a + x.v, 0);
  const played = s.routes[seat][c].reduce((a, x) => a + x.v, 0);
  return mine + played;
}

export function bot(s: State, seat: number): Move {
  const hand = s.hands[seat];
  const routes = s.routes[seat];
  if (s.phase === 'draw') {
    for (let c = 0; c < 5; c++) {
      const t = s.piles[c][s.piles[c].length - 1];
      if (t && c !== s.justDiscarded && canPlay(routes[c], t) && (routes[c].length || potential(s, seat, c) + t.v >= 25)) {
        return { t: 'draw', from: c };
      }
    }
    return { t: 'draw', from: -1 };
  }
  const late = s.deck.length < 12;
  let best: Move | null = null, bestV = -Infinity;
  for (const card of hand) {
    const route = routes[card.c];
    if (canPlay(route, card)) {
      const pot = potential(s, seat, card.c);
      const started = route.length > 0;
      let v: number;
      if (card.v === WAGER) v = !late && pot >= 30 ? 4 : -10;
      else {
        const gap = card.v - (route.length ? route[route.length - 1].v : 1);
        v = (started ? 6 : pot >= 22 && !late ? 3 : -8) - gap * 0.8;
      }
      if (v > bestV) { bestV = v; best = { t: 'play', id: card.id }; }
    }
    const opp = s.routes[1 - seat][card.c];
    const helpsOpp = opp.length > 0 && canPlay(opp, card) ? card.v + 2 : 0;
    const dv = -1 - helpsOpp - (canPlay(route, card) && route.length ? 4 : 0) + (route.length === 0 && potential(s, seat, card.c) < 15 ? 2 : 0);
    if (dv > bestV) { bestV = dv; best = { t: 'discard', id: card.id }; }
  }
  return best!;
}
