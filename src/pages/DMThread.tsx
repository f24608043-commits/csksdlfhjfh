import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { DirectMessage, Profile } from '@/types';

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
        .limit(100);
      if (msgs) setMessages(msgs as DirectMessage[]);

      await supabase
        .from('direct_messages')
        .update({ is_read: true })
        .eq('sender_id', other.id)
        .eq('recipient_id', profile.id)
        .eq('is_read', false);

      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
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
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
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

  if (loading) return (
    <WorkHiveLayout activeTab="messages">
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="h-8 w-8 border-2 border-[#111] border-t-[#00FF00] rounded-full animate-spin"></div>
        <p className="text-[10px] font-bold text-[#888] uppercase tracking-widest text-center">Opening Secure Line...</p>
      </div>
    </WorkHiveLayout>
  );

  if (!otherUser) return (
    <WorkHiveLayout activeTab="messages">
       <div className="max-w-xl mx-auto py-32 text-center space-y-6">
          <span className="material-symbols-outlined text-6xl text-[#888]">person_off</span>
          <div className="space-y-2">
             <h2 className="text-2xl font-bold">User Offline</h2>
             <p className="text-sm text-[#888]">This user has disconnected from the Hive.</p>
          </div>
          <Link to="/messages" className="insta-button-primary inline-block !px-8">Return to Inbox</Link>
       </div>
    </WorkHiveLayout>
  );

  return (
    <WorkHiveLayout activeTab="messages">
      <div className="flex flex-col h-[calc(100vh-12rem)] max-w-xl mx-auto bg-white rounded-t-3xl overflow-hidden relative border-x border-t border-[#E5E5E5] animate-in slide-in-from-bottom duration-500">
        
        {/* Chat Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-[#F7F7F7] sticky top-0 bg-white/80 backdrop-blur-md z-10">
           <div className="flex items-center gap-4">
              <Link to="/messages" className="hover:bg-[#F7F7F7] p-2 rounded-full transition-all">
                 <span className="material-symbols-outlined text-xl">arrow_back</span>
              </Link>
              <div className="flex items-center gap-3">
                 <div className="h-10 w-10 rounded-full border border-[#E5E5E5] p-0.5 bg-white overflow-hidden">
                    <div className="h-full w-full rounded-full border border-black/5 overflow-hidden bg-[#F7F7F7]">
                       {otherUser.avatar_url ? (
                         <img src={otherUser.avatar_url} className="h-full w-full object-cover" />
                       ) : (
                         <div className="h-full w-full flex items-center justify-center text-[#111] text-lg font-bold uppercase">{otherUser.display_name[0]}</div>
                       )}
                    </div>
                 </div>
                 <div className="space-y-0.5">
                    <h2 className="text-sm font-bold tracking-tight">{otherUser.display_name}</h2>
                    <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">@{otherUser.username}</p>
                 </div>
              </div>
           </div>
           <button className="hover:bg-[#F7F7F7] p-2 rounded-full transition-all">
              <span className="material-symbols-outlined text-xl">info</span>
           </button>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6 scroll-smooth bg-white no-scrollbar">
           {messages.length === 0 ? (
             <div className="py-20 text-center space-y-6 opacity-30">
                <span className="material-symbols-outlined text-5xl">chat_bubble</span>
                <p className="text-[10px] font-bold text-[#888] uppercase tracking-[0.4em]">Initialize Transmission</p>
             </div>
           ) : (
             <div className="flex flex-col gap-2">
               {messages.map((m, idx) => {
                 const isOwn = m.sender_id === profile?.id;
                 const prevMsg = idx > 0 ? messages[idx - 1] : null;
                 const isContinuous = prevMsg && prevMsg.sender_id === m.sender_id;
                 
                 return (
                   <div key={m.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} ${isContinuous ? 'mt-0.5' : 'mt-4'}`}>
                      <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${isOwn ? 'bg-[#111] text-white rounded-br-none' : 'bg-[#F2F2F2] text-[#111] rounded-bl-none'}`}>
                         <p className="leading-relaxed">{m.content}</p>
                         <div className="flex items-center justify-end gap-1 mt-1 opacity-40">
                            <span className="text-[8px] font-bold uppercase">{new Date(m.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {isOwn && m.is_read && <span className="material-symbols-outlined text-[10px] text-[#00FF00]">done_all</span>}
                         </div>
                      </div>
                   </div>
                 );
               })}
             </div>
           )}
           <div ref={bottomRef} className="h-4" />
        </div>

        {/* Message Input */}
        <div className="p-4 bg-white border-t border-[#F7F7F7]">
           <div className="flex items-center gap-3 bg-[#F7F7F7] rounded-full px-5 py-2 group focus-within:ring-2 ring-[#00FF00]/10 transition-all">
              <button className="text-[#888] hover:text-[#111] transition-all">
                 <span className="material-symbols-outlined text-xl">add_circle</span>
              </button>
              <input
                value={content}
                onChange={e => setContent(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Secure message..."
                className="flex-1 bg-transparent border-none py-2 text-sm focus:outline-none placeholder:text-[#AAA]"
              />
              <button 
                onClick={handleSend} 
                disabled={sending || !content.trim()} 
                className="text-[#00FF00] disabled:opacity-20 transition-all"
              >
                <span className="material-symbols-outlined text-2xl font-bold">send_money</span>
              </button>
           </div>
           <p className="mt-3 text-[9px] text-center text-[#888] font-bold uppercase tracking-[0.2em] opacity-40 italic">End-to-End Encryption Active</p>
        </div>
      </div>
    </WorkHiveLayout>
  );
}

