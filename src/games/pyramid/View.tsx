import { useState } from 'react';
import { top } from '../../lib/cards';
import { PlayingCard } from '../../ui/PlayingCard';
import type { ViewProps } from '../types';
import { canRemove, exposed, type Move, type Ref, type State } from './logic';

const same = (a: Ref | null, b: Ref) => JSON.stringify(a) === JSON.stringify(b);

export function View({ state: s, onMove }: ViewProps<State, Move>) {
  const [sel, setSel] = useState<Ref | null>(null);

  const tap = (ref: Ref) => {
    if (canRemove(s, ref)) {
      onMove({ t: 'remove', a: ref });
      setSel(null);
    } else if (sel && canRemove(s, sel, ref)) {
      onMove({ t: 'remove', a: sel, b: ref });
      setSel(null);
    } else {
      setSel(same(sel, ref) ? null : ref);
    }
  };

  return (
    <div className="sol pyr" data-cols="7">
      <div className="pyr-rows">
        {Array.from({ length: 7 }, (_, r) => (
          <div key={r} className="pyr-row">
            {Array.from({ length: r + 1 }, (_, k) => {
              const i = (r * (r + 1)) / 2 + k;
              const c = s.pyr[i];
              if (!c) return <span key={k} className="pc ghost" />;
              const open = exposed(s.pyr, i);
              return <PlayingCard key={k} card={c} dim={!open} sel={same(sel, { p: 'pyr', i })} onClick={open ? () => tap({ p: 'pyr', i }) : undefined} />;
            })}
          </div>
        ))}
      </div>
      <div className="sol-bottom">
        <PlayingCard
          card={s.stock.length ? { ...s.stock[0], up: false } : null}
          label={s.recycles && s.waste.length ? '↻' : ''}
          onClick={() => { onMove({ t: 'draw' }); setSel(null); }}
        />
        <PlayingCard card={top(s.waste) ?? null} sel={sel?.p === 'waste'} onClick={s.waste.length ? () => tap({ p: 'waste' }) : undefined} />
        <span className="hint">Pairs adding to 13 disappear. K = 13 on its own, Q = 12, J = 11, A = 1.</span>
      </div>
    </div>
  );
}
