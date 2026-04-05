import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { CommunityMessage, Community, CommunityMember } from '@/types';

function getDateLabel(dateStr: string): string {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'TODAY';
  if (d.toDateString() === yesterday.toDateString()) return 'YESTERDAY';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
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
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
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
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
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

  if (loading) return (
    <WorkHiveLayout activeTab="dashboard">
      <div className="flex items-center justify-center h-[60vh] font-['Archivo_Black'] text-4xl uppercase">
        LOADING CHAT...
      </div>
    </WorkHiveLayout>
  );

  if (!community || !membership) return (
    <WorkHiveLayout activeTab="dashboard">
       <div className="py-20 text-center space-y-8 bg-white border-[4px] border-black p-12 shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] max-w-2xl mx-auto">
           <span className="material-symbols-outlined text-8xl text-[#FF0000] font-black">lock</span>
           <h2 className="text-4xl font-black text-black font-['Archivo_Black'] uppercase">ACCESS DENIED</h2>
           <p className="text-black font-black font-['Space_Mono'] uppercase tracking-widest">You are not a member of this community.</p>
           <Link to={`/c/${slug}`} className="inline-block mt-8 bg-black text-white font-black uppercase tracking-[0.4em] px-12 py-6 shadow-[8px_8px_0px_0px_rgba(0,0,255,1)] hover:bg-[#0000FF] transition-all font-['Archivo_Black'] active:translate-y-1">BACK TO HOME</Link>
       </div>
    </WorkHiveLayout>
  );

  let curDateLabel = '';

  return (
    <WorkHiveLayout activeTab="dashboard">
      <div className="flex flex-col h-[calc(100vh-12rem)] max-w-6xl mx-auto border-[4px] border-black bg-white shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] overflow-hidden relative">
        {/* Chat Header */}
        <div className="px-10 py-6 flex items-center justify-between border-b-[4px] border-black bg-white relative z-10">
           <div className="flex items-center gap-6">
              <div className="h-14 w-14 border-[3px] border-black bg-[#00FF00] flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                 {community.avatar_url ? <img src={community.avatar_url} className="h-full w-full object-cover" /> : <div className="text-black font-black text-2xl font-['Archivo_Black'] uppercase">{community.name[0]}</div>}
              </div>
              <div className="space-y-1">
                 <h2 className="text-2xl font-black text-black uppercase font-['Archivo_Black'] leading-none">{community.name}</h2>
                 <p className="text-[12px] text-black font-black uppercase tracking-widest font-['Space_Mono'] flex items-center gap-3">
                    <span className="h-4 w-4 bg-[#00FF00] border-[2px] border-black rounded-full"></span>
                    {memberCount} MEMBERS ONLINE
                 </p>
              </div>
           </div>
           <Link to={`/c/${slug}`} className="h-14 w-14 border-[3px] border-black bg-white flex items-center justify-center text-black hover:bg-yellow-50 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1">
              <span className="material-symbols-outlined text-2xl font-black">dashboard</span>
           </Link>
        </div>

        {/* Messages Stage */}
        <div className="flex-1 overflow-y-auto px-10 py-12 space-y-12 scroll-smooth bg-[#F0F0F0] custom-scrollbar">
           {hasMore && (
             <button onClick={loadOlder} className="w-full py-6 border-[3px] border-black bg-white text-[12px] font-black uppercase tracking-[0.4em] text-black hover:bg-yellow-50 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-y-1 font-['Archivo_Black'] mb-10">Retrieve Older Messages</button>
           )}
           
           {messages.length === 0 ? (
             <div className="py-40 text-center flex flex-col items-center gap-8 border-[4px] border-black border-dashed mx-20 opacity-20">
                <span className="material-symbols-outlined text-9xl text-black font-black">forum</span>
                <p className="text-2xl text-black uppercase tracking-[0.3em] font-black font-['Archivo_Black']">NO MESSAGES IN THIS SECTOR</p>
             </div>
           ) : (
             messages.map((m, idx) => {
               const isOwn = m.sender_id === profile?.id;
               const dateLabel = getDateLabel(m.sent_at);
               const showDivider = dateLabel !== curDateLabel;
               curDateLabel = dateLabel;

               const prevMsg = idx > 0 ? messages[idx - 1] : null;
               const isContinuous = prevMsg && prevMsg.sender_id === m.sender_id && getDateLabel(prevMsg.sent_at) === dateLabel;

               return (
                 <div key={m.id} className="space-y-4">
                   {showDivider && (
                     <div className="flex items-center gap-8 py-8">
                        <div className="flex-1 h-1 bg-black"></div>
                        <span className="text-[12px] font-black tracking-[0.4em] text-black uppercase font-['Archivo_Black']">{dateLabel}</span>
                        <div className="flex-1 h-1 bg-black"></div>
                     </div>
                   )}
                   
                   <div className={`flex items-start gap-6 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                      {!isContinuous ? (
                        <div className="h-12 w-12 border-[3px] border-black bg-[#FFFF00] flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] shrink-0 mt-1">
                           {m.sender?.avatar_url ? <img src={m.sender.avatar_url} className="h-full w-full object-cover" /> : <div className="text-black font-black text-xl font-['Archivo_Black'] uppercase">{m.sender?.display_name[0]}</div>}
                        </div>
                      ) : (
                        <div className="w-12 shrink-0" />
                      )}

                      <div className={`max-w-[70%] space-y-2 ${isOwn ? 'items-end text-right' : 'items-start text-left'}`}>
                         {!isContinuous && (
                           <div className="flex items-center gap-4 px-2">
                              <span className="text-[12px] font-black text-black uppercase tracking-widest font-['Archivo_Black']">{m.sender?.display_name || 'USER'}</span>
                              <span className="text-[10px] font-black text-black/30 uppercase font-['Space_Mono']">{new Date(m.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                           </div>
                         )}

                         {m.reply_to && (
                           <div className="bg-white border-[2px] border-black px-4 py-2 text-[10px] text-black/50 font-black uppercase tracking-widest mb-1 italic max-w-xs truncate font-['Space_Mono']">
                              Replying to message...
                           </div>
                         )}

                         <div className={`p-6 border-[4px] border-black font-black uppercase font-['Space_Mono'] text-base transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative group ${isOwn ? 'bg-black text-white shadow-[8px_8px_0px_0px_rgba(0,0,255,1)]' : 'bg-white text-black'}`}>
                            {m.message_type === 'image' && m.media_url && (
                              <img src={m.media_url} alt="user data" className="max-w-xs border-[4px] border-black mb-4 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" />
                            )}
                            {m.message_type === 'file' && m.media_url && (
                              <a href={m.media_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 border-[3px] border-black bg-[#FFFF00] text-black text-[12px] font-black uppercase tracking-widest mb-4 hover:bg-black hover:text-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                 <span className="material-symbols-outlined text-xl font-black">download</span>
                                 {m.content || 'Download File'}
                              </a>
                            )}
                            <p className="leading-relaxed">{m.content}</p>
                            
                            {/* Message Actions */}
                            <div className={`absolute -top-4 ${isOwn ? 'right-full mr-4' : 'left-full ml-4'} opacity-0 group-hover:opacity-100 flex gap-2 transition-all`}>
                               <button onClick={() => setReplyTo(m)} className="h-10 w-10 border-[2px] border-black bg-white flex items-center justify-center text-black hover:bg-[#0000FF] hover:text-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-y-1"><span className="material-symbols-outlined text-sm font-black">reply</span></button>
                               {(isOwn || (membership.role === 'owner' || membership.role === 'admin')) && (
                                 <button onClick={() => handleDelete(m.id)} className="h-10 w-10 border-[2px] border-black bg-white flex items-center justify-center text-black hover:bg-[#FF0000] hover:text-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-y-1"><span className="material-symbols-outlined text-sm font-black">delete</span></button>
                               )}
                            </div>
                         </div>
                      </div>
                   </div>
                 </div>
               );
             })
           )}
           <div ref={bottomRef} className="h-8" />
        </div>

        {/* Input Terminal */}
        <div className="p-10 bg-white border-t-[4px] border-black relative z-20">
           {replyTo && (
             <div className="flex items-center justify-between p-4 border-[3px] border-black bg-[#FFFF00] mb-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="flex items-center gap-4">
                   <span className="material-symbols-outlined text-xl text-black font-black">reply</span>
                   <p className="text-[12px] font-black text-black uppercase tracking-widest font-['Archivo_Black']">Replying to: {replyTo.sender?.display_name}</p>
                </div>
                <button onClick={() => setReplyTo(null)} className="h-8 w-8 border-[2px] border-black bg-white flex items-center justify-center text-black hover:bg-[#FF0000] hover:text-white transition-all"><span className="material-symbols-outlined text-[12px] font-black">close</span></button>
             </div>
           )}
           
           <div className="flex items-end gap-8 max-w-5xl mx-auto">
              <label className="h-20 w-20 border-[4px] border-black bg-white flex items-center justify-center text-black hover:bg-yellow-50 transition-all shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] cursor-pointer active:translate-y-1">
                 <input type="file" onChange={handleFileUpload} className="hidden" />
                 <span className="material-symbols-outlined text-3xl font-black">add</span>
              </label>
              
              <div className="flex-1 relative group">
                 <textarea
                   value={content}
                   onChange={e => setContent(e.target.value)}
                   onKeyDown={handleKeyDown}
                   placeholder="TYPE YOUR MESSAGE..."
                   rows={1}
                   className="w-full border-[4px] border-black bg-white p-6 pr-24 text-base font-black uppercase focus:outline-none focus:bg-yellow-50 transition-all font-['Space_Mono'] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] min-h-[80px] resize-none"
                 />
                 <button 
                   onClick={handleSend} 
                   disabled={sending || !content.trim()} 
                   className="absolute right-4 bottom-4 h-12 w-12 bg-black text-white border-[2px] border-black flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,255,0,1)] hover:bg-[#00CC00] active:translate-y-1 disabled:opacity-50 transition-all"
                 >
                   <span className="material-symbols-outlined text-2xl font-black">send</span>
                 </button>
              </div>
           </div>
           <div className="mt-8 flex items-center justify-center gap-10 opacity-30 font-['Space_Mono'] font-bold text-[10px] tracking-[0.3em] uppercase">
              <div className="flex items-center gap-3">
                 <span className="h-3 w-3 bg-black border-[1px] border-black"></span>
                 <span>SECURED CONNECTION</span>
              </div>
              <div className="flex items-center gap-3">
                 <span className="h-3 w-3 bg-black border-[1px] border-black"></span>
                 <span>GLOBAL SYNC</span>
              </div>
           </div>
        </div>
      </div>
    </WorkHiveLayout>
  );
}

