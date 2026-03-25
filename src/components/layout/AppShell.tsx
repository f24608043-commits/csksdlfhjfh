import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { Avatar } from '@/components/Avatar';
import { TopBar } from '@/components/layout/TopBar';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Community, Profile } from '@/types';

interface DMPreview {
  otherUser: Profile;
  unreadCount: number;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const location = useLocation();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [dmPreviews, setDmPreviews] = useState<DMPreview[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const load = async () => {
      const { data } = await supabase
        .from('community_members')
        .select('community_id, communities(id, name, slug, avatar_url)')
        .eq('user_id', profile.id);
      if (data) {
        setCommunities(data.map((d: any) => d.communities as Community));
      }

      // Recent DM conversations with unread counts
      const { data: unreadDMs } = await supabase
        .from('direct_messages')
        .select('sender_id, sender:profiles!direct_messages_sender_id_fkey(id, username, display_name, avatar_url)')
        .eq('recipient_id', profile.id)
        .eq('is_read', false);

      if (unreadDMs && unreadDMs.length > 0) {
        const map = new Map<string, DMPreview>();
        unreadDMs.forEach((d: any) => {
          const existing = map.get(d.sender_id);
          if (existing) {
            existing.unreadCount++;
          } else {
            map.set(d.sender_id, { otherUser: d.sender as Profile, unreadCount: 1 });
          }
        });
        setDmPreviews(Array.from(map.values()));
      }
    };
    load();
  }, [profile]);

  const navLink = (to: string, label: string) => {
    const active = location.pathname === to;
    return (
      <Link
        to={to}
        className={`block px-4 py-2 text-sm ${active ? 'bg-secondary font-semibold text-foreground' : 'text-muted-foreground hover:bg-secondary/50'}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-background" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <TopBar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
      <div className="flex flex-1 overflow-hidden">
        <aside className={`${sidebarOpen ? 'w-60' : 'w-0 overflow-hidden'} border-r border-border flex flex-col bg-background shrink-0`}>
          <nav className="flex-1 overflow-y-auto py-2">
            {navLink('/dashboard', 'Dashboard')}
            {navLink('/explore', 'Explore')}
            {navLink('/messages', 'Messages')}

            {communities.length > 0 && (
              <div className="mt-4 px-4 pb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                My Communities
              </div>
            )}
            {communities.map(c => (
              <Link
                key={c.id}
                to={`/c/${c.slug}`}
                className={`flex items-center gap-2 px-4 py-2 text-sm ${location.pathname.startsWith(`/c/${c.slug}`) ? 'bg-secondary font-semibold text-foreground border-l-2 border-primary' : 'text-muted-foreground hover:bg-secondary/50'}`}
              >
                <Avatar url={c.avatar_url} name={c.name} size="sm" />
                <span className="truncate">{c.name}</span>
              </Link>
            ))}

            {dmPreviews.length > 0 && (
              <>
                <div className="mt-4 px-4 pb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Direct Messages
                </div>
                {dmPreviews.map(dm => (
                  <Link
                    key={dm.otherUser.id}
                    to={`/messages/${dm.otherUser.username}`}
                    className={`flex items-center gap-2 px-4 py-2 text-sm ${location.pathname === `/messages/${dm.otherUser.username}` ? 'bg-secondary font-semibold text-foreground' : 'text-muted-foreground hover:bg-secondary/50'}`}
                  >
                    <Avatar url={dm.otherUser.avatar_url} name={dm.otherUser.display_name} size="sm" />
                    <span className="truncate flex-1">{dm.otherUser.display_name}</span>
                    {dm.unreadCount > 0 && (
                      <span className="bg-primary text-primary-foreground text-xs px-1.5 py-0.5 font-medium">{dm.unreadCount}</span>
                    )}
                  </Link>
                ))}
              </>
            )}
          </nav>

          {profile && (
            <div className="border-t border-border p-3">
              <Link to="/profile" className="flex items-center gap-2 hover:bg-secondary/50 px-1 py-1">
                <Avatar url={profile.avatar_url} name={profile.display_name} size="sm" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium text-foreground block truncate">
                    {profile.display_name}
                    {profile.is_superadmin && <span className="text-primary text-xs ml-1 font-bold">SUPER</span>}
                  </span>
                </div>
              </Link>
            </div>
          )}
        </aside>
        <main className="flex-1 overflow-y-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
