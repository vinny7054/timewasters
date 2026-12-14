import { useState } from 'react';
import type { ViewProps } from '../types';
import { isKing, legalMoves, type Move, type State } from './logic';

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [sel, setSel] = useState<number | null>(null);
  const myTurn = s.turn === seat && s.winner === null && !s.draw;
  const moves = myTurn ? legalMoves(s) : [];
  const from = s.chain ?? sel;
  const targets = new Set(moves.filter((m) => m.from === from).map((m) => m.to));
  const movable = new Set(moves.map((m) => m.from));
  const flipView = seat === 1;
  const cells = Array.from({ length: 64 }, (_, k) => (flipView ? 63 - k : k));

  const tap = (i: number) => {
    if (!myTurn) return;
    if (from !== null && targets.has(i)) {
      onMove({ from, to: i });
      setSel(null);
    } else if (movable.has(i) && s.chain === null) {
      setSel(sel === i ? null : i);
    }
  };

  return (
    <div className="ck">
      <div className="ck-board">
        {cells.map((i) => {
          const dark = (Math.floor(i / 8) + (i % 8)) % 2 === 1;
          const p = s.board[i];
          return (
            <button key={i} className={`sq ${dark ? 'dark' : ''} ${targets.has(i) ? 'target' : ''} ${s.last?.includes(i) ? 'last' : ''}`} onClick={() => tap(i)} disabled={!dark}>
              {p !== 0 && (
                <span className={`piece ${p > 0 ? 'p0' : 'p1'} ${from === i ? 'sel' : ''} ${movable.has(i) && s.chain === null ? 'can' : ''}`}>
                  {isKing(p) ? '♛' : ''}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="hint center-text">
        {myTurn ? (s.chain !== null ? 'Keep jumping!' : moves.some((m) => Math.abs(m.to - m.from) > 9) ? 'You must capture' : 'Tap a piece, then where to move') : ''}
      </p>
    </div>
  );
}
