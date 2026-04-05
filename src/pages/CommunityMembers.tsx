import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { Community, CommunityMember, Profile } from '@/types';

export default function CommunityMembersPage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile, refreshMemberships } = useAuth();
  const navigate = useNavigate();
  const [community, setCommunity] = useState<Community | null>(null);
  const [membership, setMembership] = useState<CommunityMember | null>(null);
  const [members, setMembers] = useState<(CommunityMember & { profile: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadMembers = async (communityId: string) => {
    const { data } = await supabase
      .from('community_members')
      .select('*, profile:profiles!community_members_user_id_fkey(id, username, display_name, avatar_url)')
      .eq('community_id', communityId)
      .order('joined_at', { ascending: true });
    if (data) setMembers(data as any);
  };

  useEffect(() => {
    const load = async () => {
      const { data: c } = await supabase.from('communities').select('*').eq('slug', slug!).single();
      if (!c) { setLoading(false); return; }
      setCommunity(c as Community);
      if (profile) {
        const { data: mem } = await supabase.from('community_members').select('*').eq('community_id', c.id).eq('user_id', profile.id).maybeSingle();
        if (mem) setMembership(mem as CommunityMember);
      }
      await loadMembers(c.id);
      setLoading(false);
    };
    load();
  }, [slug, profile]);

  const handleAction = async (userId: string, action: () => Promise<void>) => {
    setActionLoading(userId);
    try {
      await action();
      if (community) await loadMembers(community.id);
    } catch (e: any) {
      alert(e.message || 'Action failed.');
    } finally {
      setActionLoading(null);
    }
  };

  const handlePromote = (userId: string) => handleAction(userId, async () => {
    if (membership?.role !== 'owner' && !profile?.is_superadmin) throw new Error('Admin authorization required.');
    await supabase.from('community_members').update({ role: 'admin' }).eq('community_id', community!.id).eq('user_id', userId);
  });

  const handleDemote = (userId: string) => handleAction(userId, async () => {
    if (membership?.role !== 'owner' && !profile?.is_superadmin) throw new Error('Admin authorization required.');
    await supabase.from('community_members').update({ role: 'member' }).eq('community_id', community!.id).eq('user_id', userId);
  });

  const handleRemove = (userId: string) => handleAction(userId, async () => {
    await supabase.from('community_members').delete().eq('community_id', community!.id).eq('user_id', userId);
  });

  const handleLeave = async () => {
    if (!community || !profile) return;
    if (membership?.role === 'owner') {
      alert('You must transfer ownership before leaving.');
      return;
    }
    await supabase.from('community_members').delete().eq('community_id', community.id).eq('user_id', profile.id);
    await refreshMemberships();
    navigate('/dashboard');
  };

  if (loading) return <WorkHiveLayout activeTab="dashboard"><div className="flex h-screen items-center justify-center animate-pulse">Syncing Registry...</div></WorkHiveLayout>;
  if (!community || !membership) return <WorkHiveLayout activeTab="dashboard"><div className="p-10 text-center font-bold">Access Restricted</div></WorkHiveLayout>;

  const isOwner = membership.role === 'owner' || profile?.is_superadmin;
  const isAdminOrOwner = membership.role === 'owner' || membership.role === 'admin' || profile?.is_superadmin;

  return (
    <WorkHiveLayout activeTab="dashboard">
      <div className="max-w-xl mx-auto pb-20 space-y-8">
        
        {/* Header - IG Style */}
        <div className="px-4 pt-10 flex items-center justify-between">
           <div>
              <h1 className="text-xl font-bold tracking-tight">Sector Personnel</h1>
              <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">{community.name}</p>
           </div>
           {membership.role !== 'owner' && (
              <button 
                onClick={handleLeave} 
                className="text-[10px] font-bold text-red-500 uppercase tracking-widest border border-red-500/20 px-3 py-1 rounded-full hover:bg-red-50 transition-all"
              >
                 Vacate
              </button>
           )}
        </div>

        {/* Member List */}
        <div className="px-4 space-y-1">
           {members.length === 0 ? (
             <div className="py-20 text-center space-y-4 opacity-30">
                <span className="material-symbols-outlined text-5xl">person_off</span>
                <p className="text-[10px] font-bold uppercase tracking-[0.4em]">Registry Empty</p>
             </div>
           ) : (
             members.map(m => {
               const isOwn = m.user_id === profile?.id;
               const canManage = !isOwn && (isOwner || (isAdminOrOwner && m.role === 'member'));
               
               return (
                 <div key={m.id} className="flex items-center justify-between py-4 group animate-in fade-in duration-500">
                    <div className="flex items-center gap-4">
                       <div className="h-12 w-12 rounded-full border border-[#E5E5E5] p-0.5 bg-white overflow-hidden">
                          <div className="h-full w-full rounded-full border border-black/5 overflow-hidden bg-[#F7F7F7]">
                             {m.profile.avatar_url ? (
                               <img src={m.profile.avatar_url} className="h-full w-full object-cover" />
                             ) : (
                               <div className="h-full w-full flex items-center justify-center text-[#111] text-lg font-bold uppercase">{m.profile.display_name[0]}</div>
                             )}
                          </div>
                       </div>
                       <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                             <h3 className="text-sm font-bold truncate">{m.profile.display_name}</h3>
                             <span className={`text-[8px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-full border ${m.role === 'owner' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : m.role === 'admin' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>
                                {m.role}
                             </span>
                          </div>
                          <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">@{m.profile.username}</p>
                       </div>
                    </div>

                    {canManage && (
                       <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                          {isOwner && m.role === 'member' && (
                             <button onClick={() => handlePromote(m.user_id)} className="p-2 hover:bg-[#F7F7F7] rounded-full text-indigo-500 transition-all" title="Promote">
                                <span className="material-symbols-outlined text-lg">arrow_upward</span>
                             </button>
                          )}
                          {isOwner && m.role === 'admin' && (
                             <button onClick={() => handleDemote(m.user_id)} className="p-2 hover:bg-[#F7F7F7] rounded-full text-amber-500 transition-all" title="Demote">
                                <span className="material-symbols-outlined text-lg">arrow_downward</span>
                             </button>
                          )}
                          <button onClick={() => handleRemove(m.user_id)} className="p-2 hover:bg-[#F7F7F7] rounded-full text-red-500 transition-all" title="Remove">
                             <span className="material-symbols-outlined text-lg">close</span>
                          </button>
                       </div>
                    )}
                 </div>
               );
             })
           )}
        </div>
      </div>
    </WorkHiveLayout>
  );
}


