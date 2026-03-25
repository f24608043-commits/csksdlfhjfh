import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { Community, Task, UserNote } from '@/types';
import { formatDate } from '@/lib/utils';

export default function DashboardPage() {
  const { profile } = useAuth();
  const [communities, setCommunities] = useState<(Community & { role: string })[]>([]);
  const [tasks, setTasks] = useState<(Task & { community_name: string })[]>([]);
  const [unreadDMs, setUnreadDMs] = useState(0);
  const [recentNotes, setRecentNotes] = useState<UserNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const load = async () => {
      const [memRes, taskRes, dmRes, notesRes] = await Promise.all([
        supabase.from('community_members').select('role, communities(id, name, slug, description, avatar_url)').eq('user_id', profile.id),
        supabase.from('tasks').select('id, title, status, priority, progress, deadline, created_at, community_id, assigned_to, assigned_by, description, updated_at, communities(name)').eq('assigned_to', profile.id).order('deadline', { ascending: true, nullsFirst: false }).limit(100),
        supabase.from('direct_messages').select('id', { count: 'exact', head: true }).eq('recipient_id', profile.id).eq('is_read', false),
        supabase.from('user_notes').select('id, title, priority, progress, status, updated_at, body, user_id, linked_task_id, created_at').eq('status', 'active').order('updated_at', { ascending: false }).limit(3),
      ]);

      if (memRes.data) setCommunities(memRes.data.map((d: any) => ({ ...d.communities, role: d.role })));
      if (taskRes.data) setTasks(taskRes.data.map((t: any) => ({ ...t, community_name: t.communities?.name || '' })));
      setUnreadDMs(dmRes.count || 0);
      if (notesRes.data) setRecentNotes(notesRes.data as any as UserNote[]);
      setLoading(false);
    };
    load();
  }, [profile]);

  if (loading) return <AppShell><div className="p-8 text-foreground">Loading...</div></AppShell>;

  const now = new Date();
  const priorityDot: Record<string, string> = { low: 'bg-muted-foreground', medium: 'bg-primary', high: 'bg-orange-500' };

  return (
    <AppShell>
      <div className="p-6 max-w-4xl">
        <h1 className="text-xl font-bold text-foreground mb-6">Dashboard</h1>

        {unreadDMs > 0 && (
          <div className="border border-border p-4 mb-6">
            <Link to="/messages" className="text-primary hover:underline text-sm">
              You have {unreadDMs} unread message{unreadDMs !== 1 ? 's' : ''}
            </Link>
          </div>
        )}

        <div className="mb-8">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Your Communities</h2>
          {communities.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              You haven't joined any communities yet. <Link to="/explore" className="text-primary hover:underline">Browse communities in Explore.</Link>
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {communities.map(c => (
                <div key={c.id} className="border border-border p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <Avatar url={c.avatar_url} name={c.name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <Link to={`/c/${c.slug}`} className="text-sm font-medium text-foreground hover:underline block truncate">{c.name}</Link>
                      <span className="text-xs text-muted-foreground">{c.role}</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{c.description}</p>
                  <Link to={`/c/${c.slug}`} className="text-xs text-primary hover:underline">Go to community</Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Notes widget */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">My Notes</h2>
            <Link to="/profile" className="text-xs text-primary hover:underline">View all →</Link>
          </div>
          {recentNotes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active notes.</p>
          ) : (
            <div className="space-y-2">
              {recentNotes.map(note => (
                <div key={note.id} className="border border-border p-3 flex items-center gap-3">
                  <div className={`w-2 h-2 shrink-0 rounded-full ${priorityDot[note.priority]}`} />
                  <span className="text-sm font-medium text-foreground flex-1 truncate">{note.title}</span>
                  {note.progress > 0 && (
                    <div className="w-20 bg-secondary h-1.5">
                      <div className="h-full bg-primary" style={{ width: `${note.progress}%` }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">My Tasks</h2>
          {tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tasks assigned to you yet.</p>
          ) : (
            <div className="border border-border">
              <div className="grid grid-cols-5 gap-2 px-4 py-2 text-xs font-semibold text-muted-foreground uppercase border-b border-border bg-secondary">
                <span>Task</span>
                <span>Community</span>
                <span>Priority</span>
                <span>Status</span>
                <span>Deadline</span>
              </div>
              {tasks.map(t => {
                const isOverdue = t.deadline && new Date(t.deadline) < now && t.status !== 'done';
                return (
                  <div key={t.id} className={`grid grid-cols-5 gap-2 px-4 py-2 text-sm border-b border-border last:border-b-0 ${isOverdue ? 'border-l-2 border-l-destructive' : ''}`}>
                    <span className="text-foreground font-medium truncate">{t.title}</span>
                    <span className="text-muted-foreground truncate">{t.community_name}</span>
                    <span className={`text-xs ${t.priority === 'urgent' ? 'text-destructive' : t.priority === 'high' ? 'text-orange-600' : t.priority === 'medium' ? 'text-primary' : 'text-muted-foreground'}`}>{t.priority}</span>
                    <span className="text-xs text-muted-foreground">{t.status.replace('_', ' ')}</span>
                    <span className={`text-xs ${isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {t.deadline ? formatDate(t.deadline) : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
