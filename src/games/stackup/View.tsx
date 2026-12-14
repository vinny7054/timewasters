import { useState } from 'react';
import type { ViewProps } from '../types';
import { fits, label, need, sourceCard, type Move, type Source, type State } from './logic';

function Pip({ card, small }: { card: number | undefined; small?: boolean }) {
  if (card === undefined) return <div className={`su-card empty ${small ? 'small' : ''}`} />;
  return <div className={`su-card v${card} ${small ? 'small' : ''}`}>{label(card)}</div>;
}

const same = (a: Source | null, b: Source) =>
  !!a && a.from === b.from && ('idx' in a ? a.idx : -1) === ('idx' in b ? b.idx : -1);

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [sel, setSel] = useState<Source | null>(null);
  const myTurn = s.turn === seat && s.winner === null;
  const selCard = sel ? sourceCard(s, seat, sel) : undefined;
  const others = s.names.map((_, i) => (seat + 1 + i) % s.names.length).slice(0, -1);

  const pick = (src: Source) => {
    if (!myTurn) return;
    setSel(same(sel, src) ? null : src);
  };
  const play = (pile: number) => {
    if (!sel || selCard === undefined || !fits(selCard, s.build[pile])) return;
    onMove({ t: 'play', pile, ...sel } as Move);
    setSel(null);
  };
  const tapDiscard = (pile: number) => {
    if (!myTurn) return;
    if (sel?.from === 'hand') {
      onMove({ t: 'discard', idx: sel.idx, pile });
      setSel(null);
    } else if (s.discards[seat][pile].length) {
      pick({ from: 'discard', idx: pile });
    }
  };

  return (
    <div className="su">
      {others.map((i) => (
        <div key={i} className={`su-opp ${s.turn === i ? 'active' : ''}`}>
          <div className="su-opp-head"><span>{s.names[i]}</span><span>{s.stock[i].length} left</span></div>
          <div className="su-row">
            <div className="su-stock small"><Pip card={s.stock[i].at(-1)} small /></div>
            {s.discards[i].map((d, k) => <Pip key={k} card={d.at(-1)} small />)}
          </div>
        </div>
      ))}

      <div className="su-build">
        {s.build.map((pile, i) => {
          const ok = selCard !== undefined && fits(selCard, pile);
          return (
            <button key={i} className={`su-pile ${ok ? 'target' : ''}`} onClick={() => play(i)} disabled={!ok}>
              <Pip card={pile.length ? pile.length : undefined} />
              <small>next {need(pile)}</small>
            </button>
          );
        })}
      </div>
      <div className="su-drawinfo">Draw pile: {s.draw.length}</div>

      <div className={`su-me ${myTurn ? 'active' : ''}`}>
        <div className="su-row">
          <button className={`su-stock ${same(sel, { from: 'stock' }) ? 'sel' : ''}`} onClick={() => pick({ from: 'stock' })} disabled={!myTurn}>
            <Pip card={s.stock[seat].at(-1)} />
            <small>Stock · {s.stock[seat].length}</small>
          </button>
          <div className="su-discards">
            {s.discards[seat].map((d, i) => (
              <button
                key={i}
                className={`su-dpile ${same(sel, { from: 'discard', idx: i }) ? 'sel' : ''} ${sel?.from === 'hand' ? 'target' : ''}`}
                onClick={() => tapDiscard(i)}
                disabled={!myTurn}
              >
                <Pip card={d.at(-1)} />
                <small>{d.length ? `${d.length}` : 'discard'}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="su-hand">
          {s.hands[seat].map((c, i) => (
            <button key={i} className={`su-hcard ${same(sel, { from: 'hand', idx: i }) ? 'sel' : ''}`} onClick={() => pick({ from: 'hand', idx: i })} disabled={!myTurn}>
              <Pip card={c} />
            </button>
          ))}
        </div>
        <p className="hint">
          {!myTurn ? 'Waiting…' : sel ? (sel.from === 'hand' ? 'Tap a glowing build pile to play, or one of your discard piles to end your turn.' : 'Tap a glowing build pile.') : 'Tap a card, then where it goes. End your turn by discarding a hand card.'}
        </p>
      </div>
    </div>
  );
}
