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
  const [history, setHistory] = useState<any[]>([]);
  const solo = state.names.length === 1;

  useEffect(() => {
    localStorage.setItem(key(gameId), JSON.stringify(state));
    const turn = def.current(state);
    if (def.winners(state) || turn === 0) return;
    const timer = setTimeout(() => setState((s: any) => def.apply(s, turn, def.bot!(s, turn))), 750);
    return () => clearTimeout(timer);
  }, [state, def, gameId]);

  const rematch = () => {
    setHistory([]);
    setState(def.setup(state.names, newSeed()));
  };

  const move = (m: any) => {
    const next = def.apply(state, 0, m);
    if (next === state) return;
    if (solo) setHistory((h) => [...h.slice(-200), state]);
    setState(next);
  };

  const undo = () => {
    if (!history.length) return;
    setState(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };

  return (
    <Table
      def={def}
      state={state}
      seat={0}
      onMove={move}
      onExit={onExit}
      onRematch={rematch}
      onUndo={solo && history.length ? undo : undefined}
      subtitle={solo ? 'solitaire' : 'vs bots'}
    />
  );
}
