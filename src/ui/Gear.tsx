const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`;
};

const outline = Array.from({ length: 8 }, (_, i) => {
  const a = i * 45;
  return [pt(8.4, a - 15), pt(11, a - 8), pt(11, a + 8), pt(8.4, a + 15)];
}).flat();

const GEAR = `M${outline.join(' L')} Z M15.6 12 A3.6 3.6 0 1 0 8.4 12 A3.6 3.6 0 1 0 15.6 12 Z`;

export function Gear() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d={GEAR} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
