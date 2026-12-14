export interface Searchable<S, M> {
  moves: (s: S) => M[];
  play: (s: S, m: M) => S;
  turn: (s: S) => number;
  done: (s: S) => boolean;
  score: (s: S, me: number) => number;
}

function search<S, M>(g: Searchable<S, M>, s: S, depth: number, alpha: number, beta: number, me: number): number {
  if (depth === 0 || g.done(s)) return g.score(s, me);
  const moves = g.moves(s);
  if (moves.length === 0) return g.score(s, me);
  const maximizing = g.turn(s) === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const m of moves) {
    const v = search(g, g.play(s, m), depth - 1, alpha, beta, me);
    if (maximizing) {
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
    } else {
      best = Math.min(best, v);
      beta = Math.min(beta, v);
    }
    if (beta <= alpha) break;
  }
  return best;
}

export function bestMove<S, M>(g: Searchable<S, M>, s: S, depth: number): M {
  const me = g.turn(s);
  const moves = g.moves(s);
  let best = moves[0];
  let bestV = -Infinity;
  for (const m of moves) {
    const v = search(g, g.play(s, m), depth - 1, -Infinity, Infinity, me) + Math.random() * 0.01;
    if (v > bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}
