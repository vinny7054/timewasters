import type { ViewProps } from '../types';
import { count, legal, type Move, type State } from './logic';

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const myTurn = s.turn === seat && !s.over;
  const options = new Set(myTurn ? legal(s.board, seat) : []);
  return (
    <div className="fl">
      <div className="df-legend">
        {s.names.map((n, i) => <span key={i}><i className={`disc f${i}`} /> {n} · <b>{count(s.board, i)}</b></span>)}
      </div>
      <div className="fl-board">
        {s.board.map((v, i) => (
          <button key={i} className={`fsq ${options.has(i) ? 'opt' : ''}`} disabled={!options.has(i)} onClick={() => onMove({ i })}>
            {v >= 0 && <span className={`disc f${v} ${s.last === i ? 'last' : ''}`} />}
          </button>
        ))}
      </div>
    </div>
  );
}
