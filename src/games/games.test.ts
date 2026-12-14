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

import * as gin from './gin/logic';
import * as cribbage from './cribbage/logic';
import * as mosaic from './mosaic/logic';
import * as quilted from './quilted/logic';
import * as tripeaks from './tripeaks/logic';

function playBy<S>(g: { setup: (n: string[], seed: number) => S; apply: (s: S, seat: number, m: any) => S; bot: (s: S, seat: number) => any }, cur: (s: S) => number, done: (s: S) => boolean, seed: number) {
  let s = g.setup(['A', 'B'], seed);
  for (let n = 0; !done(s); n++) {
    const seat = cur(s);
    const next = g.apply(s, seat, g.bot(s, seat));
    expect(next, `illegal bot move at ${n}`).not.toBe(s);
    s = next;
    expect(n).toBeLessThan(20000);
  }
  return s;
}

describe('third batch: bots finish full games', () => {
  for (const seed of [1, 2]) {
    it(`Gin Rummy match ${seed}`, () => {
      const s = playBy(gin, (x) => (x.phase === 'done' ? 0 : x.turn), (x) => x.over, seed);
      expect(Math.max(...s.scores)).toBeGreaterThanOrEqual(gin.TARGET);
    });
    it(`Cribbage game ${seed}`, () => {
      const s = playBy(cribbage, cribbage.current, (x) => x.over, seed);
      expect(Math.max(...s.scores)).toBe(cribbage.TARGET);
    });
    it(`Mosaic game ${seed}`, () => {
      const s = playBy(mosaic, (x) => x.turn, (x) => x.over, seed);
      expect(Math.max(...s.scores)).toBeGreaterThan(20);
    });
    it(`Quilted game ${seed}`, () => {
      const s = playBy(quilted, quilted.current, (x) => x.over, seed);
      expect(s.boards.every((b) => b.filter(Boolean).length > 30)).toBe(true);
    });
  }
});

describe('third batch rules', () => {
  const c = (r: number, s: number) => ({ r, s, up: true });
  it('Cribbage counts a perfect 29 and fifteens with a run', () => {
    expect(cribbage.scoreHand([c(5, 0), c(5, 1), c(5, 2), c(11, 3)], c(5, 3), false).points).toBe(29);
    expect(cribbage.scoreHand([c(1, 0), c(2, 1), c(3, 2), c(4, 3)], c(9, 3), false).points).toBe(8);
  });
  it('Gin finds the lowest deadwood', () => {
    const hand = [c(1, 0), c(2, 0), c(3, 0), c(7, 1), c(7, 2), c(7, 3), c(9, 0), c(9, 1), c(12, 2), c(13, 3)];
    expect(gin.arrange(hand).dead).toBe(9 + 9 + 10 + 10);
  });
  it('Quilted rejects a patch placed in the wrong shape', () => {
    const s = quilted.setup(['A', 'B'], 1);
    const id = quilted.offered(s)[0];
    const wrong = Array.from({ length: quilted.PATCHES[id].cells.length }, (_, k) => k * 10);
    expect(quilted.apply(s, 0, { t: 'buy', k: 0, cells: wrong })).toBe(s);
  });
  it('TriPeaks wraps King to Ace and flips uncovered cards', () => {
    const s = tripeaks.setup(['me'], 4);
    s.waste = [c(13, 0)];
    s.peaks[18] = c(1, 1);
    s.peaks[19] = null;
    expect(tripeaks.playable(s, 18)).toBe(true);
    const after = tripeaks.apply(s, 0, { t: 'play', i: 18 });
    expect(after.peaks[9]!.up).toBe(true);
  });
});

import * as expeditions from './expeditions/logic';
import * as bazaar from './bazaar/logic';
import * as barnyard from './barnyard/logic';
import * as rivalages from './rivalages/logic';

describe('fourth batch: bots finish full games', () => {
  for (const seed of [1, 2]) {
    it(`Expeditions ${seed}`, () => { const s = playBy(expeditions, (x) => x.turn, (x) => x.over, seed); expect(s.deck).toHaveLength(0); });
    it(`Bazaar ${seed}`, () => { const s = playBy(bazaar, bazaar.current, (x) => x.over, seed); expect(Math.max(...s.seals)).toBe(2); });
    it(`Barnyard ${seed}`, () => { const s = playBy(barnyard, (x) => x.turn, (x) => x.over, seed); expect(s.round).toBe(barnyard.ROUNDS); });
    it(`Rival Ages ${seed}`, () => { const s = playBy(rivalages, rivalages.current, (x) => x.over, seed); expect(s.victory).not.toBeNull(); });
  }
});

describe('fourth batch rules', () => {
  it('Expeditions scores wagers and the 8-card bonus', () => {
    const r = [0, 0, 2, 3, 4, 5, 6, 7].map((v, id) => ({ c: 0, v, id }));
    expect(expeditions.routeScore(r)).toBe((27 - 20) * 3 + 20);
    expect(expeditions.canPlay([{ c: 0, v: 5, id: 1 }], { c: 0, v: 0, id: 2 })).toBe(false);
  });
  it('Barnyard charges only new fence sides', () => {
    const s = barnyard.setup(['A', 'B']);
    const f = s.farms[0];
    expect(barnyard.fenceCost(f, [0])).toBe(4);
    f.pastures.push([0]);
    expect(barnyard.fenceCost(f, [1])).toBe(3);
  });
  it('Rival Ages prices trading by the rival’s production', () => {
    const s = rivalages.setup(['A', 'B'], 1);
    const clay = 2;
    s.cities[1].cards.push(clay, clay + 1);
    expect(rivalages.unitPrice(s, 0, 'C')).toBe(4);
  });
});
