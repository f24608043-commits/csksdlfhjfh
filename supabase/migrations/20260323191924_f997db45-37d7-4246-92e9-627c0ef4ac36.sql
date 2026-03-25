
-- 1. Personal notes table
CREATE TABLE IF NOT EXISTS user_notes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title         text NOT NULL,
  body          text DEFAULT '',
  status        text NOT NULL DEFAULT 'active',
  priority      text NOT NULL DEFAULT 'medium',
  progress      integer NOT NULL DEFAULT 0,
  linked_task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now()
);

-- 2. RLS for user_notes
ALTER TABLE user_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notes_select" ON user_notes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "notes_insert" ON user_notes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notes_update" ON user_notes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "notes_delete" ON user_notes FOR DELETE USING (auth.uid() = user_id);

-- 3. Auto-update updated_at on notes
CREATE OR REPLACE FUNCTION update_user_notes_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER user_notes_updated_at
  BEFORE UPDATE ON user_notes
  FOR EACH ROW EXECUTE FUNCTION update_user_notes_updated_at();

-- 4. Indexes for notes
CREATE INDEX IF NOT EXISTS idx_user_notes_user_id ON user_notes(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notes_status ON user_notes(user_id, status);
CREATE INDEX IF NOT EXISTS idx_user_notes_linked_task ON user_notes(linked_task_id) WHERE linked_task_id IS NOT NULL;

-- 5. Additional performance indexes
CREATE INDEX IF NOT EXISTS idx_community_messages_community_sent ON community_messages(community_id, sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_direct_messages_conversation ON direct_messages(sender_id, recipient_id, sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(community_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_deadline ON tasks(assigned_to, deadline) WHERE deadline IS NOT NULL;
