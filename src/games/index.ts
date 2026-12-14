import type { GameDef } from './types';
import * as cc from './colorclash/logic';
import { View as CCView } from './colorclash/View';
import * as su from './stackup/logic';
import { View as SUView } from './stackup/View';
import * as vd from './verdant/logic';
import * as ex from './expeditions/logic';
import { View as EXView } from './expeditions/View';
import * as bz from './bazaar/logic';
import { View as BZView } from './bazaar/View';
import * as by from './barnyard/logic';
import { View as BYView } from './barnyard/View';
import * as ra from './rivalages/logic';
import { View as RAView } from './rivalages/View';
import * as gi from './gin/logic';
import { View as GIView } from './gin/View';
import * as cr from './cribbage/logic';
import { View as CRView } from './cribbage/View';
import * as mo from './mosaic/logic';
import { View as MOView } from './mosaic/View';
import * as qu from './quilted/logic';
import { View as QUView } from './quilted/View';
import * as tp from './tripeaks/logic';
import { View as TPView } from './tripeaks/View';
import * as df from './dropfour/logic';
import { View as DFView } from './dropfour/View';
import * as ck from './checkers/logic';
import { View as CKView } from './checkers/View';
import * as fl from './flip/logic';
import { View as FLView } from './flip/View';
import * as mc from './mancala/logic';
import { View as MCView } from './mancala/View';
import * as fd from './fivedice/logic';
import { View as FDView } from './fivedice/View';
import * as kl from './klondike/logic';
import { View as KLView } from './klondike/View';
import * as fc from './freecell/logic';
import { View as FCView } from './freecell/View';
import * as sp from './spider/logic';
import { View as SPView } from './spider/View';
import * as go from './golf/logic';
import { View as GOView } from './golf/View';
import * as py from './pyramid/logic';
import { View as PYView } from './pyramid/View';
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
    minPlayers: 2, maxPlayers: 4, accent: '#e0523f', art: '🃏', category: 'card',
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
    minPlayers: 2, maxPlayers: 4, accent: '#3f7fd0', art: '🔢', category: 'card',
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
      'Take up to one creature card per turn. When your land matches its pattern, place the creature there for points.',
      'The game ends after the round in which someone has 2 or fewer empty spaces.',
    ],
    scoring: [
      '🌳 Groves: leaves on top of a stack — alone 1, on 1 trunk 3, on 2 trunks 6.',
      '⛰️ Peaks: stone stacks that touch another stone stack — height 1: 1, height 2: 3, height 3: 6.',
      '🌾 Meadows: each connected patch of 2+ fields scores its size + 2.',
      '🏠 Houses: a roof on top of one stone, trunk or roof, with at least 3 different kinds of neighbors: 4.',
      '🌊 River: your longest line of connected water — 2: 2, 3: 4, 4: 7, 5: 10, then +4 per extra.',
      '🐾 Creatures: each card scores the last number you uncovered on its track.',
      'Stacking: water and fields only on empty spaces. Stone up to 3 high. Trunks up to 2. Leaves go on trunks (or empty). Roofs go on a single stone/trunk/roof. Nothing goes on leaves or roofs.',
    ],
    example: 'You take water, water, trunk. You extend your river from 3 to 5 water (+6 points), place the trunk where you’ll grow a tree later, and take the Frog card. Frog needs water next to leaves — next turn you add leaves and place a frog for 2 points. Then tap End turn.',
    minPlayers: 2, maxPlayers: 2, accent: '#3f9a4a', art: '🌿', category: 'board',
    setup: vd.setup, apply: vd.apply, bot: vd.bot,
    current: (s: vd.State) => s.turn,
    winners: vd.winners,
    View: VDView,
  },
  {
    id: 'gin', name: 'Gin Rummy', art: '🂮', category: 'card', accent: '#3d8b6e',
    blurb: 'Form sets and runs, knock with low deadwood, first to 100.',
    rules: [
      'Draw from the stock or take the top discard, then discard one card.',
      'Melds are 3–4 of a kind or 3+ in a row of one suit. Cards outside melds are deadwood (face cards 10, aces 1).',
      'Knock when your deadwood is 10 or less; gin (0) scores a 25 bonus.',
      'If the other player matches or beats your deadwood after laying off, they undercut you for 25.',
      'First to 100 wins the match.',
    ],
    scoring: [
      'Card values: Ace 1, number cards face value, J/Q/K 10.',
      'Knock: you score the difference between the other player’s deadwood (after they lay off) and yours.',
      'Gin (0 deadwood): 25 bonus + the other player’s deadwood. They can’t lay off against gin.',
      'Undercut: if the other player’s deadwood is equal to or less than yours, they score 25 + the difference.',
      'If the stock gets down to 2 cards with no knock, the hand is a draw.',
    ],
    example: 'Your hand has 4♠5♠6♠, three 9s and 2♥ 3♣ K♦ 8♣. You draw the 7♠ — now 4-5-6-7♠ is a run. Discard the K♦: deadwood is 2+3+8 = 13, too much to knock. Next turn you draw the 2♣; discard the 8♣ and your deadwood is 2+2+3 = 7, so you knock.',
    minPlayers: 2, maxPlayers: 2,
    setup: gi.setup, apply: gi.apply, bot: gi.bot, winners: gi.winners,
    current: (s: gi.State) => (s.phase === 'done' ? 0 : s.turn),
    View: GIView,
  },
  {
    id: 'bazaar', name: 'Bazaar', art: '🐪', category: 'card', accent: '#c0782f',
    blurb: 'Trade goods and camels in the market. Win two rounds to win.',
    rules: [
      'On your turn do one thing: take one good from the market, take all camels, exchange 2+ market goods for the same number of your cards/camels, or sell cards of one kind.',
      'Rubies, gold and silver must be sold in sets of 2 or more. Hand limit is 7 (camels don’t count).',
      'Selling takes the top token(s) of that good — earlier sellers get more. Selling 3, 4 or 5+ cards also earns a bonus token.',
      'A round ends when 3 kinds of goods run out of tokens or the market can’t be refilled. Most camels gets +5.',
      'Win two rounds to win the game.',
    ],
    minPlayers: 2, maxPlayers: 2,
    setup: bz.setup, apply: bz.apply, bot: bz.bot, winners: bz.winners, current: bz.current,
    View: BZView,
  },
  {
    id: 'expeditions', name: 'Expeditions', art: '🧭', category: 'card', accent: '#d9a441',
    blurb: 'Fund risky expeditions in five lands. Only start the ones you can finish.',
    rules: [
      'Each turn: play a card on one of your expeditions or discard it to that color’s pile, then draw from the deck or the top of any discard pile (not the one you just discarded on).',
      'Expeditions must go up: each card higher than the last. Wager cards (★) can only be played before any numbers.',
      'The game ends when the last deck card is drawn.',
    ],
    scoring: [
      'Each expedition you started: sum of its numbers − 20 (it can be negative!).',
      'Multiply by 2, 3 or 4 for 1, 2 or 3 wagers.',
      '+20 for an expedition with 8 or more cards.',
    ],
    minPlayers: 2, maxPlayers: 2,
    setup: ex.setup, apply: ex.apply, bot: ex.bot, winners: ex.winners,
    current: (s: ex.State) => s.turn,
    View: EXView,
  },
  {
    id: 'cribbage', name: 'Cribbage', art: '🪵', category: 'card', accent: '#a86b32',
    blurb: 'Peg to 31, count fifteens and runs, race to 121.',
    rules: [
      'Each hand: put 2 cards in the dealer’s crib, then a starter card is cut.',
      'Pegging: take turns playing cards, keeping the count at 31 or less. Score 15s, 31s, pairs and runs as you go.',
      'Then count your hand with the starter: fifteens (2), pairs (2), runs, flushes and the right jack.',
      'First to 121 wins.',
    ],
    scoring: [
      'Pegging: 15 = 2, 31 = 2, pair = 2, three of a kind = 6, four = 12, run of 3+ = 1 per card (in any order), go = 1, last card = 1.',
      'Counting a hand (4 cards + starter): every combination adding to 15 = 2, every pair = 2, runs = 1 per card (each separate run counts), flush of 4 in hand = 4 (5 with starter), jack matching the starter’s suit (“nobs”) = 1.',
      'The crib only scores a flush if all 5 cards (with starter) are one suit.',
      'Starter is a jack: the dealer gets 2 (“his heels”).',
      'Card values for counting: Ace 1, J/Q/K 10.',
      'The game ends the moment someone reaches 121 — even mid-hand.',
    ],
    example: 'Hand 5♥ 5♣ 6♦ 4♠ with starter J♠. Fifteens: 5+J, 5+J, 4+5+6, 4+5+6 = 8. Pair of 5s = 2. Runs: 4-5-6 twice = 6. Total 16.',
    minPlayers: 2, maxPlayers: 2,
    setup: cr.setup, apply: cr.apply, bot: cr.bot, winners: cr.winners, current: cr.current,
    View: CRView,
  },
  {
    id: 'mosaic', name: 'Mosaic', art: '🟦', category: 'board', accent: '#2f78b7',
    blurb: 'Draft colored tiles and build the best palace wall.',
    rules: [
      'Take all tiles of one color from a factory (the rest slide to the center) or from the center.',
      'Put them in one of your rows; extras drop to the floor and cost points.',
      'At round end, each full row moves one tile to your wall and scores for every touching tile.',
      'The game ends after a round where someone finishes a horizontal wall row. Bonuses for full rows, columns and colors.',
    ],
    scoring: [
      'Each tile placed on the wall scores 1 if it touches nothing. Otherwise count the tiles in its connected horizontal line and its vertical line and add them.',
      'Floor: −1, −1, −2, −2, −2, −3, −3 for the first 7 tiles. The first player tile counts as a floor tile.',
      'End of game: +2 per complete horizontal row, +7 per complete column, +10 for all 5 tiles of one color.',
      'A row can only take one color at a time, and not a color already on that wall row.',
      'Your score never drops below 0.',
    ],
    example: 'A factory has 3 blue and 1 red. You take the 3 blues into your 3-space row (the red slides to the center). At round end, that row is full: one blue goes to the wall next to an existing tile in the same row, scoring 2.',
    minPlayers: 2, maxPlayers: 4,
    setup: mo.setup, apply: mo.apply, bot: mo.bot, winners: mo.winners,
    current: (s: mo.State) => s.turn,
    View: MOView,
  },
  {
    id: 'quilted', name: 'Quilted', art: '🧵', category: 'board', accent: '#c4626b',
    blurb: 'Buy patches with buttons and time, and sew the coziest quilt.',
    rules: [
      'Whoever is behind on the time track plays. Buy one of the 3 patches ahead of the marker, or move ahead and take a button per space.',
      'Patches cost buttons and time. Some earn button income at every payday you pass.',
      'Bonus squares on the track go to whoever passes them first. The first full 7×7 square scores 7.',
      'At the end: buttons minus 2 per empty space.',
    ],
    scoring: [
      'Final score: your buttons − 2 for each empty space on your 9×9 quilt.',
      '+7 for the first player to complete a solid 7×7 square anywhere on their quilt.',
      'Paydays (▲ on the track): when you pass one, gain buttons equal to the button icons on your patches (+N shown under each patch).',
      'Bonus squares (■ on the track): the first player to pass one must place a 1×1 patch immediately.',
      'Moving ahead instead of buying: you move to 1 space ahead of the other player and gain 1 button per space moved.',
    ],
    example: 'You have 5 buttons. The 3 lit patches cost 2, 7 and 3. You buy the 3-cost patch (⏳2, +1 income): pay 3, place it snug in a corner, and move 2 spaces on the time track. Every payday after this, you earn 1 extra button.',
    minPlayers: 2, maxPlayers: 2,
    setup: qu.setup, apply: qu.apply, bot: qu.bot, winners: qu.winners, current: qu.current,
    View: QUView,
  },
  {
    id: 'rivalages', name: 'Rival Ages', art: '🏛️', category: 'board', accent: '#b8862f',
    blurb: 'Two civilizations race through three ages. Win by points, army or science.',
    rules: [
      'Each age, 20 cards are laid out; some face down. On your turn take one uncovered card and either build it (pay its cost), sell it for coins, or use it to build one of your 4 wonders.',
      'Missing resources can be bought from the bank: 2 coins each + 1 for every one your rival produces (brown/grey cards). Depots and Customs fix the price at 1.',
      'Red cards push the conflict pawn toward your rival. Reaching their capital (9) wins instantly; passing 3 and 6 makes them lose coins.',
      'Green cards give science symbols. A pair of the same symbol lets you take a progress token. 6 different symbols wins instantly.',
      'Only 7 of the 8 wonders can be built. After Age III, most points wins.',
    ],
    scoring: [
      'Blue cards, green cards, Age III yellow cards, guilds and wonders give the ★ shown on them.',
      'Guilds score for the city (yours or your rival’s) that has the most of what they count.',
      'Military: 2, 5 or 10 ★ for the player the pawn leans toward (1–2, 3–5, 6–8 spaces).',
      'Coins: 1 ★ per 3 coins. Progress tokens: Agriculture 4, Philosophy 7, Mathematics 3 per token.',
      'Tie: most blue-card ★ wins.',
    ],
    example: 'Age I: you take Timber Camp (🪵) for free. Your rival builds two clay cards, so clay now costs you 4 each. Next turn you build Clay Depot (3🪙) so clay is always 1 for you, then later use a card to build the Colossus (🧱🧱🧱🔷): 3 clay at 1 each plus glass at 2 = 5 coins, for 3★ and two shields.',
    minPlayers: 2, maxPlayers: 2,
    setup: ra.setup, apply: ra.apply, bot: ra.bot, winners: ra.winners, current: ra.current,
    View: RAView,
  },
  {
    id: 'barnyard', name: 'Barnyard', art: '🐑', category: 'board', accent: '#7a9a3a',
    blurb: 'Fence pastures, build stables and breed the biggest herds in 8 rounds.',
    rules: [
      '8 rounds. Each round you each place 3 workers, one at a time, on different actions.',
      'Animal and resource actions pile up each round they are not taken.',
      'Animals need homes: a pasture holds 2 per space (doubled for each stable in it), a stable outside a pasture holds 3, and your house holds 1. Animals that don’t fit run away — the app arranges them for you.',
      'At the end of each round, every type with 2 or more animals gets one newborn if there is room.',
      'Fences cost 1 wood per side; sides shared with an existing pasture are free. Stables cost 2 stone.',
    ],
    scoring: [
      'Per animal type: 0 → −3, 1–3 → 0, 4–6 → 2, 7–9 → 4, 10–12 → 6, 13+ → 8.',
      '+1 for every 3 animals in total.',
      '−1 for every farm space with no pasture and no stable.',
    ],
    example: 'Round 1: take the Forest — with your starting 2 wood you now have 5. Then Build fences around one space: 4 sides = 4 wood. Round 2: take the Sheep meadow (2 sheep). They fill the pasture, and at round end the newborn lamb moves into your house — 3 sheep.',
    minPlayers: 2, maxPlayers: 2,
    setup: by.setup, apply: by.apply, bot: by.bot, winners: by.winners,
    current: (s: by.State) => s.turn,
    View: BYView,
  },
  {
    id: 'fivedice', name: 'Five Dice', art: '🎲', category: 'board', accent: '#d9822b',
    blurb: 'Roll five dice up to three times and fill your scorecard.',
    rules: [
      'Roll up to 3 times per turn. Tap dice between rolls to keep them.',
      'Then score the dice in one empty box on your card — you must fill one each turn, even with a 0.',
      'Upper section: 63+ gives a 35 bonus. Five of a kind scores 50, and each extra one is worth 100.',
    ],
    minPlayers: 2, maxPlayers: 4,
    setup: fd.setup, apply: fd.apply, bot: fd.bot, winners: fd.winners,
    current: (s: fd.State) => s.turn,
    View: FDView,
  },
  {
    id: 'dropfour', name: 'Drop Four', art: '🔴', category: 'board', accent: '#d64545',
    blurb: 'Drop discs into the grid and line up four before the other player.',
    rules: ['Take turns dropping a disc into a column.', 'Four in a row across, down or diagonally wins.'],
    minPlayers: 2, maxPlayers: 2,
    setup: df.setup, apply: df.apply, bot: df.bot,
    current: (s: df.State) => s.turn,
    winners: (s: df.State) => (s.winner !== null ? [s.winner] : s.draw ? [0, 1] : null),
    View: DFView,
  },
  {
    id: 'checkers', name: 'Checkers', art: '⚫', category: 'board', accent: '#b8483a',
    blurb: 'Jump your way across the board and crown your pieces.',
    rules: [
      'Move diagonally forward one square. Jump an opponent’s piece to capture it.',
      'Captures are mandatory, and you keep jumping while you can.',
      'Reach the far row to be crowned — kings move both ways.',
      'Take all pieces or leave the other player stuck to win.',
    ],
    minPlayers: 2, maxPlayers: 2,
    setup: ck.setup, apply: ck.apply, bot: ck.bot,
    current: (s: ck.State) => s.turn,
    winners: (s: ck.State) => (s.winner !== null ? [s.winner] : s.draw ? [0, 1] : null),
    View: CKView,
  },
  {
    id: 'flip', name: 'Flip', art: '⚪', category: 'board', accent: '#2e8b6a',
    blurb: 'Trap discs between yours to flip them. Most discs at the end wins.',
    rules: [
      'Place a disc so that it sandwiches a line of the other color — those discs flip to yours.',
      'If you can’t move you pass. When neither can move, most discs wins.',
    ],
    minPlayers: 2, maxPlayers: 2,
    setup: fl.setup, apply: fl.apply, bot: fl.bot, winners: fl.winners,
    current: (s: fl.State) => s.turn,
    View: FLView,
  },
  {
    id: 'mancala', name: 'Mancala', art: '🫘', category: 'board', accent: '#a0743c',
    blurb: 'Sow seeds around the board and fill your store.',
    rules: [
      'Pick one of your pits and sow its seeds one by one counter-clockwise, skipping the other store.',
      'End in your store: go again. End in an empty pit on your side: capture it and the opposite pit.',
      'When one side is empty, the rest go to their owner. Most seeds wins.',
    ],
    minPlayers: 2, maxPlayers: 2,
    setup: mc.setup, apply: mc.apply, bot: mc.bot, winners: mc.winners,
    current: (s: mc.State) => s.turn,
    View: MCView,
  },
  {
    id: 'klondike', name: 'Klondike', art: '🂡', category: 'solitaire', accent: '#2f8f5b',
    blurb: 'The classic. Build up four foundations from Ace to King.',
    rules: ['Build columns down in alternating colors. Only a King can fill an empty column.', 'Turn the stock one card at a time, unlimited passes.', 'Get every card onto the foundations.'],
    minPlayers: 1, maxPlayers: 1,
    setup: kl.setup, apply: kl.apply, current: () => 0,
    winners: (s: kl.State) => (s.won ? [0] : null),
    View: KLView,
  },
  {
    id: 'klondike3', name: 'Klondike · Draw 3', art: '🂱', category: 'solitaire', accent: '#2a7a4f',
    blurb: 'Classic solitaire turning three cards at a time. Harder.',
    rules: ['Same as Klondike, but the stock turns over 3 cards at a time and only the top one is playable.', 'Build columns down in alternating colors; only a King fills an empty column.', 'Unlimited passes through the stock.'],
    minPlayers: 1, maxPlayers: 1,
    setup: (names: string[], seed: number) => kl.setup(names, seed, 3), apply: kl.apply, current: () => 0,
    winners: (s: kl.State) => (s.won ? [0] : null),
    View: KLView,
  },
  {
    id: 'freecell', name: 'FreeCell', art: '🗃️', category: 'solitaire', accent: '#3a6fb0',
    blurb: 'All cards face up, four free cells. Almost every deal can be won.',
    rules: ['Build columns down in alternating colors; any card can fill an empty column.', 'Free cells hold one card each.', 'You can move several cards at once if there are enough free spaces.'],
    minPlayers: 1, maxPlayers: 1,
    setup: fc.setup, apply: fc.apply, current: () => 0,
    winners: (s: fc.State) => (s.won ? [0] : null),
    View: FCView,
  },
  {
    id: 'spider', name: 'Spider', art: '🕷️', category: 'solitaire', accent: '#6b4fa0',
    blurb: 'Build complete King-to-Ace runs. One-suit version.',
    rules: ['Build down regardless of suit; only runs of one suit move together.', 'A full King-to-Ace run is cleared.', 'Deal 10 new cards when stuck — every column needs a card first.'],
    minPlayers: 1, maxPlayers: 1,
    setup: sp.setup, apply: sp.apply, current: () => 0,
    winners: (s: sp.State) => (s.won ? [0] : null),
    View: SPView,
  },
  {
    id: 'golf', name: 'Golf', art: '⛳', category: 'solitaire', accent: '#4a9a3a',
    blurb: 'Clear seven columns by playing one up or one down.',
    rules: ['Play the bottom card of any column if it is one higher or lower than the pile.', 'Stuck? Turn a card from the stock.', 'Clear all 35 cards to win.'],
    minPlayers: 1, maxPlayers: 1,
    setup: go.setup, apply: go.apply, current: () => 0,
    winners: (s: go.State) => (s.won ? [0] : s.over ? [] : null),
    View: GOView,
  },
  {
    id: 'pyramid', name: 'Pyramid', art: '🔺', category: 'solitaire', accent: '#c9822f',
    blurb: 'Pair up cards that add to 13 and dismantle the pyramid.',
    rules: ['Remove two uncovered cards that add up to 13. Kings go alone.', 'Use the stock pile as a partner. Two redeals allowed.'],
    minPlayers: 1, maxPlayers: 1,
    setup: py.setup, apply: py.apply, current: () => 0,
    winners: (s: py.State) => (s.won ? [0] : s.over ? [] : null),
    View: PYView,
  },
  {
    id: 'tripeaks', name: 'TriPeaks', art: '🏔️', category: 'solitaire', accent: '#4f7fc0',
    blurb: 'Clear three peaks by playing one up or down. Build long streaks.',
    rules: ['Play an uncovered card one higher or lower than the pile — K and A connect.', 'Turn a stock card when stuck.', 'Clear all three peaks to win.'],
    minPlayers: 1, maxPlayers: 1,
    setup: tp.setup, apply: tp.apply, current: () => 0,
    winners: (s: tp.State) => (s.won ? [0] : s.over ? [] : null),
    View: TPView,
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id)!;
