import { describe, expect, it } from 'vitest';
import * as colorclash from './colorclash/logic';
import * as stackup from './stackup/logic';
import * as verdant from './verdant/logic';
import * as dropfour from './dropfour/logic';
import * as checkers from './checkers/logic';
import * as flip from './flip/logic';
import * as mancala from './mancala/logic';
import * as fivedice from './fivedice/logic';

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
      expect(s.held.flat().some((h) => h.cells.length > 0)).toBe(true);
    });
    it(`Five Dice seed ${seed}`, () => {
      const s = playOut(fivedice, 2, seed, (x) => x.over);
      expect(s.cards.flat().every((c) => c !== null)).toBe(true);
    });
  }
});

describe('two-player board games finish bot vs bot', () => {
  it('Drop Four', () => { const s = playOut(dropfour, 2, 0, (x) => x.winner !== null || x.draw); expect(s.winner !== null || s.draw).toBe(true); });
  it('Checkers', () => { const s = playOut(checkers, 2, 0, (x) => x.winner !== null || x.draw); expect(s.winner !== null || s.draw).toBe(true); }, 60000);
  it('Flip', () => { const s = playOut(flip, 2, 0, (x) => x.over); expect(flip.count(s.board, 0) + flip.count(s.board, 1)).toBeGreaterThan(40); }, 60000);
  it('Mancala', () => { const s = playOut(mancala, 2, 0, (x) => x.over); expect(s.pits[6] + s.pits[13]).toBe(48); });
});

describe('Checkers rules', () => {
  it('forces a capture and continues a multi-jump', () => {
    const s = checkers.setup(['A', 'B']);
    s.board = Array(64).fill(0);
    s.board[7 * 8 + 0] = 1;
    s.board[6 * 8 + 1] = -1;
    s.board[4 * 8 + 3] = -1;
    s.board[7 * 8 + 6] = 1;
    expect(checkers.legalMoves(s)).toEqual([{ from: 56, to: 42 }]);
    const after = checkers.apply(s, 0, { from: 56, to: 42 });
    expect(after.chain).toBe(42);
    expect(after.turn).toBe(0);
  });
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

import * as klondike from './klondike/logic';
import * as freecell from './freecell/logic';
import * as spider from './spider/logic';
import * as pyramid from './pyramid/logic';

describe('solitaire rules', () => {
  it('Klondike deals 52 cards and auto-finishes a nearly solved game', () => {
    const s = klondike.setup(['me'], 7);
    expect(s.stock.length + s.tab.flat().length).toBe(52);
    s.stock = []; s.waste = [];
    s.found = [0, 1, 2, 3].map((suit) => Array.from({ length: 12 }, (_, r) => ({ s: suit, r: r + 1, up: true })));
    s.tab = [0, 1, 2, 3].map((suit) => [{ s: suit, r: 13, up: true }]).concat([[], [], []]);
    expect(klondike.apply(s, 0, { t: 'auto' }).won).toBe(true);
  });

  it('FreeCell limits how many cards move at once', () => {
    const s = freecell.setup(['me'], 3);
    expect(freecell.capacity(s, false)).toBe(5);
    s.cells = [{ s: 0, r: 1, up: true }, { s: 0, r: 2, up: true }, { s: 0, r: 3, up: true }, null];
    expect(freecell.capacity(s, false)).toBe(2);
  });

  it('Spider clears a completed run', () => {
    const s = spider.setup(['me'], 5);
    s.tab[0] = Array.from({ length: 12 }, (_, k) => ({ s: 0, r: 13 - k, up: true }));
    s.tab[1] = [{ s: 0, r: 1, up: true }];
    const after = spider.apply(s, 0, { t: 'move', from: { i: 1, idx: 0 }, to: 0 });
    expect(after.done).toBe(1);
    expect(after.tab[0]).toHaveLength(0);
  });

  it('Pyramid only allows uncovered cards that add to 13', () => {
    const s = pyramid.setup(['me'], 9);
    expect(pyramid.exposed(s.pyr, 0)).toBe(false);
    expect(pyramid.exposed(s.pyr, 27)).toBe(true);
    s.pyr[27] = { s: 0, r: 13, up: true };
    expect(pyramid.canRemove(s, { p: 'pyr', i: 27 })).toBe(true);
  });
});
