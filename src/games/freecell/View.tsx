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
      for (let c = 0; c < 4; c++) if (tryTo({ p: 'cell', i: c })) return;
      setSel(null);
      return;
    }
    if (sel && from.p === 'tab' && tryTo({ p: 'tab', i: from.i })) return;
    setSel(from);
  };

  return (
    <div className="sol" data-cols="8">
      <div className="sol-top">
        {s.cells.map((c, i) => (
          <PlayingCard key={i} card={c} label="free" sel={same(sel, { p: 'cell', i })} onClick={() => (c ? pick({ p: 'cell', i }) : tryTo({ p: 'cell', i }))} />
        ))}
        {s.found.map((f, i) => (
          <PlayingCard key={`f${i}`} card={top(f) ?? null} label="A" onClick={() => tryTo({ p: 'found', i })} />
        ))}
      </div>
      <div className="sol-tab">
        {s.tab.map((col, i) => (
          <div key={i} className="col">
            {col.length === 0 && <PlayingCard card={null} onClick={() => tryTo({ p: 'tab', i })} />}
            {col.map((c, idx) => (
              <PlayingCard key={idx} card={c} sel={sel?.p === 'tab' && sel.i === i && idx >= sel.idx} onClick={() => pick({ p: 'tab', i, idx })} />
            ))}
          </div>
        ))}
      </div>
      <div className="sol-tools">
        <button className="btn" onClick={() => { onMove({ t: 'auto' }); setSel(null); }}>Auto to foundations</button>
        <span className="hint">Tap a card twice to send it up or to a free cell.</span>
      </div>
    </div>
  );
}
