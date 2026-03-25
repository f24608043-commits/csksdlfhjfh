import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { Task, DirectMessage, Profile } from '@/types';
import { formatDate } from '@/lib/utils';

export default function NotificationsPage() {
  const { profile } = useAuth();
  const [newTasks, setNewTasks] = useState<(Task & { community_name: string; community_slug: string })[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<(Task & { community_name: string; community_slug: string })[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<(Task & { community_name: string; community_slug: string })[]>([]);
  const [unreadDMs, setUnreadDMs] = useState<(DirectMessage & { sender_profile: Profile })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const load = async () => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const now = new Date().toISOString();
      const oneDayFuture = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const [recentRes, overdueRes, upcomingRes, dmsRes] = await Promise.all([
        supabase
          .from('tasks')
          .select('id, title, status, deadline, created_at, community_id, assigned_to, assigned_by, description, priority, progress, updated_at, communities(name, slug)')
          .eq('assigned_to', profile.id)
          .gte('created_at', sevenDaysAgo)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('tasks')
          .select('id, title, status, deadline, created_at, community_id, assigned_to, assigned_by, description, priority, progress, updated_at, communities(name, slug)')
          .eq('assigned_to', profile.id)
          .neq('status', 'done')
          .lt('deadline', now)
          .order('deadline', { ascending: true }),
        supabase
          .from('tasks')
          .select('id, title, status, deadline, created_at, community_id, assigned_to, assigned_by, description, priority, progress, updated_at, communities(name, slug)')
          .eq('assigned_to', profile.id)
          .neq('status', 'done')
          .gte('deadline', now)
          .lte('deadline', oneDayFuture)
          .order('deadline', { ascending: true }),
        supabase
          .from('direct_messages')
          .select('id, content, sent_at, sender_id, recipient_id, is_read, sender:profiles!direct_messages_sender_id_fkey(id, username, display_name, avatar_url)')
          .eq('recipient_id', profile.id)
          .eq('is_read', false)
          .order('sent_at', { ascending: false })
          .limit(20),
      ]);

      if (recentRes.data) setNewTasks(recentRes.data.map((t: any) => ({ ...t, community_name: t.communities?.name || '', community_slug: t.communities?.slug || '' })));
      if (overdueRes.data) setOverdueTasks(overdueRes.data.map((t: any) => ({ ...t, community_name: t.communities?.name || '', community_slug: t.communities?.slug || '' })));
      if (upcomingRes.data) setUpcomingTasks(upcomingRes.data.map((t: any) => ({ ...t, community_name: t.communities?.name || '', community_slug: t.communities?.slug || '' })));
      if (dmsRes.data) setUnreadDMs(dmsRes.data.map((d: any) => ({ ...d, sender_profile: d.sender as Profile })));

      setLoading(false);
    };
    load();
  }, [profile]);

  if (loading) return <AppShell><div className="p-8 text-foreground">Loading...</div></AppShell>;

  const hasNothing = newTasks.length === 0 && overdueTasks.length === 0 && upcomingTasks.length === 0 && unreadDMs.length === 0;

  return (
    <AppShell>
      <div className="p-6 max-w-2xl">
        <h1 className="text-xl font-bold text-foreground mb-6">Notifications</h1>
        {hasNothing && <p className="text-sm text-muted-foreground">No notifications.</p>}

        {overdueTasks.length > 0 && (
          <div className="mb-6">
            <h2 className="text-base font-semibold text-destructive mb-2">Overdue Tasks</h2>
            <div className="border border-destructive/30 divide-y divide-border">
              {overdueTasks.map(t => (
                <Link key={t.id} to={`/c/${t.community_slug}/tasks`} className="block px-4 py-3 hover:bg-secondary/50">
                  <p className="text-sm text-foreground font-medium">{t.title}</p>
                  <p className="text-xs text-destructive">{t.community_name} · Due {formatDate(t.deadline!)}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {upcomingTasks.length > 0 && (
          <div className="mb-6">
            <h2 className="text-base font-semibold text-foreground mb-2">Deadlines Within 24 Hours</h2>
            <div className="border border-border divide-y divide-border">
              {upcomingTasks.map(t => (
                <Link key={t.id} to={`/c/${t.community_slug}/tasks`} className="block px-4 py-3 hover:bg-secondary/50">
                  <p className="text-sm text-foreground">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{t.community_name} · Due {formatDate(t.deadline!)}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {newTasks.length > 0 && (
          <div className="mb-6">
            <h2 className="text-base font-semibold text-foreground mb-2">Recently Assigned Tasks</h2>
            <div className="border border-border divide-y divide-border">
              {newTasks.map(t => (
                <Link key={t.id} to={`/c/${t.community_slug}/tasks`} className="block px-4 py-3 hover:bg-secondary/50">
                  <p className="text-sm text-foreground">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{t.community_name} · {formatDate(t.created_at)}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {unreadDMs.length > 0 && (
          <div>
            <h2 className="text-base font-semibold text-foreground mb-2">Unread Messages</h2>
            <div className="border border-border divide-y divide-border">
              {unreadDMs.map(d => (
                <Link key={d.id} to={`/messages/${d.sender_profile.username}`} className="block px-4 py-3 hover:bg-secondary/50">
                  <div className="flex items-center gap-2">
                    <Avatar url={d.sender_profile.avatar_url} name={d.sender_profile.display_name} size="sm" />
                    <div>
                      <p className="text-sm text-foreground">{d.sender_profile.display_name}: {d.content}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(d.sent_at)}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
