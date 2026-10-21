import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, genRoomCode } from '../lib/supabase';
import { AVATARS } from '../lib/useGame';
import type { Room, Player, Submission, Vote, PromptRow, ShuffledOption, Phase } from '../lib/types';
import { GamePane } from './GamePane';

/*
  Admin Mode: a split-screen testing panel. Three independent player sessions
  (each with its own localStorage-scoped player ID) share one Supabase room.
  Player 1 is host. This lets a single browser tab exercise the full
  multiplayer loop without extra devices.
*/

const ADMIN_NAMES = ['HostBot', 'Player2', 'Player3'];
const ADMIN_AVATARS = ['🤖', '👾', '🦊'];

function makeAdminPlayerId(slot: number): string {
  const key = `qg_admin_pid_${slot}`;
  let id = localStorage.getItem(key);
  if (!id) {
    id = `admin-${slot}-${crypto.randomUUID()}`;
    localStorage.setItem(key, id);
  }
  return id;
}

interface PaneState {
  playerId: string;
  room: Room | null;
  players: Player[];
  submissions: Submission[];
  votes: Vote[];
}

export function AdminPanel({ onExit }: { onExit: () => void }) {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string>('');
  const [bootError, setBootError] = useState<string | null>(null);
  const [booting, setBooting] = useState(true);

  const panes = useRef<PaneState[]>([
    { playerId: makeAdminPlayerId(0), room: null, players: [], submissions: [], votes: [] },
    { playerId: makeAdminPlayerId(1), room: null, players: [], submissions: [], votes: [] },
    { playerId: makeAdminPlayerId(2), room: null, players: [], submissions: [], votes: [] },
  ]);

  const [, forceTick] = useState(0);
  const tick = useCallback(() => forceTick((n) => n + 1), []);

  const fetchAll = useCallback(async (rid: string, round: number) => {
    const [roomRes, playersRes, subsRes, votesRes] = await Promise.all([
      supabase.from('qg_rooms').select('*').eq('id', rid).single(),
      supabase.from('qg_players').select('*').eq('room_id', rid).order('created_at'),
      supabase.from('qg_submissions').select('*').eq('room_id', rid).eq('round', round),
      supabase.from('qg_votes').select('*').eq('room_id', rid).eq('round', round),
    ]);
    panes.current = panes.current.map((p) => ({
      ...p,
      room: roomRes.data as Room,
      players: (playersRes.data as Player[]) ?? [],
      submissions: (subsRes.data as Submission[]) ?? [],
      votes: (votesRes.data as Vote[]) ?? [],
    }));
    tick();
  }, [tick]);

  // Boot: create room + insert 3 players
  useEffect(() => {
    void (async () => {
      try {
        const code = genRoomCode();
        const hostId = panes.current[0].playerId;
        const { data: roomData, error: roomErr } = await supabase
          .from('qg_rooms')
          .insert({ code, host_player_id: hostId })
          .select()
          .single();
        if (roomErr || !roomData) throw new Error('Could not create admin room.');
        const rid = roomData.id;
        setRoomId(rid);
        setRoomCode(code);

        await Promise.all(
          panes.current.map((p, i) =>
            supabase.from('qg_players').insert({
              room_id: rid,
              player_id: p.playerId,
              nickname: ADMIN_NAMES[i],
              avatar_emoji: ADMIN_AVATARS[i],
              is_host: i === 0,
            })
          )
        );

        await fetchAll(rid, 0);

        // Subscribe to realtime for the shared room
        supabase
          .channel(`admin-room-${rid}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'qg_rooms', filter: `id=eq.${rid}` },
            (payload) => {
              const r = payload.new as Room;
              panes.current = panes.current.map((p) => ({ ...p, room: r }));
              void fetchAll(rid, r.round);
            })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'qg_players', filter: `room_id=eq.${rid}` },
            (payload) => {
              setPlayersInPanes(payload);
              tick();
            })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'qg_submissions', filter: `room_id=eq.${rid}` },
            (payload) => {
              updateListInPanes('submissions', payload);
              tick();
            })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'qg_votes', filter: `room_id=eq.${rid}` },
            (payload) => {
              updateListInPanes('votes', payload);
              tick();
            })
          .subscribe();
      } catch (e) {
        setBootError(e instanceof Error ? e.message : 'Boot failed.');
      } finally {
        setBooting(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setPlayersInPanes(payload: { eventType: string; new?: Record<string, unknown>; old?: Record<string, unknown> }) {
    panes.current = panes.current.map((p) => {
      let players = p.players;
      if (payload.eventType === 'DELETE' && payload.old) {
        players = players.filter((pl) => pl.id !== (payload.old as unknown as Player).id);
      } else if (payload.new) {
        const newRow = payload.new as unknown as Player;
        const idx = players.findIndex((pl) => pl.id === newRow.id);
        if (idx >= 0) { const c = [...players]; c[idx] = newRow; players = c; }
        else players = [...players, newRow];
      }
      return { ...p, players };
    });
  }

  function updateListInPanes(key: 'submissions' | 'votes', payload: { eventType: string; new?: Record<string, unknown>; old?: Record<string, unknown> }) {
    panes.current = panes.current.map((p) => {
      let list = p[key] as (Submission | Vote)[];
      if (payload.eventType === 'DELETE' && payload.old) {
        list = list.filter((x) => x.id !== (payload.old as unknown as Submission | Vote).id);
      } else if (payload.new) {
        const newRow = payload.new as unknown as Submission | Vote;
        const idx = list.findIndex((x) => x.id === newRow.id);
        if (idx >= 0) { const c = [...list]; c[idx] = newRow; list = c; }
        else list = [...list, newRow];
      }
      return { ...p, [key]: list };
    });
  }

  const cleanup = useCallback(() => {
    if (roomId) {
      supabase.channel(`admin-room-${roomId}`).unsubscribe();
      // delete all players + room
      void supabase.from('qg_players').delete().eq('room_id', roomId);
      void supabase.from('qg_rooms').delete().eq('id', roomId);
    }
  }, [roomId]);

  const handleExit = useCallback(() => {
    cleanup();
    onExit();
  }, [cleanup, onExit]);

  useEffect(() => {
    return () => { cleanup(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Zero-Refresh Auto-Start: the host pane (slot 0) watches the active player
  // count. The instant at least 2 players are present in the room, transition
  // to the bluff/prompt phase automatically — no manual click or page refresh.
  const hostPane = panes.current[0];
  useEffect(() => {
    if (!hostPane.room || hostPane.room.phase !== 'lobby') return;
    if (hostPane.players.length < 2 || !hostPane.players.every((player) => player.ready)) return;
    void makeAction(hostPane, tick).startGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hostPane.room, hostPane.players, tick]);

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="font-mono text-neon-purple animate-pulse">Booting admin room…</p>
      </div>
    );
  }

  if (bootError) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="card-brutal max-w-md p-6 text-center">
          <p className="text-red-400 font-bold">{bootError}</p>
          <button onClick={onExit} className="btn-brutal mt-4 bg-neon-pink text-white">Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-midnight">
      {/* Admin header */}
      <div className="sticky top-0 z-40 border-b-[3px] border-black bg-midnight-card px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="chip bg-neon-amber text-black">ADMIN MODE</span>
            <span className="font-mono text-sm text-white/60">Room: {roomCode}</span>
          </div>
          <button onClick={handleExit} className="btn-brutal bg-red-500 text-white text-sm !px-4 !py-2">
            Exit Admin
          </button>
        </div>
      </div>

      {/* Split panes */}
      <div className="flex h-[calc(100vh-56px)] flex-col">
        {/* Player 1 - host - left half */}
        <div className="grid h-full grid-cols-1 lg:grid-cols-2">
          <PaneWrapper title="Player 1 (Host)" accent="#8B5CF6" borderRight>
            {panes.current[0].room && (
              <GamePane
                state={panes.current[0]}
                onAction={makeAction(panes.current[0], tick)}
              />
            )}
          </PaneWrapper>

          {/* Right half: P2 + P3 stacked */}
          <div className="grid h-full grid-rows-2">
            <PaneWrapper title="Player 2" accent="#06E6CF" borderBottom>
              {panes.current[1].room && (
                <GamePane
                  state={panes.current[1]}
                  onAction={makeAction(panes.current[1], tick)}
                />
              )}
            </PaneWrapper>
            <PaneWrapper title="Player 3" accent="#EC4899">
              {panes.current[2].room && (
                <GamePane
                  state={panes.current[2]}
                  onAction={makeAction(panes.current[2], tick)}
                />
              )}
            </PaneWrapper>
          </div>
        </div>
      </div>
    </div>
  );
}

function PaneWrapper({
  title,
  accent,
  children,
  borderRight,
  borderBottom,
}: {
  title: string;
  accent: string;
  children: React.ReactNode;
  borderRight?: boolean;
  borderBottom?: boolean;
}) {
  return (
    <div className={`flex flex-col overflow-hidden ${borderRight ? 'lg:border-r-[3px] border-black' : ''} ${borderBottom ? 'border-b-[3px] border-black' : ''}`}>
      <div className="shrink-0 border-b-2 border-black px-3 py-1.5" style={{ background: `${accent}22` }}>
        <span className="font-mono text-xs font-bold uppercase tracking-wider" style={{ color: accent }}>
          {title}
        </span>
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

// Build action callbacks for a pane
function makeAction(state: PaneState, _tick: () => void) {
  return {
    async setReady(ready: boolean) {
      const me = state.players.find((p) => p.player_id === state.playerId);
      if (me) await supabase.from('qg_players').update({ ready }).eq('id', me.id);
    },
    async startGame() {
      if (!state.room) return;
      const prompt = await pickPrompt();
      if (!prompt) return;
      // Clear stale per-round data
      await Promise.all([
        supabase.from('qg_submissions').delete().eq('room_id', state.room.id).eq('round', 1),
        supabase.from('qg_votes').delete().eq('room_id', state.room.id).eq('round', 1),
      ]);
      await supabase.from('qg_rooms').update({
        phase: 'bluff' as Phase, round: 1, current_prompt: prompt.text,
        true_bluff: prompt.true_bluff, true_chaos: prompt.true_chaos, true_future: prompt.true_future,
        shuffled_options: null,
      }).eq('id', state.room.id);
      await supabase.from('qg_players').update({ ready: false }).eq('room_id', state.room.id);
    },
    async submitBluff(text: string, chaos: number, future: number) {
      if (!state.room) return;
      await supabase.from('qg_submissions').upsert({
        room_id: state.room.id, round: state.room.round, player_id: state.playerId,
        bluff_text: text, chaos, future,
      }, { onConflict: 'room_id,round,player_id' });
    },
    async submitVote(votedIndex: number, guessChaos: number, guessFuture: number) {
      if (!state.room) return;
      await supabase.from('qg_votes').upsert({
        room_id: state.room.id, round: state.room.round, player_id: state.playerId,
        voted_index: votedIndex, guess_chaos: guessChaos, guess_future: guessFuture,
      }, { onConflict: 'room_id,round,player_id' });
    },
    async nextRound() {
      if (!state.room) return;
      const isFinal = state.room.round >= 3;
      if (isFinal) {
        await supabase.from('qg_rooms').update({ phase: 'finished' as Phase, status: 'finished' }).eq('id', state.room.id);
        return;
      }
      const next = state.room.round + 1;
      // Clear stale per-round data for the upcoming round
      await Promise.all([
        supabase.from('qg_submissions').delete().eq('room_id', state.room.id).eq('round', next),
        supabase.from('qg_votes').delete().eq('room_id', state.room.id).eq('round', next),
      ]);
      const prompt = await pickPrompt();
      if (!prompt) return;
      await supabase.from('qg_rooms').update({
        phase: 'bluff' as Phase, round: next,
        current_prompt: prompt.text, true_bluff: prompt.true_bluff,
        true_chaos: prompt.true_chaos, true_future: prompt.true_future, shuffled_options: null,
      }).eq('id', state.room.id);
      await supabase.from('qg_players').update({ ready: false }).eq('room_id', state.room.id);
    },
    async leaveRoom() {
      const me = state.players.find((p) => p.player_id === state.playerId);
      if (me) await supabase.from('qg_players').delete().eq('id', me.id);
    },
  };
}

async function pickPrompt(): Promise<PromptRow | null> {
  const { data, error } = await supabase.from('qg_prompts').select('*');
  if (error || !data || data.length === 0) return null;
  return data[Math.floor(Math.random() * data.length)] as PromptRow;
}
