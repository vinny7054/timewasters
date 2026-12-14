import { useState } from 'react';
import type { ViewProps } from '../types';
import { END, INCOME_AT, N, PATCHES, current, fitsAt, offered, orientations, placementCells, score, type Move, type State } from './logic';

const COLORS = ['#e07a5f', '#3d85c6', '#81b29a', '#f2cc8f', '#9c6ade', '#e56b9f', '#5fb3b3', '#c08552'];

function Mini({ id }: { id: number }) {
  const cells = PATCHES[id].cells;
  const w = Math.max(...cells.map((c) => c[1])) + 1, h = Math.max(...cells.map((c) => c[0])) + 1;
  return (
    <svg className="mini" viewBox={`0 0 ${w * 10} ${h * 10}`} style={{ width: w * 10, height: h * 10 }}>
      {cells.map(([r, c], k) => <rect key={k} x={c * 10 + 0.5} y={r * 10 + 0.5} width={9} height={9} rx={2} fill={COLORS[id % COLORS.length]} />)}
    </svg>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [sel, setSel] = useState<number | null>(null);
  const [orient, setOrient] = useState(0);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [viewing, setViewing] = useState(seat);
  const myTurn = current(s) === seat && !s.over;
  const placingSquare = myTurn && s.pendingSquare[seat] > 0;
  const opts = offered(s);
  const p = viewing;

  const shapes = sel !== null ? orientations(PATCHES[opts[sel]].cells) : [];
  const shape = shapes[orient % Math.max(1, shapes.length)];
  const ghost = sel !== null && anchor !== null && shape ? placementCells(shape, Math.floor(anchor / N), anchor % N) : null;
  const ghostOk = !!ghost && fitsAt(s.boards[seat], ghost);
  const ghostSet = new Set(ghost ?? []);

  const owner = new Map<number, number>();
  s.placed[p].forEach((pl) => pl.cells.forEach((c) => owner.set(c, pl.id)));

  const reset = () => { setSel(null); setAnchor(null); setOrient(0); };
  const tapCell = (i: number) => {
    if (placingSquare && p === seat) return onMove({ t: 'square', cell: i });
    if (sel !== null && p === seat) setAnchor(i);
  };

  const gain = Math.min(END, s.pos[1 - seat] + 1) - s.pos[seat];

  return (
    <div className="qu">
      <div className="qu-track">
        <div className="qu-bar">
          {INCOME_AT.map((x) => <i key={x} className="inc" style={{ left: `${(x / END) * 100}%` }} />)}
          {s.squares.map((x) => <i key={x} className="sq1" style={{ left: `${(x / END) * 100}%` }} />)}
          {[0, 1].map((pl) => <b key={pl} className={`tok p${pl}`} style={{ left: `${(s.pos[pl] / END) * 100}%` }} />)}
        </div>
        <div className="qu-stats">
          {[seat, 1 - seat].map((pl) => (
            <span key={pl} className={current(s) === pl ? 'now' : ''}>
              <i className={`dot2 p${pl}`} /> {pl === seat ? 'You' : s.names[pl]} · 🔘{s.buttons[pl]} · +{s.income[pl]}/payday · ⏳{s.pos[pl]}/{END}
            </span>
          ))}
        </div>
      </div>

      <div className="qu-market">
        {[0, 1, 2, 3, 4, 5, 6, 7].slice(0, s.circle.length).map((k) => {
          const id = s.circle[(s.marker + k) % s.circle.length];
          const pt = PATCHES[id];
          const choosable = k < 3 && myTurn && !placingSquare && pt.cost <= s.buttons[seat];
          return (
            <button key={k} className={`patch ${k < 3 ? 'near' : ''} ${sel === k ? 'sel' : ''}`} disabled={!choosable} onClick={() => { setSel(k); setOrient(0); setAnchor(null); setViewing(seat); }}>
              <Mini id={id} />
              <small>🔘{pt.cost} ⏳{pt.time}{pt.buttons ? ` +${pt.buttons}` : ''}</small>
            </button>
          );
        })}
      </div>

      <div className="tabs">
        {[seat, 1 - seat].map((pl) => (
          <button key={pl} className={viewing === pl ? 'on' : ''} onClick={() => setViewing(pl)}>
            {pl === seat ? 'My quilt' : s.names[pl]} · {score(s, pl)}{s.bonus === pl ? ' · 7×7 ★' : ''}
          </button>
        ))}
      </div>

      <div className="qu-board">
        {Array.from({ length: N * N }, (_, i) => {
          const id = owner.get(i);
          const filled = s.boards[p][i];
          return (
            <button
              key={i}
              className={`qc ${ghostSet.has(i) ? (ghostOk ? 'ghost' : 'bad') : ''} ${placingSquare && p === seat && !filled ? 'open' : ''}`}
              style={filled ? { background: id !== undefined ? COLORS[id % COLORS.length] : '#6b4f3a' } : undefined}
              onClick={() => tapCell(i)}
              disabled={p !== seat || (!placingSquare && sel === null) || (placingSquare && filled)}
            />
          );
        })}
      </div>

      <div className="row center-row qu-actions">
        {placingSquare ? (
          <span className="hint">You got a bonus square — tap an empty space for it</span>
        ) : sel !== null ? (
          <>
            <button className="btn" onClick={() => setOrient((o) => o + 1)}>↻ Turn</button>
            <button className="btn primary" disabled={!ghostOk} onClick={() => { onMove({ t: 'buy', k: sel, cells: ghost! }); reset(); }}>Sew it</button>
            <button className="btn" onClick={reset}>Cancel</button>
          </>
        ) : myTurn ? (
          <button className="btn" onClick={() => onMove({ t: 'advance' })}>Move ahead · take {gain} 🔘</button>
        ) : (
          <span className="hint">{s.names[current(s)]} is sewing…</span>
        )}
      </div>
      <p className="hint center-text qu-help">
        {sel !== null ? 'Tap the quilt to position the patch, turn it until it fits, then sew it.' : `Buy one of the 3 lit patches, or move ahead for buttons. Paydays (▲) pay your income; ■ spots give a bonus square. Empty spaces cost 2 at the end.`}
      </p>
    </div>
  );
}
