import type { ViewProps } from '../types';
import { COLS, ROWS, dropRow, type Move, type State } from './logic';

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const myTurn = s.turn === seat && s.winner === null && !s.draw;
  return (
    <div className="df">
      <div className="df-legend">
        {s.names.map((n, i) => <span key={i}><i className={`disc p${i}`} /> {n}{i === seat ? ' (you)' : ''}</span>)}
      </div>
      <div className="df-board">
        {Array.from({ length: COLS }, (_, c) => (
          <button key={c} className="df-col" disabled={!myTurn || dropRow(s.board, c) < 0} onClick={() => onMove({ col: c })}>
            {Array.from({ length: ROWS }, (_, r) => {
              const i = r * COLS + c;
              const v = s.board[i];
              return <span key={r} className={`hole ${v >= 0 ? `p${v}` : ''} ${s.last === i ? 'last' : ''} ${s.line.includes(i) ? 'win' : ''}`} />;
            })}
          </button>
        ))}
      </div>
      <p className="hint center-text">{myTurn ? 'Tap a column to drop a disc' : ''}</p>
    </div>
  );
}
