import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, getOrCreatePlayerId, genRoomCode } from './supabase';
import type { Room, Player, Submission, Vote, PromptRow, ShuffledOption, Phase } from './types';

export const AVATARS = ['🤖', '👾', '🦊', '🐉', '🦄', '🐙', '🦁', '🐼', '🐸', '🦉', '🐺', '🦅'];

export interface GameApi {
  playerId: string;
  room: Room | null;
  players: Player[];
  submissions: Submission[];
  votes: Vote[];
  me: Player | null;
  mySubmission: Submission | null;
  myVote: Vote | null;
  loading: boolean;
  error: string | null;
  createRoom: (nickname: string, avatar: string) => Promise<void>;
  joinRoom: (code: string, nickname: string, avatar: string) => Promise<void>;
  setReady: (ready: boolean) => Promise<void>;
  startGame: () => Promise<void>;
  submitBluff: (text: string, chaos: number, future: number) => Promise<void>;
  expireBluff: (text?: string, chaos?: number, future?: number) => Promise<void>;
  submitVote: (votedIndex: number, guessChaos: number, guessFuture: number) => Promise<void>;
  nextRound: () => Promise<void>;
  finishGame: () => Promise<void>;
  leaveRoom: () => Promise<void>;
  resetError: () => void;
}

export function useGame(): GameApi {
  const playerId = useRef(getOrCreatePlayerId()).current;
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roomRef = useRef<string | null>(null);
  const startingRoomRef = useRef<string | null>(null);
  const scoringRoundRef = useRef<string | null>(null);

  const me = players.find((p) => p.player_id === playerId) ?? null;
  const mySubmission = submissions.find((s) => s.player_id === playerId) ?? null;
  const myVote = votes.find((v) => v.player_id === playerId) ?? null;

  const resetError = useCallback(() => setError(null), []);

  const fetchRoomData = useCallback(async (roomId: string, round: number) => {
    const [roomRes, playersRes, subsRes, votesRes] = await Promise.all([
      supabase.from('qg_rooms').select('*').eq('id', roomId).single(),
      supabase.from('qg_players').select('*').eq('room_id', roomId).order('created_at'),
      supabase.from('qg_submissions').select('*').eq('room_id', roomId).eq('round', round),
      supabase.from('qg_votes').select('*').eq('room_id', roomId).eq('round', round),
    ]);
    if (roomRes.data) setRoom(roomRes.data as Room);
    if (playersRes.data) setPlayers(playersRes.data as Player[]);
    if (subsRes.data) setSubmissions(subsRes.data as Submission[]);
    if (votesRes.data) setVotes(votesRes.data as Vote[]);
  }, []);

  const subscribe = useCallback(
    (roomId: string) => {
      if (roomRef.current === roomId) return;
      roomRef.current = roomId;

      supabase
        .channel(`room-${roomId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'qg_rooms', filter: `id=eq.${roomId}` },
          (payload) => {
            const newRoom = payload.new as Room;
            setRoom(newRoom);
            void fetchRoomData(roomId, newRoom.round);
          })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'qg_players', filter: `room_id=eq.${roomId}` },
          (payload) => {
            setPlayers((prev) => {
              if (payload.eventType === 'DELETE') return prev.filter((p) => p.id !== (payload.old as Player).id);
              const newRow = payload.new as Player;
              const idx = prev.findIndex((p) => p.id === newRow.id);
              if (idx >= 0) {
                const copy = [...prev];
                copy[idx] = newRow;
                return copy;
              }
              return [...prev, newRow];
            });
          })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'qg_submissions', filter: `room_id=eq.${roomId}` },
          (payload) => {
            setSubmissions((prev) => {
              if (payload.eventType === 'DELETE') return prev.filter((s) => s.id !== (payload.old as Submission).id);
              const newRow = payload.new as Submission;
              const idx = prev.findIndex((s) => s.id === newRow.id);
              if (idx >= 0) { const c = [...prev]; c[idx] = newRow; return c; }
              return [...prev, newRow];
            });
          })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'qg_votes', filter: `room_id=eq.${roomId}` },
          (payload) => {
            setVotes((prev) => {
              if (payload.eventType === 'DELETE') return prev.filter((v) => v.id !== (payload.old as Vote).id);
              const newRow = payload.new as Vote;
              const idx = prev.findIndex((v) => v.id === newRow.id);
              if (idx >= 0) { const c = [...prev]; c[idx] = newRow; return c; }
              return [...prev, newRow];
            });
          })
        .subscribe();
    },
    [fetchRoomData]
  );

  const unsubscribe = useCallback(() => {
    if (roomRef.current) {
      supabase.channel(`room-${roomRef.current}`).unsubscribe();
      roomRef.current = null;
    }
  }, []);

  const createRoom = useCallback(async (nickname: string, avatar: string) => {
    setLoading(true);
    setError(null);
    try {
      const code = genRoomCode();
      const { data: roomData, error: roomErr } = await supabase
        .from('qg_rooms')
        .insert({ code, host_player_id: playerId })
        .select()
        .single();
      if (roomErr || !roomData) throw new Error('Could not create room. Try again.');
      const roomId = roomData.id;

      const { error: pErr } = await supabase
        .from('qg_players')
        .insert({ room_id: roomId, player_id: playerId, nickname, avatar_emoji: avatar, is_host: true });
      if (pErr) throw new Error('Could not join as host.');

      setRoom(roomData as Room);
      void fetchRoomData(roomId, 0);
      subscribe(roomId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, [playerId, fetchRoomData, subscribe]);

  const joinRoom = useCallback(async (code: string, nickname: string, avatar: string) => {
    setLoading(true);
    setError(null);
    try {
      const upper = code.toUpperCase().trim();
      const { data: roomData, error: roomErr } = await supabase
        .from('qg_rooms')
        .select('*')
        .eq('code', upper)
        .maybeSingle();
      if (roomErr) throw new Error('Lookup failed.');
      if (!roomData) throw new Error(`No room with code ${upper}.`);
      if (roomData.status === 'finished') throw new Error('That game has already ended.');

      // Fetch current players in the room for validation
      const { data: roomPlayers } = await supabase
        .from('qg_players')
        .select('id, player_id, nickname')
        .eq('room_id', roomData.id);

      // Capacity check: max 5 players
      if ((roomPlayers?.length ?? 0) >= 5) {
        throw new Error('This room is full (Max 5 players).');
      }

      // Unique-name check: exact match is blocked (excluding our own rejoin)
      const nameTaken = (roomPlayers ?? []).some(
        (p) => p.nickname === nickname && p.player_id !== playerId
      );
      if (nameTaken) {
        throw new Error('This name is already taken in this room.');
      }

      const { data: existing } = await supabase
        .from('qg_players')
        .select('id')
        .eq('room_id', roomData.id)
        .eq('player_id', playerId)
        .maybeSingle();

      if (!existing) {
        const { error: pErr } = await supabase
          .from('qg_players')
          .insert({ room_id: roomData.id, player_id: playerId, nickname, avatar_emoji: avatar, is_host: false });
        if (pErr) throw new Error('Could not join room.');
      }

      setRoom(roomData as Room);
      void fetchRoomData(roomData.id, roomData.round);
      subscribe(roomData.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, [playerId, fetchRoomData, subscribe]);

  const setReady = useCallback(async (ready: boolean) => {
    if (!me) return;
    await supabase.from('qg_players').update({ ready }).eq('id', me.id);
  }, [me]);

  const pickPrompt = useCallback(async (): Promise<PromptRow | null> => {
    const { data, error } = await supabase.from('qg_prompts').select('*');
    if (error || !data || data.length === 0) return null;
    return data[Math.floor(Math.random() * data.length)] as PromptRow;
  }, []);

  const beginRound = useCallback(async (roundNum: number) => {
    if (!room || !me?.is_host) return;
    if (roundNum === 1 && room.phase !== 'lobby') return;
    if (roundNum === 1 && startingRoomRef.current === room.id) return;

    if (roundNum === 1) startingRoomRef.current = room.id;

    try {
      const prompt = await pickPrompt();
      if (!prompt) throw new Error('No prompts available.');

      await Promise.all([
        supabase.from('qg_submissions').delete().eq('room_id', room.id).eq('round', roundNum),
        supabase.from('qg_votes').delete().eq('room_id', room.id).eq('round', roundNum),
      ]);

      const { error: roomError } = await supabase.from('qg_rooms').update({
        phase: 'bluff' as Phase,
        round: roundNum,
        current_prompt: prompt.text,
        true_bluff: prompt.true_bluff,
        true_chaos: prompt.true_chaos,
        true_future: prompt.true_future,
        shuffled_options: null,
      }).eq('id', room.id);
      if (roomError) throw roomError;

      const { error: playersError } = await supabase
        .from('qg_players')
        .update({ ready: false })
        .eq('room_id', room.id);
      if (playersError) throw playersError;
    } catch (e) {
      if (roundNum === 1) startingRoomRef.current = null;
      setError(e instanceof Error ? e.message : 'Could not start the game.');
    }
  }, [room, me, pickPrompt]);

  const startGame = useCallback(async () => {
    await beginRound(1);
  }, [beginRound]);

  // Auto-start once every connected player is ready. Only the host writes the
  // shared transition so every subscribed client receives the same room phase.
  useEffect(() => {
    if (!room || !me?.is_host || room.phase !== 'lobby') return;
    if (players.length < 2 || !players.every((player) => player.ready)) return;
    void startGame();
  }, [room, me, players, startGame]);

  const submitBluff = useCallback(async (text: string, chaos: number, future: number) => {
    if (!room) return;
    const { error } = await supabase.from('qg_submissions').upsert({
      room_id: room.id,
      round: room.round,
      player_id: playerId,
      bluff_text: text,
      chaos,
      future,
    }, { onConflict: 'room_id,round,player_id' });
    if (error) setError('Could not submit bluff.');
  }, [room, playerId]);

  const expireBluff = useCallback(async (text = 'A mysterious force beyond comprehension', chaos = 50, future = 50) => {
    if (!room || !me || room.phase !== 'bluff') return;

    const { data: currentSubmissions, error: fetchError } = await supabase
      .from('qg_submissions')
      .select('player_id')
      .eq('room_id', room.id)
      .eq('round', room.round);
    if (fetchError) {
      setError('Could not finish the bluff round.');
      return;
    }

    const submittedIds = new Set((currentSubmissions ?? []).map((submission) => submission.player_id));
    const missingPlayers = players.filter((player) => !submittedIds.has(player.player_id));
    if (me.is_host) {
      const { error } = await supabase.from('qg_submissions').upsert(
        missingPlayers.map((player) => ({
          room_id: room.id,
          round: room.round,
          player_id: player.player_id,
          bluff_text: player.player_id === me.player_id ? text : 'A mysterious force beyond comprehension',
          chaos: player.player_id === me.player_id ? chaos : 50,
          future: player.player_id === me.player_id ? future : 50,
        })),
        { onConflict: 'room_id,round,player_id' },
      );
      if (error) setError('Could not finish the bluff round.');
      return;
    }

    if (!submittedIds.has(me.player_id)) {
      await submitBluff('A mysterious force beyond comprehension', 50, 50);
    }
  }, [room, me, players, submitBluff]);

  const submitVote = useCallback(async (votedIndex: number, guessChaos: number, guessFuture: number) => {
    if (!room) return;
    const { error } = await supabase.from('qg_votes').upsert({
      room_id: room.id,
      round: room.round,
      player_id: playerId,
      voted_index: votedIndex,
      guess_chaos: guessChaos,
      guess_future: guessFuture,
    }, { onConflict: 'room_id,round,player_id' });
    if (error) setError('Could not submit vote.');
  }, [room, playerId]);

  // Host: when all bluffs are in, build shuffled options and move to voting
  useEffect(() => {
    if (!room || !me?.is_host) return;
    if (room.phase !== 'bluff') return;
    if (room.shuffled_options) return;
    const activePlayers = players.filter((p) => p.is_host || true); // all players submit
    if (players.length === 0) return;
    if (submissions.length < players.length) return;

    const options: ShuffledOption[] = [
      ...submissions.map((s) => ({ text: s.bluff_text, author_id: s.player_id, is_truth: false })),
      { text: room.true_bluff, author_id: 'truth', is_truth: true },
    ];
    // Fisher-Yates shuffle
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    void supabase.from('qg_rooms').update({ phase: 'voting' as Phase, shuffled_options: options }).eq('id', room.id);
  }, [room, me, players, submissions]);

  // Host: when all votes are in, compute scores and move to scoreboard
  useEffect(() => {
    if (!room || !me?.is_host) return;
    if (room.phase !== 'voting') return;
    if (!room.shuffled_options) return;
    if (players.length === 0) return;
    if (votes.length < players.length) return;

    const scoringKey = `${room.id}:${room.round}`;
    if (scoringRoundRef.current === scoringKey) return;
    scoringRoundRef.current = scoringKey;

    const options = room.shuffled_options;
    const truthIndex = options.findIndex((o) => o.is_truth);

    const scoreUpdates: Record<string, number> = {};
    players.forEach((p) => (scoreUpdates[p.player_id] = 0));

    votes.forEach((vote) => {
      // 100 pts for choosing truth
      if (vote.voted_index === truthIndex) {
        scoreUpdates[vote.player_id] = (scoreUpdates[vote.player_id] ?? 0) + 100;
      }
      // Slider bonus: up to 50 pts (25 per slider), based on closeness
      const chaosDelta = Math.abs(vote.guess_chaos - room.true_chaos);
      const futureDelta = Math.abs(vote.guess_future - room.true_future);
      const chaosPts = Math.round(25 * (1 - chaosDelta / 100));
      const futurePts = Math.round(25 * (1 - futureDelta / 100));
      scoreUpdates[vote.player_id] = (scoreUpdates[vote.player_id] ?? 0) + Math.max(0, chaosPts) + Math.max(0, futurePts);
    });

    // 50 pts per opponent fooled by your bluff
    options.forEach((opt) => {
      if (opt.is_truth) return;
      const foolCount = votes.filter((v) => {
        const vOpt = options[v.voted_index ?? -1];
        return vOpt && vOpt.text === opt.text && v.player_id !== opt.author_id;
      }).length;
      if (foolCount > 0 && scoreUpdates[opt.author_id] !== undefined) {
        scoreUpdates[opt.author_id] += foolCount * 50;
      }
    });

    // Apply score updates
    void (async () => {
      const scoreResults = await Promise.all(
        Object.entries(scoreUpdates).map(([pid, gained]) => {
          const p = players.find((pl) => pl.player_id === pid);
          if (!p) return Promise.resolve(null);
          return supabase.from('qg_players').update({ score: p.score + gained }).eq('id', p.id);
        })
      );
      const scoreError = scoreResults.find((result) => result?.error)?.error;
      if (scoreError) {
        scoringRoundRef.current = null;
        setError('Could not save round scores.');
        return;
      }
      const { error: phaseError } = await supabase
        .from('qg_rooms')
        .update({ phase: 'scoreboard' as Phase })
        .eq('id', room.id);
      if (phaseError) {
        scoringRoundRef.current = null;
        setError('Could not open the round results.');
      }
    })();
  }, [room, me, players, votes]);

  const nextRound = useCallback(async () => {
    if (!room || !me?.is_host) return;
    const isFinal = room.round >= 5;
    if (isFinal) {
      await supabase.from('qg_rooms').update({ phase: 'finished' as Phase, status: 'finished' }).eq('id', room.id);
      return;
    }
    const next = room.round + 1;
    // Clear stale per-round data for the upcoming round
    await Promise.all([
      supabase.from('qg_submissions').delete().eq('room_id', room.id).eq('round', next),
      supabase.from('qg_votes').delete().eq('room_id', room.id).eq('round', next),
    ]);
    const prompt = await pickPrompt();
    if (!prompt) { setError('No prompts available.'); return; }
    await supabase.from('qg_rooms').update({
      phase: 'bluff' as Phase,
      round: next,
      current_prompt: prompt.text,
      true_bluff: prompt.true_bluff,
      true_chaos: prompt.true_chaos,
      true_future: prompt.true_future,
      shuffled_options: null,
    }).eq('id', room.id);
    await supabase.from('qg_players').update({ ready: false }).eq('room_id', room.id);
  }, [room, me, pickPrompt]);

  const finishGame = useCallback(async () => {
    if (!room || !me?.is_host) return;
    await supabase.from('qg_rooms').update({ phase: 'finished' as Phase, status: 'finished' }).eq('id', room.id);
  }, [room, me]);

  const leaveRoom = useCallback(async () => {
    if (me) {
      await supabase.from('qg_players').delete().eq('id', me.id);
    }
    unsubscribe();
    startingRoomRef.current = null;
    scoringRoundRef.current = null;
    setRoom(null);
    setPlayers([]);
    setSubmissions([]);
    setVotes([]);
  }, [me, unsubscribe]);

  // Cleanup on unmount
  useEffect(() => {
    return () => { unsubscribe(); };
  }, [unsubscribe]);

  return {
    playerId,
    room,
    players,
    submissions,
    votes,
    me,
    mySubmission,
    myVote,
    loading,
    error,
    createRoom,
    joinRoom,
    setReady,
    startGame,
    submitBluff,
    expireBluff,
    submitVote,
    nextRound,
    finishGame,
    leaveRoom,
    resetError,
  };
}
