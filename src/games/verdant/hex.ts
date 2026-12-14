export const CELLS: [number, number][] = [];
for (let q = -2; q <= 2; q++) {
  for (let r = -2; r <= 2; r++) {
    if (Math.abs(q + r) <= 2) CELLS.push([q, r]);
  }
}
export const INDEX = new Map(CELLS.map(([q, r], i) => [`${q},${r}`, i]));
export const NEIGHBORS: number[][] = CELLS.map(([q, r]) =>
  [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]]
    .map(([dq, dr]) => INDEX.get(`${q + dq},${r + dr}`))
    .filter((i): i is number => i !== undefined),
);
export type Board = string[][];
