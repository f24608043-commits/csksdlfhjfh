import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { Avatar } from '@/components/Avatar';
import { Profile, Community } from '@/types';

export function TopBar({ onToggleSidebar }: { onToggleSidebar?: () => void }) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [userResults, setUserResults] = useState<Profile[]>([]);
  const [communityResults, setCommunityResults] = useState<Community[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const searchRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!profile) return;
    supabase
      .from('direct_messages')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', profile.id)
      .eq('is_read', false)
      .then(({ count }) => setUnreadCount(count || 0));
  }, [profile]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowResults(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const doSearch = (q: string) => {
    if (q.length < 2) {
      setUserResults([]);
      setCommunityResults([]);
      setShowResults(false);
      return;
    }
    setShowResults(true);
    Promise.all([
      supabase.from('profiles').select('id, username, display_name, avatar_url').ilike('username', `${q}%`).limit(5),
      supabase.from('communities').select('id, name, slug, avatar_url, is_private').ilike('name', `%${q}%`).eq('is_private', false).limit(5),
    ]).then(([users, comms]) => {
      setUserResults((users.data || []) as Profile[]);
      setCommunityResults((comms.data || []) as Community[]);
    });
  };

  const handleSearchChange = (val: string) => {
    setQuery(val);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doSearch(val), 300);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <header className="h-12 border-b border-border flex items-center px-4 bg-background shrink-0">
      <button 
        onClick={onToggleSidebar} 
        className="mr-3 p-2 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary rounded lg:hidden flex items-center justify-center"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <Link to="/dashboard" className="font-bold text-foreground text-base mr-6">WorkHive</Link>

      <div ref={searchRef} className="flex-1 max-w-md relative hidden sm:block">
        <input
          type="text"
          placeholder="Search users or communities..."
          value={query}
          onChange={e => handleSearchChange(e.target.value)}
          onFocus={() => query.length >= 2 && setShowResults(true)}
          className="w-full border border-input px-3 py-1.5 text-sm focus:outline-none focus:border-primary bg-background text-foreground"
        />
        {showResults && (userResults.length > 0 || communityResults.length > 0) && (
          <div className="absolute top-full left-0 right-0 bg-background border border-border mt-1 z-50 max-h-72 overflow-y-auto">
            {userResults.length > 0 && (
              <>
                <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase">People</div>
                {userResults.map(u => (
                  <Link
                    key={u.id}
                    to={`/profile/${u.username}`}
                    onClick={() => { setShowResults(false); setQuery(''); }}
                    className="flex items-center gap-2 px-3 py-2 hover:bg-secondary text-sm"
                  >
                    <Avatar url={u.avatar_url} name={u.display_name} size="sm" />
                    <span className="text-foreground">{u.display_name}</span>
                    <span className="text-muted-foreground">@{u.username}</span>
                  </Link>
                ))}
              </>
            )}
            {communityResults.length > 0 && (
              <>
                <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase border-t border-border">Communities</div>
                {communityResults.map(c => (
                  <Link
                    key={c.id}
                    to={`/c/${c.slug}`}
                    onClick={() => { setShowResults(false); setQuery(''); }}
                    className="flex items-center gap-2 px-3 py-2 hover:bg-secondary text-sm"
                  >
                    <Avatar url={c.avatar_url} name={c.name} size="sm" />
                    <span className="text-foreground">{c.name}</span>
                  </Link>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 ml-4">
        <Link to="/notifications" className="text-sm text-muted-foreground hover:text-foreground relative hidden sm:block">
          Notifications
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-3 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 font-medium min-w-[18px] text-center">
              {unreadCount}
            </span>
          )}
        </Link>

        {/* Mobile notification icon */}
        <Link to="/notifications" className="text-sm text-muted-foreground hover:text-foreground relative sm:hidden">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 font-medium min-w-[18px] text-center">
              {unreadCount}
            </span>
          )}
        </Link>

        <div ref={menuRef} className="relative">
          <button onClick={() => setShowUserMenu(!showUserMenu)} className="flex items-center gap-2">
            <Avatar url={profile?.avatar_url} name={profile?.display_name || '?'} size="sm" />
          </button>
          {showUserMenu && (
            <div className="absolute right-0 top-full mt-1 bg-background border border-border z-50 w-40">
              <Link to="/profile" onClick={() => setShowUserMenu(false)} className="block px-3 py-2 text-sm text-foreground hover:bg-secondary">Profile</Link>
              <button onClick={handleLogout} className="block w-full text-left px-3 py-2 text-sm text-destructive hover:bg-secondary">Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
