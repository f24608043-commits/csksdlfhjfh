import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { Community, Task, UserNote } from '@/types';

export default function DashboardPage() {
  const { profile } = useAuth();
  const [communities, setCommunities] = useState<(Community & { role: string })[]>([]);
  const [tasks, setTasks] = useState<(Task & { community_name: string })[]>([]);
  const [unreadDMs, setUnreadDMs] = useState(0);
  const [recentNotes, setRecentNotes] = useState<UserNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const load = async () => {
      const [memRes, taskRes, dmRes, notesRes] = await Promise.all([
        supabase.from('community_members').select('role, communities(id, name, slug, description, avatar_url)').eq('user_id', profile.id),
        supabase.from('tasks').select('*, communities(name)').eq('assigned_to', profile.id).order('deadline', { ascending: true, nullsFirst: false }).limit(10),
        supabase.from('direct_messages').select('id', { count: 'exact', head: true }).eq('recipient_id', profile.id).eq('is_read', false),
        supabase.from('user_notes').select('*').eq('status', 'active').order('updated_at', { ascending: false }).limit(5),
      ]);

      if (memRes.data) setCommunities(memRes.data.map((d: any) => ({ ...d.communities, role: d.role })));
      if (taskRes.data) setTasks(taskRes.data.map((t: any) => ({ ...t, community_name: t.communities?.name || '' })));
      setUnreadDMs(dmRes.count || 0);
      if (notesRes.data) setRecentNotes(notesRes.data as any as UserNote[]);
      setLoading(false);
    };
    load();
  }, [profile]);

  if (loading) return (
    <WorkHiveLayout activeTab="dashboard">
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-10 h-10 border-2 border-[#111] border-t-[#00FF00] rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-[#888] uppercase tracking-widest">Synergizing...</p>
      </div>
    </WorkHiveLayout>
  );

  const pendingTasks = tasks.filter(t => t.status !== 'done');

  return (
    <WorkHiveLayout activeTab="dashboard">
      <div className="max-w-xl mx-auto space-y-10 pb-12">
        
        {/* Stories/Communities Strip */}
        <section className="bg-white border border-[#E5E5E5] rounded-xl p-4 overflow-x-auto no-scrollbar flex gap-4 md:gap-6">
           <Link to="/explore" className="flex flex-col items-center gap-2 shrink-0">
              <div className="h-16 w-16 rounded-full border-2 border-[#00FF00] p-1 bg-white">
                 <div className="h-full w-full rounded-full bg-[#111] flex items-center justify-center text-white">
                    <span className="material-symbols-outlined text-2xl">add</span>
                 </div>
              </div>
              <span className="text-[10px] font-bold text-[#111] truncate w-16 text-center">JOIN</span>
           </Link>
           {communities.map(c => (
             <Link key={c.id} to={`/c/${c.slug}`} className="flex flex-col items-center gap-2 shrink-0 group">
                <div className="h-16 w-16 rounded-full border-2 border-transparent group-hover:border-[#00FF00] p-1 transition-all">
                   {c.avatar_url ? (
                     <img src={c.avatar_url} className="h-full w-full rounded-full object-cover" />
                   ) : (
                     <div className="h-full w-full rounded-full bg-[#EFEFEF] flex items-center justify-center text-[#111] font-bold text-xl">{c.name[0]}</div>
                   )}
                </div>
                <span className="text-[10px] font-medium text-[#111] truncate w-16 text-center uppercase tracking-tighter">{c.name}</span>
             </Link>
           ))}
        </section>

        {/* Quick View Stats - Instagram Style */}
        <section className="flex items-center justify-between px-2">
           <div className="flex items-center gap-6">
              <div className="text-center">
                 <p className="text-xl font-bold leading-none">{pendingTasks.length}</p>
                 <p className="text-[10px] font-medium text-[#888] uppercase tracking-wider">Pending</p>
              </div>
              <div className="text-center">
                 <p className="text-xl font-bold leading-none">{unreadDMs}</p>
                 <p className="text-[10px] font-medium text-[#888] uppercase tracking-wider">Inbox</p>
              </div>
              <div className="text-center">
                 <p className="text-xl font-bold leading-none">{communities.length}</p>
                 <p className="text-[10px] font-medium text-[#888] uppercase tracking-wider">Sectors</p>
              </div>
           </div>
           <Link to="/profile" className="insta-button-primary text-xs !px-4">Control Hub</Link>
        </section>

        {/* Task Feed */}
        <section className="space-y-6">
           <div className="flex items-center justify-between px-2">
              <h3 className="text-lg font-bold">Priority Objectives</h3>
              <Link to="/explore" className="text-xs font-bold text-[#00FF00] hover:underline">View All</Link>
           </div>
           
           <div className="space-y-4">
              {pendingTasks.length === 0 ? (
                <div className="bg-white border border-[#E5E5E5] rounded-xl p-12 text-center space-y-4">
                   <div className="h-16 w-16 bg-[#F7F7F7] rounded-full mx-auto flex items-center justify-center">
                      <span className="material-symbols-outlined text-[#888] text-3xl">task_alt</span>
                   </div>
                   <p className="text-sm font-medium text-[#888]">ALL CLEAR FOR NOW</p>
                </div>
              ) : (
                pendingTasks.slice(0, 5).map(task => (
                  <div key={task.id} className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden group hover:border-[#111] transition-all">
                     <div className="p-4 flex items-start justify-between border-b border-[#F7F7F7]">
                        <div className="flex items-center gap-3">
                           <div className="h-8 w-8 rounded-lg bg-[#111] flex items-center justify-center text-white text-[10px] font-bold">{task.community_name[0]}</div>
                           <div>
                              <p className="text-[10px] font-bold text-[#111] uppercase tracking-tight">{task.community_name}</p>
                              <p className="text-[9px] font-medium text-[#888]">{new Date(task.created_at).toLocaleDateString()}</p>
                           </div>
                        </div>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${task.priority === 'urgent' ? 'bg-red-50 border-red-200 text-red-600' : 'bg-green-50 border-green-200 text-green-600'}`}>
                           {task.priority.toUpperCase()}
                        </span>
                     </div>
                     <div className="p-5 space-y-3">
                        <h4 className="text-base font-bold text-[#111] leading-tight">{task.title}</h4>
                        <p className="text-xs text-[#666] line-clamp-2">{task.description}</p>
                     </div>
                     <div className="px-5 pb-5 flex items-center justify-between">
                        <div className="flex-1 mr-4">
                           <div className="h-1.5 w-full bg-[#F0F0F0] rounded-full overflow-hidden">
                              <div className="h-full bg-[#00FF00] transition-all duration-1000" style={{ width: `${task.progress}%` }}></div>
                           </div>
                        </div>
                        <span className="text-[10px] font-bold text-[#111]">{task.progress}%</span>
                     </div>
                  </div>
                ))
              )}
           </div>
        </section>

        {/* Notes Preview */}
        <section className="space-y-6">
           <div className="flex items-center justify-between px-2">
              <h3 className="text-lg font-bold">Mental Buffer</h3>
              <Link to="/profile" className="text-xs font-bold text-[#00FF00]">Open Notes</Link>
           </div>
           <div className="grid grid-cols-2 gap-4">
              {recentNotes.slice(0, 2).map(note => (
                <div key={note.id} className="bg-white border border-[#E5E5E5] rounded-xl p-5 space-y-3 neo-highlight !shadow-[3px_3px_0px_0px_#EFEFEF] hover:!shadow-[4px_4px_0px_0px_#00FF00] transition-all cursor-pointer">
                   <h5 className="text-sm font-bold truncate">{note.title}</h5>
                   <p className="text-[10px] text-[#666] line-clamp-3 leading-relaxed">{note.body}</p>
                </div>
              ))}
           </div>
        </section>
      </div>
    </WorkHiveLayout>
  );
}


