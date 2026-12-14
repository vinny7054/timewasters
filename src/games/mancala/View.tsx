import type { ViewProps } from '../types';
import { pitIndex, store, type Move, type State } from './logic';

function Seeds({ n }: { n: number }) {
  return (
    <span className="seeds">
      <b>{n}</b>
      <span className="dots">{Array.from({ length: Math.min(n, 10) }, (_, k) => <i key={k} />)}</span>
    </span>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const myTurn = s.turn === seat && !s.over;
  const opp = 1 - seat;
  return (
    <div className="mc">
      <div className="mc-name">{s.names[opp]}</div>
      <div className="mc-board">
        <div className="mc-store">{<Seeds n={s.pits[store(opp)]} />}</div>
        <div className="mc-rows">
          <div className="mc-row">
            {[5, 4, 3, 2, 1, 0].map((k) => (
              <div key={k} className={`mc-pit ${s.last === pitIndex(opp, k) ? 'last' : ''}`}><Seeds n={s.pits[pitIndex(opp, k)]} /></div>
            ))}
          </div>
          <div className="mc-row">
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <button
                key={k}
                className={`mc-pit mine ${s.last === pitIndex(seat, k) ? 'last' : ''}`}
                disabled={!myTurn || s.pits[pitIndex(seat, k)] === 0}
                onClick={() => onMove({ pit: k })}
              >
                <Seeds n={s.pits[pitIndex(seat, k)]} />
              </button>
            ))}
          </div>
        </div>
        <div className="mc-store mine">{<Seeds n={s.pits[store(seat)]} />}</div>
      </div>
      <div className="mc-name">{s.names[seat]} (you) — your store is on the right</div>
      <p className="hint center-text">{myTurn ? 'Tap one of your pits to sow its seeds counter-clockwise' : ''}</p>
    </div>
  );
}
