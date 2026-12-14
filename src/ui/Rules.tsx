import type { GameDef } from '../games/types';

export function Rules({ def }: { def: GameDef }) {
  return (
    <>
      <ul className="rules">{def.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      {def.scoring && (
        <>
          <h4 className="rules-h">Scoring</h4>
          <ul className="rules">{def.scoring.map((r) => <li key={r}>{r}</li>)}</ul>
        </>
      )}
      {def.example && (
        <>
          <h4 className="rules-h">Example turn</h4>
          <p className="rules-example">{def.example}</p>
        </>
      )}
    </>
  );
}
