import { useState } from 'react';
import { PlayingCard } from '../../ui/PlayingCard';
import type { ViewProps } from '../types';
import { canMove, movableRun, type Move, type State } from './logic';

export function View({ state: s, onMove }: ViewProps<State, Move>) {
  const [sel, setSel] = useState<{ i: number; idx: number } | null>(null);

  const tapColumn = (i: number, idx: number) => {
    if (sel && sel.i !== i && canMove(s, sel, i)) {
      onMove({ t: 'move', from: sel, to: i });
      setSel(null);
    } else if (movableRun(s.tab[i], idx) && !(sel?.i === i && sel.idx === idx)) {
      setSel({ i, idx });
    } else {
      setSel(null);
    }
  };

  const best = (from: { i: number; idx: number }) => {
    const card = s.tab[from.i][from.idx];
    const targets = s.tab.map((_, t) => t).filter((t) => canMove(s, from, t));
    return targets.find((t) => s.tab[t].at(-1)?.s === card.s) ?? targets.find((t) => s.tab[t].length) ?? targets[0];
  };

  return (
    <div className="sol" data-cols="10">
      <div className="sol-tab">
        {s.tab.map((col, i) => (
          <div key={i} className="col">
            {col.length === 0 && <PlayingCard card={null} onClick={() => tapColumn(i, 0)} />}
            {col.map((c, idx) => (
              <PlayingCard
                key={idx}
                card={c}
                sel={sel?.i === i && idx >= sel.idx}
                onClick={c.up ? () => {
                  if (sel?.i === i && sel.idx === idx) {
                    const t = best(sel);
                    if (t !== undefined) { onMove({ t: 'move', from: sel, to: t }); setSel(null); return; }
                  }
                  tapColumn(i, idx);
                } : undefined}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="sol-tools">
        <button className="btn" disabled={s.stock.length < 10 || s.tab.some((c) => !c.length)} onClick={() => { onMove({ t: 'deal' }); setSel(null); }}>
          Deal ({s.stock.length / 10} left)
        </button>
        <span className="hint">Tap a run, then a column. Tap twice to auto-move. Every column needs a card before dealing.</span>
      </div>
    </div>
  );
}
