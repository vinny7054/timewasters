export type Color = 'brown' | 'grey' | 'blue' | 'green' | 'yellow' | 'red' | 'purple';

export interface Card {
  id: number;
  name: string;
  age: number;
  color: Color;
  coins: number;
  res: string;
  prod?: string;
  choice?: string;
  fix?: string;
  vp?: number;
  shields?: number;
  gain?: number;
  per?: Color | 'wonder';
  perCoins?: number;
  sym?: string;
  guild?: Color | 'wonder' | 'coins' | 'browngrey';
}

type Row = [string, Color, number, string, Partial<Card>];

const AGE1: Row[] = [
  ['Timber Camp', 'brown', 0, '', { prod: 'W' }], ['Sawpit', 'brown', 1, '', { prod: 'W' }],
  ['Clay Bank', 'brown', 0, '', { prod: 'C' }], ['Mud Pit', 'brown', 1, '', { prod: 'C' }],
  ['Rock Quarry', 'brown', 0, '', { prod: 'S' }], ['Stone Cut', 'brown', 1, '', { prod: 'S' }],
  ['Kiln', 'grey', 1, '', { prod: 'G' }], ['Paper Mill', 'grey', 1, '', { prod: 'P' }],
  ['Shrine', 'blue', 0, 'P', { vp: 3 }], ['Bathhouse', 'blue', 0, 'S', { vp: 3 }], ['Stage', 'blue', 0, '', { vp: 2 }],
  ['Watchtower', 'red', 0, '', { shields: 1 }], ['Stables', 'red', 0, 'W', { shields: 1 }],
  ['Garrison', 'red', 0, 'C', { shields: 1 }], ['Palisade', 'red', 2, '', { shields: 1 }],
  ['Workshop', 'green', 0, 'P', { sym: 'gear', vp: 1 }], ['Apothecary', 'green', 0, 'G', { sym: 'wheel', vp: 1 }],
  ['Scriptorium', 'green', 2, '', { sym: 'quill' }], ['Herbalist', 'green', 2, '', { sym: 'mortar' }],
  ['Stone Depot', 'yellow', 3, '', { fix: 'S' }], ['Clay Depot', 'yellow', 3, '', { fix: 'C' }],
  ['Wood Depot', 'yellow', 3, '', { fix: 'W' }], ['Inn', 'yellow', 0, '', { gain: 4 }],
];

const AGE2: Row[] = [
  ['Sawmill', 'brown', 2, '', { prod: 'WW' }], ['Brickworks', 'brown', 2, '', { prod: 'CC' }], ['Deep Quarry', 'brown', 2, '', { prod: 'SS' }],
  ['Glass Furnace', 'grey', 0, '', { prod: 'G' }], ['Bindery', 'grey', 0, '', { prod: 'P' }],
  ['Tribunal', 'blue', 0, 'WWG', { vp: 5 }], ['Monument', 'blue', 0, 'CC', { vp: 4 }], ['Temple', 'blue', 0, 'WP', { vp: 4 }],
  ['Aqueduct', 'blue', 0, 'SSS', { vp: 5 }], ['Forum Steps', 'blue', 0, 'SW', { vp: 4 }],
  ['Ramparts', 'red', 0, 'SS', { shields: 2 }], ['Horse Farm', 'red', 0, 'CW', { shields: 1 }], ['Guardhouse', 'red', 3, '', { shields: 1 }],
  ['Archery Range', 'red', 0, 'SWP', { shields: 2 }], ['Drill Yard', 'red', 0, 'CCG', { shields: 2 }],
  ['Library', 'green', 0, 'SWG', { sym: 'quill', vp: 2 }], ['Infirmary', 'green', 0, 'CCS', { sym: 'mortar', vp: 2 }],
  ['School', 'green', 0, 'WPP', { sym: 'wheel', vp: 1 }], ['Laboratory', 'green', 0, 'WGG', { sym: 'gear', vp: 1 }],
  ['Exchange', 'yellow', 3, 'C', { choice: 'GP' }], ['Caravan Post', 'yellow', 2, 'GP', { choice: 'WCS' }],
  ['Customs', 'yellow', 4, '', { fix: 'GP' }], ['Brewery', 'yellow', 0, '', { gain: 6 }],
];

