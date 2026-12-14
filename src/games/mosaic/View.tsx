import { useState } from 'react';
import type { ViewProps } from '../types';
import { FIRST, FLOOR_PENALTY, canLine, wallColor, type Move, type State } from './logic';

function Tile({ c, sel, faint, onClick }: { c: number; sel?: boolean; faint?: boolean; onClick?: () => void }) {
  return (
    <button className={`mtile m${c === FIRST ? 'f' : c} ${sel ? 'sel' : ''} ${faint ? 'faint' : ''}`} onClick={onClick} disabled={!onClick}>
      {c === FIRST ? '1' : ''}
    </button>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [pick, setPick] = useState<{ src: number; color: number } | null>(null);
  const [viewing, setViewing] = useState(seat);
  const myTurn = s.turn === seat && !s.over;
  const p = viewing;

  const choose = (src: number, color: number) => {
    if (!myTurn || color === FIRST) return;
    setViewing(seat);
    setPick(pick?.src === src && pick.color === color ? null : { src, color });
  };
  const place = (line: number) => {
    if (!pick) return;
    onMove({ ...pick, line });
    setPick(null);
  };
  const canPlace = (line: number) => !!pick && p === seat && canLine(s, seat, line, pick.color);

  return (
    <div className="mo">
      <div className="mo-factories">
        {s.factories.map((f, i) => (
          <div key={i} className="factory">
            {f.map((c, k) => <Tile key={k} c={c} sel={pick?.src === i && pick.color === c} onClick={myTurn ? () => choose(i, c) : undefined} />)}
          </div>
        ))}
      </div>
      <div className="mo-center">
        {s.center.length ? [...s.center].sort((a, b) => a - b).map((c, k) => (
          <Tile key={k} c={c} sel={pick?.src === -1 && pick.color === c} onClick={myTurn && c !== FIRST ? () => choose(-1, c) : undefined} />
        )) : <span className="hint">center</span>}
      </div>

      <div className="tabs">
        {s.names.map((n, i) => (
          <button key={i} className={viewing === i ? 'on' : ''} onClick={() => setViewing(i)}>{i === seat ? 'Me' : n} · {s.scores[i]}</button>
        ))}
      </div>

      <div className="mo-board">
        <div className="mo-lines">
          {s.lines[p].map((l, row) => (
            <button key={row} className={`mo-line ${canPlace(row) ? 'ok' : ''}`} disabled={!canPlace(row)} onClick={() => place(row)}>
              {Array.from({ length: row + 1 }, (_, k) => <span key={k} className={`mslot ${k < l.n ? `m${l.color}` : ''}`} />)}
            </button>
          ))}
        </div>
        <div className="mo-wall">
          {s.walls[p].map((on, i) => <span key={i} className={`mslot m${wallColor(Math.floor(i / 5), i % 5)} ${on ? '' : 'ghost'}`} />)}
        </div>
      </div>
      <button className={`mo-floor ${pick && p === seat ? 'ok' : ''}`} disabled={!pick || p !== seat} onClick={() => place(5)}>
        {FLOOR_PENALTY.map((pen, k) => (
          <span key={k} className="floor-slot">
            {s.floors[p][k] !== undefined ? <span className={`mslot m${s.floors[p][k] === FIRST ? 'f' : s.floors[p][k]}`}>{s.floors[p][k] === FIRST ? '1' : ''}</span> : <span className="mslot" />}
            <small>{pen}</small>
          </span>
        ))}
      </button>
      <p className="hint center-text">
        {myTurn ? (pick ? 'Tap a glowing row, or the floor to drop them' : 'Tap a color in a factory or the center to take all of it') : `${s.names[s.turn]} is choosing…`}
      </p>
    </div>
  );
}
