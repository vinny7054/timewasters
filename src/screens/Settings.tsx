import { useState } from 'react';

export function Settings({ name, onSave, onBack }: { name: string; onSave: (name: string) => void; onBack?: () => void }) {
  const [value, setValue] = useState(name);
  return (
    <div className="screen">
      <header className="bar">
        {onBack && <button className="icon-btn" onClick={onBack} aria-label="Back">‹</button>}
        <div className="bar-title"><h1>{onBack ? 'Settings' : 'Welcome to Timewasters'}</h1></div>
      </header>
      <form className="panel" onSubmit={(e) => { e.preventDefault(); if (value.trim()) onSave(value.trim()); }}>
        <h3>Your name</h3>
        <p className="hint">Shown to the other player in online games.</p>
        <input value={value} onChange={(e) => setValue(e.target.value.slice(0, 20))} placeholder="Name" autoFocus />
        <button className="btn primary wide" disabled={!value.trim()}>Save</button>
      </form>
    </div>
  );
}
