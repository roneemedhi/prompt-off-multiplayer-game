import { useState } from 'react';
import { Vote as VoteIcon, Zap, Rocket, Check, Users, Eye } from 'lucide-react';
import type { GameApi } from '../lib/useGame';
import { CountdownTimer, NeonSlider } from './ui';

const VOTE_SECONDS = 45;

export function VotingPhase({ game }: { game: GameApi }) {
  const { room, players, votes, me, myVote, submitVote } = game;
  const [selected, setSelected] = useState<number | null>(null);
  const [guessChaos, setGuessChaos] = useState(50);
  const [guessFuture, setGuessFuture] = useState(50);

  if (!room || !me || !room.shuffled_options) return null;

  const options = room.shuffled_options;
  const voted = !!myVote;
  const voteCount = votes.length;

  const handleSubmit = () => {
    if (selected === null || voted) return;
    void submitVote(selected, guessChaos, guessFuture);
  };

  const handleExpire = () => {
    if (!voted) {
      const idx = selected ?? Math.floor(Math.random() * options.length);
      void submitVote(idx, guessChaos, guessFuture);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-4 flex items-center justify-between">
        <span className="chip bg-neon-cyan text-black"><VoteIcon size={12} /> Blind Voting</span>
        <CountdownTimer seconds={VOTE_SECONDS} onExpire={handleExpire} paused={voted} />
      </div>

      <div className="card-brutal-neon mb-6 p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-neon-purple">The prompt was</p>
        <h2 className="mt-1 font-display text-xl text-white text-glow sm:text-2xl">
          "{room.current_prompt}"
        </h2>
        <p className="mt-2 text-sm text-white/50">
          Which is the REAL description? Pick one, then match the Chaos & Future sliders.
        </p>
      </div>

      {/* Options */}
      <div className="space-y-3">
        {options.map((opt, i) => {
          const isSelected = selected === i;
          const myVotedIndex = myVote?.voted_index;
          const wasVoted = voted && myVotedIndex === i;
          return (
            <button
              key={i}
              onClick={() => !voted && setSelected(i)}
              disabled={voted}
              className={`w-full rounded-xl border-[3px] border-black p-4 text-left transition-all ${
                wasVoted
                  ? 'bg-neon-purple text-white shadow-brutal-neon'
                  : isSelected
                  ? 'bg-neon-purple text-white shadow-brutal-neon'
                  : voted
                  ? 'bg-midnight-light text-white/50'
                  : 'bg-midnight-light text-white hover:translate-x-[-2px] hover:bg-midnight-card hover:shadow-brutal-sm'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-black font-mono font-bold ${
                  isSelected || wasVoted ? 'bg-white text-black' : 'bg-black/40 text-white/60'
                }`}>
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="flex-1 font-semibold">{opt.text}</span>
                {wasVoted && <Check size={20} className="shrink-0" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Sliders */}
      <div className="mt-6 card-brutal p-6">
        <p className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white/70">
          <Eye size={16} className="text-neon-cyan" /> Guess the slider positions
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <NeonSlider label="Chaos Level" value={guessChaos} onChange={setGuessChaos} color="#EC4899" icon={<Zap size={16} />} disabled={voted} />
          <NeonSlider label="Future Vibe" value={guessFuture} onChange={setGuessFuture} color="#06E6CF" icon={<Rocket size={16} />} disabled={voted} />
        </div>
        <p className="mt-3 text-center text-xs text-white/40">
          Up to +50 bonus points for accuracy (25 per slider).
        </p>
      </div>

      {voted ? (
        <div className="mt-4 card-brutal p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-black bg-neon-lime text-black">
            <Check size={24} strokeWidth={3} />
          </div>
          <h3 className="font-display text-lg text-white">Vote locked!</h3>
          <p className="mt-2 text-sm text-white/50">
            Waiting for <span className="font-bold text-neon-cyan">{players.length - voteCount}</span> other player(s)…
          </p>
        </div>
      ) : (
        <button
          onClick={handleSubmit}
          disabled={selected === null}
          className="btn-brutal mt-4 w-full bg-neon-cyan text-black text-lg"
        >
          <VoteIcon size={18} /> Lock In Vote
        </button>
      )}

      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-white/40">
        <Users size={14} /> {voteCount}/{players.length} votes in
      </div>
    </div>
  );
}
