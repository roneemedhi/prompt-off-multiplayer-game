import { useState } from 'react';
import { useGame } from './lib/useGame';
import { JoinScreen } from './components/JoinScreen';
import { Lobby } from './components/Lobby';
import { BluffPhase } from './components/BluffPhase';
import { VotingPhase } from './components/VotingPhase';
import { Scoreboard, FinalResults } from './components/Scoreboard';
import { AdminPanel } from './components/AdminPanel';

function App() {
  const game = useGame();
  const [adminMode, setAdminMode] = useState(false);

  // Admin backdoor: check for ADMIN99 handled in JoinScreen via join attempt.
  // We intercept here: if the user tries to join with ADMIN99, flip adminMode.
  const [joinAttempt, setJoinAttempt] = useState<string | null>(null);

  const originalJoin = game.joinRoom;
  const wrappedJoin = async (code: string, nickname: string, avatar: string) => {
    if (code.toUpperCase().trim() === 'ADMIN99') {
      setAdminMode(true);
      return;
    }
    setJoinAttempt(code);
    await originalJoin(code, nickname, avatar);
  };

  if (adminMode) {
    return <AdminPanel onExit={() => setAdminMode(false)} />;
  }

  const { room, me } = game;

  if (!room || !me) {
    return (
      <JoinScreen
        game={{ ...game, joinRoom: wrappedJoin }}
      />
    );
  }

  return (
    <div className="relative min-h-screen cyber-grid">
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