const AGE3: Row[] = [
  ['Senate', 'blue', 0, 'CCSP', { vp: 5 }], ['Obelisk', 'blue', 0, 'SSG', { vp: 5 }], ['Gardens', 'blue', 0, 'CCWW', { vp: 6 }],
  ['Pantheon', 'blue', 0, 'CWPP', { vp: 6 }], ['Palace', 'blue', 0, 'CSWGG', { vp: 7 }], ['Town Hall', 'blue', 0, 'SSSWW', { vp: 7 }],
  ['Arsenal', 'red', 0, 'CCCWW', { shields: 3 }], ['Citadel', 'red', 8, '', { shields: 3 }], ['Bastion', 'red', 0, 'SSCP', { shields: 2 }],
  ['Siege Works', 'red', 0, 'WWWG', { shields: 2 }], ['Coliseum', 'red', 0, 'CCSS', { shields: 2 }],
  ['Academy', 'green', 0, 'SWGG', { sym: 'sundial', vp: 3 }], ['Study', 'green', 0, 'WWGP', { sym: 'sundial', vp: 3 }],
  ['University', 'green', 0, 'CGP', { sym: 'globe', vp: 2 }], ['Observatory', 'green', 0, 'SPP', { sym: 'globe', vp: 2 }],
  ['Chamber of Commerce', 'yellow', 0, 'PP', { per: 'grey', perCoins: 3, vp: 3 }], ['Port', 'yellow', 0, 'WGP', { per: 'brown', perCoins: 2, vp: 3 }],
  ['Armory', 'yellow', 0, 'SSG', { per: 'red', perCoins: 1, vp: 3 }], ['Lighthouse', 'yellow', 0, 'CCG', { per: 'yellow', perCoins: 1, vp: 3 }],
  ['Arena', 'yellow', 0, 'CCSW', { per: 'wonder', perCoins: 2, vp: 3 }],
];

const GUILDS: Row[] = [
  ['Builders Guild', 'purple', 0, 'SSCWG', { guild: 'wonder' }], ['Merchants Guild', 'purple', 0, 'CWGP', { guild: 'yellow' }],
  ['Shipowners Guild', 'purple', 0, 'CSGP', { guild: 'browngrey' }], ['Magistrates Guild', 'purple', 0, 'WWCP', { guild: 'blue' }],
  ['Scientists Guild', 'purple', 0, 'CCWW', { guild: 'green' }], ['Tacticians Guild', 'purple', 0, 'SSCP', { guild: 'red' }],
  ['Moneylenders Guild', 'purple', 0, 'SSWW', { guild: 'coins' }],
];

export const CARDS: Card[] = [...AGE1.map((r) => [1, r] as const), ...AGE2.map((r) => [2, r] as const), ...AGE3.map((r) => [3, r] as const), ...GUILDS.map((r) => [3, r] as const)]
  .map(([age, [name, color, coins, res, extra]], id) => ({ id, name, age, color, coins, res, ...extra }));

export interface Wonder {
  id: number;
  name: string;
  res: string;
  vp: number;
  gain?: number;
  shields?: number;
  again?: boolean;
  oppLose?: number;
  choice?: string;
  destroy?: Color;
  progress?: boolean;
}

export const WONDERS: Wonder[] = [
  { id: 0, name: 'Sky Gardens', res: 'WWGP', vp: 3, gain: 6, again: true },
  { id: 1, name: 'Grand Library', res: 'WWWGP', vp: 4, progress: true },
  { id: 2, name: 'Sun Temple', res: 'PPCS', vp: 4, oppLose: 3, again: true },
  { id: 3, name: 'Great Pyramid', res: 'SSSP', vp: 9 },
  { id: 4, name: 'Stone Sphinx', res: 'SCCGG', vp: 6, again: true },
  { id: 5, name: 'Titan Statue', res: 'SSWGP', vp: 3, shields: 1, destroy: 'brown' },
  { id: 6, name: 'Harbor Gate', res: 'WWSC', vp: 2, choice: 'GP', again: true },
  { id: 7, name: 'Grand Circus', res: 'SSWG', vp: 3, shields: 1, destroy: 'grey' },
  { id: 8, name: 'Colossus', res: 'CCCG', vp: 3, shields: 2 },
  { id: 9, name: 'Oracle Tower', res: 'WCPP', vp: 3, choice: 'WCS' },
  { id: 10, name: 'Royal Tomb', res: 'CCGGP', vp: 5, gain: 4 },
  { id: 11, name: 'War Gate', res: 'SCCP', vp: 2, shields: 1, again: true },
];

export const PROGRESS: Record<string, string> = {
  agriculture: 'Agriculture: +6 coins now and 4 VP',
  architecture: 'Architecture: wonders need 2 fewer resources',
  economy: 'Economy: coins your rival spends on trading go to you',
  law: 'Law: counts as a science symbol',
  masonry: 'Masonry: blue cards need 2 fewer resources',
  mathematics: 'Mathematics: 3 VP per progress token you own',
  philosophy: 'Philosophy: 7 VP',
  strategy: 'Strategy: new red cards give +1 shield',
  theology: 'Theology: every wonder you build gives an extra turn',
  urbanism: 'Urbanism: +6 coins now',
};

export const RES_ICON: Record<string, string> = { W: '🪵', C: '🧱', S: '🪨', G: '🔷', P: '📜' };
export const SYM_ICON: Record<string, string> = { gear: '⚙️', wheel: '☸️', quill: '🪶', mortar: '⚗️', sundial: '🕰️', globe: '🌐', law: '⚖️' };
export const AGE_ROWS: Record<number, number[]> = { 1: [2, 3, 4, 5, 6], 2: [6, 5, 4, 3, 2], 3: [2, 3, 4, 5, 6] };
