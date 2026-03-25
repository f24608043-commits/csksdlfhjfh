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

  if (loading) return <AppShell><div className="main-content text-foreground">Loading...</div></AppShell>;

  return (
    <AppShell>
      <div className="section">
        <h1 className="text-xl font-bold text-foreground mb-6">Messages</h1>

        {/* Search for new user to message */}
        <div className="card mb-6">
          <label className="block text-sm font-medium text-foreground mb-2">Start a new conversation</label>
          <input
            type="text"
            placeholder="Search users by username..."
            value={userSearch}
            onChange={e => handleUserSearch(e.target.value)}
            className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground"
          />
          {userResults.length > 0 && (
            <div className="border border-border mt-2 bg-background max-h-48 overflow-y-auto rounded">
              {userResults.map(u => (
                <Link
                  key={u.id}
                  to={`/messages/${u.username}`}
                  onClick={() => { setUserSearch(''); setUserResults([]); }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-secondary text-sm border-b border-border last:border-b-0"
                >
                  <Avatar url={u.avatar_url} name={u.display_name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <span className="text-foreground font-medium">{u.display_name}</span>
                    <span className="text-muted-foreground ml-2">@{u.username}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Filter existing conversations */}
        <div className="card mb-6">
          <input
            type="text"
            placeholder="Filter conversations..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground">No conversations yet. Search for a user to start chatting.</p>
          </div>
        ) : (
          <div className="grid-layout">
            {filtered.map(c => (
              <Link key={c.otherUser.id} to={`/messages/${c.otherUser.username}`} className="card block border border-border hover:bg-secondary/50 rounded p-4">
                <div className="flex items-center gap-3">
                  <Avatar url={c.otherUser.avatar_url} name={c.otherUser.display_name} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground truncate">{c.otherUser.display_name}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDate(c.lastAt)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{c.lastMessage}</p>
                  </div>
                  {c.unreadCount > 0 && (
                    <span className="bg-primary text-primary-foreground text-xs px-2 py-1 font-medium rounded-full flex-shrink-0">{c.unreadCount}</span>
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
