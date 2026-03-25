import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { CommunityMessage, Community, CommunityMember } from '@/types';
import { formatDate } from '@/lib/utils';

function getDateLabel(dateStr: string): string {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function CommunityChatPage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile } = useAuth();
  const [community, setCommunity] = useState<Community | null>(null);
  const [membership, setMembership] = useState<CommunityMember | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [replyTo, setReplyTo] = useState<CommunityMessage | null>(null);
  const [sending, setSending] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadCommunity = useCallback(async () => {
    const { data: c } = await supabase.from('communities').select('*').eq('slug', slug!).single();
    if (!c) return null;
    setCommunity(c as Community);
    const { count } = await supabase.from('community_members').select('id', { count: 'exact', head: true }).eq('community_id', c.id);
    setMemberCount(count || 0);
    if (profile) {
      const { data: mem } = await supabase.from('community_members').select('*').eq('community_id', c.id).eq('user_id', profile.id).maybeSingle();
      if (mem) setMembership(mem as CommunityMember);
    }
    return c;
  }, [slug, profile]);

  const loadMessages = useCallback(async (communityId: string, before?: string) => {
    let query = supabase
      .from('community_messages')
      .select('id, content, sent_at, sender_id, message_type, media_url, reply_to, is_edited, community_id, sender:profiles!community_messages_sender_id_fkey(id, username, display_name, avatar_url)')
      .eq('community_id', communityId)
      .order('sent_at', { ascending: false })
      .limit(50);
    if (before) query = query.lt('sent_at', before);
    const { data } = await query;
    return (data || []) as CommunityMessage[];
  }, []);

  useEffect(() => {
    const init = async () => {
      const c = await loadCommunity();
      if (!c) { setLoading(false); return; }
      const msgs = await loadMessages(c.id);
      setMessages(msgs.reverse());
      setHasMore(msgs.length === 50);
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView(), 50);
    };
    init();
  }, [loadCommunity, loadMessages]);

  useEffect(() => {
    if (!community) return;
    const channel = supabase
      .channel(`community-messages-${community.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_messages', filter: `community_id=eq.${community.id}` },
        async (payload) => {
          const { data } = await supabase
            .from('community_messages')
            .select('id, content, sent_at, sender_id, message_type, media_url, reply_to, is_edited, community_id, sender:profiles!community_messages_sender_id_fkey(id, username, display_name, avatar_url)')
            .eq('id', payload.new.id)
            .single();
          if (data) {
            setMessages(prev => [...prev, data as CommunityMessage]);
            setTimeout(() => bottomRef.current?.scrollIntoView(), 50);
          }
        })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'community_messages', filter: `community_id=eq.${community.id}` },
        (payload) => {
          setMessages(prev => prev.filter(m => m.id !== payload.old.id));
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [community]);

  const handleSend = async () => {
    if (!content.trim() || !community || !profile || sending) return;
    setSending(true);
    await supabase.from('community_messages').insert({
      community_id: community.id,
      sender_id: profile.id,
      content: content.trim(),
      message_type: 'text',
      reply_to: replyTo?.id || null,
    });
    setContent('');
    setReplyTo(null);
    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleDelete = async (msgId: string) => {
    await supabase.from('community_messages').delete().eq('id', msgId);
    setMessages(prev => prev.filter(m => m.id !== msgId));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !community || !profile) return;
    const ext = file.name.split('.').pop();
    const path = `${community.id}/${Date.now()}.${ext}`;
    const { error: uploadErr } = await supabase.storage.from('attachments').upload(path, file);
    if (uploadErr) return;
    const { data: urlData } = supabase.storage.from('attachments').getPublicUrl(path);
    const isImage = file.type.startsWith('image/');
    await supabase.from('community_messages').insert({
      community_id: community.id,
      sender_id: profile.id,
      content: file.name,
      media_url: urlData.publicUrl,
      message_type: isImage ? 'image' : 'file',
    });
  };

  const loadOlder = async () => {
    if (!community || !hasMore || messages.length === 0) return;
    const oldest = messages[0].sent_at;
    const older = await loadMessages(community.id, oldest);
    if (older.length < 50) setHasMore(false);
    setMessages(prev => [...older.reverse(), ...prev]);
  };

  if (loading) return <AppShell><div className="p-8 text-foreground">Loading...</div></AppShell>;
  if (!community || !membership) return <AppShell><div className="p-8 text-foreground">Not a member of this community.</div></AppShell>;

  const isAdminOrOwner = membership.role === 'owner' || membership.role === 'admin';

  // Group messages by date
  let lastDate = '';

  return (
    <AppShell>
      <div className="flex flex-col h-full">
        <div className="border-b border-border px-4 py-3 flex items-center gap-3 bg-background">
          <Avatar url={community.avatar_url} name={community.name} size="sm" />
          <div>
            <h1 className="text-sm font-bold text-foreground">{community.name}</h1>
            <p className="text-xs text-muted-foreground">{memberCount} members</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {hasMore && (
            <button onClick={loadOlder} className="text-xs text-primary hover:underline mb-4 block">
              Load older messages
            </button>
          )}
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">No messages yet.</p>
          ) : (
            messages.map((m, idx) => {
              const isOwn = m.sender_id === profile?.id;
              const dateLabel = getDateLabel(m.sent_at);
              const showDateDivider = dateLabel !== lastDate;
              lastDate = dateLabel;

              // Consecutive messages from same sender: hide avatar/name
              const prevMsg = idx > 0 ? messages[idx - 1] : null;
              const sameSenderSequence = prevMsg && prevMsg.sender_id === m.sender_id && getDateLabel(prevMsg.sent_at) === dateLabel;

              return (
                <div key={m.id}>
                  {showDateDivider && (
                    <div className="text-center my-4">
                      <span className="text-xs text-muted-foreground bg-secondary px-3 py-1">{dateLabel}</span>
                    </div>
                  )}
                  <div className={`flex mb-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-md ${isOwn ? 'text-right' : ''}`}>
                      {!isOwn && !sameSenderSequence && (
                        <div className="flex items-center gap-2 mb-0.5">
                          <Avatar url={m.sender?.avatar_url} name={m.sender?.display_name || '?'} size="sm" />
                          <span className="text-xs font-medium text-foreground">{m.sender?.display_name || 'Unknown'}</span>
                        </div>
                      )}
                      {m.reply_to && (
                        <div className="text-xs text-muted-foreground border-l-2 border-muted pl-2 mb-1 italic">
                          Replying to a message
                        </div>
                      )}
                      <div className={`inline-block px-3 py-2 text-sm ${isOwn ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground'}`}>
                        {m.message_type === 'image' && m.media_url && (
                          <img src={m.media_url} alt="attachment" className="max-w-xs mb-1" />
                        )}
                        {m.message_type === 'file' && m.media_url && (
                          <a href={m.media_url} target="_blank" rel="noopener noreferrer" className="underline">{m.content || 'File'}</a>
                        )}
                        {m.message_type === 'text' && m.content}
                      </div>
                      <div className="mt-0.5 flex gap-2 text-xs justify-end">
                        <span className="text-muted-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {new Date(m.sent_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}
                        </span>
                        <button onClick={() => setReplyTo(m)} className="text-muted-foreground hover:text-foreground">Reply</button>
                        {(isOwn || isAdminOrOwner) && (
                          <button onClick={() => handleDelete(m.id)} className="text-destructive/60 hover:text-destructive">Delete</button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
        <div className="border-t border-border px-4 py-3 bg-background">
          {replyTo && (
            <div className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
              Replying to {replyTo.sender?.display_name || 'a message'}
              <button onClick={() => setReplyTo(null)} className="text-destructive">Cancel</button>
            </div>
          )}
          <div className="flex gap-2">
            <label className="text-sm text-primary hover:underline cursor-pointer self-center px-2">
              Attach
              <input type="file" onChange={handleFileUpload} className="hidden" />
            </label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              rows={1}
              className="flex-1 border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary resize-none bg-background text-foreground"
            />
            <button onClick={handleSend} disabled={sending || !content.trim()} className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
              Send
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
