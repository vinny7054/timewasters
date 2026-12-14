import { useState } from 'react';
import type { PCard } from '../../lib/cards';
import { PlayingCard } from '../../ui/PlayingCard';
import type { ViewProps } from '../types';
import { TARGET, current, val, type Move, type State } from './logic';

const key = (c: PCard) => `${c.s}-${c.r}`;
const sortCards = (cards: PCard[]) => [...cards].sort((a, b) => a.r - b.r || a.s - b.s);

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [sel, setSel] = useState<string[]>([]);
  const opp = 1 - seat;
  const myTurn = current(s) === seat && !s.over;

  const toggle = (c: PCard) => setSel((x) => (x.includes(key(c)) ? x.filter((k) => k !== key(c)) : x.length < 2 ? [...x, key(c)] : x));

  return (
    <div className="crib sol" data-cols="7">
      <div className="track">
        {[seat, opp].map((p) => (
          <div key={p} className="track-row">
            <span>{p === seat ? 'You' : s.names[p]}{p === s.dealer ? ' · dealer' : ''}</span>
            <div className="crib-bar"><i style={{ width: `${(s.scores[p] / TARGET) * 100}%` }} className={p === seat ? 'me' : ''} /></div>
            <b>{s.scores[p]}</b>
          </div>
        ))}
      </div>

      <div className="opp-row">
        <span>{s.names[opp]}</span>
        <div className="fan">{(s.phase === 'peg' ? s.peg.left[opp] : s.hands[opp]).map((_, k) => <i key={k} />)}</div>
        <span className="hint">crib: {s.crib.length}</span>
      </div>

      {s.phase === 'discard' && (
        <>
          <p className="hint center-text">{myTurn ? `Choose 2 cards for ${s.dealer === seat ? 'your' : `${s.names[s.dealer]}’s`} crib` : 'Waiting…'}</p>
          <div className="gin-hand mine">
            {sortCards(s.hands[seat]).map((c) => (
              <PlayingCard key={key(c)} card={c} sel={sel.includes(key(c))} onClick={myTurn ? () => toggle(c) : undefined} />
            ))}
          </div>
          <div className="row center-row">
            <button className="btn primary" disabled={!myTurn || sel.length !== 2} onClick={() => {
              onMove({ t: 'discard', cards: sel.map((k) => { const [su, r] = k.split('-').map(Number); return { s: su, r }; }) });
              setSel([]);
            }}>Put in crib</button>
          </div>
        </>
      )}

      {s.phase === 'peg' && (
        <>
          <div className="peg-area">
            <div className="starter"><small>Starter</small><PlayingCard card={s.starter} /></div>
            <div className="peg-seq">
              {s.peg.seq.map((c, i) => <PlayingCard key={i} card={c} />)}
            </div>
            <div className="count"><small>Count</small><b>{s.peg.count}</b></div>
          </div>
          <div className="gin-hand mine">
            {sortCards(s.peg.left[seat]).map((c) => {
              const ok = myTurn && s.peg.count + val(c) <= 31;
              return <PlayingCard key={key(c)} card={c} dim={myTurn && !ok} onClick={ok ? () => onMove({ t: 'play', card: { s: c.s, r: c.r } }) : undefined} />;
            })}
          </div>
          <p className="hint center-text">{myTurn ? 'Play a card — the count can’t go over 31' : `${s.names[s.peg.turn]} is playing…`}</p>
        </>
      )}

      {s.phase === 'show' && (
        <div className="panel">
          <div className="starter-inline"><small>Starter</small><PlayingCard card={s.starter} /></div>
          {s.show.map((l, i) => {
            const cards = i === 2 ? s.crib : i === 0 ? s.hands[1 - s.dealer] : s.hands[s.dealer];
            return (
              <div key={i} className="show-line">
                <div className="show-head"><b>{l.who}</b><span>+{l.points}</span></div>
                <div className="gin-hand">{sortCards(cards).map((c) => <PlayingCard key={key(c)} card={c} />)}</div>
                <p className="hint">{l.detail}</p>
              </div>
            );
          })}
          {!s.over && <button className="btn primary wide" onClick={() => onMove({ t: 'next' })}>Next hand</button>}
        </div>
      )}
    </div>
  );
}
