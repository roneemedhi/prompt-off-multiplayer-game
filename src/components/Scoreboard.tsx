import { Trophy, Check, X, Zap, Rocket, ArrowRight, Crown } from 'lucide-react';
import type { GameApi } from '../lib/useGame';
import { Confetti } from './ui';

export function Scoreboard({ game }: { game: GameApi }) {
  const { room, players, submissions, votes, me, nextRound } = game;
  if (!room || !me || !room.shuffled_options) return null;

  const options = room.shuffled_options;
  const truthIndex = options.findIndex((o) => o.is_truth);
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const maxScore = Math.max(...sorted.map((p) => p.score), 1);

  const myVote = votes.find((v) => v.player_id === me.player_id);
  const iVotedTruth = myVote?.voted_index === truthIndex;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 text-center">
        <span className="chip bg-neon-amber text-black"><Trophy size={12} /> Round {room.round} Results</span>
        <h2 className="mt-3 font-display text-3xl text-white text-glow sm:text-4xl">The Reveal</h2>
      </div>

      {/* Reveal the options */}
      <div className="card-brutal mb-6 p-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-neon-purple">
          "{room.current_prompt}"
        </p>
        <div className="space-y-2">
          {options.map((opt, i) => {
            const isTruth = i === truthIndex;
            const voters = votes.filter((v) => v.voted_index === i);
            return (
              <div
                key={i}
                className={`rounded-lg border-2 border-black p-3 ${
                  isTruth ? 'bg-neon-lime text-black' : 'bg-midnight-light text-white/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 border-black font-mono text-xs font-bold ${
                      isTruth ? 'bg-black text-neon-lime' : 'bg-black/40 text-white/60'
                    }`}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="font-semibold">{opt.text}</span>
                  </div>
                  <span className={`flex shrink-0 items-center gap-1 text-xs font-bold ${isTruth ? 'text-black' : 'text-white/50'}`}>
                    {isTruth ? <><Check size={14} /> REAL</> : <><X size={14} /> BLUFF</>}
                  </span>
                </div>
                {voters.length > 0 && (
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    <span className={isTruth ? 'text-black/60' : 'text-white/40'}>Voted by:</span>
                    {voters.map((v) => {
                      const p = players.find((pl) => pl.player_id === v.player_id);
                      return <span key={v.player_id} className="text-base">{p?.avatar_emoji}</span>;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Slider results */}
      <div className="card-brutal mb-6 p-5">
        <h3 className="mb-3 font-display text-lg text-neon-cyan">Slider Match</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: 'Chaos Level', value: room.true_chaos, icon: <Zap size={16} />, color: '#EC4899', guess: myVote?.guess_chaos },
            { label: 'Future Vibe', value: room.true_future, icon: <Rocket size={16} />, color: '#06E6CF', guess: myVote?.guess_future },
          ].map((s) => {
            const delta = s.guess !== undefined ? Math.abs(s.guess - s.value) : 100;
            const pts = Math.max(0, Math.round(25 * (1 - delta / 100)));
            return (
              <div key={s.label} className="rounded-lg border-2 border-black bg-midnight-light p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white/70">
                    <span style={{ color: s.color }}>{s.icon}</span> {s.label}
                  </span>
                </div>
                <div className="flex items-end gap-3">
                  <div>
                    <p className="text-[10px] uppercase text-white/40">Real</p>
                    <p className="font-mono text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-white/40">You</p>
                    <p className="font-mono text-2xl font-bold text-white/80">{s.guess ?? '—'}</p>
                  </div>
                  <div className="ml-auto">
                    <p className="text-[10px] uppercase text-white/40">Bonus</p>
                    <p className="font-mono text-lg font-bold text-neon-lime">+{pts}</p>
                  </div>
                </div>
                <div className="mt-2 h-2 rounded-full bg-black/40">
                  <div className="h-2 rounded-full" style={{ width: `${s.value}%`, background: s.color }} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-center text-sm font-bold">
          {iVotedTruth ? (
            <span className="text-neon-lime">You spotted the truth! +100</span>
          ) : (
            <span className="text-white/50">You got fooled this round. Better luck next time!</span>
          )}
        </p>
      </div>

      {/* Bar chart scoreboard */}
      <div className="card-brutal mb-6 p-5">
        <h3 className="mb-4 font-display text-lg text-neon-purple">Total Scores</h3>
        <div className="flex items-end justify-around gap-3" style={{ height: 200 }}>
          {sorted.map((p, i) => {
            const h = Math.max(8, (p.score / maxScore) * 160);
            const isMe = p.player_id === me.player_id;
            const isLeader = i === 0;
            return (
              <div key={p.id} className="flex flex-1 flex-col items-center gap-2">
                <span className="font-mono text-sm font-bold text-white">{p.score}</span>
                <div
                  className="w-full max-w-[60px] origin-bottom animate-bar-grow rounded-t-md border-x-2 border-t-2 border-black"
                  style={{
                    height: h,
                    background: isLeader
                      ? 'linear-gradient(180deg, #FFB020, #EC4899)'
                      : isMe
                      ? 'linear-gradient(180deg, #8B5CF6, #06E6CF)'
                      : 'linear-gradient(180deg, #5C4B8A, #2A2440)',
                    animationDelay: `${i * 0.1}s`,
                  }}
                />
                <span className="text-2xl">{p.avatar_emoji}</span>
                <span className="max-w-full truncate text-xs font-bold text-white/70">{p.nickname}</span>
              </div>
            );
          })}
        </div>
      </div>

      {me.is_host ? (
        <button onClick={() => nextRound()} className="btn-brutal w-full bg-neon-purple text-white text-lg">
          {room.round >= 5 ? <><Trophy size={18} /> Crown the Winner</> : <><ArrowRight size={18} /> Next Round</>}
        </button>
      ) : (
        <p className="text-center text-sm text-white/50">Waiting for the host to continue…</p>
      )}
    </div>
  );
}

export function FinalResults({ game }: { game: GameApi }) {
  const { players, me, leaveRoom } = game;
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];
  const isWinner = winner?.player_id === me?.player_id;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Confetti active />
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-black bg-neon-amber text-black shadow-brutal-lg animate-pop-in">
          <Crown size={40} strokeWidth={2.5} />
        </div>
        <h2 className="font-display text-4xl text-white text-glow sm:text-5xl">
          {isWinner ? 'You Win!' : `${winner?.nickname} Wins!`}
        </h2>
        <p className="mt-2 text-lg text-white/60">{winner?.avatar_emoji} {winner?.nickname} scored {winner?.score} points</p>
      </div>

      <div className="mt-8 card-brutal p-6">
        <h3 className="mb-4 font-display text-lg text-neon-purple">Final Standings</h3>
        <ol className="space-y-2">
          {sorted.map((p, i) => (
            <li
              key={p.id}
              className={`flex items-center gap-3 rounded-lg border-2 border-black px-4 py-3 ${
                i === 0 ? 'bg-neon-amber text-black' : 'bg-midnight-light text-white'
              }`}
            >
              <span className="font-mono text-lg font-bold">{i + 1}</span>
              <span className="text-2xl">{p.avatar_emoji}</span>
              <span className="flex-1 font-bold">{p.nickname}</span>
              <span className="font-mono text-xl font-bold">{p.score}</span>
            </li>
          ))}
        </ol>
      </div>

      <button onClick={() => leaveRoom()} className="btn-brutal mt-6 w-full bg-neon-pink text-white">
        Leave Game
      </button>
    </div>
  );
}
