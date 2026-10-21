import { useState } from 'react';
import { Send, Zap, Rocket, Wand2, Check, Users } from 'lucide-react';
import type { GameApi } from '../lib/useGame';
import { CountdownTimer, NeonSlider } from './ui';

const BLUFF_SECONDS = 60;

export function BluffPhase({ game }: { game: GameApi }) {
  const { room, players, submissions, me, mySubmission, submitBluff, expireBluff } = game;
  const [text, setText] = useState('');
  const [chaos, setChaos] = useState(50);
  const [future, setFuture] = useState(50);
  const [timedOut, setTimedOut] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!room || !me) return null;

  const submitted = !!mySubmission;
  const submittedCount = submissions.length;

  const handleSubmit = async () => {
    if (!text.trim() || submitted || submitting || timedOut) return;
    setSubmitting(true);
    await submitBluff(text.trim(), chaos, future);
    setSubmitting(false);
  };

  const handleExpire = () => {
    if (submitted || timedOut) return;
    setTimedOut(true);
    if (me.is_host) {
      void expireBluff(text.trim() || 'A mysterious force beyond comprehension', chaos, future);
      return;
    }
    void submitBluff(text.trim() || 'A mysterious force beyond comprehension', chaos, future);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-4 flex items-center justify-between">
        <span className="chip bg-neon-purple text-white"><Wand2 size={12} /> Quantum Bluff</span>
        <CountdownTimer seconds={BLUFF_SECONDS} onExpire={handleExpire} paused={submitted || timedOut} />
      </div>

      {/* The surreal prompt */}
      <div className="card-brutal-neon mb-6 p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-neon-purple">The surreal prompt</p>
        <h2 className="mt-2 font-display text-2xl leading-tight text-white text-glow sm:text-3xl">
          "{room.current_prompt}"
        </h2>
        <p className="mt-3 text-sm text-white/50">
          Write a bluff so convincing the others think it's the real description. The actual answer is hidden among your bluffs.
        </p>
      </div>

      {submitted ? (
        <div className="card-brutal p-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-black bg-neon-lime text-black">
            <Check size={28} strokeWidth={3} />
          </div>
          <h3 className="font-display text-xl text-white">Bluff locked in!</h3>
          <p className="mt-2 rounded-lg border-2 border-black bg-midnight-light p-3 text-sm text-white/70">
            "{mySubmission?.bluff_text}"
          </p>
          <p className="mt-3 text-sm text-white/50">
            Waiting for <span className="font-bold text-neon-cyan">{players.length - submittedCount}</span> other player(s)…
          </p>
          <div className="mt-3 flex items-center justify-center gap-1">
            {players.map((p) => {
              const done = submissions.some((s) => s.player_id === p.player_id);
              return (
                <span key={p.id} className={`text-xl ${done ? '' : 'opacity-30 grayscale'}`}>
                  {p.avatar_emoji}
                </span>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="card-brutal p-6">
            <label className="mb-2 block text-sm font-bold uppercase tracking-wider text-white/70">
              Your bluff description
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={submitted || timedOut || submitting}
              maxLength={200}
              rows={3}
              placeholder="Describe the surreal scene as if it's the real, official definition…"
              className="input-brutal resize-none"
            />
            <div className="mt-1 text-right text-xs font-mono text-white/30">{text.length}/200</div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <NeonSlider
              label="Chaos Level"
              value={chaos}
              onChange={setChaos}
              disabled={submitted || timedOut || submitting}
              color="#EC4899"
              icon={<Zap size={16} />}
            />
            <NeonSlider
              label="Future Vibe"
              value={future}
              onChange={setFuture}
              disabled={submitted || timedOut || submitting}
              color="#06E6CF"
              icon={<Rocket size={16} />}
            />
          </div>
          <p className="text-center text-xs text-white/40">
            Others will try to match your slider values during voting. Set them to confuse!
          </p>

          <button
            onClick={handleSubmit}
            disabled={!text.trim() || submitted || timedOut || submitting}
            className="btn-brutal w-full bg-neon-pink text-white text-lg"
          >
            <Send size={18} /> Submit Bluff
          </button>
        </div>
      )}

      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-white/40">
        <Users size={14} /> {submittedCount}/{players.length} bluffs submitted
      </div>
    </div>
  );
}
