import type { GameDef } from '../games/types';

interface Props {
  def: GameDef;
  state: any;
  seat: number;
  onMove: (move: any) => void;
  onExit: () => void;
  onRematch?: () => void;
  onUndo?: () => void;
  subtitle?: string;
}

export function Table({ def, state, seat, onMove, onExit, onRematch, onUndo, subtitle }: Props) {
  const winners = def.winners(state);
  const turn = def.current(state);
  const solo = state.names.length === 1;
  const status = winners
    ? winners.length === 0 ? 'No more moves' : solo ? 'Solved! 🎉' : winners.includes(seat) ? (winners.length > 1 ? 'It’s a tie!' : 'You win! 🎉') : `${winners.map((w) => state.names[w]).join(' & ')} wins`
    : solo ? '' : turn === seat ? 'Your turn' : `${state.names[turn]}’s turn`;

  return (
    <div className="table" style={{ '--accent': def.accent } as React.CSSProperties}>
      <header className="bar">
        <button className="icon-btn" onClick={onExit} aria-label="Back">‹</button>
        <div className="bar-title">
          <h1>{def.name}</h1>
          {subtitle && <small>{subtitle}</small>}
        </div>
        {onUndo && !winners && <button className="icon-btn" onClick={onUndo} aria-label="Undo">↶</button>}
        {status && <span className={`turn ${turn === seat && !winners && !solo ? 'mine' : ''}`}>{status}</span>}
      </header>
      <div className="log">{state.log}</div>
      <def.View state={state} seat={seat} onMove={onMove} />
      {winners && (
        <div className="result">
          <h2>{status}</h2>
          <div className="result-btns">
            {onRematch && <button className="btn primary" onClick={onRematch}>Play again</button>}
            <button className="btn" onClick={onExit}>Back</button>
          </div>
        </div>
      )}
    </div>
  );
}
