import { useState } from 'react';
import type { ViewProps } from '../types';
import { CARDS, PROGRESS, RES_ICON, SYM_ICON, WONDERS, type Card } from './data';
import { accessible, cardCost, civilScore, current, discardValue, fixedProduction, symbols, wonderCost, type Move, type State } from './logic';

const res = (r: string) => [...r].map((x) => RES_ICON[x]).join('');

export function describe(c: Card): string {
  const parts: string[] = [];
  if (c.prod) parts.push(res(c.prod));
  if (c.choice) parts.push(`${[...c.choice].map((x) => RES_ICON[x]).join('/')}`);
  if (c.fix) parts.push(`${res(c.fix)} cost 1`);
  if (c.vp) parts.push(`${c.vp}★`);
  if (c.shields) parts.push(`⚔${c.shields}`);
  if (c.sym) parts.push(SYM_ICON[c.sym]);
  if (c.gain) parts.push(`+${c.gain}🪙`);
  if (c.per) parts.push(`🪙${c.perCoins}/${c.per}`);
  if (c.guild) parts.push(`★/${c.guild}`);
  return parts.join(' ');
}

const costText = (c: { coins?: number; res: string }) => [c.coins ? `${c.coins}🪙` : '', res(c.res)].filter(Boolean).join(' ') || 'free';

function City({ s, p, me }: { s: State; p: number; me: boolean }) {
  const city = s.cities[p];
  const prod = fixedProduction(city);
  const syms = symbols(city);
  return (
    <div className={`ra-city ${current(s) === p ? 'now' : ''}`}>
      <div className="ra-city-head"><b>{me ? 'You' : s.names[p]}</b><span>🪙{city.coins}</span><span>★{civilScore(s, p).total}</span></div>
      <div className="ra-prod">
        {Object.entries(prod).map(([r, n]) => <span key={r} className={n ? '' : 'zero'}>{RES_ICON[r]}{n}</span>)}
        <span>{syms.map((x, i) => <i key={i}>{SYM_ICON[x]}</i>)}</span>
      </div>
      <div className="ra-wonders">
        {city.wonders.map((w) => <span key={w.id} className={w.built ? 'built' : ''}>{WONDERS[w.id].name}</span>)}
        {city.progress.map((pr) => <span key={pr} className="prog">{pr}</span>)}
      </div>
    </div>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [pick, setPick] = useState<number | null>(null);
  const opp = 1 - seat;
  const myTurn = current(s) === seat && !s.over;
  const city = s.cities[seat];
  const lead = seat === 0 ? s.conflict : -s.conflict;
  const card = pick !== null ? CARDS[s.layout[pick].card] : null;
  const act = (m: Move) => { onMove(m); setPick(null); };

  return (
    <div className="ra">
      <div className="ra-track">
        {Array.from({ length: 19 }, (_, k) => {
          const pos = k - 9;
          const mine = seat === 0 ? pos : -pos;
          return <span key={k} className={`${Math.abs(pos) >= 3 ? 'zone' : ''} ${Math.abs(pos) >= 6 ? 'zone2' : ''} ${mine === lead ? 'pawn' : ''}`}>{mine === lead ? '⚔' : ''}</span>;
        })}
      </div>
      <div className="ra-track-labels"><span>{s.names[opp]}’s capital</span><span>Age {'I'.repeat(s.age)}</span><span>Your capital</span></div>

      <City s={s} p={opp} me={false} />

      <div className="ra-layout" style={{ height: `calc(${4} * var(--rh) + var(--ch))` }}>
        {s.layout.map((sl, i) => {
          if (sl.taken) return null;
          const c = CARDS[sl.card];
          const open = accessible(s, i);
          return (
            <button
              key={i}
              className={`ra-card ${sl.up ? `c-${c.color}` : 'back'} ${open ? 'open' : ''}`}
              style={{ left: `calc(50% + ${sl.x} * (var(--cw) + 4px) - var(--cw) / 2)`, top: `calc(${sl.row} * var(--rh))` }}
              disabled={!open || !myTurn}
              onClick={() => setPick(i)}
            >
              {sl.up ? (
                <>
                  <span className="ra-name">{c.name}</span>
                  <span className="ra-eff">{describe(c)}</span>
                  <span className="ra-cost">{costText(c)}</span>
                </>
              ) : <span className="ra-name">Age {'I'.repeat(s.age)}</span>}
            </button>
          );
        })}
      </div>

      <City s={s} p={seat} me />
      <div className="ra-pool">
        {s.pool.map((p) => <span key={p} title={PROGRESS[p]}>{p}</span>)}
      </div>
      <p className="hint center-text">{myTurn ? 'Tap a bright card to build it, sell it, or use it for a wonder.' : s.over ? '' : `${s.names[current(s)]} is choosing…`}</p>

      {card && pick !== null && (
        <div className="sheet" onClick={() => setPick(null)}>
          <div className="sheet-body" onClick={(e) => e.stopPropagation()}>
            <h3>{card.name}</h3>
            <p className="hint">{card.color} · {describe(card)} · cost {costText(card)}</p>
            <div className="ra-options">
              {(() => {
                const cost = cardCost(s, seat, card);
                return <button className="btn primary" disabled={cost > city.coins} onClick={() => act({ t: 'build', slot: pick })}>Build · pay {cost}🪙</button>;
              })()}
              <button className="btn" onClick={() => act({ t: 'discard', slot: pick })}>Sell for {discardValue(s, seat)}🪙</button>
              {s.wondersBuilt < 7 && city.wonders.filter((w) => !w.built).map((w) => {
                const wd = WONDERS[w.id];
                const cost = wonderCost(s, seat, w.id);
                return (
                  <button key={w.id} className="btn" disabled={cost > city.coins} onClick={() => act({ t: 'wonder', slot: pick, wonder: w.id })}>
                    Wonder: {wd.name} · pay {cost}🪙
                    <small className="ra-wd">{wd.vp}★{wd.gain ? ` +${wd.gain}🪙` : ''}{wd.shields ? ` ⚔${wd.shields}` : ''}{wd.again ? ' · play again' : ''}{wd.choice ? ` · ${[...wd.choice].map((x) => RES_ICON[x]).join('/')}` : ''}{wd.oppLose ? ` · rival −${wd.oppLose}🪙` : ''}{wd.destroy ? ` · destroy ${wd.destroy}` : ''}{wd.progress ? ' · progress token' : ''} · needs {res(wd.res)}</small>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {s.pendingProgress === seat && (
        <div className="sheet">
          <div className="sheet-body">
            <h3>Science pair! Choose a progress token</h3>
            <div className="ra-options">
              {s.pool.map((p) => <button key={p} className="btn" onClick={() => onMove({ t: 'progress', id: p })}>{PROGRESS[p]}</button>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
