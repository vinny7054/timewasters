import { useState } from 'react';
import type { ViewProps } from '../types';
import { COLORS, WAGER, canPlay, routeScore, total, type Card, type Move, type State } from './logic';

const Face = ({ c, sel, onClick, small }: { c: Card; sel?: boolean; onClick?: () => void; small?: boolean }) => (
  <button className={`xc x${c.c} ${sel ? 'sel' : ''} ${small ? 'small' : ''}`} onClick={onClick} disabled={!onClick}>
    {c.v === WAGER ? '★' : c.v}
  </button>
);

function Routes({ routes, mine }: { routes: Card[][]; mine?: boolean }) {
  return (
    <div className={`x-routes ${mine ? 'mine' : ''}`}>
      {routes.map((r, c) => (
        <div key={c} className="x-route">
          <span className={`x-head x${c}`}>{routeScore(r) || (r.length ? 0 : '')}</span>
          <div className="x-stack">{r.map((card) => <Face key={card.id} c={card} small />)}</div>
        </div>
      ))}
    </div>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [sel, setSel] = useState<number | null>(null);
  const opp = 1 - seat;
  const myTurn = s.turn === seat && !s.over;
  const hand = [...s.hands[seat]].sort((a, b) => a.c - b.c || a.v - b.v);
  const card = hand.find((c) => c.id === sel);

  return (
    <div className="xp">
      <div className="score-strip">
        <span>You <b>{total(s, seat)}</b></span>
        <span className="hint">deck {s.deck.length}</span>
        <span>{s.names[opp]} <b>{total(s, opp)}</b></span>
      </div>
      <Routes routes={s.routes[opp]} />
      <div className="x-piles">
        {s.piles.map((p, c) => {
          const t = p[p.length - 1];
          const can = myTurn && s.phase === 'draw' && !!t && c !== s.justDiscarded;
          return (
            <div key={c} className={`x-pile x${c} ${can ? 'can' : ''}`}>
              {t ? <Face c={t} onClick={can ? () => onMove({ t: 'draw', from: c }) : undefined} /> : <span className="x-empty">{COLORS[c]}</span>}
            </div>
          );
        })}
        <button className={`xc deck ${myTurn && s.phase === 'draw' ? 'can' : ''}`} disabled={!myTurn || s.phase !== 'draw'} onClick={() => onMove({ t: 'draw', from: -1 })}>
          {s.deck.length}
        </button>
      </div>
      <Routes routes={s.routes[seat]} mine />
      <div className="x-hand">
        {hand.map((c) => <Face key={c.id} c={c} sel={sel === c.id} onClick={myTurn && s.phase === 'play' ? () => setSel(sel === c.id ? null : c.id) : undefined} />)}
      </div>
      <div className="row center-row">
        {myTurn && s.phase === 'play' && (
          <>
            <button className="btn primary" disabled={!card || !canPlay(s.routes[seat][card.c], card)} onClick={() => { onMove({ t: 'play', id: sel! }); setSel(null); }}>Play to expedition</button>
            <button className="btn" disabled={!card} onClick={() => { onMove({ t: 'discard', id: sel! }); setSel(null); }}>Discard</button>
          </>
        )}
        {myTurn && s.phase === 'draw' && <span className="hint">Draw from the deck or take the top of a discard pile</span>}
        {!myTurn && !s.over && <span className="hint">{s.names[s.turn]} is thinking…</span>}
      </div>
    </div>
  );
}
