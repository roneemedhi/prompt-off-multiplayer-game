import { useState } from 'react';
import { useGame } from './lib/useGame';
import { isSupabaseConfigured } from './lib/supabase';
import { JoinScreen } from './components/JoinScreen';
import { Lobby } from './components/Lobby';
import { BluffPhase } from './components/BluffPhase';
import { VotingPhase } from './components/VotingPhase';
import { Scoreboard, FinalResults } from './components/Scoreboard';

function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try { window.localStorage.setItem('prompt-off:theme', next); } catch { /* on-device only */ }
    setTheme(next);
  };
  return (
    <button type="button" className="theme-toggle" onClick={toggle}
      aria-pressed={theme === 'dark'} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
      {theme === 'dark' ? 'Light' : 'Dark'}
    </button>
  );
}

function App() {
  const game = useGame();

  const { room, me } = game;

  if (!room || !me) {
    return (<>
      <ThemeToggle />
      {!isSupabaseConfigured && (
        <p role="alert" className="mx-auto mt-16 max-w-md rounded-lg border-2 border-black bg-neon-amber p-4 text-center font-bold text-black">
          Multiplayer is not configured on this deployment yet. The game screens still load, but rooms need the Supabase settings before anyone can play.
        </p>
      )}
      <JoinScreen
        game={game}
      /></>
    );
  }

  return (
    <div className="relative min-h-screen cyber-grid">
      <ThemeToggle />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-midnight/60 via-midnight/80 to-midnight" />
      <div className="relative">
        {room.phase === 'lobby' && <Lobby game={game} />}
        {room.phase === 'bluff' && <BluffPhase game={game} />}
        {room.phase === 'voting' && <VotingPhase game={game} />}
        {room.phase === 'scoreboard' && <Scoreboard game={game} />}
        {room.phase === 'finished' && <FinalResults game={game} />}
      </div>
    </div>
  );
}

export default App;
