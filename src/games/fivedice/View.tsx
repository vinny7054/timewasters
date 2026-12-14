import type { ViewProps } from '../types';
import { CATS, total, upper, value, type Move, type State } from './logic';

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function Die({ v, held, onClick }: { v: number; held: boolean; onClick?: () => void }) {
  return (
    <button className={`die ${held ? 'held' : ''}`} onClick={onClick} disabled={!onClick}>
      {Array.from({ length: 9 }, (_, k) => <i key={k} className={PIPS[v].includes(k) ? 'on' : ''} />)}
    </button>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const myTurn = s.turn === seat && !s.over;
  const canHold = myTurn && s.rolls > 0 && s.rolls < 3;
  const viewSeat = myTurn ? seat : s.turn;

  return (
    <div className="fd">
      <div className="fd-dice">
        {s.dice.map((d, i) => (
          <Die key={i} v={d} held={s.held[i] && s.rolls > 0} onClick={canHold ? () => onMove({ t: 'hold', held: s.held.map((h, k) => (k === i ? !h : h)) }) : undefined} />
        ))}
      </div>
      <div className="fd-actions">
        <button className="btn primary" disabled={!myTurn || s.rolls >= 3} onClick={() => onMove({ t: 'roll' })}>
          {s.rolls === 0 ? 'Roll' : `Roll again (${3 - s.rolls} left)`}
        </button>
        {canHold && <span className="hint">Tap dice to keep them</span>}
      </div>
      <table className="fd-card">
        <thead>
          <tr><th />{s.names.map((n, i) => <th key={i} className={i === s.turn ? 'now' : ''}>{i === seat ? 'You' : n}</th>)}</tr>
        </thead>
        <tbody>
          {CATS.map((c, cat) => (
            <tr key={c} className={cat === 6 ? 'gap' : ''}>
              <td>{c}</td>
              {s.cards.map((card, p) => {
                const open = card[cat] === null;
                const preview = p === viewSeat && open && s.rolls > 0;
                return (
                  <td key={p}>
                    {open ? (
                      preview && p === seat && myTurn ? (
                        <button className="fd-pick" onClick={() => onMove({ t: 'score', cat })}>{value(s.dice, cat)}</button>
                      ) : preview ? <span className="muted">{value(s.dice, cat)}</span> : ''
                    ) : card[cat]}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr className="gap"><td>Upper bonus (63+)</td>{s.cards.map((card, p) => <td key={p}>{upper(card) >= 63 ? 35 : `${upper(card)}/63`}</td>)}</tr>
          <tr><td>Five Dice bonus</td>{s.bonus.map((b, p) => <td key={p}>{b || ''}</td>)}</tr>
          <tr className="total"><td>Total</td>{s.names.map((_, p) => <td key={p}>{total(s, p)}</td>)}</tr>
        </tbody>
      </table>
    </div>
  );
}
