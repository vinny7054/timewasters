import { CELLS, INDEX, type Board } from './hex';

export type Need = 'water' | 'field' | 'leaf' | 'tree2' | 'tree3' | 'stone' | 'stone2' | 'stone3' | 'roof' | 'house';

export interface Creature {
  id: number;
  name: string;
  emoji: string;
  pattern: [number, number, Need][];
  points: number[];
}

const L: [number, number] = [1, 0];
const LL: [number, number] = [2, 0];
const B: [number, number] = [-1, 0];
const D: [number, number] = [0, 1];

const RAW: [string, string, Need, [number, number, Need][], number[]][] = [
  ['Flamingo', '🦩', 'water', [[...L, 'water']], [2, 5, 9, 14]],
  ['Otter', '🦦', 'water', [[...L, 'field']], [3, 7, 12]],
  ['Frog', '🐸', 'water', [[...L, 'leaf']], [2, 5, 9, 14]],
  ['Bear', '🐻', 'tree3', [[...L, 'stone']], [4, 10, 17]],
  ['Fox', '🦊', 'field', [[...L, 'tree2']], [3, 7, 12]],
  ['Rabbit', '🐇', 'field', [[...L, 'field'], [...LL, 'field']], [4, 9, 15]],
  ['Goat', '🐐', 'stone2', [[...L, 'stone']], [3, 8, 14]],
  ['Eagle', '🦅', 'stone3', [], [5, 11, 18]],
  ['Owl', '🦉', 'tree3', [], [4, 9, 15]],
  ['Squirrel', '🐿️', 'tree2', [[...L, 'tree2']], [3, 7, 12, 18]],
  ['Bee', '🐝', 'field', [[...L, 'roof']], [2, 5, 9, 14]],
  ['Cat', '🐈', 'house', [[...L, 'field']], [3, 7, 12]],
  ['Duck', '🦆', 'water', [[...L, 'water'], [...LL, 'water']], [4, 10, 17]],
  ['Deer', '🦌', 'leaf', [[...L, 'field'], [...D, 'tree2']], [4, 9, 15]],
  ['Beaver', '🦫', 'water', [[...L, 'tree2'], [...B, 'water']], [5, 11, 18]],
  ['Hedgehog', '🦔', 'leaf', [[...L, 'house']], [3, 7, 12]],
  ['Bat', '🦇', 'roof', [[...L, 'stone2']], [3, 8, 14]],
  ['Wolf', '🐺', 'stone', [[...L, 'tree2'], [...B, 'tree2']], [5, 11, 18]],
  ['Turtle', '🐢', 'field', [[...L, 'water']], [2, 5, 9, 14]],
  ['Snail', '🐌', 'leaf', [[...L, 'water'], [...D, 'field']], [4, 9, 15]],
  ['Mole', '🐀', 'field', [[...L, 'stone']], [2, 5, 9, 14]],
  ['Swan', '🦢', 'water', [[...L, 'roof']], [3, 7, 12]],
  ['Boar', '🐗', 'tree2', [[...L, 'field'], [...D, 'field']], [4, 10, 17]],
  ['Ibex', '🐏', 'stone3', [[...L, 'stone2']], [6, 13, 21]],
];

export const CREATURES: Creature[] = RAW.map(([name, emoji, anchor, rest, points], id) => ({
  id, name, emoji, points, pattern: [[0, 0, anchor], ...rest],
}));

export const NEED_LABEL: Record<Need, string> = {
  water: '🌊', field: '🌾', leaf: '🌳', tree2: '🌳²', tree3: '🌳³', stone: '⛰️', stone2: '⛰️²', stone3: '⛰️³', roof: '🔺', house: '🏠',
};

function meets(stack: string[] | undefined, need: Need): boolean {
  if (!stack || stack.length === 0) return false;
  const top = stack[stack.length - 1];
  const h = stack.length;
  switch (need) {
    case 'water': case 'field': case 'leaf': case 'stone': case 'roof': return top === need;
    case 'tree2': return top === 'leaf' && h >= 2;
    case 'tree3': return top === 'leaf' && h === 3;
    case 'stone2': return top === 'stone' && h >= 2;
    case 'stone3': return top === 'stone' && h === 3;
    case 'house': return top === 'roof' && h === 2;
  }
}

const rotate = ([q, r]: [number, number]): [number, number] => [-r, q + r];

export function fits(board: Board, creature: Creature, anchor: number, taken: Set<number>): boolean {
  if (taken.has(anchor)) return false;
  const [aq, ar] = CELLS[anchor];
  let offsets = creature.pattern.map(([q, r]) => [q, r] as [number, number]);
  for (let rot = 0; rot < 6; rot++) {
    const ok = creature.pattern.every(([, , need], k) => {
      const cell = INDEX.get(`${aq + offsets[k][0]},${ar + offsets[k][1]}`);
      return cell !== undefined && meets(board[cell], need);
    });
    if (ok) return true;
    offsets = offsets.map(rotate);
  }
  return false;
}

export const creatureScore = (c: Creature, placed: number) => (placed === 0 ? 0 : c.points[placed - 1]);
