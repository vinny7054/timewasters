export interface Player { id: string; name: string }

export function getPlayer(): Player {
  const saved = localStorage.getItem('tw-player');
  if (saved) return JSON.parse(saved);
  const player = { id: crypto.randomUUID(), name: '' };
  localStorage.setItem('tw-player', JSON.stringify(player));
  return player;
}

export function setName(name: string) {
  localStorage.setItem('tw-player', JSON.stringify({ ...getPlayer(), name }));
}
