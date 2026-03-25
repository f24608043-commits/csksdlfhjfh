import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { Profile, Community, Task } from '@/types';
import { formatDate } from '@/lib/utils';

export default function ProfileViewPage() {
  const { username } = useParams<{ username: string }>();
  const { profile: myProfile } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [communities, setCommunities] = useState<(Community & { role: string })[]>([]);
  const [recentTasks, setRecentTasks] = useState<(Task & { community_name: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: p } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, bio, created_at, is_superadmin')
        .eq('username', username!)
        .single();
      if (p) {
        setProfile(p as Profile);
        const { data: memData } = await supabase
          .from('community_members')
          .select('role, communities(id, name, slug, description, avatar_url, is_private)')
          .eq('user_id', p.id);
        if (memData) {
          setCommunities(
            memData
              .map((d: any) => ({ ...d.communities, role: d.role }))
              .filter((c: any) => !c.is_private)
          );
        }

        // Recent tasks for this user (only if viewing own or superadmin)
        if (myProfile && (myProfile.id === p.id || myProfile.is_superadmin)) {
          const { data: taskData } = await supabase
            .from('tasks')
            .select('id, title, status, community_id, deadline, created_at, assigned_to, assigned_by, description, priority, progress, updated_at, communities(name)')
            .eq('assigned_to', p.id)
            .order('created_at', { ascending: false })
            .limit(10);
          if (taskData) setRecentTasks(taskData.map((t: any) => ({ ...t, community_name: t.communities?.name || '' })));
        }
      }
      setLoading(false);
    };
    load();
  }, [username, myProfile]);

  if (loading) return <AppShell><div className="p-8 text-foreground">Loading...</div></AppShell>;
  if (!profile) return <AppShell><div className="p-8 text-foreground">User not found.</div></AppShell>;

  const isOwn = myProfile?.id === profile.id;

  return (
    <AppShell>
      <div className="p-6 max-w-4xl">
        <div className="flex gap-8">
          {/* Left column */}
          <div className="w-1/3">
            <Avatar url={profile.avatar_url} name={profile.display_name} size="lg" />
            <h1 className="text-xl font-bold text-foreground mt-3">
              {profile.display_name}
              {profile.is_superadmin && <span className="text-primary text-xs ml-2 font-bold">SUPER</span>}
            </h1>
            <p className="text-sm text-muted-foreground">@{profile.username}</p>
            {profile.bio && <p className="text-sm text-foreground mt-3">{profile.bio}</p>}
            <div className="flex gap-2 mt-4">
              {isOwn && (
                <Link to="/profile" className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90">
                  Edit Profile
                </Link>
              )}
              {!isOwn && (
                <Link to={`/messages/${profile.username}`} className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90">
                  Send Message
                </Link>
              )}
            </div>
          </div>

          {/* Right column */}
          <div className="w-2/3">
            <h2 className="text-base font-semibold text-foreground mb-3">Communities</h2>
            {communities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No public communities.</p>
            ) : (
              <div className="grid gap-3 mb-6">
                {communities.map(c => (
                  <Link key={c.id} to={`/c/${c.slug}`} className="border border-border p-3 hover:bg-secondary/50 flex items-center gap-3">
                    <Avatar url={c.avatar_url} name={c.name} size="sm" />
                    <div className="flex-1">
                      <span className="text-sm font-medium text-foreground">{c.name}</span>
                      <p className="text-xs text-muted-foreground">{c.description}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 ${c.role === 'owner' ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'}`}>{c.role}</span>
                  </Link>
                ))}
              </div>
            )}

            {recentTasks.length > 0 && (
              <>
                <h2 className="text-base font-semibold text-foreground mb-3">Recent Tasks</h2>
                <div className="border border-border divide-y divide-border">
                  {recentTasks.map(t => (
                    <div key={t.id} className="px-4 py-2 text-sm flex justify-between">
                      <span className="text-foreground">{t.title}</span>
                      <div className="flex gap-2 text-xs text-muted-foreground">
                        <span>{t.community_name}</span>
                        <span>{t.status.replace('_', ' ')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
