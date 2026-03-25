import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { Avatar } from '@/components/Avatar';
import { TopBar } from '@/components/layout/TopBar';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Community, Profile } from '@/types';
import { Home, Compass, MessageSquare, User } from 'lucide-react';

interface DMPreview {
  otherUser: Profile;
  unreadCount: number;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const location = useLocation();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [dmPreviews, setDmPreviews] = useState<DMPreview[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(true); // Auto-open on desktop
      } else {
        setSidebarOpen(false); // Auto-close on mobile
      }
    };

    handleResize(); // Set initial state
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/' || location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  const sidebarItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/explore', icon: Compass, label: 'Explore' },
    { path: '/messages', icon: MessageSquare, label: 'Messages' },
    { path: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="app-layout">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      <aside className={`
        sidebar 
        lg:relative lg:translate-x-0
        fixed top-0 left-0 h-full z-50
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo/Brand */}
        <div className="sidebar-item mb-6">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">W</span>
          </div>
        </div>

        {/* Navigation Items */}
        {sidebarItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            onClick={() => {
              if (window.innerWidth < 1024) setSidebarOpen(false);
            }}
            className={`sidebar-item ${isActive(item.path) ? 'active' : ''}`}
            title={item.label}
          >
            <item.icon size={20} />
          </Link>
        ))}

        {/* Profile Avatar */}
        {profile && (
          <Link
            to="/profile"
            onClick={() => {
              if (window.innerWidth < 1024) setSidebarOpen(false);
            }}
            className={`sidebar-item mt-auto ${isActive('/profile') ? 'active' : ''}`}
            title={profile.display_name}
          >
            <Avatar url={profile.avatar_url} name={profile.display_name} size="sm" />
          </Link>
        )}
      </aside>

      {/* Main content area */}
      <div className="app-container">
        <main className="main-content">
          <TopBar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
          {children}
        </main>
      </div>
    </div>
  );
}
