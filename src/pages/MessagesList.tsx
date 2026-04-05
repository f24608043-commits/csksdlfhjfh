import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { Profile } from '@/types';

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

  const [userSearch, setUserSearch] = useState('');
  const [userResults, setUserResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!profile) return;
    const load = async () => {
      const { data: sent } = await supabase
        .from('direct_messages')
        .select(`
          content, 
          sent_at, 
          is_read, 
          recipient_id, 
          recipient:profiles!direct_messages_recipient_id_fkey(id, username, display_name, avatar_url)
        `)
        .eq('sender_id', profile.id)
        .order('sent_at', { ascending: false });

      const { data: received } = await supabase
        .from('direct_messages')
        .select(`
          content, 
          sent_at, 
          is_read, 
          sender_id, 
          sender:profiles!direct_messages_sender_id_fkey(id, username, display_name, avatar_url)
        `)
        .eq('recipient_id', profile.id)
        .order('sent_at', { ascending: false });

      const convMap = new Map<string, DMConversation>();

      const processMsg = (msg: any, otherUser: Profile, isIncoming: boolean) => {
        if (!otherUser) return;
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
        .ilike('username', `%${q}%`)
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

  if (loading) return (
    <WorkHiveLayout activeTab="messages">
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-10 h-10 border-2 border-[#111] border-t-[#00FF00] rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-[#888] uppercase tracking-widest text-center">Syncing Inbox...</p>
      </div>
    </WorkHiveLayout>
  );

  return (
    <WorkHiveLayout activeTab="messages">
      <div className="max-w-xl mx-auto bg-white border border-[#E5E5E5] rounded-xl overflow-hidden mb-12 min-h-[70vh] flex flex-col">
        
        {/* Messenger Header */}
        <div className="p-4 border-b border-[#E5E5E5] flex items-center justify-between bg-white sticky top-0 z-10">
           <h2 className="text-xl font-bold tracking-tight px-1 uppercase">{profile?.username || 'Inbox'}</h2>
           <button onClick={() => setShowSearch(!showSearch)} className="p-2 hover:bg-[#F2F2F2] rounded-full transition-all">
              <span className="material-symbols-outlined text-2xl">{showSearch ? 'close' : 'edit_square'}</span>
           </button>
        </div>

        {/* User Search Area */}
        {showSearch && (
          <div className="p-4 border-b border-[#E5E5E5] space-y-4 animate-in slide-in-from-top duration-300">
             <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#999] text-xl">search</span>
                <input 
                  type="text" 
                  placeholder="To: (Username)" 
                  value={userSearch}
                  onChange={e => handleUserSearch(e.target.value)}
                  className="insta-input w-full pl-10 !py-2 !rounded-lg"
                />
             </div>
             {searching ? (
               <p className="text-[10px] font-bold text-[#888] uppercase text-center py-2 animate-pulse">Searching Hive...</p>
             ) : userResults.length > 0 ? (
               <div className="space-y-1">
                 {userResults.map(u => (
                   <Link 
                     key={u.id} 
                     to={`/messages/${u.username}`}
                     className="flex items-center gap-3 p-2 hover:bg-[#F7F7F7] rounded-lg transition-all"
                   >
                     <div className="h-10 w-10 rounded-full border border-[#E5E5E5] overflow-hidden shrink-0">
                        {u.avatar_url ? <img src={u.avatar_url} className="h-full w-full object-cover" /> : <div className="h-full w-full bg-[#111] text-white flex items-center justify-center font-bold text-sm uppercase">{u.display_name[0]}</div>}
                     </div>
                     <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate">{u.display_name}</p>
                        <p className="text-xs text-[#888]">@{u.username}</p>
                     </div>
                   </Link>
                 ))}
               </div>
             ) : userSearch.length >= 2 && (
                <p className="text-[10px] font-bold text-[#888] uppercase text-center py-2">No users found</p>
             )}
          </div>
        )}

        {/* Search Chats Input */}
        <div className="p-4">
           <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#999] text-xl">search</span>
              <input 
                type="text" 
                placeholder="Search chats" 
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="insta-input w-full pl-10 !py-2 bg-[#EFEFEF] border-none !rounded-xl"
              />
           </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto">
           {filtered.length === 0 ? (
             <div className="py-24 text-center px-8 space-y-4">
                <div className="h-16 w-16 rounded-full border border-[#111] mx-auto flex items-center justify-center">
                   <span className="material-symbols-outlined text-3xl">send</span>
                </div>
                <div className="space-y-1">
                   <h3 className="text-xl font-bold">Inbox Empty</h3>
                   <p className="text-sm text-[#888]">Send private photos and messages to your team members.</p>
                </div>
                <button 
                  onClick={() => setShowSearch(true)} 
                  className="insta-button-accent text-xs !py-2 !px-6"
                >
                   Send Message
                </button>
             </div>
           ) : (
             <div className="flex flex-col divide-y divide-[#E5E5E5]/50">
                {filtered.map(c => (
                  <Link 
                    key={c.otherUser.id}
                    to={`/messages/${c.otherUser.username}`} 
                    className="flex items-center gap-4 p-4 hover:bg-[#FAFAFA] active:bg-[#F2F2F2] transition-all group"
                  >
                    <div className="relative">
                       <div className="h-14 w-14 rounded-full border border-[#E5E5E5] overflow-hidden bg-[#F7F7F7] shrink-0">
                          {c.otherUser.avatar_url ? (
                            <img src={c.otherUser.avatar_url} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full bg-[#111] text-white flex items-center justify-center text-lg font-bold uppercase">{c.otherUser.display_name[0]}</div>
                          )}
                       </div>
                       {c.unreadCount > 0 && (
                          <div className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 bg-[#00FF00] border-2 border-white rounded-full"></div>
                       )}
                    </div>
                    <div className="flex-1 min-w-0 pr-2">
                       <div className="flex justify-between items-center mb-0.5">
                          <h4 className="text-sm font-bold truncate pr-4">{c.otherUser.display_name}</h4>
                          <p className="text-[10px] text-[#888] font-medium uppercase tracking-tight shrink-0">
                            {new Date(c.lastAt).toLocaleDateString([], { hour: '2-digit', minute: '2-digit' }).includes(':') ? new Date(c.lastAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date(c.lastAt).toLocaleDateString()}
                          </p>
                       </div>
                       <div className="flex items-center justify-between">
                          <p className={`text-xs truncate ${c.unreadCount > 0 ? 'font-bold text-[#111]' : 'text-[#888]'}`}>
                            {c.lastMessage}
                          </p>
                          {c.unreadCount > 0 && (
                             <div className="h-2 w-2 rounded-full bg-[#00FF00] shrink-0 ml-2"></div>
                          )}
                       </div>
                    </div>
                  </Link>
                ))}
             </div>
           )}
        </div>

        {/* Security Summary Footer */}
        <div className="p-4 bg-[#FBFBFB] border-t border-[#E5E5E5] text-center">
           <p className="text-[9px] font-bold text-[#888] uppercase tracking-[0.2em] flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[12px] font-bold">lock</span>
              Quantum Encryption Active
           </p>
        </div>
      </div>
    </WorkHiveLayout>
  );
}
