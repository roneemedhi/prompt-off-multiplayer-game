import { useState } from 'react';
import { Send, Zap, Rocket, Check, Vote as VoteIcon, Trophy, ArrowRight, Crown, Plus, Users, Sparkles, Eye, X } from 'lucide-react';
import type { Room, Player, Submission, Vote as VoteType, ShuffledOption, Phase } from '../lib/types';
import { CountdownTimer, NeonSlider, Confetti } from './ui';

interface PaneActions {
  setReady: (ready: boolean) => Promise<void>;
  startGame: () => Promise<void>;
  submitBluff: (text: string, chaos: number, future: number) => Promise<void>;
  submitVote: (votedIndex: number, guessChaos: number, guessFuture: number) => Promise<void>;
  nextRound: () => Promise<void>;
  leaveRoom: () => Promise<void>;
}

export interface PaneState {
  playerId: string;
  room: Room | null;
  players: Player[];
  submissions: Submission[];
  votes: VoteType[];
}

export function GamePane({ state, onAction }: { state: PaneState; onAction: PaneActions }) {
  const { room } = state;
  if (!room) return <div className="p-4 text-white/30">No room.</div>;
  switch (room.phase) {
    case 'lobby': return <PaneLobby state={state} onAction={onAction} />;
    case 'bluff': return <PaneBluff state={state} onAction={onAction} />;
    case 'voting': return <PaneVoting state={state} onAction={onAction} />;
    case 'scoreboard': return <PaneScoreboard state={state} onAction={onAction} />;
    case 'finished': return <PaneFinished state={state} onAction={onAction} />;
    default: return <div className="p-4 text-white/30">Unknown phase.</div>;
  }
}

function Me(state: PaneState): Player | null {
  return state.players.find((p) => p.player_id === state.playerId) ?? null;
}

function PaneLobby({ state, onAction }: { state: PaneState; onAction: PaneActions }) {
  const me = Me(state);
  if (!me) return null;
  return (
    <div className="space-y-3 p-3">
      <div className="card-brutal p-3">
        <p className="font-mono text-xs text-white/50">Code: <span className="text-neon-purple font-bold">{state.room?.code}</span></p>
        <p className="font-mono text-xs text-white/50">Players: {state.players.length}</p>
      </div>
      <div className="space-y-1.5">
        {state.players.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded border-2 border-black bg-midnight-light px-2 py-1.5">
            <span className="text-sm font-bold text-white">{p.avatar_emoji} {p.nickname}{p.is_host ? ' 👑' : ''}</span>
            {p.ready && <Check size={14} className="text-neon-lime" />}
          </div>
        ))}
      </div>
      <button onClick={() => onAction.setReady(!me.ready)} className={`btn-brutal w-full !py-2 text-sm ${me.ready ? 'bg-neon-lime text-black' : 'bg-neon-cyan text-black'}`}>
        {me.ready ? 'Ready!' : 'Mark Ready'}
      </button>
      {me.is_host && (
        <button onClick={() => onAction.startGame()} disabled={state.players.length < 2} className="btn-brutal w-full !py-2 bg-neon-pink text-white text-sm">
          Start Game
        </button>
      )}
      {state.players.length < 2
        ? <p className="text-center text-[10px] text-white/30">Need 2 players to auto-start…</p>
        : <p className="text-center text-[10px] text-neon-lime">Auto-starting…</p>}
    </div>
  );
}

function PaneBluff({ state, onAction }: { state: PaneState; onAction: PaneActions }) {
  const me = Me(state);
  const mySub = state.submissions.find((s) => s.player_id === state.playerId);
  const [text, setText] = useState('');
  const [chaos, setChaos] = useState(50);
  const [future, setFuture] = useState(50);
  if (!state.room || !me) return null;

  if (mySub) {
    return (
      <div className="p-3 text-center">
        <Check size={28} className="mx-auto mb-2 text-neon-lime" />
        <p className="text-sm font-bold text-white">Bluff locked!</p>
        <p className="mt-1 text-xs text-white/50">"{mySub.bluff_text}"</p>
        <p className="mt-2 text-xs text-white/40">{state.submissions.length}/{state.players.length} in</p>
      </div>
    );
  }

  const submit = () => {
    if (!text.trim()) return;
    void onAction.submitBluff(text.trim(), chaos, future);
  };

  return (
    <div className="space-y-2 p-3">
      <CountdownTimer seconds={60} onExpire={() => !mySub && onAction.submitBluff(text.trim() || 'A weird thing', chaos, future)} />
      <div className="rounded-lg border-2 border-neon-purple bg-midnight-card p-2">
        <p className="text-[10px] uppercase text-neon-purple">Prompt</p>
        <p className="text-xs font-bold text-white">"{state.room.current_prompt}"</p>
      </div>
      <textarea
        value={text} onChange={(e) => setText(e.target.value)} maxLength={150} rows={2}
        placeholder="Your bluff…" className="input-brutal !py-2 text-sm"
      />
      <NeonSlider label="Chaos" value={chaos} onChange={setChaos} color="#EC4899" icon={<Zap size={14} />} />
      <NeonSlider label="Future" value={future} onChange={setFuture} color="#06E6CF" icon={<Rocket size={14} />} />
      <button onClick={submit} disabled={!text.trim()} className="btn-brutal w-full !py-2 bg-neon-pink text-white text-sm">
        <Send size={14} /> Submit
      </button>
    </div>
  );
}

