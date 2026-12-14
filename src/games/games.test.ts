import { describe, expect, it } from 'vitest';
import * as colorclash from './colorclash/logic';
import * as stackup from './stackup/logic';
import * as verdant from './verdant/logic';

interface Logic<S, M> {
  setup: (names: string[], seed: number) => S;
  apply: (s: S, seat: number, m: M) => S;
  bot: (s: S, seat: number) => M;
}

function playOut<S extends { turn: number }, M>(g: Logic<S, M>, players: number, seed: number, done: (s: S) => boolean) {
  let s = g.setup(Array.from({ length: players }, (_, i) => `P${i}`), seed);
  let moves = 0;
  while (!done(s)) {
    const next = g.apply(s, s.turn, g.bot(s, s.turn));
    expect(next, `bot made an illegal move at move ${moves}`).not.toBe(s);
    s = next;
    expect(++moves).toBeLessThan(5000);
  }
  return s;
}

describe('bots finish full games with only legal moves', () => {
  for (const seed of [1, 2, 3, 42, 999]) {
    it(`Color Clash seed ${seed}`, () => {
      const s = playOut(colorclash, 3, seed, (x) => x.winner !== null);
      expect(s.hands[s.winner!]).toHaveLength(0);
      expect(s.hands.flat().length + s.draw.length + s.discard.length).toBe(108);
    });
    it(`Stack Up seed ${seed}`, () => {
      const s = playOut(stackup, 2, seed, (x) => x.winner !== null);
      expect(s.stock[s.winner!]).toHaveLength(0);
    });
    it(`Verdant seed ${seed}`, () => {
      const s = playOut(verdant, 2, seed, (x) => x.over);
      expect(verdant.winners(s)!.length).toBeGreaterThan(0);
      for (const b of s.boards) for (const st of b) expect(st.length).toBeLessThanOrEqual(3);
    });
  }
});

describe('Verdant scoring', () => {
  it('scores trees, peaks and a river', () => {
    const board: verdant.Board = verdant.CELLS.map(() => []);
    const line = verdant.CELLS.map((c, i) => [c, i] as const).filter(([[, r]]) => r === 0).map(([, i]) => i);
    for (const i of line.slice(0, 3)) board[i] = ['water'];
    board[line[3]] = ['trunk', 'trunk', 'leaf'];
    const sc = verdant.score(board);
    expect(sc.river).toBe(4);
    expect(sc.groves).toBe(6);
    expect(verdant.canPlace(['leaf'], 'stone')).toBe(false);
    expect(verdant.canPlace(['stone', 'stone'], 'stone')).toBe(true);
  });
});
