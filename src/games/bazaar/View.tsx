import { useState } from 'react';
import type { ViewProps } from '../types';
import { GOODS, PRECIOUS, current, type Good, type Move, type State } from './logic';

export const ICON: Record<Good, string> = { ruby: '💎', gold: '🪙', silver: '🥈', silk: '🧣', spice: '🌶️', leather: '👜', camel: '🐪' };

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [mkt, setMkt] = useState<number[]>([]);
  const [hnd, setHnd] = useState<number[]>([]);
  const [camels, setCamels] = useState(0);
  const r = s.round;
  const opp = 1 - seat;
  const myTurn = current(s) === seat && !s.between && !s.over;
  const hand = r.hands[seat];
  const reset = () => { setMkt([]); setHnd([]); setCamels(0); };
  const toggle = (list: number[], set: (x: number[]) => void, i: number) => set(list.includes(i) ? list.filter((x) => x !== i) : [...list, i]);
  const act = (m: Move) => { onMove(m); reset(); };

  const handGoods = hnd.map((i) => hand[i]);
  const sellGood = handGoods.length && handGoods.every((g) => g === handGoods[0]) ? handGoods[0] : null;
  const canSell = !!sellGood && mkt.length === 0 && (!PRECIOUS.includes(sellGood) || handGoods.length >= 2);
  const takeOne = mkt.length === 1 && hnd.length === 0 && camels === 0 && r.market[mkt[0]] !== 'camel' && hand.length < 7;
  const canSwap = mkt.length >= 2 && mkt.length === hnd.length + camels && mkt.every((i) => r.market[i] !== 'camel');
  const marketCamels = r.market.filter((g) => g === 'camel').length;

  if (s.between) {
    return (
      <div className="panel center">
        <h3>{s.between}</h3>
        <p>Rounds won: {s.names[seat]} {s.seals[seat]} · {s.names[opp]} {s.seals[opp]}</p>
        <button className="btn primary" onClick={() => onMove({ t: 'next' })}>Next round</button>
      </div>
    );
  }

  return (
    <div className="bz">
      <div className="score-strip">
        <span>You <b>{r.points[seat]}</b> · 🏅{s.seals[seat]}</span>
        <span className="hint">round {s.roundNo} · deck {r.deck.length}</span>
        <span>{s.names[opp]} 🏅{s.seals[opp]}</span>
      </div>
      <div className="bz-tokens">
        {GOODS.map((g) => (
          <span key={g} className={r.tokens[g].length ? '' : 'gone'}>{ICON[g]} <b>{r.tokens[g][0] ?? '–'}</b><small>×{r.tokens[g].length}</small></span>
        ))}
      </div>
      <div className="opp-row">
        <span>{s.names[opp]}</span>
        <span>✋ {r.hands[opp].length}</span>
        <span>🐪 {r.herds[opp]}</span>
      </div>
      <div className="bz-market">
        {r.market.map((g, i) => (
          <button key={i} className={`good g-${g} ${mkt.includes(i) ? 'sel' : ''}`} disabled={!myTurn} onClick={() => toggle(mkt, setMkt, i)}>
            <span>{ICON[g]}</span><small>{g}</small>
          </button>
        ))}
      </div>
      <p className="hint center-text">Market</p>
      <div className="bz-hand">
        {hand.map((g, i) => (
          <button key={i} className={`good g-${g} ${hnd.includes(i) ? 'sel' : ''}`} disabled={!myTurn} onClick={() => toggle(hnd, setHnd, i)}>
            <span>{ICON[g]}</span><small>{g}</small>
          </button>
        ))}
        <div className="herd">
          🐪 {r.herds[seat]}
          {myTurn && mkt.length >= 2 && (
            <span className="stepper">
              <button onClick={() => setCamels(Math.max(0, camels - 1))}>−</button>
              <b>{camels}</b>
              <button onClick={() => setCamels(Math.min(r.herds[seat], camels + 1))}>+</button>
            </span>
          )}
        </div>
      </div>
      {myTurn && (
        <div className="row center-row bz-actions">
          <button className="btn" disabled={!takeOne} onClick={() => act({ t: 'take', i: mkt[0] })}>Take</button>
          <button className="btn" disabled={!marketCamels} onClick={() => act({ t: 'camels' })}>Take {marketCamels} 🐪</button>
          <button className="btn primary" disabled={!canSell} onClick={() => act({ t: 'sell', good: sellGood!, n: handGoods.length })}>Sell {handGoods.length || ''}</button>
          <button className="btn" disabled={!canSwap} onClick={() => act({ t: 'swap', take: mkt, give: hnd, camels })}>Exchange</button>
        </div>
      )}
      <p className="hint center-text">
        {myTurn ? 'Select cards, then choose an action. Exchange: pick 2+ market cards and the same number of your cards and/or camels.' : `${s.names[s.turn]} is trading…`}
      </p>
    </div>
  );
}
