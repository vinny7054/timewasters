import { useState } from 'react';
import type { ViewProps } from '../types';
import { CELLS, canPlace, emptyCells, score, type Board, type Move, type State, type Token } from './logic';

const NAMES: Record<Token, string> = { water: 'Water', stone: 'Stone', trunk: 'Trunk', leaf: 'Leaves', field: 'Field', roof: 'Roof' };
const SIZE = 30;
const SQ3 = Math.sqrt(3);
const hexPoints = (x: number, y: number, r: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (60 * k - 30);
    return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

function TokenDot({ t, sel, onClick }: { t: Token; sel?: boolean; onClick?: () => void }) {
  return <button className={`tok t-${t} ${sel ? 'sel' : ''}`} onClick={onClick} disabled={!onClick} aria-label={NAMES[t]} />;
}

function HexBoard({ board, token, onCell }: { board: Board; token: Token | null; onCell?: (i: number) => void }) {
  const w = SIZE * SQ3 * 5 + 4;
  const h = SIZE * 1.5 * 4 + SIZE * 2 + 4;
  return (
    <svg className="hexboard" viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`}>
      {CELLS.map(([q, r], i) => {
        const x = SIZE * SQ3 * (q + r / 2);
        const y = SIZE * 1.5 * r;
        const stack = board[i];
        const ok = !!token && !!onCell && canPlace(stack, token);
        return (
          <g key={i} className={`cell ${ok ? 'ok' : ''}`} onClick={ok ? () => onCell!(i) : undefined}>
            <polygon points={hexPoints(x, y, SIZE - 1.5)} />
            {stack.map((t, k) => (
              <circle key={k} cx={x} cy={y} r={SIZE * (0.78 - k * 0.22)} className={`t-${t}`} />
            ))}
            {stack.length > 1 && <text x={x + SIZE * 0.5} y={y + SIZE * 0.62}>{stack.length}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [viewing, setViewing] = useState(seat);
  const [tokIdx, setTokIdx] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const myTurn = s.turn === seat && !s.over;
  const placing = myTurn && s.pending.length > 0;
  const token = placing ? s.pending[Math.min(tokIdx, s.pending.length - 1)] : null;
  const board = s.boards[viewing];
  const sc = score(board);

  return (
    <div className="vd">
      <div className="vd-market">
        {s.market.map((slot, i) => (
          <button key={i} className="vd-slot" disabled={!myTurn || s.pending.length > 0 || !slot.length} onClick={() => { onMove({ t: 'take', slot: i }); setTokIdx(0); setViewing(seat); }}>
            {slot.map((t, k) => <span key={k} className={`tok t-${t}`} />)}
          </button>
        ))}
      </div>

      <div className="vd-pending">
        {placing ? (
          <>
            <span>Place:</span>
            {s.pending.map((t, i) => <TokenDot key={i} t={t} sel={t === token && i === Math.min(tokIdx, s.pending.length - 1)} onClick={() => setTokIdx(i)} />)}
            <span className="hint">{token && NAMES[token]}</span>
          </>
        ) : (
          <span className="hint">{myTurn ? 'Take a set of 3 tokens from the market' : s.over ? '' : `${s.names[s.turn]} is playing…`}</span>
        )}
      </div>

      {s.names.length > 1 && (
        <div className="tabs">
          {s.names.map((n, i) => (
            <button key={i} className={viewing === i ? 'on' : ''} onClick={() => setViewing(i)}>
              {i === seat ? 'My land' : n} · {score(s.boards[i]).total}
            </button>
          ))}
        </div>
      )}

      <HexBoard board={board} token={viewing === seat ? token : null} onCell={(cell) => { onMove({ t: 'place', token: Math.min(tokIdx, s.pending.length - 1), cell }); setTokIdx(0); }} />

      <div className="vd-score">
        <span>🌳 {sc.groves}</span><span>⛰️ {sc.peaks}</span><span>🌾 {sc.meadows}</span><span>🏠 {sc.houses}</span><span>🌊 {sc.river}</span>
        <b>{sc.total}</b>
      </div>
      <div className="vd-foot">
        <span>{emptyCells(board)} empty · bag {s.bag.length}{s.lastRound ? ' · final round' : ''}</span>
        <button className="link" onClick={() => setShowRules(!showRules)}>{showRules ? 'Hide scoring' : 'Scoring'}</button>
      </div>
      {showRules && (
        <ul className="vd-rules">
          <li><b>🌳 Groves</b> — Leaves on top: alone 1, on 1 trunk 3, on 2 trunks 6.</li>
          <li><b>⛰️ Peaks</b> — Stone stacks touching another stone stack: 1 / 3 / 6 by height.</li>
          <li><b>🌾 Meadows</b> — Each patch of 2+ fields: size + 2.</li>
          <li><b>🏠 Houses</b> — Roof on a stone, trunk or roof, with 3+ different neighbors: 4.</li>
          <li><b>🌊 River</b> — Longest line of water: 2→2, 3→4, 4→7, 5→10, then +4 each.</li>
          <li>Water and fields go on empty spaces only. Leaves and roofs end a stack. Game ends after the round when someone has 2 or fewer empty spaces.</li>
        </ul>
      )}
    </div>
  );
}
