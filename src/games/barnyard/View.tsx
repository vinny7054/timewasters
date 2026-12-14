import { useState } from 'react';
import type { ViewProps } from '../types';
import {
  ACTIONS, EMOJI, MAX_COLS, ROUNDS, ROWS, STABLE_COST, TYPES, allocate, canAct, cellId, fenceCost, perimeter, score, typePoints, unused, type Move, type State,
} from './logic';

const RES_ICON: Record<string, string> = { wood: '🪵', stone: '🪨', ...EMOJI };
const PASTURE_COLORS = ['#4f7a3a', '#5a8a44', '#46703a', '#628f4a', '#3f6a33', '#6a9452'];

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [mode, setMode] = useState<'fence' | 'stable' | null>(null);
  const [cells, setCells] = useState<number[]>([]);
  const [viewing, setViewing] = useState(seat);
  const myTurn = s.turn === seat && !s.over;
  const f = s.farms[viewing];
  const { slots } = allocate(f);
  const fenceEdges = new Set(f.pastures.flatMap((p) => perimeter(p, f.cols)));
  const pastureOf = new Map<number, number>();
  f.pastures.forEach((p, k) => p.forEach((c) => pastureOf.set(c, k)));
  const slotLabel = new Map<number, string>();
  slots.forEach((sl) => { if (sl.cells.length && sl.type && sl.n) slotLabel.set(sl.cells[0], `${EMOJI[sl.type]}${sl.n}`); });
  const home = slots[slots.length - 1];

  const reset = () => { setMode(null); setCells([]); };
  const tap = (c: number) => {
    if (!mode || viewing !== seat) return;
    setCells(cells.includes(c) ? cells.filter((x) => x !== c) : mode === 'stable' && cells.length >= 2 ? cells : [...cells, c]);
  };
  const chooseAction = (a: string) => {
    if (a === 'fence' || a === 'stable') { setMode(a); setCells([]); setViewing(seat); return; }
    onMove({ t: 'act', a });
  };
  const ok = mode ? canAct(s, seat, mode, cells) : false;
  const edge = (cell: number, dir: number, n: number | null) =>
    fenceEdges.has(n === null ? `${cell}o${dir}` : `${Math.min(cell, n)}-${Math.max(cell, n)}`);

  return (
    <div className="by">
      <div className="score-strip">
        <span>Round <b>{s.round}</b>/{ROUNDS}</span>
        <span className="hint">workers left: {3 - Math.ceil(s.placed / 2)}</span>
        <span>{s.names[1 - seat]} <b>{score(s.farms[1 - seat])}</b></span>
      </div>

      <div className="by-actions">
        {ACTIONS.map((a) => {
          const owner = s.taken[a.id];
          const pool = s.pools[a.id];
          const contents = pool ? Object.entries(pool).map(([k, v]) => `${RES_ICON[k]}${v}`).join(' ') : a.gives ? Object.entries(a.gives).map(([k, v]) => `${RES_ICON[k]}${v}`).join(' ') : '';
          const usable = myTurn && owner === undefined && (a.id === 'fence' || a.id === 'stable' || canAct(s, seat, a.id));
          return (
            <button key={a.id} className={`by-act ${owner !== undefined ? `taken p${owner}` : ''}`} disabled={!usable || !!mode} onClick={() => chooseAction(a.id)}>
              <b>{a.name}</b>
              <small>{contents || (a.id === 'fence' ? '🪵1 per fence' : a.id === 'stable' ? `🪨${STABLE_COST} each, up to 2` : a.id === 'expand' ? '+3 spaces' : '')}</small>
            </button>
          );
        })}
      </div>

      <div className="tabs">
        {[seat, 1 - seat].map((p) => (
          <button key={p} className={viewing === p ? 'on' : ''} onClick={() => { setViewing(p); reset(); }}>
            {p === seat ? 'My farm' : s.names[p]} · {score(s.farms[p])}
          </button>
        ))}
      </div>

      <div className="by-res">
        <span>🪵 {f.wood}</span><span>🪨 {f.stone}</span>
        {TYPES.map((t) => <span key={t}>{EMOJI[t]} {f.animals[t]} <small>({typePoints(f.animals[t])})</small></span>)}
        <span>🏡 {home.type ? `${EMOJI[home.type]}` : '—'}</span>
      </div>

      <div className="by-farm" style={{ gridTemplateColumns: `repeat(${MAX_COLS}, 1fr)` }}>
        {Array.from({ length: ROWS * MAX_COLS }, (_, k) => {
          const r = Math.floor(k / MAX_COLS), c = k % MAX_COLS;
          const cell = cellId(r, c);
          if (c >= f.cols) return <div key={k} className="by-cell locked" />;
          const nb = [r > 0 ? cellId(r - 1, c) : null, r < ROWS - 1 ? cellId(r + 1, c) : null, c > 0 ? cellId(r, c - 1) : null, c < f.cols - 1 ? cellId(r, c + 1) : null];
          const sides = ['Top', 'Bottom', 'Left', 'Right'].filter((_, d) => edge(cell, d, nb[d]));
          const style: React.CSSProperties = Object.fromEntries(sides.map((side) => [`border${side}`, '4px solid #c49a5a']));
          const p = pastureOf.get(cell);
          if (p !== undefined) style.background = PASTURE_COLORS[p % PASTURE_COLORS.length];
          const selectable = mode && viewing === seat;
          return (
            <button key={k} className={`by-cell ${cells.includes(cell) ? 'sel' : ''}`} style={style} disabled={!selectable} onClick={() => tap(cell)}>
              {f.stables.includes(cell) && <span className="stable">🛖</span>}
              <span className="herd">{slotLabel.get(cell) ?? ''}</span>
            </button>
          );
        })}
      </div>

      {mode && (
        <div className="row center-row">
          <span className="hint">
            {mode === 'fence' ? `Tap connected empty spaces · cost 🪵${cells.length ? fenceCost(s.farms[seat], cells) : 0}` : `Tap up to 2 spaces · cost 🪨${STABLE_COST * cells.length}`}
          </span>
          <button className="btn primary" disabled={!ok} onClick={() => { onMove({ t: 'act', a: mode, cells }); reset(); }}>Build</button>
          <button className="btn" onClick={reset}>Cancel</button>
        </div>
      )}
      <p className="hint center-text">
        {mode ? '' : myTurn ? 'Place a worker on a free action.' : s.over ? '' : `${s.names[s.turn]} is working…`} Empty spaces: {unused(f)} (−1 each at the end).
      </p>
    </div>
  );
}
