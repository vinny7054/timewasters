import { useState } from 'react';
import { top, type PCard } from '../../lib/cards';
import { PlayingCard } from '../../ui/PlayingCard';
import type { ViewProps } from '../types';
import { TARGET, arrange, sameCard, type Move, type State } from './logic';

function Group({ cards, tag }: { cards: PCard[]; tag?: string }) {
  return (
    <div className={`gin-group ${tag ?? ''}`}>
      {cards.map((c, i) => <PlayingCard key={i} card={c} />)}
    </div>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [sel, setSel] = useState<PCard | null>(null);
  const opp = 1 - seat;
  const myTurn = s.turn === seat && s.phase !== 'done' && !s.over;
  const hand = s.hands[seat];
  const { melds, loose, dead } = arrange(hand);
  const ordered = [...melds.flat(), ...loose.sort((a, b) => a.s - b.s || a.r - b.r)];
  const inMeld = new Set(melds.flat());
  const after = sel && s.phase === 'discard' ? arrange(hand.filter((c) => !sameCard(c, sel))).dead : null;

  const discard = (knock: boolean) => {
    if (!sel) return;
    onMove({ t: 'discard', card: { s: sel.s, r: sel.r }, knock });
    setSel(null);
  };

  return (
    <div className="gin sol" data-cols="8">
      <div className="score-strip">
        <span>{s.names[seat]} <b>{s.scores[seat]}</b></span>
        <span className="hint">to {TARGET}</span>
        <span>{s.names[opp]} <b>{s.scores[opp]}</b></span>
      </div>

      <div className="opp-row">
        <span>{s.names[opp]}</span>
        <div className="fan">{s.hands[opp].map((_, k) => <i key={k} />)}</div>
      </div>

      <div className="gin-mid">
        <PlayingCard card={{ s: 0, r: 1, up: false }} label={String(s.stock.length)} onClick={myTurn && s.phase === 'draw' ? () => onMove({ t: 'draw', from: 'stock' }) : undefined} />
        <PlayingCard card={top(s.discard) ?? null} onClick={myTurn && s.phase === 'draw' && s.discard.length ? () => onMove({ t: 'draw', from: 'discard' }) : undefined} className={myTurn && s.phase === 'draw' ? 'glow' : ''} />
      </div>

      {s.phase === 'done' && s.result ? (
        <div className="panel gin-result">
          <h3>{s.result.text}</h3>
          {[seat, opp].map((p) => (
            <div key={p}>
              <p className="hint">{s.names[p]}</p>
              <div className="gin-hand">
                {s.result!.melds[p].map((m, i) => <Group key={i} cards={m} tag="meld" />)}
                {s.result!.dead[p].length > 0 && <Group cards={s.result!.dead[p]} tag="dead" />}
              </div>
            </div>
          ))}
          {!s.over && <button className="btn primary wide" onClick={() => onMove({ t: 'next' })}>Next hand</button>}
        </div>
      ) : (
        <>
          <div className="gin-hand mine">
            {ordered.map((c, i) => (
              <PlayingCard
                key={i}
                card={c}
                sel={!!sel && sameCard(c, sel)}
                className={inMeld.has(c) ? 'in-meld' : ''}
                onClick={myTurn && s.phase === 'discard' ? () => setSel(sel && sameCard(c, sel) ? null : c) : undefined}
              />
            ))}
          </div>
          <p className="hint center-text">Deadwood {dead}{after !== null ? ` → ${after} after this discard` : ''} · melds are underlined</p>
          <div className="row center-row">
            {myTurn && s.phase === 'draw' && <span className="hint">Draw from the stock or take the discard</span>}
            {myTurn && s.phase === 'discard' && (
              <>
                <button className="btn" disabled={!sel} onClick={() => discard(false)}>Discard</button>
                <button className="btn primary" disabled={after === null || after > 10} onClick={() => discard(true)}>{after === 0 ? 'Gin!' : 'Knock'}</button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
