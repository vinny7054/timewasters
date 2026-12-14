import { top } from '../../lib/cards';
import { PlayingCard } from '../../ui/PlayingCard';
import type { ViewProps } from '../types';
import { playable, type Move, type State } from './logic';

export function View({ state: s, onMove }: ViewProps<State, Move>) {
  return (
    <div className="sol" data-cols="7">
      <div className="sol-tab">
        {s.tab.map((col, i) => (
          <div key={i} className="col">
            {col.length === 0 && <PlayingCard card={null} />}
            {col.map((c, idx) => {
              const last = idx === col.length - 1;
              return <PlayingCard key={idx} card={c} dim={last && !playable(s, i)} onClick={last && playable(s, i) ? () => onMove({ t: 'play', col: i }) : undefined} />;
            })}
          </div>
        ))}
      </div>
      <div className="sol-bottom">
        <PlayingCard card={s.stock.length ? { ...s.stock[0], up: false } : null} label={String(s.stock.length)} onClick={s.stock.length ? () => onMove({ t: 'draw' }) : undefined} />
        <PlayingCard card={top(s.waste)} />
        <span className="hint">Play a bottom card one higher or lower than the pile. No wrapping from K to A.</span>
      </div>
    </div>
  );
}
