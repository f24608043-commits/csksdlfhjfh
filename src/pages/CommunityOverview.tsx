import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { Community, CommunityMember, Task, CommunityMessage } from '@/types';

const ActivityItem = ({ title, status, meta, icon, color }: { title: string, status: string, meta: string, icon: string, color: string }) => (
  <div className="flex items-start gap-6 p-8 border-[4px] border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:bg-[#F0F0F0] transition-all group relative cursor-pointer active:translate-y-1">
    <div className={`h-16 w-16 border-[3px] border-black flex items-center justify-center text-black bg-white group-hover:bg-[#FFFF00] transition-all relative z-10 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]`}>
       <span className="material-symbols-outlined text-3xl font-black">{icon}</span>
    </div>
    <div className="flex-1 min-w-0 space-y-2 py-1 relative z-10">
       <div className="flex items-center justify-between gap-4 border-b-[2px] border-black pb-2">
          <h4 className="text-xl font-black text-black transition-colors truncate uppercase tracking-tight font-['Archivo_Black']">{title}</h4>
          <span className={`text-[10px] uppercase tracking-[0.2em] font-black shrink-0 px-3 py-1 border-[2px] border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] font-['Space_Mono'] ${color === 'red-500' ? 'bg-[#FF0000] text-white' : 'bg-[#00FF00] text-black'}`}>{status}</span>
       </div>
       <p className="text-[11px] text-black/60 uppercase tracking-[0.2em] font-black font-['Space_Mono']">{meta}</p>
    </div>
  </div>
);

