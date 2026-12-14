import type { GameDef } from './types';
import * as cc from './colorclash/logic';
import { View as CCView } from './colorclash/View';
import * as su from './stackup/logic';
import { View as SUView } from './stackup/View';
import * as vd from './verdant/logic';
import { View as VDView } from './verdant/View';

export const GAMES: GameDef[] = [
  {
    id: 'colorclash',
    name: 'Color Clash',
    blurb: 'Match colors or numbers and be first to empty your hand.',
    rules: [
      'Play a card that matches the top card by color or symbol, or a wild.',
      'Can’t play? Draw one. If it fits you may play it, otherwise your turn ends.',
      '⊘ skips the next player, ⇄ reverses direction (a skip with 2 players), +2 and +4 make the next player draw and skip.',
      'Wilds let you pick the new color.',
    ],
    minPlayers: 2, maxPlayers: 4, accent: '#e0523f',
    setup: cc.setup, apply: cc.apply, bot: cc.bot,
    current: (s: cc.State) => s.turn,
    winners: (s: cc.State) => (s.winner === null ? null : [s.winner]),
    View: CCView,
  },
  {
    id: 'stackup',
    name: 'Stack Up',
    blurb: 'Build shared piles from 1 to 12 and race to empty your stock.',
    rules: [
      `Each player has a stock pile of ${su.STOCK_SIZE}. First to play it all wins.`,
      'Build piles in the middle go up from 1 to 12. ★ is wild.',
      'Play from your hand, the top of your stock, or the tops of your 4 discard piles.',
      'Empty your hand mid-turn and you draw 5 more. End your turn by discarding a hand card.',
    ],
    minPlayers: 2, maxPlayers: 4, accent: '#3f7fd0',
    setup: su.setup, apply: su.apply, bot: su.bot,
    current: (s: su.State) => s.turn,
    winners: (s: su.State) => (s.winner === null ? null : [s.winner]),
    View: SUView,
  },
  {
    id: 'verdant',
    name: 'Verdant',
    blurb: 'Take tokens, stack them into forests, peaks and rivers, and grow the best landscape.',
    rules: [
      'On your turn take one set of 3 tokens from the market and place all of them on your land.',
      'Stack trunks under leaves for trees, stone on stone for peaks, roofs on top for houses.',
      'Water and fields score by how they connect: long rivers and big meadows.',
      'The game ends after the round in which someone has 2 or fewer empty spaces.',
    ],
    minPlayers: 2, maxPlayers: 2, accent: '#3f9a4a',
    setup: vd.setup, apply: vd.apply, bot: vd.bot,
    current: (s: vd.State) => s.turn,
    winners: vd.winners,
    View: VDView,
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id)!;
