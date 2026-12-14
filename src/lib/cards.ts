import { shuffle } from './rng';

export interface PCard { s: number; r: number; up: boolean }

export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const red = (c: PCard) => c.s === 1 || c.s === 2;

export function deck(seed: number, suits = [0, 1, 2, 3], copies = 1): PCard[] {
  const cards: PCard[] = [];
  for (let k = 0; k < copies; k++) for (const s of suits) for (let r = 1; r <= 13; r++) cards.push({ s, r, up: false });
  return shuffle(cards, seed)[0];
}

export const top = <T,>(pile: T[]) => pile[pile.length - 1];

export function fitsFoundation(card: PCard, pile: PCard[]): boolean {
  const t = top(pile);
  return t ? t.s === card.s && card.r === t.r + 1 : card.r === 1;
}

export const altDown = (lower: PCard, upper: PCard) => red(lower) !== red(upper) && lower.r === upper.r - 1;
