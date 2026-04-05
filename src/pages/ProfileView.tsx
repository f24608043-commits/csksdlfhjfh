import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { Profile, Community, Task } from '@/types';

export default function ProfileViewPage() {
  const { username } = useParams<{ username: string }>();
  const { profile: myProfile } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [communities, setCommunities] = useState<(Community & { role: string })[]>([]);
  const [recentTasks, setRecentTasks] = useState<(Task & { community_name: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'tasks' | 'communities'>('tasks');

  useEffect(() => {
    const load = async () => {
      const { data: p } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, bio, created_at, is_superadmin')
        .eq('username', username!)
        .single();
      if (p) {
        setProfile(p as Profile);
        const { data: memData } = await supabase
          .from('community_members')
          .select('role, communities(id, name, slug, description, avatar_url, is_private)')
          .eq('user_id', p.id);
        if (memData) {
          setCommunities(
            memData
              .map((d: any) => ({ ...d.communities, role: d.role }))
              .filter((c: any) => !c.is_private)
          );
        }

        const { data: taskData } = await supabase
          .from('tasks')
          .select('*, communities(name)')
          .eq('assigned_to', p.id)
          .order('created_at', { ascending: false })
          .limit(20);
        if (taskData) setRecentTasks(taskData.map((t: any) => ({ ...t, community_name: t.communities?.name || '' })));
      }
      setLoading(false);
    };
    load();
  }, [username, myProfile]);

  if (loading) return (
    <WorkHiveLayout activeTab="profile">
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-10 h-10 border-2 border-[#111] border-t-[#00FF00] rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-[#888] uppercase tracking-widest text-center">Identifying Profile...</p>
      </div>
    </WorkHiveLayout>
  );

  if (!profile) return (
    <WorkHiveLayout activeTab="profile">
      <div className="max-w-xl mx-auto py-32 text-center space-y-6">
          <span className="material-symbols-outlined text-6xl text-[#888]">person_off</span>
          <div className="space-y-2">
             <h2 className="text-2xl font-bold">User Not Found</h2>
             <p className="text-sm text-[#888]">The user you're looking for doesn't exist or is offline.</p>
          </div>
          <Link to="/explore" className="insta-button-primary inline-block !px-8">Back to Explore</Link>
      </div>
    </WorkHiveLayout>
  );

  const isOwn = myProfile?.id === profile.id;
  const completedTasks = recentTasks.filter(t => t.status === 'done');

  return (
    <WorkHiveLayout activeTab={isOwn ? 'profile' : 'none'}>
      <div className="max-w-xl mx-auto pb-20 space-y-10">
        
        {/* Profile Header - IG Style */}
        <section className="px-4 pt-10 space-y-6">
           <div className="flex items-center gap-8 md:gap-12">
              <div className="relative group shrink-0">
                 <div className="h-24 w-24 md:h-32 md:w-32 rounded-full border-2 border-[#E5E5E5] p-1 bg-white overflow-hidden">
                    <div className="h-full w-full rounded-full border border-black/5 overflow-hidden bg-[#F7F7F7]">
                       {profile.avatar_url ? (
                         <img src={profile.avatar_url} className="h-full w-full object-cover" />
                       ) : (
                         <div className="h-full w-full flex items-center justify-center text-[#111] text-4xl font-bold uppercase">{profile.display_name[0]}</div>
                       )}
                    </div>
                 </div>
                 {profile.is_superadmin && (
                    <div className="absolute -bottom-1 -right-1 h-7 w-7 bg-[#00FF00] border-2 border-white rounded-full flex items-center justify-center text-white">
                       <span className="material-symbols-outlined text-[16px] font-bold">verified</span>
                    </div>
                 )}
              </div>
              <div className="space-y-4 flex-1">
                 <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-4">
                       <h2 className="text-xl font-bold lowercase tracking-tight">@{profile.username}</h2>
                       <button className="p-2 hover:bg-[#F2F2F2] rounded-full">
                          <span className="material-symbols-outlined text-xl">settings</span>
                       </button>
                    </div>
                    <div className="flex gap-4">
                       {isOwn ? (
                         <Link to="/profile" className="insta-button-primary !py-1 text-xs px-6">Edit Profile</Link>
                       ) : (
                         <>
                           <Link to={`/messages/${profile.username}`} className="insta-button-accent !py-1 text-xs px-6">Message</Link>
                           <button className="p-1 px-4 border border-[#E5E5E5] rounded-lg hover:bg-[#F7F7F7]"><span className="material-symbols-outlined text-lg">person_add</span></button>
                         </>
                       )}
                    </div>
                 </div>
              </div>
           </div>

           <div className="space-y-1">
              <p className="text-sm font-bold">{profile.display_name}</p>
              {profile.bio && <p className="text-sm text-[#111] leading-relaxed whitespace-pre-wrap">{profile.bio}</p>}
           </div>

           {/* Quick Stats Grid */}
           <div className="flex items-center justify-between border-y border-[#E5E5E5] py-4 mt-8">
              <div className="text-center flex-1">
                 <p className="text-base font-bold">{recentTasks.length}</p>
                 <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">Tasks</p>
              </div>
              <div className="text-center flex-1 border-x border-[#E5E5E5]/50 px-4">
                 <p className="text-base font-bold">{completedTasks.length}</p>
                 <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">Completed</p>
              </div>
              <div className="text-center flex-1">
                 <p className="text-base font-bold">{communities.length}</p>
                 <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">Sectors</p>
              </div>
           </div>
        </section>

        {/* Content Tabs */}
        <section className="space-y-px">
           <div className="flex items-center border-b border-[#E5E5E5]">
              <button 
                onClick={() => setActiveTab('tasks')}
                className={`flex-1 py-4 flex flex-col items-center gap-2 border-b-2 transition-all ${activeTab === 'tasks' ? 'border-[#111] text-[#111]' : 'border-transparent text-[#888]'}`}
              >
                 <span className={`material-symbols-outlined text-2xl ${activeTab === 'tasks' ? 'fill-1' : ''}`}>grid_view</span>
                 <span className="text-[9px] font-bold uppercase tracking-[0.2em]">Missions</span>
              </button>
              <button 
                onClick={() => setActiveTab('communities')}
                className={`flex-1 py-4 flex flex-col items-center gap-2 border-b-2 transition-all ${activeTab === 'communities' ? 'border-[#111] text-[#111]' : 'border-transparent text-[#888]'}`}
              >
                 <span className={`material-symbols-outlined text-2xl ${activeTab === 'communities' ? 'fill-1' : ''}`}>groups</span>
                 <span className="text-[9px] font-bold uppercase tracking-[0.2em]">Sectors</span>
              </button>
           </div>

           <div className="p-2">
              {activeTab === 'tasks' && (
                <div className="grid grid-cols-1 gap-4 py-4 animate-in fade-in duration-300">
                   {recentTasks.length === 0 ? (
                     <div className="text-center py-20 px-4 space-y-4">
                        <div className="h-16 w-16 bg-[#F7F7F7] rounded-full mx-auto flex items-center justify-center">
                           <span className="material-symbols-outlined text-4xl text-[#AAA]">task</span>
                        </div>
                        <p className="text-sm font-medium text-[#888]">NO MISSIONS ASSIGNED YET.</p>
                     </div>
                   ) : (
                     recentTasks.map(task => (
                       <div key={task.id} className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden group hover:border-[#111] transition-all">
                          <div className="p-4 border-b border-[#F7F7F7] flex items-center justify-between">
                             <div className="flex items-center gap-2">
                                <div className="h-5 w-5 rounded bg-[#111] text-white flex items-center justify-center text-[7px] font-bold">{task.community_name[0]}</div>
                                <span className="text-[9px] font-bold uppercase tracking-widest">{task.community_name}</span>
                             </div>
                             <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full border ${task.priority === 'urgent' ? 'bg-red-50 border-red-200 text-red-600' : 'bg-green-50 border-green-200 text-green-600'}`}>
                                {task.priority.toUpperCase()}
                             </span>
                          </div>
                          <div className="p-5 space-y-3">
                             <h4 className="text-sm font-bold text-[#111] group-hover:text-[#00FF00] transition-colors">{task.title}</h4>
                             <div className="flex items-center justify-between gap-4">
                                <div className="flex-1 h-1.5 bg-[#F0F0F0] rounded-full overflow-hidden">
                                   <div className="h-full bg-[#00FF00]" style={{ width: `${task.progress}%` }}></div>
                                </div>
                                <span className="text-[10px] font-bold text-[#111]">{task.progress}%</span>
                             </div>
                          </div>
                       </div>
                     ))
                   )}
                </div>
              )}

              {activeTab === 'communities' && (
                <div className="grid grid-cols-1 gap-4 py-4 animate-in fade-in duration-300">
                   {communities.length === 0 ? (
                     <div className="text-center py-20 px-4 space-y-4">
                        <div className="h-16 w-16 bg-[#F7F7F7] rounded-full mx-auto flex items-center justify-center">
                           <span className="material-symbols-outlined text-4xl text-[#AAA]">domain_disabled</span>
                        </div>
                        <p className="text-sm font-medium text-[#888]">NO PUBLIC SECTOR MEMBERSHIPS FOUND.</p>
                     </div>
                   ) : (
                     communities.map(c => (
                       <Link key={c.id} to={`/c/${c.slug}`} className="flex items-center gap-4 p-4 border border-[#E5E5E5] rounded-xl bg-white hover:border-[#111] transition-all group">
                          <div className="h-12 w-12 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] group-hover:border-[#00FF00] overflow-hidden transition-all shrink-0">
                             {c.avatar_url ? <img src={c.avatar_url} className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center text-xl font-bold uppercase">{c.name[0]}</div>}
                          </div>
                          <div className="flex-1 min-w-0">
                             <h4 className="text-sm font-bold truncate">{c.name}</h4>
                             <p className="text-[10px] text-[#888] font-medium uppercase tracking-tight">@{c.slug}</p>
                          </div>
                          <span className="text-[9px] font-bold px-3 py-1 bg-[#111] text-white rounded-full uppercase tracking-widest">{c.role}</span>
                       </Link>
                     ))
                   )}
                </div>
              )}
           </div>
        </section>
      </div>
    </WorkHiveLayout>
  );
}

const TaskItem = ({ title, progress, status, community, priority }: {
  title: string,
  progress: number,
  status: string,
  community: string,
  priority: string
}) => (
  <div className="border-[4px] border-black bg-white p-10 shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] group hover:shadow-[14px_14px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-2 transition-all cursor-pointer relative overflow-hidden active:translate-y-0">
    <div className="space-y-8 relative z-10">
      <div className="flex items-center justify-between border-b-[2px] border-black pb-4">
         <span className="text-[12px] font-black text-black uppercase tracking-[0.3em] font-['Space_Mono']">{community}</span>
         <span className={`text-[10px] font-black uppercase tracking-[0.4em] px-4 py-1.5 border-[2px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] font-['Archivo_Black'] ${priority === 'urgent' || priority === 'high' ? 'bg-[#FF0000] text-white' : 'bg-[#00FF00] text-black'}`}>{priority}</span>
      </div>
      
      <div className="space-y-4">
         <h4 className="text-3xl font-black text-black group-hover:text-[#0000FF] transition-colors uppercase tracking-tighter font-['Archivo_Black'] leading-tight">{title}</h4>
         <div className="flex items-center justify-between gap-6">
            <span className="text-[12px] text-black/50 font-black uppercase tracking-[0.3em] font-['Space_Mono'] group-hover:text-black transition-colors">{status}</span>
            <span className="text-[14px] font-black text-black font-['Archivo_Black']">{progress}%</span>
         </div>
      </div>

      <div className="h-4 w-full border-[3px] border-black bg-[#F0F0F0] shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
         <div className="h-full bg-black transition-all duration-1000" style={{ width: `${progress}%` }}></div>
      </div>
    </div>
    <div className="absolute top-0 right-0 h-4 border-b-[2px] border-black w-24 bg-[#0000FF] rotate-45 translate-x-8 -translate-y-2 opacity-5 scale-150"></div>
  </div>
);