function PaneVoting({ state, onAction }: { state: PaneState; onAction: PaneActions }) {
  const me = Me(state);
  const myVote = state.votes.find((v) => v.player_id === state.playerId);
  const [selected, setSelected] = useState<number | null>(null);
  const [gc, setGc] = useState(50);
  const [gf, setGf] = useState(50);
  if (!state.room || !me || !state.room.shuffled_options) return null;

  if (myVote) {
    return (
      <div className="p-3 text-center">
        <Check size={28} className="mx-auto mb-2 text-neon-lime" />
        <p className="text-sm font-bold text-white">Vote locked!</p>
        <p className="mt-2 text-xs text-white/40">{state.votes.length}/{state.players.length} voted</p>
      </div>
    );
  }

  const options = state.room.shuffled_options as ShuffledOption[];
  const submit = () => {
    if (selected === null) return;
    void onAction.submitVote(selected, gc, gf);
  };

  return (
    <div className="space-y-2 p-3">
      <CountdownTimer seconds={45} onExpire={() => { if (selected === null) return; onAction.submitVote(selected, gc, gf); }} />
      <p className="text-[10px] uppercase text-neon-cyan">Pick the real one</p>
      <div className="space-y-1.5">
        {options.map((opt, i) => (
          <button key={i} onClick={() => setSelected(i)}
            className={`w-full rounded border-2 border-black p-2 text-left text-xs transition-all ${
              selected === i ? 'bg-neon-purple text-white' : 'bg-midnight-light text-white/70 hover:bg-midnight-card'
            }`}>
            <span className="mr-1 font-mono font-bold">{String.fromCharCode(65 + i)}.</span>
            {opt.text}
          </button>
        ))}
      </div>
      <NeonSlider label="Chaos" value={gc} onChange={setGc} color="#EC4899" icon={<Zap size={14} />} />
      <NeonSlider label="Future" value={gf} onChange={setGf} color="#06E6CF" icon={<Rocket size={14} />} />
      <button onClick={submit} disabled={selected === null} className="btn-brutal w-full !py-2 bg-neon-cyan text-black text-sm">
        <VoteIcon size={14} /> Lock Vote
      </button>
    </div>
  );
}

function PaneScoreboard({ state, onAction }: { state: PaneState; onAction: PaneActions }) {
  const me = Me(state);
  if (!state.room || !me || !state.room.shuffled_options) return null;
  const options = state.room.shuffled_options;
  const truthIdx = options.findIndex((o) => o.is_truth);
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const myVote = state.votes.find((v) => v.player_id === state.playerId);

  return (
    <div className="space-y-2 p-3">
      <p className="text-center font-display text-lg text-neon-amber">Round {state.room.round} Reveal</p>
      <div className="space-y-1">
        {options.map((opt, i) => (
          <div key={i} className={`rounded border-2 border-black p-1.5 text-xs ${i === truthIdx ? 'bg-neon-lime text-black' : 'bg-midnight-light text-white/70'}`}>
            {String.fromCharCode(65 + i)}. {opt.text} {i === truthIdx && '✓ REAL'}
          </div>
        ))}
      </div>
      <p className="text-center text-xs font-bold">
        {myVote?.voted_index === truthIdx ? <span className="text-neon-lime">Correct! +100</span> : <span className="text-white/50">Fooled!</span>}
      </p>
      <div className="rounded border-2 border-black bg-midnight-light p-2">
        {sorted.map((p, i) => (
          <div key={p.id} className="flex justify-between text-xs">
            <span>{p.avatar_emoji} {p.nickname}</span>
            <span className="font-mono font-bold">{p.score}</span>
          </div>
        ))}
      </div>
      {me.is_host && (
        <button onClick={() => onAction.nextRound()} className="btn-brutal w-full !py-2 bg-neon-purple text-white text-sm">
          {state.room.round >= 3 ? <><Trophy size={14} /> Finish</> : <><ArrowRight size={14} /> Next</>}
        </button>
      )}
    </div>
  );
}

function PaneFinished({ state, onAction }: { state: PaneState; onAction: PaneActions }) {
  const me = Me(state);
  if (!me) return null;
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];
  const isWinner = winner?.player_id === me.player_id;
  return (
    <div className="space-y-3 p-4 text-center">
      <Confetti active={isWinner} />
      <Crown size={36} className="mx-auto text-neon-amber" />
      <p className="font-display text-xl text-white">{isWinner ? 'You win!' : `${winner?.nickname} wins!`}</p>
      <div className="rounded border-2 border-black bg-midnight-light p-2 text-left">
        {sorted.map((p, i) => (
          <div key={p.id} className="flex justify-between text-xs">
            <span>{i + 1}. {p.avatar_emoji} {p.nickname}</span>
            <span className="font-mono font-bold">{p.score}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
