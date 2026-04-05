import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { Community, CommunityMember, Task, TaskComment, Profile } from '@/types';
import { useNotes } from '@/hooks/useNotes';

export default function CommunityTasksPage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile } = useAuth();
  const [community, setCommunity] = useState<Community | null>(null);
  const [membership, setMembership] = useState<CommunityMember | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<(CommunityMember & { profile: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createData, setCreateData] = useState({ title: '', desc: '', assignTo: '', priority: 'medium' as Task['priority'], deadline: '' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: c } = await supabase.from('communities').select('*').eq('slug', slug!).single();
      if (!c) { setLoading(false); return; }
      setCommunity(c as Community);
      if (profile) {
        const { data: mem } = await supabase.from('community_members').select('*').eq('community_id', c.id).eq('user_id', profile.id).maybeSingle();
        if (mem) setMembership(mem as CommunityMember);
      }
      const { data: taskData } = await supabase.from('tasks').select('*, assignee:profiles!tasks_assigned_to_fkey(id, username, display_name, avatar_url)').eq('community_id', c.id).order('created_at', { ascending: false });
      if (taskData) setTasks(taskData as any);
      const { data: memData } = await supabase.from('community_members').select('*, profile:profiles!community_members_user_id_fkey(id, username, display_name, avatar_url)').eq('community_id', c.id);
      if (memData) setMembers(memData as any);
      setLoading(false);
    };
    load();
  }, [slug, profile]);

  const handleSelectTask = async (task: Task) => {
    setSelectedTask(task);
    const { data } = await supabase.from('task_comments').select('*, author:profiles!task_comments_user_id_fkey(display_name, avatar_url)').eq('task_id', task.id).order('created_at', { ascending: true });
    if (data) setComments(data as any);
  };

  const handleUpdateStatus = async (status: Task['status']) => {
    if (!selectedTask) return;
    const { data } = await supabase.from('tasks').update({ status }).eq('id', selectedTask.id).select('*, assignee:profiles!tasks_assigned_to_fkey(id, username, display_name, avatar_url)').single();
    if (data) {
      setSelectedTask(data as any);
      setTasks(prev => prev.map(t => t.id === data.id ? (data as any) : t));
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !selectedTask || !profile) return;
    await supabase.from('task_comments').insert({ task_id: selectedTask.id, user_id: profile.id, content: commentText.trim() });
    setCommentText('');
    const { data } = await supabase.from('task_comments').select('*, author:profiles!task_comments_user_id_fkey(display_name, avatar_url)').eq('task_id', selectedTask.id).order('created_at', { ascending: true });
    if (data) setComments(data as any);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!community || !profile) return;
    setCreating(true);
    await supabase.from('tasks').insert({
      community_id: community.id, assigned_by: profile.id, assigned_to: createData.assignTo || null,
      title: createData.title.trim(), description: createData.desc.trim(), priority: createData.priority, deadline: createData.deadline || null,
    });
    setShowCreate(false);
    setCreateData({ title: '', desc: '', assignTo: '', priority: 'medium', deadline: '' });
    const { data: taskData } = await supabase.from('tasks').select('*, assignee:profiles!tasks_assigned_to_fkey(id, username, display_name, avatar_url)').eq('community_id', community.id).order('created_at', { ascending: false });
    if (taskData) setTasks(taskData as any);
    setCreating(false);
  };

  if (loading) return <WorkHiveLayout activeTab="dashboard"><div className="flex h-screen items-center justify-center animate-pulse">Syncing Hub...</div></WorkHiveLayout>;
  if (!community || !membership) return <WorkHiveLayout activeTab="dashboard"><div className="p-10 text-center font-bold">Access Restricted</div></WorkHiveLayout>;

  return (
    <WorkHiveLayout activeTab="dashboard">
      <div className="max-w-xl mx-auto space-y-8 pb-10">
        <div className="px-4 flex items-center justify-between">
           <div>
              <h1 className="text-xl font-bold tracking-tight">Mission Board</h1>
              <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">{community.name}</p>
           </div>
           <button onClick={() => setShowCreate(true)} className="p-2 bg-[#111] text-white rounded-full hover:bg-black transition-all">
              <span className="material-symbols-outlined text-xl">add</span>
           </button>
        </div>

        <div className="space-y-4 px-4">
           {tasks.map(t => (
             <div 
               key={t.id} 
               onClick={() => handleSelectTask(t)}
               className="bg-white border border-[#E5E5E5] rounded-2xl p-5 hover:border-[#111] transition-all cursor-pointer group"
             >
                <div className="flex items-center justify-between mb-3 text-[9px] font-bold text-[#888] uppercase tracking-widest">
                   <span className={`px-2 py-0.5 rounded-full border ${t.priority === 'urgent' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-gray-50'}`}>
                      {t.priority}
                   </span>
                   <span>{t.status.replace('_', ' ')}</span>
                </div>
                <h3 className="text-sm font-bold mb-3">{t.title}</h3>
                <div className="flex items-center justify-between">
                   <div className="flex -space-x-2">
                      {t.assignee ? (
                        <div className="h-6 w-6 rounded-full border-2 border-white bg-[#F7F7F7] overflow-hidden">
                           {t.assignee.avatar_url ? <img src={t.assignee.avatar_url} className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center text-[8px] font-bold">{t.assignee.display_name[0]}</div>}
                        </div>
                      ) : (
                        <div className="h-6 w-6 rounded-full border-2 border-white bg-[#F7F7F7] flex items-center justify-center"><span className="material-symbols-outlined text-xs">person</span></div>
                      )}
                   </div>
                   {t.progress > 0 && <span className="text-[10px] font-bold text-[#00FF00]">{t.progress}% done</span>}
                </div>
             </div>
           ))}
        </div>
      </div>

      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setSelectedTask(null)}>
           <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl animate-in slide-in-from-right duration-500 overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-[#F7F7F7] flex items-center justify-between sticky top-0 bg-white z-10">
                 <h2 className="text-lg font-bold">Mission Details</h2>
                 <button onClick={() => setSelectedTask(null)} className="h-8 w-8 rounded-full hover:bg-[#F7F7F7] flex items-center justify-center transition-all">
                    <span className="material-symbols-outlined text-xl">close</span>
                 </button>
              </div>
              <div className="p-8 space-y-8">
                 <div className="space-y-2">
                    <p className="text-[10px] font-bold text-[#888] uppercase tracking-widest">Target Objective</p>
                    <h3 className="text-2xl font-bold leading-tight">{selectedTask.title}</h3>
                 </div>
                 <div className="space-y-4">
                    <p className="text-[10px] font-bold text-[#888] uppercase tracking-widest">Briefing</p>
                    <p className="text-sm text-[#111] leading-relaxed bg-[#F9F9F9] p-4 rounded-xl">{selectedTask.description || 'No detailed intel provided.'}</p>
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                       <p className="text-[10px] font-bold text-[#888] uppercase tracking-widest">Status</p>
                       <select 
                         value={selectedTask.status} 
                         onChange={e => handleUpdateStatus(e.target.value as Task['status'])}
                         className="insta-input w-full !py-2 text-xs"
                       >
                          <option value="todo">Pending</option>
                          <option value="in_progress">Active</option>
                          <option value="review">Audit</option>
                          <option value="done">Completed</option>
                       </select>
                    </div>
                    <div className="space-y-2">
                       <p className="text-[10px] font-bold text-[#888] uppercase tracking-widest">Timeline</p>
                       <div className="text-xs font-bold border border-[#E5E5E5] p-2 rounded-lg text-center uppercase">
                          {selectedTask.deadline ? new Date(selectedTask.deadline).toLocaleDateString() : 'N/A'}
                       </div>
                    </div>
                 </div>
                 
                 <div className="space-y-6 pt-4 border-t border-[#F7F7F7]">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-[#888]">Transmission Log</h4>
                    <div className="space-y-4">
                       {comments.map(c => (
                         <div key={c.id} className="flex gap-3 items-start">
                            <div className="h-6 w-6 rounded-full bg-[#111] text-white flex items-center justify-center text-[8px] font-bold shrink-0">{c.author?.display_name[0]}</div>
                            <div className="space-y-1">
                               <p className="text-xs"><span className="font-bold mr-2">@{c.author?.display_name}</span>{c.content}</p>
                               <span className="text-[8px] text-[#AAA] font-bold uppercase">{new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                         </div>
                       ))}
                    </div>
                    <div className="relative">
                       <input 
                         type="text" 
                         placeholder="New transmission..." 
                         value={commentText}
                         onChange={e => setCommentText(e.target.value)}
                         onKeyDown={e => e.key === 'Enter' && handleAddComment()}
                         className="insta-input w-full pr-12 !py-2 !rounded-xl"
                       />
                       <button onClick={handleAddComment} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#00FF00]"><span className="material-symbols-outlined text-xl">send</span></button>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-white p-6 animate-in slide-in-from-bottom duration-500 overflow-y-auto">
           <div className="max-w-md mx-auto space-y-8">
              <div className="flex items-center justify-between">
                 <h2 className="text-2xl font-bold">New Mission</h2>
                 <button onClick={() => setShowCreate(false)} className="material-symbols-outlined">close</button>
              </div>
              <form onSubmit={handleCreate} className="space-y-6">
                 <div className="space-y-2">
                    <label className="text-[10px] font-bold text-[#888] uppercase tracking-widest">Objective Title</label>
                    <input value={createData.title} onChange={e => setCreateData({ ...createData, title: e.target.value })} required className="insta-input w-full" placeholder="What needs to be done?" />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-bold text-[#888] uppercase tracking-widest">Briefing</label>
                    <textarea value={createData.desc} onChange={e => setCreateData({ ...createData, desc: e.target.value })} rows={3} className="insta-input w-full" placeholder="Intelligence and assets..." />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-[#888] uppercase tracking-widest">Sector Handler</label>
                       <select value={createData.assignTo} onChange={e => setCreateData({ ...createData, assignTo: e.target.value })} className="insta-input w-full text-xs">
                          <option value="">Unassigned</option>
                          {members.map(m => <option key={m.user_id} value={m.user_id}>{m.profile.display_name}</option>)}
                       </select>
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-[#888] uppercase tracking-widest">Priority</label>
                       <select value={createData.priority} onChange={e => setCreateData({ ...createData, priority: e.target.value as any })} className="insta-input w-full text-xs">
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="urgent">Urgent</option>
                       </select>
                    </div>
                 </div>
                 <button type="submit" disabled={creating} className="insta-button-accent w-full !py-4 font-bold text-sm">
                    {creating ? 'Synchronizing...' : 'Initialize Mission'}
                 </button>
              </form>
           </div>
        </div>
      )}
    </WorkHiveLayout>
  );
}

