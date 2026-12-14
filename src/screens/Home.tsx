import { useState } from 'react';
import { GAMES, gameById } from '../games';
import { forgetRoom, recentRooms } from '../lib/online';
import { Gear } from '../ui/Gear';

const ART: Record<string, string> = { colorclash: '🃏', stackup: '🔢', verdant: '🌿' };

interface Props {
  name: string;
  onGame: (id: string) => void;
  onRoom: (code: string) => void;
  onSettings: () => void;
}

export function Home({ name, onGame, onRoom, onSettings }: Props) {
  const [code, setCode] = useState('');
  const [rooms, setRooms] = useState(recentRooms);

  return (
    <div className="screen">
      <header className="bar">
        <div className="bar-title"><h1 className="logo">Timewasters</h1><small>Hi {name}</small></div>
        <button className="icon-btn" onClick={onSettings} aria-label="Settings"><Gear /></button>
      </header>

      <div className="shelf">
        {GAMES.map((g) => (
          <button key={g.id} className="game-tile" style={{ '--accent': g.accent } as React.CSSProperties} onClick={() => onGame(g.id)}>
            <span className="art">{ART[g.id]}</span>
            <span className="tile-name">{g.name}</span>
            <span className="tile-blurb">{g.blurb}</span>
          </button>
        ))}
      </div>

      <div className="panel">
        <h3>Join a room</h3>
        <form className="join" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) onRoom(code.toUpperCase()); }}>
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/[^a-z]/gi, '').slice(0, 4).toUpperCase())} placeholder="CODE" />
          <button className="btn primary" disabled={code.length !== 4}>Join</button>
        </form>
      </div>

      {rooms.length > 0 && (
        <div className="panel">
          <h3>Your online games</h3>
          <ul className="rooms">
            {rooms.map((r) => (
              <li key={r.code}>
                <button className="link" onClick={() => onRoom(r.code)}>{gameById(r.game)?.name ?? r.game} · {r.code}</button>
                <button className="icon-btn small" aria-label="Remove" onClick={() => { forgetRoom(r.code); setRooms(recentRooms()); }}>×</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