export default function CommunityOverviewPage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile, refreshMemberships } = useAuth();
  const [community, setCommunity] = useState<Community | null>(null);
  const [membership, setMembership] = useState<CommunityMember | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [recentMessages, setRecentMessages] = useState<CommunityMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: c } = await supabase.from('communities').select('*').eq('slug', slug!).single();
      if (!c) { setLoading(false); return; }
      setCommunity(c as Community);

      const { count } = await supabase
        .from('community_members')
        .select('id', { count: 'exact', head: true })
        .eq('community_id', c.id);
      setMemberCount(count || 0);

      if (profile) {
        const { data: mem } = await supabase
          .from('community_members')
          .select('*')
          .eq('community_id', c.id)
          .eq('user_id', profile.id)
          .maybeSingle();
        if (mem) setMembership(mem as CommunityMember);
      }

      const { data: tasks } = await supabase
        .from('tasks')
        .select('*, communities(name)')
        .eq('community_id', c.id)
        .order('created_at', { ascending: false })
        .limit(5);
      if (tasks) setRecentTasks(tasks as any[]);

      const { data: msgs } = await supabase
        .from('community_messages')
        .select('id, content, sent_at, sender_id, sender:profiles!community_messages_sender_id_fkey(display_name, avatar_url, username)')
        .eq('community_id', c.id)
        .order('sent_at', { ascending: false })
        .limit(10);
      if (msgs) setRecentMessages(msgs as any);

      setLoading(false);
    };
    load();
  }, [slug, profile]);

  const handleJoin = async () => {
    if (!profile || !community) return;
    setJoinError('');
    setJoining(true);

    if (inviteCode !== community.invite_code) {
      setJoinError('Invalid invite code.');
      setJoining(false);
      return;
    }

    const { error } = await supabase
      .from('community_members')
      .insert({ community_id: community.id, user_id: profile.id, role: 'member' });
    
    if (error) setJoinError(error.message);
    else {
      await refreshMemberships();
      window.location.reload();
    }
    setJoining(false);
  };

  if (loading) return (
    <WorkHiveLayout activeTab="explore">
       <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
          <div className="w-10 h-10 border-2 border-[#111] border-t-[#00FF00] rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-[#888] uppercase tracking-widest text-center">Syncing Sector...</p>
       </div>
    </WorkHiveLayout>
  );

  if (!community) return (
    <WorkHiveLayout activeTab="explore">
       <div className="max-w-xl mx-auto py-32 text-center space-y-6">
          <span className="material-symbols-outlined text-6xl text-[#888]">hub_off</span>
          <div className="space-y-2">
             <h2 className="text-2xl font-bold">Sector Offline</h2>
             <p className="text-sm text-[#888]">This sector has been decommissioned or is unavailable.</p>
          </div>
          <Link to="/explore" className="insta-button-primary inline-block !px-8">Return to Explore</Link>
       </div>
    </WorkHiveLayout>
  );

  const isAdminOrOwner = membership && (membership.role === 'owner' || membership.role === 'admin');

  return (
    <WorkHiveLayout activeTab={membership ? 'dashboard' : 'explore'}>
      <div className="max-w-xl mx-auto pb-20 space-y-10">
        
        {/* Community Header - IG Style */}
        <section className="px-4 pt-10 space-y-6">
           <div className="flex items-center gap-8 md:gap-12">
              <div className="relative group shrink-0">
                 <div className="h-24 w-24 md:h-32 md:w-32 rounded-full border-2 border-[#E5E5E5] p-1 bg-white overflow-hidden">
                    <div className="h-full w-full rounded-full border border-black/5 overflow-hidden bg-[#F7F7F7]">
                       {community.avatar_url ? (
                         <img src={community.avatar_url} className="h-full w-full object-cover" />
                       ) : (
                         <div className="h-full w-full flex items-center justify-center text-[#111] text-4xl font-bold uppercase">{community.name[0]}</div>
                       )}
                    </div>
                 </div>
              </div>
              <div className="space-y-4 flex-1">
                 <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-4">
                       <h2 className="text-xl font-bold lowercase tracking-tight">@{community.slug}</h2>
                       <button className="p-2 hover:bg-[#F2F2F2] rounded-full">
                          <span className="material-symbols-outlined text-xl">info</span>
                       </button>
                    </div>
                    <div className="flex gap-4">
                       {membership ? (
                         <>
                           <Link to={`/c/${slug}/chat`} className="insta-button-accent !py-1 text-xs px-6">Chat</Link>
                           <Link to={`/c/${slug}/tasks`} className="insta-button-primary !py-1 text-xs px-6">Tasks</Link>
                         </>
                       ) : (
                         <button onClick={() => setJoining(true)} className="insta-button-accent !py-1 text-xs px-8">Join Sector</button>
                       )}
                    </div>
                 </div>
              </div>
           </div>

           <div className="space-y-1">
              <p className="text-sm font-bold">{community.name}</p>
              <p className="text-sm text-[#111] leading-relaxed">{community.description || "NO MISSION OBJECTIVES DEFINED."}</p>
           </div>

           {/* Quick Stats Grid */}
           <div className="flex items-center justify-between border-y border-[#E5E5E5] py-4 mt-8">
              <div className="text-center flex-1">
                 <p className="text-base font-bold">{memberCount}</p>
                 <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">Members</p>
              </div>
              <div className="text-center flex-1 border-x border-[#E5E5E5]/50 px-4">
                 <p className="text-base font-bold">{recentTasks.length}</p>
                 <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">Active Tasks</p>
              </div>
              <div className="text-center flex-1">
                 <p className="text-base font-bold">{recentMessages.length}</p>
                 <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">Reports</p>
              </div>
           </div>
        </section>

        {/* Join Interaction */}
        {!membership && (
          <section className="px-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="bg-[#F7F7F7] border border-[#E5E5E5] rounded-2xl p-8 text-center space-y-6">
                <div className="space-y-2">
                   <h3 className="text-lg font-bold">Authorized Join Required</h3>
                   <p className="text-xs text-[#888] px-8">This sector is restricted. Enter the sector's verification code to gain access.</p>
                </div>
                <div className="max-w-xs mx-auto space-y-3">
                   <input 
                     type="text" 
                     placeholder="CODE" 
                     value={inviteCode}
                     onChange={e => setInviteCode(e.target.value)}
                     className="insta-input w-full text-center tracking-[0.4em] !py-3"
                   />
                   {joinError && <p className="text-[10px] text-red-500 font-bold uppercase">{joinError}</p>}
                   <button 
                     onClick={handleJoin} 
                     disabled={joining || !inviteCode.trim()} 
                     className="insta-button-accent w-full !py-3 text-xs"
                   >
                      {joining ? 'VERIFYING...' : 'INITIALIZE LINK'}
                   </button>
                </div>
             </div>
          </section>
        )}

        {/* Recent Feed - IG Style */}
        {membership && (
          <section className="space-y-6 px-4">
             <div className="flex items-center justify-between">
                <h3 className="text-base font-bold uppercase tracking-tight">Recent Activity</h3>
                <Link to={`/c/${slug}/chat`} className="text-xs font-bold text-[#00FF00]">View Report</Link>
             </div>

             <div className="space-y-4">
                {recentMessages.length === 0 ? (
                  <div className="py-20 text-center bg-white border border-[#E5E5E5] rounded-xl space-y-3">
                     <span className="material-symbols-outlined text-4xl text-[#AAA]">forum</span>
                     <p className="text-xs font-medium text-[#888]">NO COMMUNICATIONS LOGGED FOR THIS SECTOR.</p>
                  </div>
                ) : (
                  recentMessages.map(msg => (
                    <div key={msg.id} className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden group">
                       <div className="p-3 border-b border-[#F7F7F7] flex items-center justify-between">
                          <div className="flex items-center gap-2">
                             <div className="h-6 w-6 rounded-full overflow-hidden border border-[#E5E5E5]">
                                {msg.sender?.avatar_url ? <img src={msg.sender.avatar_url} className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center bg-[#111] text-white text-[8px] font-bold uppercase">{msg.sender?.display_name[0]}</div>}
                             </div>
                             <span className="text-[10px] font-bold">@{msg.sender?.username || 'user'}</span>
                          </div>
                          <span className="text-[8px] text-[#888] font-bold uppercase">{new Date(msg.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                       </div>
                       <div className="p-4">
                          <p className="text-sm text-[#333] leading-relaxed">{msg.content}</p>
                       </div>
                    </div>
                  ))
                )}
             </div>
          </section>
        )}

        {/* Members Quick View */}
        {membership && (
          <section className="space-y-6 px-4">
             <div className="flex items-center justify-between">
                <h3 className="text-base font-bold uppercase tracking-tight">Active Hive</h3>
                <Link to={`/c/${slug}/members`} className="text-xs font-bold text-[#00FF00]">See All</Link>
             </div>
             <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
                {[...Array(Math.min(memberCount, 6))].map((_, i) => (
                  <div key={i} className="flex flex-col items-center gap-2 shrink-0">
                     <div className="h-14 w-14 rounded-full border border-[#E5E5E5] bg-[#F7F7F7] flex items-center justify-center">
                        <span className="material-symbols-outlined text-[#AAA]">person</span>
                     </div>
                     <span className="text-[8px] font-bold text-[#888] uppercase tracking-tighter w-12 truncate text-center">MEMBER</span>
                  </div>
                ))}
             </div>
          </section>
        )}

        {/* Action Bar Footer for Admins */}
        {membership && (isAdminOrOwner || profile?.is_superadmin) && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40">
             <Link 
              to={`/c/${slug}/settings`} 
              className="px-6 py-3 bg-white border border-black rounded-full shadow-[4px_4px_0px_0px_#111] flex items-center gap-2 hover:translate-y-px hover:shadow-[2px_2px_0px_0px_#111] transition-all"
             >
                <span className="material-symbols-outlined text-xl">admin_panel_settings</span>
                <span className="text-[10px] font-bold uppercase tracking-widest">Sector Settings</span>
             </Link>
          </div>
        )}
      </div>
    </WorkHiveLayout>
  );
}


