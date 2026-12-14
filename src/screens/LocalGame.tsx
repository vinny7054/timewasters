import { useEffect, useState } from 'react';
import { gameById } from '../games';
import { newSeed } from '../lib/rng';
import { Table } from '../ui/Table';

const BOT_NAMES = ['Pixel', 'Gizmo', 'Widget'];
const key = (id: string) => `tw-local-${id}`;

export function savedLocal(id: string) {
  return localStorage.getItem(key(id)) !== null;
}

export function startLocal(id: string, me: string, bots: number) {
  const state = gameById(id).setup([me, ...BOT_NAMES.slice(0, bots)], newSeed());
  localStorage.setItem(key(id), JSON.stringify(state));
}

export function LocalGame({ gameId, onExit }: { gameId: string; onExit: () => void }) {
  const def = gameById(gameId);
  const [state, setState] = useState(() => JSON.parse(localStorage.getItem(key(gameId))!));

  useEffect(() => {
    localStorage.setItem(key(gameId), JSON.stringify(state));
    const turn = def.current(state);
    if (def.winners(state) || turn === 0) return;
    const timer = setTimeout(() => setState((s: any) => def.apply(s, turn, def.bot(s, turn))), 750);
    return () => clearTimeout(timer);
  }, [state, def, gameId]);

  const rematch = () => {
    setState(def.setup(state.names, newSeed()));
  };

  return <Table def={def} state={state} seat={0} onMove={(m) => setState((s: any) => def.apply(s, 0, m))} onExit={onExit} onRematch={rematch} subtitle="vs bots" />;
}
