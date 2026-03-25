import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { DirectMessage, Profile } from '@/types';
import { formatDate } from '@/lib/utils';

export default function DMThreadPage() {
  const { username } = useParams<{ username: string }>();
  const { profile } = useAuth();
  const [otherUser, setOtherUser] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profile || !username) return;
    const load = async () => {
      const { data: other } = await supabase.from('profiles').select('id, username, display_name, avatar_url').eq('username', username).single();
      if (!other) { setLoading(false); return; }
      setOtherUser(other as Profile);

      const { data: msgs } = await supabase
        .from('direct_messages')
        .select('id, content, sent_at, sender_id, recipient_id, is_read')
        .or(`and(sender_id.eq.${profile.id},recipient_id.eq.${other.id}),and(sender_id.eq.${other.id},recipient_id.eq.${profile.id})`)
        .order('sent_at', { ascending: true })
        .limit(50);
      if (msgs) setMessages(msgs as DirectMessage[]);

      await supabase
        .from('direct_messages')
        .update({ is_read: true })
        .eq('sender_id', other.id)
        .eq('recipient_id', profile.id)
        .eq('is_read', false);

      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView(), 50);
    };
    load();
  }, [username, profile]);

  useEffect(() => {
    if (!profile || !otherUser) return;
    const sortedIds = [profile.id, otherUser.id].sort().join('-');
    const channel = supabase
      .channel(`dm-${sortedIds}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages' },
        async (payload) => {
          const msg = payload.new as DirectMessage;
          if ((msg.sender_id === otherUser.id && msg.recipient_id === profile.id) ||
              (msg.sender_id === profile.id && msg.recipient_id === otherUser.id)) {
            setMessages(prev => [...prev, msg]);
            if (msg.sender_id === otherUser.id) {
              await supabase.from('direct_messages').update({ is_read: true }).eq('id', msg.id);
            }
            setTimeout(() => bottomRef.current?.scrollIntoView(), 50);
          }
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [profile, otherUser]);

  const handleSend = async () => {
    if (!content.trim() || !otherUser || !profile || sending) return;
    setSending(true);
    await supabase.from('direct_messages').insert({
      sender_id: profile.id,
      recipient_id: otherUser.id,
      content: content.trim(),
    });
    setContent('');
    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  if (loading) return <AppShell><div className="main-content text-foreground">Loading...</div></AppShell>;
  if (!otherUser) return <AppShell><div className="main-content text-foreground">User not found.</div></AppShell>;

  return (
    <AppShell>
      <div className="messages-layout">
        <div className="chat-window flex flex-col h-full">
          <div className="card border-b border-border px-4 py-3 flex items-center gap-3 bg-background shrink-0">
            <Avatar url={otherUser.avatar_url} name={otherUser.display_name} size="sm" />
            <div className="flex-1 min-w-0">
              <h1 className="text-sm font-bold text-foreground truncate">{otherUser.display_name}</h1>
              <span className="text-xs text-muted-foreground">@{otherUser.username}</span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">No messages yet. Start a conversation.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {messages.map(m => {
                  const isOwn = m.sender_id === profile?.id;
                  return (
                    <div key={m.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-xs lg:max-w-md ${isOwn ? 'text-right' : 'text-left'}`}>
                        <div className={`inline-block px-3 py-2 text-sm rounded-lg ${isOwn ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground'} text-container`}>
                          {m.content}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDate(m.sent_at)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div ref={bottomRef} />
          </div>
          <div className="card border-t border-border px-4 py-3 bg-background shrink-0">
            <div className="flex gap-2">
              <input
                value={content}
                onChange={e => setContent(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                className="flex-1 border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground"
              />
              <button 
                onClick={handleSend} 
                disabled={sending || !content.trim()} 
                className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
