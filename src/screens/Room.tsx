import { useCallback, useEffect, useRef, useState } from 'react';
import { gameById } from '../games';
import { getRoom, joinRoom, rememberRoom, submitState, watchRoom, type Room } from '../lib/online';
import type { Player } from '../lib/player';
import { newSeed } from '../lib/rng';
import { Table } from '../ui/Table';

export function RoomScreen({ code, me, onExit }: { code: string; me: Player; onExit: () => void }) {
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState('');
  const watcher = useRef<ReturnType<typeof watchRoom> | null>(null);
  const latest = useRef<Room | null>(null);
  const queue = useRef(Promise.resolve());
  const inflight = useRef(0);

  const accept = useCallback((r: Room) => {
    if (latest.current && r.version < latest.current.version) return;
    latest.current = r;
    setRoom(r);
  }, []);

  const refresh = useCallback(async () => {
    if (inflight.current > 0) return;
    const r = await getRoom(code);
    if (r && inflight.current === 0) accept(r);
  }, [code, accept]);

  useEffect(() => {
    joinRoom(code, me)
      .then((r) => {
        if (!r) throw new Error('Room not found');
        rememberRoom(r.code, r.game);
        accept(r);
      })
      .catch((e: Error) => setError(e.message));
    watcher.current = watchRoom(code, refresh);
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    const poll = setInterval(() => document.visibilityState === 'visible' && refresh(), 5000);
    return () => {
      watcher.current?.close();
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(poll);
    };
  }, [code, me, accept, refresh]);

  const push = (state: unknown) => {
    const base = latest.current!;
    latest.current = { ...base, state };
    setRoom(latest.current);
    inflight.current++;
    queue.current = queue.current.then(async () => {
      try {
        const r = await submitState(code, latest.current!.version, state);
        if (r) {
          latest.current = { ...r, state: latest.current!.state };
          watcher.current?.notify();
        } else {
          setError('Out of sync — reloaded the game.');
          latest.current = null;
        }
      } finally {
        inflight.current--;
        if (!latest.current) await refresh();
        else setRoom(latest.current);
      }
    });
  };

  if (error && !room) {
    return (
      <div className="screen center">
        <p>{error}</p>
        <button className="btn" onClick={onExit}>Back</button>
      </div>
    );
  }
  if (!room) return <div className="screen center"><p>Joining room {code}…</p></div>;

  const def = gameById(room.game);
  const seat = room.players.findIndex((p) => p.id === me.id);
  const start = () => push(def.setup(room.players.map((p) => p.name), newSeed()));

  if (!room.state) {
    const link = `${location.origin}${location.pathname}?room=${room.code}`;
    const share = () => {
      const text = `Join my ${def.name} game in Timewasters — code ${room.code}`;
      if (navigator.share) navigator.share({ title: 'Timewasters', text, url: link });
      else navigator.clipboard.writeText(link);
    };
    return (
      <div className="screen" style={{ '--accent': def.accent } as React.CSSProperties}>
        <header className="bar">
          <button className="icon-btn" onClick={onExit} aria-label="Back">‹</button>
          <div className="bar-title"><h1>{def.name}</h1><small>online room</small></div>
        </header>
        <div className="panel center">
          <p>Room code</p>
          <div className="code">{room.code}</div>
          <button className="btn" onClick={share}>Share invite</button>
        </div>
        <div className="panel">
          <h3>Players ({room.players.length}/{room.max_players})</h3>
          <ul className="players">{room.players.map((p) => <li key={p.id}>{p.name}{p.id === me.id ? ' (you)' : ''}</li>)}</ul>
          {seat === 0 ? (
            <button className="btn primary wide" disabled={room.players.length < def.minPlayers} onClick={start}>
              {room.players.length < def.minPlayers ? 'Waiting for players…' : 'Start game'}
            </button>
          ) : (
            <p className="hint">Waiting for {room.players[0].name} to start…</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {error && <div className="toast" onClick={() => setError('')}>{error}</div>}
      <Table
        def={def}
        state={room.state}
        seat={seat}
        subtitle={`room ${room.code}`}
        onExit={onExit}
        onMove={(m) => {
          const current = latest.current!.state;
          const next = def.apply(current, seat, m);
          if (next !== current) push(next);
        }}
        onRematch={start}
      />
    </>
  );
}
