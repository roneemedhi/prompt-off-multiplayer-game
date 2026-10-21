/*
# Prompt Off: Quantum Bluff — multiplayer party game schema

1. Overview
   A real-time multiplayer party game. Players join a room by code, write bluff prompts to fool each other, vote on the true answer, and match sliders for bonus points. No sign-in; anonymous players identified by a client-generated UUID stored in localStorage.

2. Tables
   - `qg_rooms`: a game room. code = 4-letter join code. host_player_id points at the host. phase tracks the state machine (lobby/bluff/voting/scoreboard). round increments per round. current_prompt is the surreal prompt for the active round. true_chaos / true_future are the host's (or game's) slider answers. status: active/finished.
   - `qg_players`: a player in a room. room_id FK. player_id (client UUID). nickname. avatar_emoji. is_host. score.
   - `qg_submissions`: each player's bluff for the current round. room_id + round. bluff_text, chaos, future. submitted_at. One row per player per round (unique).
   - `qg_votes`: each player's vote for which option they think is the true answer (option_index = shuffled index), plus their guessed slider values. One row per player per round.
   - `qg_prompts`: a static bank of surreal concept prompts the game draws from.

3. Security
   - No sign-in screen. All policies are TO anon, authenticated (the frontend uses the anon key).
   - All data is intentionally shared within a room (party game) — USING (true) is appropriate here.
   - Full CRUD for anon on all game tables.

4. Notes
   - Realtime is enabled via Supabase realtime (broadcast/presence not required; we subscribe to table changes).
   - Room codes are 4 uppercase letters. UNIQUE constraint.
   - Submissions and votes are unique per (room_id, round, player_id) so re-submits upsert cleanly.
*/

CREATE TABLE IF NOT EXISTS qg_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  host_player_id text NOT NULL,
  phase text NOT NULL DEFAULT 'lobby',
  round int NOT NULL DEFAULT 0,
  current_prompt text,
  true_chaos int NOT NULL DEFAULT 50,
  true_future int NOT NULL DEFAULT 50,
  true_bluff text NOT NULL DEFAULT '',
  shuffled_options jsonb,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE qg_rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_rooms" ON qg_rooms;
CREATE POLICY "anon_read_rooms" ON qg_rooms FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_rooms" ON qg_rooms;
CREATE POLICY "anon_insert_rooms" ON qg_rooms FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_rooms" ON qg_rooms;
CREATE POLICY "anon_update_rooms" ON qg_rooms FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_rooms" ON qg_rooms;
CREATE POLICY "anon_delete_rooms" ON qg_rooms FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS qg_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES qg_rooms(id) ON DELETE CASCADE,
  player_id text NOT NULL,
  nickname text NOT NULL,
  avatar_emoji text NOT NULL DEFAULT '🤖',
  is_host boolean NOT NULL DEFAULT false,
  score int NOT NULL DEFAULT 0,
  ready boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE (room_id, player_id)
);

ALTER TABLE qg_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_players" ON qg_players;
CREATE POLICY "anon_read_players" ON qg_players FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_players" ON qg_players;
CREATE POLICY "anon_insert_players" ON qg_players FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_players" ON qg_players;
CREATE POLICY "anon_update_players" ON qg_players FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_players" ON qg_players;
CREATE POLICY "anon_delete_players" ON qg_players FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS qg_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES qg_rooms(id) ON DELETE CASCADE,
  round int NOT NULL,
  player_id text NOT NULL,
  bluff_text text NOT NULL DEFAULT '',
  chaos int NOT NULL DEFAULT 50,
  future int NOT NULL DEFAULT 50,
  submitted_at timestamptz DEFAULT now(),
  UNIQUE (room_id, round, player_id)
);

ALTER TABLE qg_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_submissions" ON qg_submissions;
CREATE POLICY "anon_read_submissions" ON qg_submissions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_submissions" ON qg_submissions;
CREATE POLICY "anon_insert_submissions" ON qg_submissions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_submissions" ON qg_submissions;
CREATE POLICY "anon_update_submissions" ON qg_submissions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_submissions" ON qg_submissions;
CREATE POLICY "anon_delete_submissions" ON qg_submissions FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS qg_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES qg_rooms(id) ON DELETE CASCADE,
  round int NOT NULL,
  player_id text NOT NULL,
  voted_index int,
  guess_chaos int NOT NULL DEFAULT 50,
  guess_future int NOT NULL DEFAULT 50,
  submitted_at timestamptz DEFAULT now(),
  UNIQUE (room_id, round, player_id)
);

ALTER TABLE qg_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_votes" ON qg_votes;
CREATE POLICY "anon_read_votes" ON qg_votes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_votes" ON qg_votes;
CREATE POLICY "anon_insert_votes" ON qg_votes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_votes" ON qg_votes;
CREATE POLICY "anon_update_votes" ON qg_votes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_votes" ON qg_votes;
CREATE POLICY "anon_delete_votes" ON qg_votes FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS qg_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  true_bluff text NOT NULL,
  true_chaos int NOT NULL DEFAULT 50,
  true_future int NOT NULL DEFAULT 50
);

ALTER TABLE qg_prompts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_prompts" ON qg_prompts;
CREATE POLICY "anon_read_prompts" ON qg_prompts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_prompts" ON qg_prompts;
CREATE POLICY "anon_insert_prompts" ON qg_prompts FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Seed a bank of surreal prompts
INSERT INTO qg_prompts (text, true_bluff, true_chaos, true_future) VALUES
  ('A cybernetic cat teaching ancient history to glowing neon mushrooms', 'A robot feline professor lecturing bioluminescent fungi on the rise and fall of Rome', 72, 64),
  ('A sentient waffle running for mayor of a floating cloud city', 'An intelligent breakfast pastry campaigning for political office in a sky-borne metropolis', 81, 55),
  ('Two rival grandmas breakdancing for the last jar of cosmic jam', 'Elderly women engaged in competitive street dance to win a galactic preserve', 66, 48),
  ('A melancholy stapler composing haiku about office romance', 'A sad office tool writing minimalist poetry about workplace love', 58, 71),
  ('A dragon running a drive-through taco stand on Mars', 'A fire-breathing reptile operating a fast food taco window on the red planet', 74, 62),
  ('An octopus DJ spinning records at an underwater wedding', 'A multi-tentacled cephalopod disc jockey at a submarine marriage ceremony', 69, 77),
  ('A time-traveling toaster reviewing medieval battle reenactments', 'A chronologically displaced kitchen appliance critiquing historical war performances', 85, 80),
  ('A cactus giving motivational speeches to anxious cacti', 'A desert plant delivering self-help talks to neurotic succulents', 54, 60),
  ('A ghost trying to start a podcast but keeps phasing through the mic', 'A spectral being attempting audio recording but intangibly passing through equipment', 63, 52),
  ('A robot gardener growing digital flowers in a server farm', 'An android botanist cultivating virtual blooms inside a data center', 57, 85),
  ('A penguin negotiating a peace treaty with a gang of seagulls', 'A flightless Antarctic bird brokering diplomacy with aggressive coastal birds', 70, 45),
  ('A cloud that works as a therapist for other stressed clouds', 'A weather formation practicing mental health counseling for fellow atmospheric masses', 61, 58)
ON CONFLICT DO NOTHING;
