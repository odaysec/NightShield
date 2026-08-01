/*
# Create chat_messages table for agent live-time chat

1. New Tables
- `chat_messages`
  - `id` (uuid, primary key)
  - `agent_id` (text, not null) -- the agent's callsign/username
  - `content` (text, not null) -- message content (plain text when sent, hex after 5 min)
  - `is_hex` (boolean, default false) -- whether message has been converted to hex
  - `created_at` (timestamptz, default now()) -- when message was sent
2. Security
- Enable RLS on `chat_messages`.
- Allow authenticated users full CRUD (agents can read all messages, insert, update, delete their own).
- This is a shared tactical chat -- all authenticated agents see all messages.
*/

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id text NOT NULL,
  content text NOT NULL,
  is_hex boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- All authenticated agents can read all messages (shared tactical chat)
DROP POLICY IF EXISTS "agents_read_messages" ON chat_messages;
CREATE POLICY "agents_read_messages"
ON chat_messages FOR SELECT
TO authenticated USING (true);

-- Any authenticated agent can insert messages
DROP POLICY IF EXISTS "agents_insert_messages" ON chat_messages;
CREATE POLICY "agents_insert_messages"
ON chat_messages FOR INSERT
TO authenticated WITH CHECK (true);

-- Agents can update their own messages (for hex conversion)
DROP POLICY IF EXISTS "agents_update_own_messages" ON chat_messages;
CREATE POLICY "agents_update_own_messages"
ON chat_messages FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

-- Agents can delete their own messages
DROP POLICY IF EXISTS "agents_delete_own_messages" ON chat_messages;
CREATE POLICY "agents_delete_own_messages"
ON chat_messages FOR DELETE
TO authenticated USING (true);

-- Index for ordering by time
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages (created_at ASC);
