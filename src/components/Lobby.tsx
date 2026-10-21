import { useState } from 'react';
import { Users, Plus, LogIn, Copy, Check, Crown, Sparkles } from 'lucide-react';
import type { GameApi } from '../lib/useGame';
import { AVATARS } from '../lib/useGame';
import { PhaseBadge } from './ui';

export function Lobby({ game }: { game: GameApi }) {
  const { room, players, me, startGame, setReady, error, resetError } = game;
  const [copied, setCopied] = useState(false);
  if (!room || !me) return null;

  const copyCode = () => {
    void navigator.clipboard.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <PhaseBadge phase={room.phase} round={room.round} />
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-white/50">Room code:</span>
          <button
            onClick={copyCode}
            className="flex items-center gap-2 rounded-lg border-[3px] border-black bg-neon-purple px-4 py-2 font-mono text-xl font-bold tracking-[0.3em] text-white shadow-brutal transition-all hover:translate-x-[-2px] hover:translate-y-[-2px]"
          >
            {room.code}
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-lg border-2 border-red-500 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-300">
          <span>{error}</span>
          <button onClick={resetError} className="text-xs uppercase tracking-wider text-red-200 hover:text-white">Dismiss</button>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Players panel */}
        <div className="card-brutal p-6">
          <h2 className="flex items-center gap-2 font-display text-xl text-white">
            <Users size={20} className="text-neon-cyan" /> Players ({players.length})
          </h2>
          <p className="mt-1 text-sm text-white/50">Need at least 2 to start. Share the code!</p>
          <ul className="mt-4 space-y-2">
            {players.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-lg border-2 border-black bg-midnight-light px-4 py-3"
              >
                <span className="flex items-center gap-3">
                  <span className="text-2xl">{p.avatar_emoji}</span>
                  <span className="font-bold text-white">
                    {p.nickname}
                    {p.is_host && <Crown size={14} className="ml-1.5 inline text-neon-amber" />}
                  </span>
                </span>
                {p.ready && (
                  <span className="chip border-black bg-neon-lime text-black">
                    <Check size={12} /> Ready
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Start panel */}
        <div className="card-brutal-neon flex flex-col p-6">
          <h2 className="flex items-center gap-2 font-display text-xl text-white">
            <Sparkles size={20} className="text-neon-purple" /> Get groovy
          </h2>
          <div className="mt-4 flex flex-1 flex-col justify-center gap-4">
            <button
              onClick={() => setReady(!me.ready)}
              className={`btn-brutal w-full ${me.ready ? 'bg-neon-lime text-black' : 'bg-neon-cyan text-black'}`}
            >
              {me.ready ? (
                <><Check size={18} /> I'm Ready!</>
              ) : (
                <><Plus size={18} /> Mark Ready</>
              )}
            </button>

            {me.is_host ? (
              <button
                onClick={() => startGame()}
                disabled={players.length < 2}
                className="btn-brutal w-full bg-neon-pink text-white"
              >
                <Sparkles size={18} /> Start Game
              </button>
            ) : (
              <p className="rounded-lg border-2 border-dashed border-white/20 px-4 py-3 text-center text-sm text-white/50">
                Waiting for the host to start the game…
              </p>
            )}

            <p className="text-center text-xs text-white/40">
              {players.length < 2
                ? 'Need at least 2 players to begin.'
                : 'Auto-starting the game…'}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 card-brutal p-6">
        <h3 className="font-display text-lg text-neon-cyan">How to play</h3>
        <ol className="mt-3 grid gap-3 text-sm text-white/70 sm:grid-cols-3">
          <li className="rounded-lg border-2 border-black bg-midnight-light p-3">
            <span className="font-bold text-neon-purple">1. Bluff</span> — Write a convincing fake description of the surreal prompt.
          </li>
          <li className="rounded-lg border-2 border-black bg-midnight-light p-3">
            <span className="font-bold text-neon-purple">2. Vote</span> — Pick the real answer. Match the Chaos & Future sliders for bonus points.
          </li>
          <li className="rounded-lg border-2 border-black bg-midnight-light p-3">
            <span className="font-bold text-neon-purple">3. Score</span> — +100 correct vote, +50 per fool, up to +50 slider bonus. 5 rounds win!
          </li>
        </ol>
      </div>
    </div>
  );
}
