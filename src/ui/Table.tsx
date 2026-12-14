import type { GameDef } from '../games/types';

interface Props {
  def: GameDef;
  state: any;
  seat: number;
  onMove: (move: any) => void;
  onExit: () => void;
  onRematch?: () => void;
  subtitle?: string;
}

export function Table({ def, state, seat, onMove, onExit, onRematch, subtitle }: Props) {
  const winners = def.winners(state);
  const turn = def.current(state);
  const status = winners
    ? winners.includes(seat) ? (winners.length > 1 ? 'It’s a tie!' : 'You win! 🎉') : `${winners.map((w) => state.names[w]).join(' & ')} wins`
    : turn === seat ? 'Your turn' : `${state.names[turn]}’s turn`;

  return (
    <div className="table" style={{ '--accent': def.accent } as React.CSSProperties}>
      <header className="bar">
        <button className="icon-btn" onClick={onExit} aria-label="Back">‹</button>
        <div className="bar-title">
          <h1>{def.name}</h1>
          {subtitle && <small>{subtitle}</small>}
        </div>
        <span className={`turn ${turn === seat && !winners ? 'mine' : ''}`}>{status}</span>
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
