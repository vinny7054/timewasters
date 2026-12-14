import { useState } from 'react';
import type { ViewProps } from '../types';
import { COLORS, COLOR_NAMES, playable, top, type Card, type Move, type State } from './logic';

const SYMBOL: Record<string, string> = { skip: '⊘', rev: '⇄', '+2': '+2', wild: '★', '+4': '+4' };
const ORDER = { r: 0, y: 1, g: 2, b: 3, w: 4 };

function Face({ card }: { card: Card }) {
  const sym = SYMBOL[card.v] ?? card.v;
  return (
    <>
      <span className="corner">{sym}</span>
      <span className="big">{sym}</span>
    </>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [wildFor, setWildFor] = useState<number | null>(null);
  const myTurn = s.turn === seat && s.winner === null;
  const hand = [...s.hands[seat]].sort((a, b) => ORDER[a.c] - ORDER[b.c] || a.v.localeCompare(b.v, 'en', { numeric: true }));
  const others = s.names.map((_, i) => (seat + 1 + i) % s.names.length).slice(0, -1);
  const t = top(s);

  return (
    <div className="cc">
      <div className="opponents">
        {others.map((i) => (
          <div key={i} className={`opp ${s.turn === i ? 'active' : ''}`}>
            <span className="opp-name">{s.names[i]}</span>
            <div className="fan">
              {Array.from({ length: Math.min(s.hands[i].length, 12) }, (_, k) => <i key={k} />)}
            </div>
            <b>{s.hands[i].length}</b>
          </div>
        ))}
      </div>

      <div className="cc-center">
        <button className="card back" disabled={!myTurn || s.drawnId !== null} onClick={() => onMove({ t: 'draw' })}>
          <span className="big">Draw</span>
          <small>{s.draw.length}</small>
        </button>
        <div className={`card c-${t.c === 'w' ? s.color : t.c} ${t.c === 'w' ? 'wild-played' : ''}`}><Face card={t} /></div>
        <div className="now-color">
          <span className={`dot c-${s.color}`} />
          {COLOR_NAMES[s.color]}
        </div>
      </div>

      <div className="action-row">
        {myTurn && s.drawnId !== null && (
          <button className="btn" onClick={() => onMove({ t: 'pass' })}>Keep it & pass</button>
        )}
        {myTurn && s.drawnId === null && !hand.some((c) => playable(s, c)) && <span className="hint">No match — tap Draw</span>}
      </div>

      <div className="hand">
        {hand.map((c) => {
          const can = myTurn && playable(s, c) && (s.drawnId === null || s.drawnId === c.id);
          return (
            <button
              key={c.id}
              className={`card c-${c.c} ${can ? 'playable' : ''} ${s.drawnId === c.id ? 'drawn' : ''}`}
              disabled={!can}
              onClick={() => (c.c === 'w' ? setWildFor(c.id) : onMove({ t: 'play', id: c.id }))}
            >
              <Face card={c} />
            </button>
          );
        })}
      </div>

      {wildFor !== null && (
        <div className="sheet" onClick={() => setWildFor(null)}>
          <div className="sheet-body" onClick={(e) => e.stopPropagation()}>
            <h3>Pick a color</h3>
            <div className="color-pick">
              {COLORS.map((c) => (
                <button key={c} className={`swatch c-${c}`} onClick={() => { onMove({ t: 'play', id: wildFor, color: c }); setWildFor(null); }}>
                  {COLOR_NAMES[c]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
