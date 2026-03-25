import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { Community, CommunityMember, Task, CommunityMessage } from '@/types';
import { formatDate } from '@/lib/utils';

export default function CommunityOverviewPage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile, refreshMemberships } = useAuth();
  const [community, setCommunity] = useState<Community | null>(null);
  const [membership, setMembership] = useState<CommunityMember | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [recentMessages, setRecentMessages] = useState<CommunityMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: c } = await supabase.from('communities').select('*').eq('slug', slug!).single();
      if (!c) { setLoading(false); return; }
      setCommunity(c as Community);

      const { count } = await supabase
        .from('community_members')
        .select('id', { count: 'exact', head: true })
        .eq('community_id', c.id);
      setMemberCount(count || 0);

      if (profile) {
        const { data: mem } = await supabase
          .from('community_members')
          .select('*')
          .eq('community_id', c.id)
          .eq('user_id', profile.id)
          .maybeSingle();
        if (mem) setMembership(mem as CommunityMember);
      }

      const { data: tasks } = await supabase
        .from('tasks')
        .select('id, title, status, priority, deadline, created_at')
        .eq('community_id', c.id)
        .order('created_at', { ascending: false })
        .limit(5);
      if (tasks) setRecentTasks(tasks as Task[]);

      const { data: msgs } = await supabase
        .from('community_messages')
        .select('id, content, sent_at, sender_id, sender:profiles!community_messages_sender_id_fkey(display_name, avatar_url)')
        .eq('community_id', c.id)
        .order('sent_at', { ascending: false })
        .limit(3);
      if (msgs) setRecentMessages(msgs as any);

      setLoading(false);
    };
    load();
  }, [slug, profile]);

  const handleJoin = async () => {
    if (!profile || !community) return;
    setJoinError('');
    setJoining(true);

    // Check already member
    const { data: existing } = await supabase
      .from('community_members')
      .select('id')
      .eq('community_id', community.id)
      .eq('user_id', profile.id)
      .maybeSingle();
    if (existing) {
      setJoinError('You are already a member of this community.');
      setJoining(false);
      return;
    }

    // Verify invite code
    if (inviteCode !== community.invite_code) {
      setJoinError('Invalid invite code.');
      setJoining(false);
      return;
    }

    if (!profile.is_superadmin) {
      const { count } = await supabase
        .from('community_members')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id);
      if ((count ?? 0) >= 2) {
        setJoinError('You can only be in two communities.');
        setJoining(false);
        return;
      }
    }

    const { error } = await supabase
      .from('community_members')
      .insert({ community_id: community.id, user_id: profile.id, role: 'member' });
    if (error) setJoinError(error.message);
    else {
      await refreshMemberships();
      window.location.reload();
    }
    setJoining(false);
  };

  if (loading) return <AppShell><div className="p-8 text-foreground">Loading...</div></AppShell>;
  if (!community) return <AppShell><div className="p-8 text-foreground">Community not found.</div></AppShell>;

  const isAdminOrOwner = membership && (membership.role === 'owner' || membership.role === 'admin');
  const isSuperAdmin = profile?.is_superadmin;

  if (!membership) {
    return (
      <AppShell>
        <div className="p-6 max-w-lg">
          <h1 className="text-xl font-bold text-foreground mb-2">{community.name}</h1>
          <p className="text-sm text-muted-foreground mb-4">{community.description}</p>
          <p className="text-sm text-muted-foreground mb-4">{memberCount} members</p>
          <div className="mb-3">
            <label className="block text-sm font-medium text-foreground mb-1">Enter Invite Code to Join</label>
            <input value={inviteCode} onChange={e => setInviteCode(e.target.value)} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" placeholder="Invite code" />
          </div>
          {joinError && <p className="text-xs text-destructive mb-3">{joinError}</p>}
          <button onClick={handleJoin} disabled={joining || !inviteCode.trim()} className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {joining ? 'Joining...' : 'Join Community'}
          </button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="p-6 max-w-4xl">
        <div className="flex items-center gap-4 mb-4">
          <Avatar url={community.avatar_url} name={community.name} size="lg" />
          <div>
            <h1 className="text-xl font-bold text-foreground">{community.name}</h1>
            <p className="text-sm text-muted-foreground">{community.description}</p>
            <p className="text-xs text-muted-foreground mt-1">{memberCount} members</p>
          </div>
        </div>

        {(isAdminOrOwner || isSuperAdmin) && (
          <div className="border border-border p-3 mb-4 text-sm">
            <span className="text-muted-foreground">Invite code: </span>
            <span className="font-mono text-foreground">{community.invite_code}</span>
          </div>
        )}

        <div className="flex gap-2 mb-6 text-sm">
          <Link to={`/c/${slug}/chat`} className="bg-primary text-primary-foreground px-3 py-1 hover:opacity-90">Chat</Link>
          <Link to={`/c/${slug}/tasks`} className="bg-primary text-primary-foreground px-3 py-1 hover:opacity-90">Tasks</Link>
          <Link to={`/c/${slug}/members`} className="bg-primary text-primary-foreground px-3 py-1 hover:opacity-90">Members</Link>
          {(isAdminOrOwner || isSuperAdmin) && (
            <Link to={`/c/${slug}/settings`} className="border border-input text-foreground px-3 py-1 hover:bg-secondary">Settings</Link>
          )}
        </div>

        <div className="mb-6">
          <h2 className="text-base font-semibold text-foreground mb-2">Recent Tasks</h2>
          {recentTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tasks yet.</p>
          ) : (
            <div className="border border-border divide-y divide-border">
              {recentTasks.map(t => (
                <div key={t.id} className="px-4 py-2 text-sm flex items-center justify-between">
                  <span className="text-foreground">{t.title}</span>
                  <div className="flex gap-2 items-center">
                    <span className="text-xs text-muted-foreground">{t.status.replace('_', ' ')}</span>
                    {t.deadline && (
                      <span className={`text-xs ${new Date(t.deadline) < new Date() ? 'text-destructive' : 'text-muted-foreground'}`}>
                        Due {formatDate(t.deadline)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-base font-semibold text-foreground mb-2">Recent Messages</h2>
          {recentMessages.length === 0 ? (
            <p className="text-sm text-muted-foreground">No messages yet.</p>
          ) : (
            <div className="border border-border divide-y divide-border">
              {recentMessages.map(m => (
                <div key={m.id} className="px-4 py-2 text-sm">
                  <span className="font-medium text-foreground">{m.sender?.display_name || 'Unknown'}: </span>
                  <span className="text-muted-foreground">{m.content}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
