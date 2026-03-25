import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { Profile } from '@/types';
import { formatDate } from '@/lib/utils';

interface DMConversation {
  otherUser: Profile;
  lastMessage: string;
  lastAt: string;
  unreadCount: number;
}

export default function MessagesListPage() {
  const { profile } = useAuth();
  const [conversations, setConversations] = useState<DMConversation[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // User search for new conversations
  const [userSearch, setUserSearch] = useState('');
  const [userResults, setUserResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!profile) return;
    const load = async () => {
      const { data: sent } = await supabase
        .from('direct_messages')
        .select('content, sent_at, is_read, recipient_id, recipient:profiles!direct_messages_recipient_id_fkey(id, username, display_name, avatar_url)')
        .eq('sender_id', profile.id)
        .order('sent_at', { ascending: false });

      const { data: received } = await supabase
        .from('direct_messages')
        .select('content, sent_at, is_read, sender_id, sender:profiles!direct_messages_sender_id_fkey(id, username, display_name, avatar_url)')
        .eq('recipient_id', profile.id)
        .order('sent_at', { ascending: false });

      const convMap = new Map<string, DMConversation>();

      const processMsg = (msg: any, otherUser: Profile, isIncoming: boolean) => {
        const existing = convMap.get(otherUser.id);
        if (!existing || new Date(msg.sent_at) > new Date(existing.lastAt)) {
          convMap.set(otherUser.id, {
            otherUser,
            lastMessage: msg.content,
            lastAt: msg.sent_at,
            unreadCount: (existing?.unreadCount || 0) + (isIncoming && !msg.is_read ? 1 : 0),
          });
        } else if (isIncoming && !msg.is_read) {
          existing.unreadCount++;
        }
      };

      sent?.forEach((m: any) => processMsg(m, m.recipient as Profile, false));
      received?.forEach((m: any) => processMsg(m, m.sender as Profile, true));

      const sorted = Array.from(convMap.values()).sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
      setConversations(sorted);
      setLoading(false);
    };
    load();
  }, [profile]);

  const handleUserSearch = (q: string) => {
    setUserSearch(q);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (q.length < 2) { setUserResults([]); return; }
    timerRef.current = setTimeout(async () => {
      setSearching(true);
      const { data } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .ilike('username', `${q}%`)
        .neq('id', profile?.id || '')
        .limit(10);
      setUserResults((data || []) as Profile[]);
      setSearching(false);
    }, 300);
  };

  const filtered = conversations.filter(c =>
    c.otherUser.username.toLowerCase().includes(search.toLowerCase()) ||
    c.otherUser.display_name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <AppShell><div className="p-8 text-foreground">Loading...</div></AppShell>;

  return (
    <AppShell>
      <div className="p-6 max-w-2xl">
        <h1 className="text-xl font-bold text-foreground mb-4">Messages</h1>

        {/* Search for new user to message */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-foreground mb-1">Start a new conversation</label>
          <input
            type="text"
            placeholder="Search users by username..."
            value={userSearch}
            onChange={e => handleUserSearch(e.target.value)}
            className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground"
          />
          {userResults.length > 0 && (
            <div className="border border-border mt-1 bg-background max-h-48 overflow-y-auto">
              {userResults.map(u => (
                <Link
                  key={u.id}
                  to={`/messages/${u.username}`}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-secondary text-sm"
                  onClick={() => { setUserSearch(''); setUserResults([]); }}
                >
                  <Avatar url={u.avatar_url} name={u.display_name} size="sm" />
                  <span className="text-foreground">{u.display_name}</span>
                  <span className="text-muted-foreground">@{u.username}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Filter existing conversations */}
        <input
          type="text"
          placeholder="Filter conversations..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full border border-input px-3 py-2 text-sm mb-4 focus:outline-none focus:border-primary bg-background text-foreground"
        />

        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No conversations yet. Search for a user to start chatting.</p>
        ) : (
          <div className="border border-border divide-y divide-border">
            {filtered.map(c => (
              <Link key={c.otherUser.id} to={`/messages/${c.otherUser.username}`} className="block px-4 py-3 hover:bg-secondary/50">
                <div className="flex items-center gap-3">
                  <Avatar url={c.otherUser.avatar_url} name={c.otherUser.display_name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">{c.otherUser.display_name}</span>
                      <span className="text-xs text-muted-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDate(c.lastAt)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{c.lastMessage}</p>
                  </div>
                  {c.unreadCount > 0 && (
                    <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 font-medium">{c.unreadCount}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
