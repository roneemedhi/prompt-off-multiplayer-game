import { useState } from 'react';
import { Rocket, Plus, LogIn, Sparkles, Cpu, Zap, Eye } from 'lucide-react';
import type { GameApi } from '../lib/useGame';
import { AVATARS } from '../lib/useGame';

export function JoinScreen({ game }: { game: GameApi }) {
  const { createRoom, joinRoom, loading, error, resetError } = game;
  const [mode, setMode] = useState<'home' | 'create' | 'join'>('home');
  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);

  const handleSubmit = () => {
    if (!nickname.trim()) return;
    if (mode === 'create') {
      void createRoom(nickname.trim(), avatar);
    } else if (mode === 'join') {
      void joinRoom(code.trim(), nickname.trim(), avatar);
    }
  };

  const handleCodeChange = (v: string) => {
    resetError();
    setCode(v.toUpperCase().slice(0, 4));
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      {/* animated grid bg */}
      <div className="pointer-events-none absolute inset-0 cyber-grid-animated opacity-60" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-midnight/40 to-midnight" />

      <div className="relative w-full max-w-md">
        {/* Hero */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-black bg-neon-purple shadow-brutal animate-pulse-glow">
            <Rocket size={32} className="text-white" />
          </div>
          <h1 className="font-display text-4xl text-white text-glow sm:text-5xl">
            Prompt Off
          </h1>
          <p className="mt-1 font-mono text-sm uppercase tracking-[0.3em] text-neon-purple">Quantum Bluff</p>
          <p className="mx-auto mt-3 max-w-xs text-sm text-white/50">
            Bluff, vote, and match the vibes in this real-time multiplayer party game.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border-2 border-red-500 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-300 animate-shake">
            {error}
          </div>
        )}

        {mode === 'home' && (
          <div className="space-y-3">
            <button onClick={() => { resetError(); setMode('create'); }} className="btn-brutal w-full bg-neon-purple text-white text-lg">
              <Plus size={20} /> Create a Room
            </button>
            <button onClick={() => { resetError(); setMode('join'); }} className="btn-brutal w-full bg-neon-cyan text-black text-lg">
              <LogIn size={20} /> Join with Code
            </button>
            <div className="mt-6 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border-2 border-black bg-midnight-card p-3">
                <Sparkles size={18} className="mx-auto mb-1 text-neon-purple" />
                <p className="text-[10px] font-bold uppercase text-white/50">Bluff</p>
              </div>
              <div className="rounded-lg border-2 border-black bg-midnight-card p-3">
                <Eye size={18} className="mx-auto mb-1 text-neon-cyan" />
                <p className="text-[10px] font-bold uppercase text-white/50">Vote</p>
              </div>
              <div className="rounded-lg border-2 border-black bg-midnight-card p-3">
                <Zap size={18} className="mx-auto mb-1 text-neon-pink" />
                <p className="text-[10px] font-bold uppercase text-white/50">Win</p>
              </div>
            </div>

          </div>
        )}

        {(mode === 'create' || mode === 'join') && (
          <div className="card-brutal p-6">
            {mode === 'join' && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-bold uppercase tracking-wider text-white/70">Room code</label>
                <input
                  value={code}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  maxLength={6}
                  placeholder="ABCD"
                  className="input-brutal text-center font-mono text-2xl tracking-[0.4em]"
                />
              </div>
            )}
            <div className="mb-4">
              <label className="mb-2 block text-sm font-bold uppercase tracking-wider text-white/70">Nickname</label>
              <input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={16}
                placeholder=""
                className={`input-brutal ${error ? 'border-red-500 ring-2 ring-red-500/40' : ''}`}
              />
            </div>
            <div className="mb-5">
              <label className="mb-2 block text-sm font-bold uppercase tracking-wider text-white/70">Pick avatar</label>
              <div className="flex flex-wrap gap-2">
                {AVATARS.map((a) => (
                  <button
                    key={a}
                    onClick={() => setAvatar(a)}
                    className={`flex h-11 w-11 items-center justify-center rounded-lg border-[3px] border-black text-xl transition-all ${
                      avatar === a ? 'bg-neon-purple shadow-brutal-sm scale-110' : 'bg-midnight-light hover:bg-midnight-card'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => { resetError(); setMode('home'); }} className="btn-brutal bg-midnight-light text-white/70">
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading || !nickname.trim() || (mode === 'join' && code.length < 4)}
                className="btn-brutal flex-1 bg-neon-purple text-white"
              >
                {loading ? 'Loading…' : mode === 'create' ? 'Create Room' : 'Join Room'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
