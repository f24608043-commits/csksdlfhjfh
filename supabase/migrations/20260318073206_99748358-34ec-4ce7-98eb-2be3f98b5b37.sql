
-- 1. Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  display_name text NOT NULL,
  avatar_url text,
  bio text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- 2. Communities
CREATE TABLE public.communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text DEFAULT '',
  avatar_url text,
  invite_code text UNIQUE NOT NULL DEFAULT substring(md5(random()::text), 1, 10),
  is_private boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 3. Community members
CREATE TABLE public.community_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','member')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE(community_id, user_id)
);

-- 4. Tasks
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_by uuid NOT NULL REFERENCES public.profiles(id),
  title text NOT NULL,
  description text DEFAULT '',
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in_progress','review','done')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  deadline timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 5. Task comments
CREATE TABLE public.task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- 6. Community messages
CREATE TABLE public.community_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id),
  content text,
  media_url text,
  message_type text NOT NULL DEFAULT 'text' CHECK (message_type IN ('text','image','file')),
  reply_to uuid REFERENCES public.community_messages(id) ON DELETE SET NULL,
  is_edited boolean DEFAULT false,
  sent_at timestamptz DEFAULT now()
);

-- 7. Direct messages
CREATE TABLE public.direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id),
  content text NOT NULL,
  is_read boolean DEFAULT false,
  sent_at timestamptz DEFAULT now()
);

-- 8. Message read receipts
CREATE TABLE public.message_reads (
  message_id uuid NOT NULL REFERENCES public.community_messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  read_at timestamptz DEFAULT now(),
  PRIMARY KEY (message_id, user_id)
);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable Realtime for chat tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_messages;

-- RLS: profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_update" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- RLS: communities
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "communities_select" ON public.communities FOR SELECT USING (
  is_private = false OR
  EXISTS (SELECT 1 FROM public.community_members WHERE community_id = communities.id AND user_id = auth.uid())
);
CREATE POLICY "communities_insert" ON public.communities FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "communities_update" ON public.communities FOR UPDATE USING (auth.uid() = created_by);
CREATE POLICY "communities_delete" ON public.communities FOR DELETE USING (auth.uid() = created_by);

-- RLS: community_members
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;

-- Security definer functions to avoid recursion
CREATE OR REPLACE FUNCTION public.is_community_member(_community_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.community_members
    WHERE community_id = _community_id AND user_id = _user_id
  )
$$;

CREATE OR REPLACE FUNCTION public.get_member_role(_community_id uuid, _user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.community_members
  WHERE community_id = _community_id AND user_id = _user_id
  LIMIT 1
$$;

CREATE POLICY "members_select" ON public.community_members FOR SELECT USING (
  public.is_community_member(community_id, auth.uid()) OR user_id = auth.uid()
);
CREATE POLICY "members_insert" ON public.community_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "members_delete" ON public.community_members FOR DELETE USING (
  user_id = auth.uid() OR
  public.get_member_role(community_id, auth.uid()) IN ('owner','admin')
);

-- RLS: tasks
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tasks_select" ON public.tasks FOR SELECT USING (
  public.is_community_member(community_id, auth.uid())
);
CREATE POLICY "tasks_insert" ON public.tasks FOR INSERT WITH CHECK (
  public.get_member_role(community_id, auth.uid()) IN ('owner','admin')
);
CREATE POLICY "tasks_update" ON public.tasks FOR UPDATE USING (
  assigned_to = auth.uid() OR
  public.get_member_role(community_id, auth.uid()) IN ('owner','admin')
);
CREATE POLICY "tasks_delete" ON public.tasks FOR DELETE USING (
  public.get_member_role(community_id, auth.uid()) IN ('owner','admin')
);

-- RLS: task_comments
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "task_comments_select" ON public.task_comments FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_comments.task_id AND public.is_community_member(t.community_id, auth.uid()))
);
CREATE POLICY "task_comments_insert" ON public.task_comments FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS: community_messages
ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cm_select" ON public.community_messages FOR SELECT USING (
  public.is_community_member(community_id, auth.uid())
);
CREATE POLICY "cm_insert" ON public.community_messages FOR INSERT WITH CHECK (
  auth.uid() = sender_id AND public.is_community_member(community_id, auth.uid())
);
CREATE POLICY "cm_delete" ON public.community_messages FOR DELETE USING (
  sender_id = auth.uid() OR
  public.get_member_role(community_id, auth.uid()) IN ('owner','admin')
);

-- RLS: direct_messages
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dm_select" ON public.direct_messages FOR SELECT USING (
  auth.uid() = sender_id OR auth.uid() = recipient_id
);
CREATE POLICY "dm_insert" ON public.direct_messages FOR INSERT WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "dm_update" ON public.direct_messages FOR UPDATE USING (auth.uid() = recipient_id);

-- RLS: message_reads
ALTER TABLE public.message_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reads_select" ON public.message_reads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "reads_insert" ON public.message_reads FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('attachments', 'attachments', true);

-- Storage policies
CREATE POLICY "Avatar public read" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Avatar auth upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');
CREATE POLICY "Avatar auth update" ON storage.objects FOR UPDATE USING (bucket_id = 'avatars' AND auth.role() = 'authenticated');
CREATE POLICY "Avatar auth delete" ON storage.objects FOR DELETE USING (bucket_id = 'avatars' AND auth.role() = 'authenticated');

CREATE POLICY "Attachment public read" ON storage.objects FOR SELECT USING (bucket_id = 'attachments');
CREATE POLICY "Attachment auth upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'attachments' AND auth.role() = 'authenticated');
CREATE POLICY "Attachment auth update" ON storage.objects FOR UPDATE USING (bucket_id = 'attachments' AND auth.role() = 'authenticated');
CREATE POLICY "Attachment auth delete" ON storage.objects FOR DELETE USING (bucket_id = 'attachments' AND auth.role() = 'authenticated');
