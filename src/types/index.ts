export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  created_at: string;
  is_superadmin?: boolean;
}

export interface Community {
  id: string;
  created_by: string;
  name: string;
  slug: string;
  description: string;
  avatar_url: string | null;
  invite_code: string;
  is_private: boolean;
  created_at: string;
  member_count?: number;
}

export interface CommunityMember {
  id: string;
  community_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
  profile?: Profile;
}

export interface Task {
  id: string;
  community_id: string;
  assigned_to: string | null;
  assigned_by: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  progress: number;
  deadline: string | null;
  created_at: string;
  updated_at: string;
  assignee?: Profile;
}

export interface TaskComment {
  id: string;
  task_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author?: Profile;
}

export interface CommunityMessage {
  id: string;
  community_id: string;
  sender_id: string;
  content: string | null;
  media_url: string | null;
  message_type: 'text' | 'image' | 'file';
  reply_to: string | null;
  is_edited: boolean;
  sent_at: string;
  sender?: Profile;
  quoted_message?: CommunityMessage;
}

export interface DirectMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  is_read: boolean;
  sent_at: string;
  sender?: Profile;
  recipient?: Profile;
}

export interface UserNote {
  id: string;
  user_id: string;
  title: string;
  body: string;
  status: 'active' | 'done' | 'archived';
  priority: 'low' | 'medium' | 'high';
  progress: number;
  linked_task_id: string | null;
  created_at: string;
  updated_at: string;
  tasks?: {
    id: string;
    title: string;
    status: string;
    community_id: string;
    communities: { name: string; slug: string } | null;
  } | null;
}
