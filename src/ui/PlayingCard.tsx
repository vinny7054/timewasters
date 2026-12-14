import { RANKS, SUITS, red, type PCard } from '../lib/cards';

interface Props {
  card?: PCard | null;
  sel?: boolean;
  dim?: boolean;
  label?: string;
  onClick?: () => void;
  className?: string;
}

export function PlayingCard({ card, sel, dim, label, onClick, className = '' }: Props) {
  if (!card) {
    return <button className={`pc slot ${className}`} onClick={onClick} disabled={!onClick}>{label}</button>;
  }
  if (!card.up) return <button className={`pc down ${className}`} onClick={onClick} disabled={!onClick}>{label}</button>;
  return (
    <button className={`pc ${red(card) ? 'red' : ''} ${sel ? 'sel' : ''} ${dim ? 'dim' : ''} ${className}`} onClick={onClick} disabled={!onClick}>
      <span className="pc-corner">{RANKS[card.r]}<br />{SUITS[card.s]}</span>
      <span className="pc-mid">{SUITS[card.s]}</span>
    </button>
  );
}
