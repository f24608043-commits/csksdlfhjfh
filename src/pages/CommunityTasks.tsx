import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { Community, CommunityMember, Task, TaskComment, Profile } from '@/types';
import { formatDate, sanitizeText } from '@/lib/utils';
import { useNotes } from '@/hooks/useNotes';

const priorityColor: Record<string, string> = {
  low: 'text-muted-foreground',
  medium: 'text-primary',
  high: 'text-orange-600',
  urgent: 'text-destructive',
};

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
  const [createTitle, setCreateTitle] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createAssignTo, setCreateAssignTo] = useState('');
  const [createPriority, setCreatePriority] = useState<Task['priority']>('medium');
  const [createDeadline, setCreateDeadline] = useState('');
  const [createError, setCreateError] = useState('');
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
      const { data: taskData } = await supabase
        .from('tasks')
        .select('*, assignee:profiles!tasks_assigned_to_fkey(id, username, display_name, avatar_url)')
        .eq('community_id', c.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (taskData) setTasks(taskData as any);
      const { data: memData } = await supabase
        .from('community_members')
        .select('*, profile:profiles!community_members_user_id_fkey(id, username, display_name, avatar_url)')
        .eq('community_id', c.id);
      if (memData) setMembers(memData as any);
      setLoading(false);
    };
    load();
  }, [slug, profile]);

  const loadComments = async (taskId: string) => {
    const { data } = await supabase
      .from('task_comments')
      .select('*, author:profiles!task_comments_user_id_fkey(display_name, avatar_url)')
      .eq('task_id', taskId)
      .order('created_at', { ascending: true });
    if (data) setComments(data as any);
  };

  const handleSelectTask = async (task: Task) => {
    setSelectedTask(task);
    await loadComments(task.id);
  };

  const handleUpdateTask = async (field: string, value: any) => {
    if (!selectedTask) return;
    const { data } = await supabase
      .from('tasks')
      .update({ [field]: value })
      .eq('id', selectedTask.id)
      .select('*, assignee:profiles!tasks_assigned_to_fkey(id, username, display_name, avatar_url)')
      .single();
    if (data) {
      setSelectedTask(data as any);
      setTasks(prev => prev.map(t => t.id === data.id ? (data as any) : t));
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !selectedTask || !profile) return;
    await supabase.from('task_comments').insert({ task_id: selectedTask.id, user_id: profile.id, content: commentText.trim() });
    setCommentText('');
    await loadComments(selectedTask.id);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!community || !profile) return;
    setCreateError('');
    setCreating(true);
    const { error } = await supabase.from('tasks').insert({
      community_id: community.id,
      assigned_by: profile.id,
      assigned_to: createAssignTo || null,
      title: createTitle.trim(),
      description: createDesc.trim(),
      priority: createPriority,
      deadline: createDeadline || null,
    });
    if (error) { setCreateError(error.message); setCreating(false); return; }
    setShowCreate(false);
    setCreateTitle(''); setCreateDesc(''); setCreateAssignTo(''); setCreatePriority('medium'); setCreateDeadline('');
    setCreating(false);
    const { data: taskData } = await supabase
      .from('tasks')
      .select('*, assignee:profiles!tasks_assigned_to_fkey(id, username, display_name, avatar_url)')
      .eq('community_id', community.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (taskData) setTasks(taskData as any);
  };

  const handleDeleteTask = async (taskId: string) => {
    await supabase.from('tasks').delete().eq('id', taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
    if (selectedTask?.id === taskId) setSelectedTask(null);
  };

  if (loading) return <AppShell><div className="p-8 text-foreground">Loading...</div></AppShell>;
  if (!community || !membership) return <AppShell><div className="p-8 text-foreground">Not a member.</div></AppShell>;

  const isAdminOrOwner = membership.role === 'owner' || membership.role === 'admin' || profile?.is_superadmin;
  const statuses: Task['status'][] = ['todo', 'in_progress', 'review', 'done'];
  const statusLabels: Record<string, string> = { todo: 'Todo', in_progress: 'In Progress', review: 'Review', done: 'Done' };
  const now = new Date();

  return (
    <AppShell>
      <div className="flex h-full">
        <div className={`${selectedTask ? 'w-2/3' : 'w-full'} overflow-y-auto p-6`}>
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-base font-bold text-foreground">{community.name} — Tasks</h1>
            {isAdminOrOwner && (
              <button onClick={() => setShowCreate(!showCreate)} className="bg-primary text-primary-foreground px-3 py-1 text-sm hover:opacity-90">
                {showCreate ? 'Cancel' : 'Create Task'}
              </button>
            )}
          </div>

          {showCreate && (
            <div className="border border-border p-4 mb-4">
              <form onSubmit={handleCreate}>
                <div className="mb-3">
                  <label className="block text-sm font-medium text-foreground mb-1">Title</label>
                  <input value={createTitle} onChange={e => setCreateTitle(e.target.value)} required className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" />
                </div>
                <div className="mb-3">
                  <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                  <textarea value={createDesc} onChange={e => setCreateDesc(e.target.value)} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" rows={3} />
                </div>
                <div className="mb-3">
                  <label className="block text-sm font-medium text-foreground mb-1">Assign To</label>
                  <select value={createAssignTo} onChange={e => setCreateAssignTo(e.target.value)} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground">
                    <option value="">Unassigned</option>
                    {members.map(m => <option key={m.user_id} value={m.user_id}>{m.profile.display_name}</option>)}
                  </select>
                </div>
                <div className="flex gap-3 mb-3">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-foreground mb-1">Priority</label>
                    <select value={createPriority} onChange={e => setCreatePriority(e.target.value as Task['priority'])} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground">
                      <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-foreground mb-1">Deadline</label>
                    <input type="datetime-local" value={createDeadline} onChange={e => setCreateDeadline(e.target.value)} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" />
                  </div>
                </div>
                {createError && <p className="text-xs text-destructive mb-3">{createError}</p>}
                <button type="submit" disabled={creating} className="bg-primary text-primary-foreground px-4 py-2 text-sm hover:opacity-90 disabled:opacity-50">
                  {creating ? 'Creating...' : 'Create Task'}
                </button>
              </form>
            </div>
          )}

          <div className="flex gap-4 overflow-x-auto pb-4">
            {statuses.map(status => {
              const statusTasks = tasks.filter(t => t.status === status);
              return (
                <div key={status} className="min-w-[280px] flex-shrink-0">
                  <div className="flex items-center gap-2 mb-2 pb-1 border-b border-border">
                    <h2 className="text-sm font-semibold text-foreground">{statusLabels[status]}</h2>
                    <span className="text-xs bg-secondary text-muted-foreground px-1.5 py-0.5">{statusTasks.length}</span>
                  </div>
                  {statusTasks.map(t => {
                    const isOverdue = t.deadline && new Date(t.deadline) < now && t.status !== 'done';
                    return (
                      <div
                        key={t.id}
                        onClick={() => handleSelectTask(t)}
                        className={`border border-border p-3 mb-2 cursor-pointer hover:bg-secondary/50 ${selectedTask?.id === t.id ? 'bg-secondary border-primary' : ''}`}
                      >
                        <p className="text-sm font-medium text-foreground">{t.title}</p>
                        <div className="mt-1 flex items-center gap-2">
                          {t.assignee && <Avatar url={t.assignee.avatar_url} name={t.assignee.display_name} size="sm" />}
                          <span className="text-xs text-muted-foreground">{t.assignee?.display_name || 'Unassigned'}</span>
                        </div>
                        <div className="mt-1 flex gap-2 text-xs items-center">
                          <span className={priorityColor[t.priority]}>{t.priority}</span>
                          {t.deadline && <span className={isOverdue ? 'text-destructive' : 'text-muted-foreground'}>Due {formatDate(t.deadline)}</span>}
                        </div>
                        {t.progress > 0 && (
                          <div className="mt-2 h-1.5 bg-secondary w-full">
                            <div className="h-full bg-primary" style={{ width: `${t.progress}%` }} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {statusTasks.length === 0 && <p className="text-xs text-muted-foreground">No tasks</p>}
                </div>
              );
            })}
          </div>
        </div>

        {selectedTask && (
          <div className="w-1/3 border-l border-border overflow-y-auto p-4 bg-background">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-foreground">{selectedTask.title}</h2>
              <button onClick={() => setSelectedTask(null)} className="text-xs text-muted-foreground hover:text-foreground">Close</button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">{selectedTask.description || 'No description.'}</p>

            <div className="mb-3">
              <label className="block text-xs text-muted-foreground mb-1">Status</label>
              <select value={selectedTask.status} onChange={e => handleUpdateTask('status', e.target.value)} className="w-full border border-input px-2 py-1 text-sm focus:outline-none focus:border-primary bg-background text-foreground">
                {statuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}
              </select>
            </div>

            <div className="mb-3">
              <label className="block text-xs text-muted-foreground mb-1">Progress: {selectedTask.progress}%</label>
              <input type="range" min="0" max="100" value={selectedTask.progress} onMouseUp={e => handleUpdateTask('progress', parseInt((e.target as any).value))} onChange={e => setSelectedTask({ ...selectedTask, progress: parseInt(e.target.value) })} className="w-full" />
            </div>

            <div className="mb-3 text-xs text-muted-foreground space-y-1">
              <p>Priority: <span className={priorityColor[selectedTask.priority]}>{selectedTask.priority}</span></p>
              <p>Assigned to: {selectedTask.assignee?.display_name || 'Unassigned'}</p>
              {selectedTask.deadline && <p>Deadline: {formatDate(selectedTask.deadline)}</p>}
            </div>

            {isAdminOrOwner && (
              <button onClick={() => handleDeleteTask(selectedTask.id)} className="text-xs text-destructive hover:underline mb-4">
                Delete task
              </button>
            )}

            <TaskNotesSection taskId={selectedTask.id} />

            <div className="border-t border-border pt-4 mt-4">
              <h3 className="text-sm font-semibold text-foreground mb-2">Comments</h3>
              {comments.length === 0 ? (
                <p className="text-xs text-muted-foreground mb-3">No comments.</p>
              ) : (
                <div className="mb-3 space-y-2">
                  {comments.map(c => (
                    <div key={c.id} className="border border-border p-2">
                      <p className="text-xs font-medium text-foreground">{c.author?.display_name || 'Unknown'}</p>
                      <p className="text-sm text-foreground">{c.content}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(c.created_at)}</p>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 border border-input px-2 py-1 text-sm focus:outline-none focus:border-primary bg-background text-foreground"
                  onKeyDown={e => { if (e.key === 'Enter') handleAddComment(); }}
                />
                <button onClick={handleAddComment} className="bg-primary text-primary-foreground px-3 py-1 text-xs hover:opacity-90">Add</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function TaskNotesSection({ taskId }: { taskId: string }) {
  const { notes, load, add, remove } = useNotes();
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { load(); }, [taskId]);

  const taskNotes = notes.filter(n => n.linked_task_id === taskId);

  const handleAdd = async () => {
    if (!title.trim()) { setError('Title required.'); return; }
    const { error: err } = await add(sanitizeText(title), sanitizeText(body), 'medium', taskId);
    if (err) { setError(err); return; }
    setTitle(''); setBody(''); setShowAdd(false); setError('');
  };

  return (
    <div className="border-t border-border pt-4 mt-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-foreground">My Notes</h3>
        <button onClick={() => setShowAdd(!showAdd)} className="text-xs text-primary hover:underline">
          {showAdd ? 'Cancel' : '+ Add note'}
        </button>
      </div>
      {showAdd && (
        <div className="border border-border p-3 mb-2">
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Note title" className="w-full border border-input px-2 py-1 text-sm mb-2 focus:outline-none focus:border-primary bg-background text-foreground" />
          <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Body" rows={2} className="w-full border border-input px-2 py-1 text-sm mb-2 focus:outline-none focus:border-primary bg-background text-foreground" />
          {error && <p className="text-xs text-destructive mb-2">{error}</p>}
          <button onClick={handleAdd} className="bg-primary text-primary-foreground px-3 py-1 text-xs hover:opacity-90">Save</button>
        </div>
      )}
      {taskNotes.length === 0 && !showAdd && <p className="text-xs text-muted-foreground">No notes for this task.</p>}
      {taskNotes.map(n => (
        <div key={n.id} className="border border-border p-2 mb-1">
          <div className="flex justify-between">
            <span className="text-sm text-foreground font-medium">{n.title}</span>
            <button onClick={() => remove(n.id)} className="text-xs text-destructive hover:underline">Delete</button>
          </div>
          {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
        </div>
      ))}
    </div>
  );
}
