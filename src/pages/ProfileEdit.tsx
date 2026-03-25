import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { supabase } from '@/integrations/supabase/client';
import { Avatar } from '@/components/Avatar';
import { useNotes } from '@/hooks/useNotes';
import { UserNote, Task } from '@/types';
import { formatDate, sanitizeText } from '@/lib/utils';

const priorityDot: Record<string, string> = {
  low: 'bg-muted-foreground',
  medium: 'bg-primary',
  high: 'bg-orange-500',
};

export default function ProfileEditPage() {
  const { profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState<'success' | 'error'>('success');
  const [uploading, setUploading] = useState(false);
  const [communities, setCommunities] = useState<any[]>([]);

  // Notes
  const { notes, loading: notesLoading, load: loadNotes, add, update, remove } = useNotes();
  const [filter, setFilter] = useState<'active' | 'done' | 'archived' | undefined>(undefined);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Create/edit form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [notePriority, setNotePriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [noteProgress, setNoteProgress] = useState(0);
  const [noteLinkedTask, setNoteLinkedTask] = useState('');
  const [noteError, setNoteError] = useState('');

  // User's tasks for linking
  const [myTasks, setMyTasks] = useState<Task[]>([]);

  useEffect(() => {
    if (!profile) return;
    loadNotes(filter);
    supabase
      .from('community_members')
      .select('role, communities(id, name, slug, avatar_url)')
      .eq('user_id', profile.id)
      .then(({ data }) => {
        if (data) setCommunities(data.map((d: any) => ({ ...d.communities, role: d.role })));
      });
    supabase
      .from('tasks')
      .select('id, title, status, community_id')
      .eq('assigned_to', profile.id)
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => { if (data) setMyTasks(data as Task[]); });
  }, [profile, filter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: sanitizeText(displayName.trim()), bio: sanitizeText(bio.trim()) })
      .eq('id', profile!.id);
    if (error) { setMsg(error.message); setMsgType('error'); }
    else { setMsg('Profile updated.'); setMsgType('success'); await refreshProfile(); }
    setSaving(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${profile.id}/avatar.${ext}`;
    const { error: uploadErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (uploadErr) { setMsg(uploadErr.message); setMsgType('error'); setUploading(false); return; }
    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
    await supabase.from('profiles').update({ avatar_url: urlData.publicUrl }).eq('id', profile.id);
    await refreshProfile();
    setUploading(false);
    setMsg('Avatar updated.'); setMsgType('success');
  };

  const handleCreateNote = async () => {
    if (!noteTitle.trim()) { setNoteError('Title is required.'); return; }
    setNoteError('');
    const { error } = await add(sanitizeText(noteTitle), sanitizeText(noteBody), notePriority, noteLinkedTask || undefined);
    if (error) { setNoteError(error); return; }
    resetForm();
    setShowCreate(false);
  };

  const handleUpdateNote = async (id: string) => {
    if (!noteTitle.trim()) { setNoteError('Title is required.'); return; }
    setNoteError('');
    const { error } = await update(id, { title: sanitizeText(noteTitle), body: sanitizeText(noteBody), priority: notePriority, progress: noteProgress });
    if (error) { setNoteError(error); return; }
    resetForm();
    setEditingId(null);
  };

  const handleMarkDone = async (note: UserNote) => {
    await update(note.id, { status: 'done', progress: 100 });
  };

  const resetForm = () => {
    setNoteTitle(''); setNoteBody(''); setNotePriority('medium'); setNoteProgress(0); setNoteLinkedTask(''); setNoteError('');
  };

  const startEdit = (note: UserNote) => {
    setEditingId(note.id);
    setShowCreate(false);
    setNoteTitle(note.title);
    setNoteBody(note.body);
    setNotePriority(note.priority);
    setNoteProgress(note.progress);
    setNoteLinkedTask(note.linked_task_id || '');
  };

  if (!profile) return <AppShell><div className="main-content text-foreground">Loading...</div></AppShell>;

  const filterTabs: { label: string; value: typeof filter }[] = [
    { label: 'All', value: undefined },
    { label: 'Active', value: 'active' },
    { label: 'Done', value: 'done' },
    { label: 'Archived', value: 'archived' },
  ];

  const noteForm = (onSave: () => void, saveLabel: string) => (
    <div className="border border-border p-4 mb-4 rounded">
      <div className="mb-3">
        <label className="block text-sm font-medium text-foreground mb-1">Title</label>
        <input value={noteTitle} onChange={e => setNoteTitle(e.target.value)} required className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" />
      </div>
      <div className="mb-3">
        <label className="block text-sm font-medium text-foreground mb-1">Body</label>
        <textarea value={noteBody} onChange={e => setNoteBody(e.target.value)} rows={3} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" />
      </div>
      <div className="flex flex-col sm:flex-row gap-3 mb-3">
        <div className="flex-1">
          <label className="block text-sm font-medium text-foreground mb-1">Priority</label>
          <select value={notePriority} onChange={e => setNotePriority(e.target.value as any)} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground">
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium text-foreground mb-1">Progress: {noteProgress}%</label>
          <input type="range" min="0" max="100" value={noteProgress} onChange={e => setNoteProgress(parseInt(e.target.value))} className="w-full" />
        </div>
      </div>
      <div className="mb-3">
        <label className="block text-sm font-medium text-foreground mb-1">Link to task (optional)</label>
        <select value={noteLinkedTask} onChange={e => setNoteLinkedTask(e.target.value)} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground">
          <option value="">None</option>
          {myTasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </div>
      {noteError && <p className="text-xs text-destructive mb-3">{noteError}</p>}
      <div className="flex flex-col sm:flex-row gap-2">
        <button onClick={onSave} className="bg-primary text-primary-foreground px-4 py-2 text-sm hover:opacity-90 w-full sm:w-auto">{saveLabel}</button>
        <button onClick={() => { resetForm(); setShowCreate(false); setEditingId(null); }} className="border border-border text-foreground px-4 py-2 text-sm hover:bg-secondary/50 w-full sm:w-auto">Cancel</button>
      </div>
    </div>
  );

  return (
    <AppShell>
      <div className="profile-layout section">
        {/* Profile Header */}
        <div className="text-center mb-8">
          <div className="flex flex-col items-center gap-4 mb-6">
            <Avatar url={profile.avatar_url} name={profile.display_name} size="lg" />
            <div>
              <label className="text-sm text-primary hover:underline cursor-pointer">
                {uploading ? 'Uploading...' : 'Change avatar'}
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
            </div>
          </div>
          
          <h1 className="text-xl font-bold text-foreground mb-1">
            {profile.display_name}
            {profile.is_superadmin && <span className="text-primary text-xs ml-2 font-bold">SUPER</span>}
          </h1>
          <p className="text-sm text-muted-foreground">@{profile.username}</p>
          {profile.bio && <p className="text-sm text-foreground mt-2 text-container max-w-md">{profile.bio}</p>}
        </div>

        {/* Communities */}
        <div className="w-full max-w-lg mb-8">
          <div className="card border-t border-border pt-4 mb-6">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Communities</p>
            {communities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No communities.</p>
            ) : (
              <div className="space-y-2">
                {communities.map((c: any) => (
                  <Link key={c.id} to={`/c/${c.slug}`} className="flex items-center gap-2 py-1 text-sm text-foreground hover:underline">
                    <Avatar url={c.avatar_url} name={c.name} size="sm" />
                    <span className="truncate">{c.name}</span>
                    <span className={`text-xs px-1.5 py-0.5 flex-shrink-0 ${c.role === 'owner' ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'}`}>{c.role}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Profile Edit Form */}
        <div className="w-full max-w-lg mb-8">
          <div className="card border-t border-border pt-4">
            {msg && <p className={`text-xs mb-3 ${msgType === 'error' ? 'text-destructive' : 'text-green-600'}`}>{msg}</p>}
            <form onSubmit={handleSave}>
              <div className="mb-3">
                <label className="block text-sm font-medium text-foreground mb-1">Display Name</label>
                <input value={displayName} onChange={e => setDisplayName(e.target.value)} required className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium text-foreground mb-1">Bio</label>
                <textarea value={bio} onChange={e => setBio(e.target.value)} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" rows={3} />
              </div>
              <button type="submit" disabled={saving} className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 w-full sm:w-auto">
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </div>
        </div>

        {/* Notes & Tasks - Lazy loaded */}
        <div className="w-full max-w-lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Notes & Tasks</h2>
            <button
              onClick={() => { setShowCreate(!showCreate); setEditingId(null); resetForm(); }}
              className="bg-primary text-primary-foreground px-3 py-1 text-sm hover:opacity-90 w-full sm:w-auto"
            >
              {showCreate ? 'Cancel' : '+ New Note'}
            </button>
          </div>

          <div className="flex flex-wrap gap-1 mb-4">
            {filterTabs.map(tab => (
              <button
                key={tab.label}
                onClick={() => setFilter(tab.value)}
                className={`px-3 py-1 text-sm ${filter === tab.value ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground hover:bg-secondary/80'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {showCreate && noteForm(handleCreateNote, 'Save')}

          {notesLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : notes.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">No notes yet. Create one to get started.</p>
            </div>
          ) : (
            <div className="notes-panel space-y-3">
              {notes.slice(0, 5).map(note => (
                editingId === note.id ? (
                  <div key={note.id} className="col-span-full">{noteForm(() => handleUpdateNote(note.id), 'Save changes')}</div>
                ) : (
                  <div
                    key={note.id}
                    className={`card ${note.status === 'done' ? 'bg-secondary/50' : note.status === 'archived' ? 'bg-yellow-50 opacity-70' : 'bg-background'}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div className={`w-2 h-2 shrink-0 rounded-full ${priorityDot[note.priority]}`} />
                        <span className={`text-sm font-medium text-foreground ${note.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>{note.title}</span>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        {note.status === 'active' && (
                          <button onClick={() => handleMarkDone(note)} className="text-xs text-primary hover:underline">Done</button>
                        )}
                        <button onClick={() => startEdit(note)} className="text-xs text-muted-foreground hover:underline">Edit</button>
                        {deleteConfirmId === note.id ? (
                          <span className="text-xs">
                            Delete? <button onClick={async () => { await remove(note.id); setDeleteConfirmId(null); }} className="text-destructive hover:underline">Confirm</button>
                            {' '}<button onClick={() => setDeleteConfirmId(null)} className="text-muted-foreground hover:underline">Cancel</button>
                          </span>
                        ) : (
                          <button onClick={() => setDeleteConfirmId(note.id)} className="text-xs text-destructive hover:underline">Delete</button>
                        )}
                      </div>
                    </div>
                    {note.body && <p className="text-sm text-muted-foreground mb-2 line-clamp-2 text-container">{note.body}</p>}
                    {note.progress > 0 && (
                      <div className="mb-2 flex items-center gap-2">
                        <div className="flex-1 bg-secondary h-1.5">
                          <div className="h-full bg-primary" style={{ width: `${note.progress}%` }} />
                        </div>
                        <span className="text-xs text-muted-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>{note.progress}%</span>
                      </div>
                    )}
                    {note.tasks && (
                      <p className="text-xs text-muted-foreground mb-1">
                        Linked: <Link to={`/c/${note.tasks.communities?.slug}/tasks`} className="text-primary hover:underline">{note.tasks.title}</Link>
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">{formatDate(note.updated_at)}</p>
                  </div>
                )
              ))}
              {notes.length > 5 && (
                <button 
                  onClick={() => {
                    // Load more notes logic here
                  }}
                  className="text-xs text-primary hover:underline text-center block"
                >
                  Load {notes.length - 5} more notes →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
