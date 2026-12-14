import { top } from '../../lib/cards';
import { PlayingCard } from '../../ui/PlayingCard';
import type { ViewProps } from '../types';
import { playable, rowOf, xOf, type Move, type State } from './logic';

export function View({ state: s, onMove }: ViewProps<State, Move>) {
  return (
    <div className="sol tp" data-cols="10">
      <div className="tp-layout">
        {s.peaks.map((c, i) =>
          c ? (
            <div key={i} className="tp-pos" style={{ left: `calc(${xOf(i)} * (var(--cw) + var(--gap)))`, top: `calc(${rowOf(i)} * var(--ch) * 0.5)` }}>
              <PlayingCard card={c} onClick={playable(s, i) ? () => onMove({ t: 'play', i }) : undefined} dim={c.up && !playable(s, i)} />
            </div>
          ) : null,
        )}
      </div>
      <div className="sol-bottom">
        <PlayingCard card={s.stock.length ? { ...s.stock[0], up: false } : null} label={String(s.stock.length)} onClick={s.stock.length ? () => onMove({ t: 'draw' }) : undefined} />
        <PlayingCard card={top(s.waste)} />
        <span className="hint">Tap a card one higher or lower than the pile. K and A connect. Streak: {s.streak}</span>
      </div>
    </div>
  );
}
