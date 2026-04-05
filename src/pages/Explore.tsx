import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { Community } from '@/types';

export default function ExplorePage() {
  const { profile } = useAuth();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [joining, setJoining] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from('communities').select('*').order('created_at', { ascending: false });
      if (data) setCommunities(data as Community[]);
      setLoading(false);
    };
    load();
  }, []);

  const handleJoin = async (communityId: string) => {
    if (!profile) return;
    setJoining(communityId);
    await supabase.from('community_members').insert({
      community_id: communityId,
      user_id: profile.id,
      role: 'member'
    });
    setJoining(null);
    // Refresh
    const { data } = await supabase.from('communities').select('*').order('created_at', { ascending: false });
    if (data) setCommunities(data as Community[]);
  };

  const filtered = communities.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    (c.description && c.description.toLowerCase().includes(search.toLowerCase())) ||
    c.slug.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <WorkHiveLayout activeTab="explore">
       <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
          <div className="w-10 h-10 border-2 border-[#111] border-t-[#00FF00] rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-[#888] uppercase tracking-widest">Discovering...</p>
       </div>
    </WorkHiveLayout>
  );

  return (
    <WorkHiveLayout activeTab="explore">
      <div className="max-w-xl mx-auto space-y-12 pb-20">
        
        {/* Search Bar - IG Style */}
        <div className="sticky top-16 z-30 bg-[#F7F7F7]/80 backdrop-blur-md py-4 px-2">
           <div className="relative group">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#999]">search</span>
              <input 
                type="text" 
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search sectors, missions, or hubs..." 
                className="insta-input w-full pl-12 active:border-[#111] transition-all"
              />
           </div>
        </div>

        {/* Featured Sections */}
        {filtered.length > 0 && search === '' && (
          <section className="space-y-8">
             <div className="px-2">
                <h3 className="text-xl font-bold">Recommended for You</h3>
                <p className="text-[10px] font-medium text-[#888] uppercase tracking-wider">Top sectors based on activity</p>
             </div>
             <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar snap-x">
                {filtered.slice(0, 3).map((c, i) => (
                  <div key={c.id} className="min-w-[280px] snap-center bg-white border border-[#E5E5E5] rounded-xl overflow-hidden neo-highlight !shadow-[4px_4px_0px_0px_#EFEFEF] hover:!shadow-[6px_6px_0px_0px_#00FF00] transition-all group">
                     <div className="h-32 bg-[#EFEFEF] relative">
                        {c.avatar_url && <img src={c.avatar_url} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
                        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm border border-[#111] px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-tight">
                           {i === 0 ? "TOP SECTOR" : i === 1 ? "TRENDING" : "ACTIVE"}
                        </div>
                     </div>
                     <div className="p-5 space-y-3">
                        <h4 className="text-base font-bold">{c.name}</h4>
                        <p className="text-[11px] text-[#666] line-clamp-2 leading-relaxed h-8">{c.description || "NO MISSION OBJECTIVES DEFINED."}</p>
                        <Link to={`/c/${c.slug}`} className="block w-full insta-button-primary !py-2 text-center text-xs">Access Sector</Link>
                     </div>
                  </div>
                ))}
             </div>
          </section>
        )}

        {/* Main Grid */}
        <section className="space-y-8">
           <div className="px-2 flex items-center justify-between">
              <div>
                 <h3 className="text-xl font-bold">{search ? 'Search Results' : 'Explore All Hubs'}</h3>
                 <p className="text-[10px] font-medium text-[#888] uppercase tracking-wider">{filtered.length} SECTORS ONLINE</p>
              </div>
           </div>
           
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {filtered.map(c => (
                <div key={c.id} className="bg-white border border-[#E5E5E5] rounded-xl p-5 flex flex-col hover:border-[#111] transition-all group">
                   <div className="flex items-center gap-4 mb-6">
                      <div className="h-12 w-12 rounded-lg bg-[#F7F7F7] flex items-center justify-center text-[#111] font-bold text-xl border border-[#E5E5E5] group-hover:border-[#00FF00] transition-all overflow-hidden shrink-0">
                         {c.avatar_url ? <img src={c.avatar_url} className="h-full w-full object-cover" /> : c.name[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                         <h4 className="text-sm font-bold truncate">{c.name}</h4>
                         <p className="text-[10px] text-[#888] font-medium uppercase tracking-tight">@{c.slug}</p>
                      </div>
                   </div>
                   <p className="text-xs text-[#666] line-clamp-2 leading-relaxed h-8 mb-6">{c.description || "NO MISSION OBJECTIVES DEFINED."}</p>
                   <div className="flex gap-3">
                      <Link to={`/c/${c.slug}`} className="flex-1 insta-button-primary !py-1.5 text-center text-[10px] tracking-widest uppercase">Open</Link>
                      <button 
                        onClick={() => handleJoin(c.id)} 
                        disabled={joining === c.id}
                        className="insta-button-accent !py-1.5 !px-4 text-[10px] uppercase tracking-widest disabled:opacity-50"
                      >
                         Join
                      </button>
                   </div>
                </div>
              ))}
           </div>

           {filtered.length === 0 && (
              <div className="text-center py-20 bg-white border border-[#E5E5E5] rounded-xl space-y-4">
                 <span className="material-symbols-outlined text-4xl text-[#888]">sentiment_dissatisfied</span>
                 <p className="text-sm font-medium text-[#888]">NO MATCHES FOUND FOR "{search.toUpperCase()}"</p>
              </div>
           )}
        </section>
      </div>
    </WorkHiveLayout>
  );
}
