import { useState } from 'react';
import { gameById } from '../games';
import { createRoom, rememberRoom } from '../lib/online';
import type { Player } from '../lib/player';
import { savedLocal, startLocal } from './LocalGame';

interface Props {
  gameId: string;
  me: Player;
  onBack: () => void;
  onLocal: () => void;
  onRoom: (code: string) => void;
}

export function Lobby({ gameId, me, onBack, onLocal, onRoom }: Props) {
  const def = gameById(gameId);
  const [bots, setBots] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const maxBots = def.maxPlayers - 1;

  const create = async () => {
    setBusy(true);
    try {
      const room = await createRoom(def.id, def.maxPlayers, me);
      rememberRoom(room.code, def.id);
      onRoom(room.code);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="screen" style={{ '--accent': def.accent } as React.CSSProperties}>
      <header className="bar">
        <button className="icon-btn" onClick={onBack} aria-label="Back">‹</button>
        <div className="bar-title"><h1>{def.name}</h1><small>{def.maxPlayers === 1 ? 'solitaire' : def.minPlayers === def.maxPlayers ? `${def.maxPlayers} players` : `${def.minPlayers}–${def.maxPlayers} players`}</small></div>
      </header>

      <div className="panel">
        <h3>How to play</h3>
        <ul className="rules">{def.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>

      {def.maxPlayers === 1 ? (
        <div className="panel">
          <div className="row">
            <button className="btn primary" onClick={() => { startLocal(def.id, me.name, 0); onLocal(); }}>New game</button>
            {savedLocal(def.id) && <button className="btn" onClick={onLocal}>Continue</button>}
          </div>
        </div>
      ) : (<>
      <div className="panel">
        <h3>Play against bots</h3>
        {maxBots > 1 && (
          <div className="seg">
            {Array.from({ length: maxBots }, (_, i) => i + 1).map((n) => (
              <button key={n} className={bots === n ? 'on' : ''} onClick={() => setBots(n)}>{n} bot{n > 1 ? 's' : ''}</button>
            ))}
          </div>
        )}
        <div className="row">
          <button className="btn primary" onClick={() => { startLocal(def.id, me.name, Math.min(bots, maxBots)); onLocal(); }}>New game</button>
          {savedLocal(def.id) && <button className="btn" onClick={onLocal}>Continue</button>}
        </div>
      </div>

      <div className="panel">
        <h3>Play online</h3>
        <p className="hint">Create a room and send the code to the other player.</p>
        <button className="btn primary" disabled={busy} onClick={create}>{busy ? 'Creating…' : 'Create room'}</button>
        {error && <p className="error">{error}</p>}
      </div>
      </>)}
    </div>
  );
}
