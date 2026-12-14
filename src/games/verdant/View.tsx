import { useState } from 'react';
import type { ViewProps } from '../types';
import { CREATURES, type Creature, type Need } from './creatures';
import { CELLS, MAX_HELD, active, canAttract, canPlace, emptyCells, score, type Board, type Held, type Move, type State, type Token } from './logic';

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

const NEED_TOKEN: Record<Need, [Token, number]> = {
  water: ['water', 1], field: ['field', 1], leaf: ['leaf', 1], tree2: ['leaf', 2], tree3: ['leaf', 3],
  stone: ['stone', 1], stone2: ['stone', 2], stone3: ['stone', 3], roof: ['roof', 1], house: ['roof', 2],
};

function Pattern({ c }: { c: Creature }) {
  const s = 9;
  const pts = c.pattern.map(([q, r]) => [s * SQ3 * (q + r / 2), s * 1.5 * r]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const pad = s + 2;
  const vb = `${Math.min(...xs) - pad} ${Math.min(...ys) - pad} ${Math.max(...xs) - Math.min(...xs) + pad * 2} ${Math.max(...ys) - Math.min(...ys) + pad * 2}`;
  return (
    <svg className="pattern" viewBox={vb}>
      {c.pattern.map(([, , need], k) => {
        const [t, h] = NEED_TOKEN[need];
        const [x, y] = pts[k];
        return (
          <g key={k}>
            <polygon points={hexPoints(x, y, s - 0.5)} className={`t-${t}`} />
            {h > 1 && <text x={x} y={y + 3.5}>{h}</text>}
            {k === 0 && <circle cx={x} cy={y} r={s} className="anchor" />}
          </g>
        );
      })}
    </svg>
  );
}

function CreatureCard({ c, held, sel, onClick }: { c: Creature; held?: Held; sel?: boolean; onClick?: () => void }) {
  const placed = held?.cells.length ?? 0;
  return (
    <button className={`creature ${sel ? 'sel' : ''} ${held && placed === c.points.length ? 'done' : ''}`} onClick={onClick} disabled={!onClick}>
      <span className="cr-head"><span className="cr-emoji">{c.emoji}</span>{c.name}</span>
      <Pattern c={c} />
      <span className="cr-track">
        {c.points.map((p, i) => <span key={i} className={i < placed ? 'hit' : ''}>{p}</span>)}
      </span>
    </button>
  );
}

function HexBoard({ board, token, onCell, markers, attractable }: { board: Board; token: Token | null; onCell?: (i: number) => void; markers: Map<number, string>; attractable?: (i: number) => boolean }) {
  const w = SIZE * SQ3 * 5 + 4;
  const h = SIZE * 1.5 * 4 + SIZE * 2 + 4;
  return (
    <svg className="hexboard" viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`}>
      {CELLS.map(([q, r], i) => {
        const x = SIZE * SQ3 * (q + r / 2);
        const y = SIZE * 1.5 * r;
        const stack = board[i];
        const ok = !!onCell && (attractable ? attractable(i) : !!token && canPlace(stack, token));
        return (
          <g key={i} className={`cell ${ok ? 'ok' : ''}`} onClick={ok ? () => onCell!(i) : undefined}>
            <polygon points={hexPoints(x, y, SIZE - 1.5)} />
            {stack.map((t, k) => (
              <circle key={k} cx={x} cy={y} r={SIZE * (0.78 - k * 0.22)} className={`t-${t}`} />
            ))}
            {stack.length > 1 && <text x={x + SIZE * 0.5} y={y + SIZE * 0.62}>{stack.length}</text>}
            {markers.has(i) && <text className="marker" x={x} y={y + 7}>{markers.get(i)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export function View({ state: s, seat, onMove }: ViewProps<State, Move>) {
  const [viewing, setViewing] = useState(seat);
  const [tokIdx, setTokIdx] = useState(0);
  const [heldSel, setHeldSel] = useState<number | null>(null);
  const [showRules, setShowRules] = useState(false);
  const myTurn = s.turn === seat && !s.over;
  const placing = myTurn && s.pending.length > 0;
  const tIdx = Math.min(tokIdx, s.pending.length - 1);
  const token = placing && heldSel === null ? s.pending[tIdx] : null;
  const board = s.boards[viewing];
  const held = s.held[viewing];
  const sc = score(board, held);
  const markers = new Map(held.flatMap((h) => h.cells.map((c) => [c, CREATURES[h.card].emoji] as [number, string])));
  const canTakeCard = myTurn && !s.tookCard && active(s.held[seat]).length < MAX_HELD;
  const attracting = myTurn && viewing === seat && heldSel !== null;

  const onCell = (cell: number) => {
    if (attracting) {
      onMove({ t: 'creature', held: heldSel!, cell });
      setHeldSel(null);
    } else {
      onMove({ t: 'place', token: tIdx, cell });
      setTokIdx(0);
    }
  };

  return (
    <div className="vd">
      <div className="vd-market">
        {s.market.map((slot, i) => (
          <button key={i} className="vd-slot" disabled={!myTurn || s.tookTokens || !slot.length} onClick={() => { onMove({ t: 'take', slot: i }); setTokIdx(0); setViewing(seat); }}>
            {slot.map((t, k) => <span key={k} className={`tok t-${t}`} />)}
          </button>
        ))}
      </div>

      <div className="cr-row">
        {s.creatures.map((id) => (
          <CreatureCard key={id} c={CREATURES[id]} onClick={canTakeCard ? () => onMove({ t: 'card', id }) : undefined} />
        ))}
      </div>

      <div className="vd-pending">
        {placing ? (
          <>
            <span>Place:</span>
            {s.pending.map((t, i) => <TokenDot key={i} t={t} sel={heldSel === null && i === tIdx} onClick={() => { setTokIdx(i); setHeldSel(null); }} />)}
            <span className="hint">{token && NAMES[token]}</span>
          </>
        ) : myTurn && s.tookTokens ? (
          <button className="btn primary" onClick={() => { onMove({ t: 'end' }); setHeldSel(null); }}>End turn</button>
        ) : (
          <span className="hint">{myTurn ? 'Take 3 tokens from the market' + (canTakeCard ? ' — and up to 1 creature card' : '') : s.over ? '' : `${s.names[s.turn]} is playing…`}</span>
        )}
      </div>

      {s.names.length > 1 && (
        <div className="tabs">
          {s.names.map((n, i) => (
            <button key={i} className={viewing === i ? 'on' : ''} onClick={() => setViewing(i)}>
              {i === seat ? 'My land' : n} · {score(s.boards[i], s.held[i]).total}
            </button>
          ))}
        </div>
      )}

      <HexBoard
        board={board}
        markers={markers}
        token={viewing === seat ? token : null}
        attractable={attracting ? (cell) => canAttract(s, seat, heldSel!, cell) : undefined}
        onCell={viewing === seat && myTurn ? onCell : undefined}
      />

      {held.length > 0 && (
        <>
          <p className="hint cr-hint">{viewing === seat && myTurn ? (heldSel === null ? 'Tap one of your creatures, then a glowing space to place it.' : 'Tap a glowing space — the circled spot in the pattern is where the creature goes.') : 'Creatures'}</p>
          <div className="cr-row">
            {held.map((h, i) => (
              <CreatureCard
                key={i}
                c={CREATURES[h.card]}
                held={h}
                sel={heldSel === i && viewing === seat}
                onClick={viewing === seat && myTurn && h.cells.length < CREATURES[h.card].points.length ? () => setHeldSel(heldSel === i ? null : i) : undefined}
              />
            ))}
          </div>
        </>
      )}

      <div className="vd-score">
        <span>🌳 {sc.groves}</span><span>⛰️ {sc.peaks}</span><span>🌾 {sc.meadows}</span><span>🏠 {sc.houses}</span><span>🌊 {sc.river}</span><span>🐾 {sc.creatures}</span>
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
          <li><b>🐾 Creatures</b> — Take up to 1 card per turn (4 unfinished at most). When your land matches its pattern (any rotation), place the creature on the circled spot. Each space holds one creature. You score the last number you reached on each card. Small numbers on a pattern mean stack height.</li>
          <li>Water and fields go on empty spaces only. Leaves and roofs end a stack. Game ends after the round when someone has 2 or fewer empty spaces.</li>
        </ul>
      )}
    </div>
  );
}

