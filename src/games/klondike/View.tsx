import { useState } from 'react';
import { top } from '../../lib/cards';
import { PlayingCard } from '../../ui/PlayingCard';
import type { ViewProps } from '../types';
import { canMove, type From, type Move, type State, type To } from './logic';

const same = (a: From | null, b: From) => JSON.stringify(a) === JSON.stringify(b);

export function View({ state: s, onMove }: ViewProps<State, Move>) {
  const [sel, setSel] = useState<From | null>(null);

  const tryTo = (to: To) => {
    if (sel && canMove(s, sel, to)) {
      onMove({ t: 'move', from: sel, to });
      setSel(null);
      return true;
    }
    return false;
  };

  const pick = (from: From) => {
    if (same(sel, from)) {
      for (let f = 0; f < 4; f++) if (tryTo({ p: 'found', i: f })) return;
      setSel(null);
      return;
    }
    if (sel && from.p === 'tab' && tryTo({ p: 'tab', i: from.i })) return;
    if (sel && from.p === 'found' && tryTo({ p: 'found', i: from.i })) return;
    setSel(from);
  };

  return (
    <div className="sol" data-cols="7">
      <div className="sol-top">
        <PlayingCard card={s.stock.length ? s.stock[0] : null} label={s.stock.length ? '' : '↻'} onClick={() => { onMove({ t: 'draw' }); setSel(null); }} />
        <div className="waste-fan">
          {s.waste.slice(-(s.drawCount ?? 1)).map((c, k, arr) => (
            <PlayingCard key={k} card={c} sel={k === arr.length - 1 && sel?.p === 'waste'} onClick={k === arr.length - 1 ? () => pick({ p: 'waste' }) : undefined} />
          ))}
          {!s.waste.length && <PlayingCard card={null} />}
        </div>
        {s.found.map((f, i) => (
          <PlayingCard key={i} card={top(f) ?? null} label="A" sel={same(sel, { p: 'found', i })} onClick={() => (f.length ? pick({ p: 'found', i }) : tryTo({ p: 'found', i }))} />
        ))}
      </div>
      <div className="sol-tab">
        {s.tab.map((col, i) => (
          <div key={i} className="col">
            {col.length === 0 && <PlayingCard card={null} label="K" onClick={() => tryTo({ p: 'tab', i })} />}
            {col.map((c, idx) => (
              <PlayingCard
                key={idx}
                card={c}
                sel={sel?.p === 'tab' && sel.i === i && idx >= sel.idx}
                onClick={c.up ? () => pick({ p: 'tab', i, idx }) : undefined}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="sol-tools">
        <button className="btn" onClick={() => { onMove({ t: 'auto' }); setSel(null); }}>Auto to foundations</button>
        <span className="hint">Tap a card, then where it goes. Tap it twice to send it up.</span>
      </div>
    </div>
  );
}
