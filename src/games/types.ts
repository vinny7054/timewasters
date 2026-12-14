import type { FC } from 'react';

export interface ViewProps<S, M> {
  state: S;
  seat: number;
  onMove: (move: M) => void;
}

export interface GameDef<S = any, M = any> {
  id: string;
  name: string;
  blurb: string;
  rules: string[];
  scoring?: string[];
  example?: string;
  minPlayers: number;
  maxPlayers: number;
  accent: string;
  art: string;
  category: 'card' | 'board' | 'solitaire';
  setup: (names: string[], seed: number) => S;
  apply: (state: S, seat: number, move: M) => S;
  current: (state: S) => number;
  winners: (state: S) => number[] | null;
  bot?: (state: S, seat: number) => M;
  View: FC<ViewProps<S, M>>;
}
