export type Phase = 'lobby' | 'bluff' | 'voting' | 'scoreboard' | 'finished';

export interface Room {
  id: string;
  code: string;
  host_player_id: string;
  phase: Phase;
  round: number;
  current_prompt: string | null;
  true_chaos: number;
  true_future: number;
  true_bluff: string;
  shuffled_options: ShuffledOption[] | null;
  status: string;
  created_at: string;
}

export interface ShuffledOption {
  text: string;
  author_id: string; // 'truth' for the real answer
  is_truth: boolean;
}

export interface Player {
  id: string;
  room_id: string;
  player_id: string;
  nickname: string;
  avatar_emoji: string;
  is_host: boolean;
  score: number;
  ready: boolean;
  created_at: string;
}

export interface Submission {
  id: string;
  room_id: string;
  round: number;
  player_id: string;
  bluff_text: string;
  chaos: number;
  future: number;
  submitted_at: string;
}

export interface Vote {
  id: string;
  room_id: string;
  round: number;
  player_id: string;
  voted_index: number | null;
  guess_chaos: number;
  guess_future: number;
  submitted_at: string;
}

export interface PromptRow {
  id: string;
  text: string;
  true_bluff: string;
  true_chaos: number;
  true_future: number;
}
