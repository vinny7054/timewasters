import { useState } from 'react';
import { getPlayer, setName } from './lib/player';
import { Home } from './screens/Home';
import { Lobby } from './screens/Lobby';
import { LocalGame } from './screens/LocalGame';
import { RoomScreen } from './screens/Room';
import { Settings } from './screens/Settings';

type Screen =
  | { k: 'home' }
  | { k: 'settings' }
  | { k: 'lobby'; game: string }
  | { k: 'local'; game: string }
  | { k: 'room'; code: string };

function initial(): Screen {
  const code = new URLSearchParams(location.search).get('room');
  if (code) {
    history.replaceState(null, '', location.pathname);
    return { k: 'room', code: code.toUpperCase() };
  }
  return { k: 'home' };
}

export default function App() {
  const [me, setMe] = useState(getPlayer);
  const [screen, setScreen] = useState<Screen>(initial);
  const home = () => setScreen({ k: 'home' });

  if (!me.name) {
    return <Settings name="" onSave={(n) => { setName(n); setMe(getPlayer()); }} />;
  }

  switch (screen.k) {
    case 'settings':
      return <Settings name={me.name} onBack={home} onSave={(n) => { setName(n); setMe(getPlayer()); home(); }} />;
    case 'lobby':
      return (
        <Lobby
          gameId={screen.game}
          me={me}
          onBack={home}
          onLocal={() => setScreen({ k: 'local', game: screen.game })}
          onRoom={(code) => setScreen({ k: 'room', code })}
        />
      );
    case 'local':
      return <LocalGame gameId={screen.game} onExit={() => setScreen({ k: 'lobby', game: screen.game })} />;
    case 'room':
      return <RoomScreen key={screen.code} code={screen.code} me={me} onExit={home} />;
    default:
      return (
        <Home
          name={me.name}
          onGame={(game) => setScreen({ k: 'lobby', game })}
          onRoom={(code) => setScreen({ k: 'room', code })}
          onSettings={() => setScreen({ k: 'settings' })}
        />
      );
  }
}
